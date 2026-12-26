const ALLOWED_ORIGINS = new Set([
  "https://rockinman.github.io",
  "http://localhost:5173",
  "http://127.0.0.1:5173"
]);

const ALLOWED_PATHS = new Set([
  "/v1/Platforms",
  "/v1.1/Games/ByGameName"
]);

function corsHeaders(origin) {
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin"
  };
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    if (!ALLOWED_ORIGINS.has(origin)) {
      return new Response("Origin not allowed", { status: 403 });
    }

    const headers = corsHeaders(origin);
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers });
    }
    if (request.method !== "GET") {
      return new Response("Method not allowed", { status: 405, headers });
    }
    if (!env.THEGAMESDB_API_KEY) {
      return new Response(JSON.stringify({ error: "TheGamesDB API key is not configured on the Worker." }), {
        status: 500, headers: { ...headers, "Content-Type": "application/json" }
      });
    }

    const incoming = new URL(request.url);
    if (!ALLOWED_PATHS.has(incoming.pathname)) {
      return new Response("Endpoint not allowed", { status: 404, headers });
    }

    const upstream = new URL("https://api.thegamesdb.net" + incoming.pathname);
    for (const [key, value] of incoming.searchParams) {
      if (key !== "apikey") upstream.searchParams.set(key, value);
    }
    upstream.searchParams.set("apikey", env.THEGAMESDB_API_KEY);

    try {
      const result = await fetch(upstream.toString(), {
        headers: { "Accept": "application/json" }
      });
      const responseHeaders = new Headers(headers);
      responseHeaders.set("Content-Type", result.headers.get("Content-Type") || "application/json");
      responseHeaders.set("Cache-Control", "public, max-age=300");
      return new Response(result.body, { status: result.status, headers: responseHeaders });
    } catch {
      return new Response(JSON.stringify({ error: "Could not contact TheGamesDB." }), {
        status: 502, headers: { ...headers, "Content-Type": "application/json" }
      });
    }
  }
};
