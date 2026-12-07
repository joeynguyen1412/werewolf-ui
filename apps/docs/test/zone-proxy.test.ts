import { afterEach, describe, expect, it, vi } from "vitest";

import { PROXY_SECRET_HEADER, requestHeaders, zoneProxy } from "@/lib/zone-proxy";

type ProxyEvent = Parameters<typeof zoneProxy.proxy>[0];

const event = (overrides: Partial<ProxyEvent> = {}): ProxyEvent => ({
  type: "core",
  method: "GET",
  rawPath: "/pro/checkout",
  url: "https://zone.example/pro/checkout?plan=solo",
  headers: {
    host: "www.werewolf-ui.dev",
    "cf-connecting-ip": "203.0.113.9",
    "x-forwarded-host": "spoofed.example",
  },
  query: {},
  cookies: {},
  remoteAddress: "203.0.113.9",
  ...overrides,
});

const readText = (body: unknown) => new Response(body as BodyInit).text();

afterEach(() => vi.unstubAllGlobals());

describe("zone proxy", () => {
  it("hands a redirect from the zone back to the browser instead of following it", async () => {
    const fetchMock = vi.fn(
      async () =>
        new Response(null, {
          status: 307,
          headers: { location: "https://polar.example/checkout/c_1" },
        }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const result = await zoneProxy.proxy(event());

    expect(result.statusCode).toBe(307);
    expect(result.headers.location).toBe("https://polar.example/checkout/c_1");
    expect(fetchMock).toHaveBeenCalledWith(
      "https://zone.example/pro/checkout?plan=solo",
      expect.objectContaining({ redirect: "manual" }),
    );
  });

  it("sends the visitor's host as x-forwarded-host and drops the client's own and the connecting ip", async () => {
    const fetchMock = vi.fn(
      async (_url: string, _init: RequestInit) => new Response("ok"),
    );
    vi.stubGlobal("fetch", fetchMock);

    await zoneProxy.proxy(event());

    const sent = new Headers(fetchMock.mock.calls[0][1].headers);
    expect(sent.get("x-forwarded-host")).toBe("www.werewolf-ui.dev");
    expect(sent.has("cf-connecting-ip")).toBe(false);
  });

  it("passes the visitor's address to the zone only with the shared secret", () => {
    const incoming = {
      host: "www.werewolf-ui.dev",
      "cf-connecting-ip": "203.0.113.9",
      "x-forwarded-for": "198.51.100.1",
      "x-real-ip": "198.51.100.2",
      [PROXY_SECRET_HEADER]: "client-guess",
    };

    const withSecret = requestHeaders(incoming, "zone-secret");
    expect(withSecret.get("x-forwarded-for")).toBe("203.0.113.9");
    expect(withSecret.get(PROXY_SECRET_HEADER)).toBe("zone-secret");
    expect(withSecret.has("x-real-ip")).toBe(false);

    const withoutSecret = requestHeaders(incoming, undefined);
    expect(withoutSecret.has("x-forwarded-for")).toBe(false);
    expect(withoutSecret.has(PROXY_SECRET_HEADER)).toBe(false);
    expect(withoutSecret.has("cf-connecting-ip")).toBe(false);
  });

  it("keeps every set-cookie header as its own value", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        const response = new Response(null, {
          status: 302,
          headers: { location: "/pro/account" },
        });
        response.headers.append("set-cookie", "a=1; Path=/; HttpOnly");
        response.headers.append(
          "set-cookie",
          "b=2; Path=/; Expires=Wed, 09 Dec 2026 10:00:00 GMT",
        );
        return response;
      }),
    );

    const result = await zoneProxy.proxy(event());

    expect(result.headers["set-cookie"]).toEqual([
      "a=1; Path=/; HttpOnly",
      "b=2; Path=/; Expires=Wed, 09 Dec 2026 10:00:00 GMT",
    ]);
  });

  it("forwards a POST body and returns the zone's answer", async () => {
    const fetchMock = vi.fn(
      async (_url: string, _init: RequestInit) =>
        new Response('{"success":true}', {
          status: 200,
          headers: { "content-type": "application/json" },
        }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const result = await zoneProxy.proxy(
      event({
        method: "POST",
        body: Buffer.from('{"email":"a@example.invalid"}'),
      }),
    );

    expect(fetchMock.mock.calls[0][1].method).toBe("POST");
    expect(
      Buffer.from(fetchMock.mock.calls[0][1].body as Uint8Array).toString(),
    ).toBe('{"email":"a@example.invalid"}');
    expect(result.statusCode).toBe(200);
    expect(await readText(result.body)).toBe('{"success":true}');
  });
});
