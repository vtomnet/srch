import Mustache from "mustache";
import { marked } from "marked";
import markedKatex from "marked-katex-extension";
import { getContext } from "./context";

// TODO rewrite this
const SYSTEM_PROMPT = (vars) => `
Return the URL for a google search for the given query, by calling the openUrl tool.

ALTERNATIVELY: if the user's query looks better-suited for an LLM to answer rather than Google Search, answer it yourself instead of returning a google url.
If you include code blocks in your answer, you should use \`\`\`lang fences.
The user *cannot* follow up with you, so do not ask the user questions. Err on the side of producing more output rather than less output.
You may use both html and latex in your markdown, as you see fit.

${vars.instructions ?? ''}

${vars.context ?? ''}
`.trim();

const TOOLS = [
  {
    type: 'function',
    function: {
      name: 'openUrl',
      strict: true,
      description: 'Navigate to the given URL',
      parameters: {
        type: 'object',
        properties: {
          url: {
            type: 'string'
          }
        },
        required: ['url'],
      },
    },
  },
];

marked.use(markedKatex({ throwOnError: false }));

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

function escapedJSON(value) {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

function eatCoT(str) {
  return str.replace(/<think>[\s\S]*?<\/think>/, '').trim();
}

async function generate(messages, systemPrompt) {
  const baseUrl = "https://api.cerebras.ai/v1";
  const apiKey = process.env.SRCH_API_KEY;
  const model = "qwen-3-32b";

  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: model,
      tools: TOOLS,
      messages: [
        { role: 'system', content: systemPrompt },
        ...messages,
      ],
    }),
  });

  if (!response.ok) {
    const message = await response.text();
    throw new Error(`HTTP request failed with ${response.status}: ${message}`);
  }

  return response.json();
}

async function handleSearch(messages) {
  const systemPrompt = SYSTEM_PROMPT({
    instructions: await Bun.file('prompt.txt').text(),
    context: await getContext(),
  });

  const response = await generate(messages, systemPrompt);
  console.log('LLM response:', response);
  const message = response.choices[0].message;
  const content = eatCoT(message.content);

  for (const tool of message.tool_calls ?? []) {
    if (tool.type === 'function' && tool.function.name === 'openUrl') {
      const { url } = JSON.parse(tool.function.arguments);
      return Response.redirect(url)
    }
  }

  const query = messages[0].content; // FIXME not great
  const template = await Bun.file("output.html").text();
  const html = Mustache.render(template, {
    title: query,
    body: marked.parse(content),
    rawInput: escapedJSON(query),
    rawOutput: escapedJSON(content),
  });
  return new Response(html, {
    headers: { 'Content-Type': 'text/html' }
  });
}

const server = Bun.serve({
  port: 7777,
  routes: {
    '/search': {
      GET: async req => {
        console.log('Request:', req);
        const query = new URL(req.url).searchParams.get("q");
        const messages = [{ role: 'user', content: query }];
        return await handleSearch(messages);
      },
      POST: async req => {
        console.log('Request:', req);
        const data = await req.formData();
        const messages = [
          { role: 'user', content: data.get('oldInput') },
          { role: 'assistant', content: data.get('oldOutput') },
          { role: 'user', content: data.get('q') },
        ];
        return await handleSearch(messages);
      },
    },

    '/instructions': {
      GET: async () => {
        const content = await Bun.file('prompt.txt').text();
        return Response.json({ content }, { headers: corsHeaders });
      },
      POST: async req => {
        const body = await req.json();
        await Bun.write('prompt.txt', body.content.trim() + '\n');
        return Response.json({ success: true }, { headers: corsHeaders });
      },
      OPTIONS: () => new Response(null, { headers: corsHeaders }),
    },
  }
});

console.log(`Server running at ${server.url}`);
