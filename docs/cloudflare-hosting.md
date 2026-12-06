# Cloudflare hosting

The docs site (`apps/docs`, which also serves the registry at `/r/{name}.json`) runs on Cloudflare Workers through `@opennextjs/cloudflare`. The Pro app is a separate Next.js app in the private werewolf-pro repository; the docs site forwards `/pro` to it with `WEREWOLF_PRO_ORIGIN`. Decision: [docs/DECISIONS.md](DECISIONS.md), 2026-12-06.

## Files

| Path | Purpose |
| --- | --- |
| `apps/docs/wrangler.jsonc` | Worker name `werewolf-ui-docs`, static assets, self-reference service, Images binding |
| `apps/docs/open-next.config.ts` | Static-assets incremental cache (every page is prerendered) |
| `apps/docs/public/_headers` | Immutable cache for `/_next/static/*` |
| `apps/docs/scripts/deploy.mjs` | Build, deploy, then POST to `PRO_DEPLOY_HOOK_URL` when it is set |

## Commands

Run from the repository root. Wrangler needs `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` for anything that talks to Cloudflare.

```bash
npm run preview -w @werewolf-ui/docs   # build and serve in the Workers runtime on localhost
npm run upload -w @werewolf-ui/docs    # build and upload a version without promoting it
npm run deploy -w @werewolf-ui/docs    # build, deploy, trigger the Pro rebuild
```

## Cutover checklist (Cloudflare dashboard, in order)

1. **Check locally.** `npm run preview -w @werewolf-ui/docs`, then `npx werewolf-ui check http://localhost:8787` or `npm run check:render -w @werewolf-ui/docs`. Confirm `/`, `/vi`, `/docs/installation`, `/components/button`, `/r/button.json`, `/llms.txt`, `/.well-known/werewolf-registry.json`, `/ingest` and `/pro` answer, and that `/` sends a Vietnamese reader to `/vi`.
2. **Worker size.** `npx wrangler deploy --dry-run` in `apps/docs` printed 3294 KiB gzipped on 2026-12-06. The free plan allows 3 MiB and the paid plan 10 MiB. The upload to the owner's account succeeded at that size, so check the plan in the dashboard before relying on either number.
3. **Connect the repository to the Worker.** Workers Builds needs the Worker name in the dashboard to equal `name` in `wrangler.jsonc` (`werewolf-ui-docs`). Do not create a project from the repository: it is named after the repository (`werewolf-ui`) and the build fails on the name mismatch. Open the existing Worker, Settings, Builds, Connect. Production branch `main`, root directory `/`, build command `npm ci && npm run build:cli`, deploy command `npm run deploy -w @werewolf-ui/docs`, non-production branch deploy command `npm run upload -w @werewolf-ui/docs`. The Previews Base tab is a separate configuration. Its default deploy command, `npx wrangler preview`, fails with a missing `previews` block, and nothing builds the app before it, so give that tab the same build command and the `upload` deploy command, or turn off builds for other branches. Build watch paths: the merge of #545 changed only `docs/cloudflare-hosting.md` and started no build with the include path `*`, so set it to `**`.
4. **Variables.** `CLOUDFLARE_API_TOKEN` is not needed inside Workers Builds. Put these under Settings, Builds, Variables and secrets (build variables), with the values from the Vercel project (Settings, Environment Variables, Production): `NEXT_PUBLIC_POSTHOG_KEY`, `NEXT_PUBLIC_POSTHOG_HOST`, `WEREWOLF_PRO_ORIGIN`, `WEREWOLF_RELATED_REGISTRIES` and `PRO_DEPLOY_HOOK_URL` (a secret; skip it until the Pro project has a deploy hook). `NEXT_PUBLIC_*` values are inlined at build time, so a runtime variable does not replace them. Vercel hides the value of a variable marked Sensitive (a lock icon). `WEREWOLF_PRO_ORIGIN` is one: use the production domain of the Pro project (no `/pro`, no trailing slash) and confirm it by comparing `<origin>/pro/menu.json` with `https://www.werewolf-ui.dev/pro/menu.json`. `WEREWOLF_RELATED_REGISTRIES` is also read per request, so add it as a Worker secret too: `wrangler deploy` removes dashboard variables that are not in the config, and secrets stay.
5. **First deploy.** Workers Builds starts on a push to `main`, and a newly connected Worker has no build to retry. Merge a change, then run the checks of step 1 against the `workers.dev` address.
6. **DNS.** The zone is on Vercel DNS and the domain is registered at Name.com (checked 2026-12-06, DNSSEC off). A Worker custom domain needs the zone on Cloudflare, so move it first: add the site in Cloudflare (Free plan), compare the imported records with the Vercel zone, then change the nameservers at Name.com. These records must exist before the change: MX `10 mx1.improvmx.com` and `20 mx2.improvmx.com`, TXT `v=spf1 include:spf.improvmx.com ~all`, TXT `_dmarc`, TXT `resend._domainkey` (copy the full key from Vercel) and CNAME `send` to `send.forge.rmta.net`. Keep the records that point at Vercel as DNS only until the Worker domain is attached. The `_domainconnect` CNAME is Vercel's and can go. When Cloudflare shows the zone as Active, send a test mail to `support@werewolf-ui.dev` and request a Pro sign-in code.
7. **Custom domain.** Add `www.werewolf-ui.dev` as a custom domain of the Worker. Then add this to `apps/docs/wrangler.jsonc` in the same PR, so a later deploy does not drop it:

   ```jsonc
   "routes": [{ "pattern": "www.werewolf-ui.dev", "custom_domain": true }]
   ```

8. **Apex redirect.** `werewolf-ui.dev` must answer 308 to `https://www.werewolf-ui.dev` with the path and query kept (the CLI refuses redirects, so it must use `www` directly). Use a Redirect Rule or a Bulk Redirect on the zone.
9. **Zone settings.** HSTS is sent by the app. Turn on Always Use HTTPS. Leave IP Geolocation on: `proxy.ts` reads `cf-ipcountry`. Do not enable Rocket Loader or Auto Minify (they rewrite scripts and break the Content Security Policy).
10. **Pro app.** In werewolf-pro, add the same adapter and a Worker with `basePath /pro`, deploy it, and set `WEREWOLF_PRO_ORIGIN` here to its address. Create a Workers Builds deploy hook for its production branch and store its URL as `PRO_DEPLOY_HOOK_URL` in the docs project (step 4). Move its secrets (database, Polar, Resend, session) from Vercel and keep the Polar webhook URL on `www.werewolf-ui.dev`.
11. **Verify the money path** on the new host before the old one is switched off: sign-in code mail, checkout redirect, Polar webhook delivery, `npx werewolf-ui login`.
12. **Retire Vercel.** After a week with no traffic, remove the Vercel projects and the repository secret `PRO_DEPLOY_HOOK_URL` there if it is still set. The old `werewolf-ui.vercel.app` address stops working then; the changelog and release notes that mention it are history and stay.

## Known risks

- `proxy.ts` is a Next.js 16 Node proxy. The adapter supports it as experimental since 1.20.3.
- PostHog traffic goes through the `/ingest` rewrite to `eu.i.posthog.com`; check the browser network tab after cutover.
- Images use the Cloudflare Images binding. The Images free allowance applies; check the plan before launch.
