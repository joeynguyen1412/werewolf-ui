import type { InternalResult } from "@opennextjs/aws/types/open-next.js"
import type { ProxyExternalRequest } from "@opennextjs/aws/types/overrides.js";

const DROPPED_REQUEST_HEADERS = new Set([
  "cf-connecting-ip",
  "x-forwarded-host",
]);

function requestHeaders(headers: Record<string, string>): Headers {
  const sent = new Headers();
  for (const [name, value] of Object.entries(headers)) {
    if (!DROPPED_REQUEST_HEADERS.has(name.toLowerCase())) sent.set(name, value);
  }
  if (headers.host) sent.set("x-forwarded-host", headers.host);
  return sent;
}

function responseHeaders(headers: Headers): Record<string, string | string[]> {
  const result: Record<string, string | string[]> = {};
  headers.forEach((value, name) => {
    if (name !== "set-cookie") result[name] = value;
  });
  const cookies = headers.getSetCookie();
  if (cookies.length) result["set-cookie"] = cookies;
  return result;
}

export const zoneProxy: ProxyExternalRequest = {
  name: "zone-proxy",
  proxy: async ({ url, method, headers, body }) => {
    const response = await fetch(url, {
      method,
      headers: requestHeaders(headers),
      body: method === "GET" || method === "HEAD" || !body ? undefined : new Uint8Array(body),
      redirect: "manual",
    });
    return {
      type: "core",
      statusCode: response.status,
      headers: responseHeaders(response.headers),
      body: (response.body ??
        new ReadableStream({
          start: (controller) => controller.close(),
        })) as unknown as InternalResult["body"],
      isBase64Encoded: true,
    };
  },
};
