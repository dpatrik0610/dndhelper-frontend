const apiBase = import.meta.env.VITE_API_BASE;

export default {
  async fetch(request: Request) {
    const url = new URL(request.url);
    const operation = /^\/api\/auth\/session\/(login|register|refresh|logout)$/.exec(url.pathname)?.[1];
    if (!operation) return new Response(null, { status: 404 });
    if (request.method !== "POST") return new Response(null, { status: 405, headers: { Allow: "POST" } });

    const origin = request.headers.get("Origin");
    if ((origin && origin !== url.origin) || request.headers.get("X-Refresh-Session") !== "1") {
      return new Response(null, { status: 403 });
    }

    const headers = new Headers();
    for (const name of ["Content-Type", "X-Refresh-Session", "X-Session-Id"]) {
      const value = request.headers.get(name);
      if (value) headers.set(name, value);
    }
    const refreshCookie = request.headers.get("Cookie")?.split(";")
      .map((cookie) => cookie.trim())
      .find((cookie) => cookie.startsWith("reforged-refresh="));
    if (refreshCookie) headers.set("Cookie", refreshCookie);

    const response = await fetch(`${apiBase.replace(/\/$/, "")}/auth/${operation}`, {
      method: "POST",
      headers,
      body: request.body,
      redirect: "manual",
    });
    const resultHeaders = new Headers({ "Cache-Control": "no-store" });
    for (const name of ["Content-Type", "Retry-After", "Set-Cookie"]) {
      const value = response.headers.get(name);
      if (value) resultHeaders.set(name, value);
    }
    return new Response(response.body, { status: response.status, headers: resultHeaders });
  },
};
