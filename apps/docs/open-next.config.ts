import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import staticAssetsIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache";

import { zoneProxy } from "./lib/zone-proxy";

const config = defineCloudflareConfig({
  incrementalCache: staticAssetsIncrementalCache,
});

// The /pro zone answers sign-in and checkout with redirects; the browser must receive them, not the Worker.
// The adapter's validation only accepts its own "fetch" proxy, so it is turned off here and
// test/open-next-config.test.ts checks the rest of the shape it would have checked.
config.default.override = {
  ...config.default.override,
  proxyExternalRequest: () => zoneProxy,
};
if (config.middleware?.external) {
  config.middleware.override = {
    ...config.middleware.override,
    proxyExternalRequest: () => zoneProxy,
  };
}
config.cloudflare = {
  ...config.cloudflare,
  dangerousDisableConfigValidation: true,
};

export default config;
