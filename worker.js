export default {
  async fetch(request, env, ctx) {
    console.info({ message: "Hello world" });
    return new Response("Hello world");
  }
};
