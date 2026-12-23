export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { subscribe } = await import("node:diagnostics_channel");
    // A request accepted before registration cannot supply a trusted chain.
    const header = "x-ebr-peer-" + crypto.randomUUID();
    process.env.EBR_PEER_HEADER = header;
    // Next may preserve an incoming X-Forwarded-For. Append the real transport
    // peer before request handling so the API can walk only trusted hops.
    subscribe("http.server.request.start", (message) => {
      const { request } = message as { request: import("node:http").IncomingMessage };
      const peer = request.socket.remoteAddress;
      const forwarded = request.headers["x-forwarded-for"];
      request.headers[header] = peer ? [forwarded, peer].filter(Boolean).join(", ") : "unknown";
    });
  }
}
