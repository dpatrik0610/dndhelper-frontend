// Self-check: npx esbuild src/store/auth/authSession.check.ts --bundle --platform=node --tsconfig=tsconfig.app.json | node
import assert from "node:assert/strict";

async function check() {
  const saved = new Map<string, string>();
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: (key: string) => saved.get(key) ?? null,
      setItem: (key: string, value: string) => {
        saved.set(key, value);
      },
      removeItem: (key: string) => {
        saved.delete(key);
      },
    },
  });

  const { getAccessToken, revokeSession } = await import("@store/auth/authSession");
  const { useAuthStore } = await import("@store/auth/authStore");
  const { processToken } = await import("@utils/processToken");
  const jwt = (seconds: number, sid?: string) => {
    const claims = { nameid: "user", unique_name: "player", exp: Math.floor(Date.now() / 1000) + seconds, sid };
    return `e30.${Buffer.from(JSON.stringify(claims)).toString("base64url")}.test`;
  };

  const expired = jwt(-100, "session");
  const renewed = jwt(900, "session");
  processToken(expired);

  let requests = 0;
  globalThis.fetch = async (url, init) => {
    requests++;
    assert.equal(url, "/api/auth/session/refresh");
    assert.equal(new Headers(init?.headers).get("X-Session-Id"), "session");
    return Response.json({ token: renewed });
  };
  assert.deepEqual(await Promise.all([getAccessToken(), getAccessToken()]), [renewed, renewed]);
  assert.equal(getAccessToken(), renewed);
  assert.equal(requests, 1);
  assert.equal(useAuthStore.getState().token, renewed);

  processToken(expired);
  globalThis.fetch = async () => new Response(null, { status: 503 });
  await assert.rejects(Promise.resolve(getAccessToken()), /Could not renew/);
  assert.equal(useAuthStore.getState().token, expired);

  let complete: (response: Response) => void = () => assert.fail("Refresh did not start");
  globalThis.fetch = (url) =>
    url === "/api/auth/session/logout"
      ? Promise.resolve(new Response(null, { status: 204 }))
      : new Promise((resolve) => {
          complete = resolve;
        });
  const pending = getAccessToken();
  useAuthStore.getState().logout();
  const logout = revokeSession(expired);
  complete(Response.json({ token: renewed }));
  assert.equal(await pending, null);
  await logout;
  assert.equal(useAuthStore.getState().token, null);

  processToken(expired);
  globalThis.fetch = async () => new Response(null, { status: 401 });
  assert.equal(await getAccessToken(), null);
  assert.equal(useAuthStore.getState().token, null);
  processToken(jwt(-100));
  assert.equal(getAccessToken(), null);
  console.log("auth session checks passed");
}

void check().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
