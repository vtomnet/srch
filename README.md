srch is 1) a Chat Completions wrapper suitable for use as the default search engine, and 2) a browser extension to make the new tab page an editor for the system prompt. It is highly configurable via prompt.txt (also editable via the extension), and extensible via context.js.

For example, tell it in the system prompt to favor LessWrong, or never show W3Schools in Google searches, or redirect complex inputs to ChatGPT (via `https://chatgpt.com/?q=%s`), or always go straight to MDN for web APIs, etc. Have fun!

1. add SRCH_API_KEY (e.g., Cerebras API key) to .env
2. `bun i`
3. `bun main.js`
4. Open chrome://settings, enable developer mode, click "load unpacked," and open the `extension` directory.
