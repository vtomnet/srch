export default {
  async fetch(request, env, ctx) {
    return new Response("Hello world"", {
      headers: { "Content-Type": "text/plain" },
    });
  }
};
