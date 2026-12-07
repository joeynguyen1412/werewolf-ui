import { describe, expect, it } from "vitest";

import config from "../open-next.config";
import { zoneProxy } from "@/lib/zone-proxy";

function externalMiddleware() {
  const middleware = config.middleware;
  if (!middleware?.external) throw new Error("the middleware must be external");
  return middleware;
}

describe("open-next config", () => {
  it("keeps the shape the Cloudflare adapter requires for the server function", () => {
    const override = config.default.override!;
    expect(override.wrapper).toBe("cloudflare-node");
    expect(override.converter).toBe("edge");
    expect(typeof override.incrementalCache).toBe("function");
    expect(["dummy", "function"]).toContain(
      typeof override.tagCache === "function" ? "function" : override.tagCache,
    );
    expect(["dummy", "direct", "function"]).toContain(
      typeof override.queue === "function" ? "function" : override.queue,
    );
    expect(config.edgeExternals).toContain("node:crypto");
  });

  it("keeps the external middleware on the Cloudflare edge wrapper", () => {
    expect(config.middleware?.external).toBe(true);
    const override = externalMiddleware().override!;
    expect(override.wrapper).toBe("cloudflare-edge");
    expect(override.converter).toBe("edge");
  });

  it("routes external rewrites through the zone proxy in both functions", async () => {
    const server = config.default.override!.proxyExternalRequest;
    const middleware = externalMiddleware().override!.proxyExternalRequest;
    expect(typeof server).toBe("function");
    expect(typeof middleware).toBe("function");
    expect(await (server as () => unknown)()).toBe(zoneProxy);
    expect(await (middleware as () => unknown)()).toBe(zoneProxy);
  });
});
