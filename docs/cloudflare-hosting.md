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
2. **Worker size.** `npx wrangler deploy --dry-run` in `apps/docs` printed 3294 KiB gzipped on 2026-12-06. The free plan allows 3 MiB, the paid plan 10 MiB, so the Workers Paid plan is required.
3. **Create the project.** Workers & Pages, Create, import the GitHub repository. Root directory `/`. Build command `npm ci && npm run build:cli`. Deploy command `npm run deploy -w @werewolf-ui/docs`. Non-production branches: `npm run upload -w @werewolf-ui/docs`.
4. **Build variables and secrets.** `CLOUDFLARE_API_TOKEN` is not needed inside Workers Builds. Set `NEXT_PUBLIC_POSTHOG_KEY`, `NEXT_PUBLIC_POSTHOG_HOST` (if used), `WEREWOLF_PRO_ORIGIN`, `WEREWOLF_RELATED_REGISTRIES` (if used) and `PRO_DEPLOY_HOOK_URL` as build variables, and copy the values from the Vercel project. `NEXT_PUBLIC_*` values are inlined at build time, so they must exist at build.
5. **First deploy** to the `workers.dev` address. Repeat the checks of step 1 against it.
6. **Custom domain.** Add `www.werewolf-ui.dev` as a custom domain of the Worker. Then add this to `apps/docs/wrangler.jsonc` in the same PR, so a later deploy does not drop it:

   ```jsonc
   "routes": [{ "pattern": "www.werewolf-ui.dev", "custom_domain": true }]
   ```

7. **Apex redirect.** `werewolf-ui.dev` must answer 308 to `https://www.werewolf-ui.dev` with the path and query kept (the CLI refuses redirects, so it must use `www` directly). Use a Redirect Rule or a Bulk Redirect on the zone.
8. **Zone settings.** HSTS is sent by the app. Turn on Always Use HTTPS. Leave IP Geolocation on: `proxy.ts` reads `cf-ipcountry`. Do not enable Rocket Loader or Auto Minify (they rewrite scripts and break the Content Security Policy).
9. **Pro app.** In werewolf-pro, add the same adapter and a Worker with `basePath /pro`, deploy it, and set `WEREWOLF_PRO_ORIGIN` here to its address. Create a Workers Builds deploy hook for its production branch and store its URL as `PRO_DEPLOY_HOOK_URL` in the docs project (step 4). Move its secrets (database, Polar, Resend, session) from Vercel and keep the Polar webhook URL on `www.werewolf-ui.dev`.
10. **Verify the money path** on the new host before the old one is switched off: sign-in code mail, checkout redirect, Polar webhook delivery, `npx werewolf-ui login`.
11. **Retire Vercel.** After a week with no traffic, remove the Vercel projects and the repository secret `PRO_DEPLOY_HOOK_URL` there if it is still set. The old `werewolf-ui.vercel.app` address stops working then; the changelog and release notes that mention it are history and stay.

## Known risks

- `proxy.ts` is a Next.js 16 Node proxy. The adapter supports it as experimental since 1.20.3.
- PostHog traffic goes through the `/ingest` rewrite to `eu.i.posthog.com`; check the browser network tab after cutover.
- Images use the Cloudflare Images binding. The Images free allowance applies; check the plan before launch.
