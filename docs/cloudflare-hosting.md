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
6. **DNS.** The domain was bought through Vercel, so Vercel is the registrar (Name.com runs behind it, which is why whois names Name.com) and the zone is on Vercel DNS (checked 2026-12-07, DNSSEC off). A Worker custom domain needs the zone on Cloudflare, so move it first: add the site in Cloudflare (Free plan), fix the imported records, then change the nameservers in Vercel under Domains, `werewolf-ui.dev`, Nameservers, Edit. No Name.com account is needed. Cloudflare gave the zone `amalia.ns.cloudflare.com` and `toby.ns.cloudflare.com`.

   Vercel shows its web records as ALIAS, a type Cloudflare does not have, so the import turns them into A records with the addresses Vercel answered at that moment. Those addresses rotate, so replace them with CNAMEs to the ALIAS targets. Keep every record DNS only until the Worker domain is attached. The zone on Cloudflare must hold exactly these records:

   | Name | Type | Value |
   | --- | --- | --- |
   | `@` | CNAME | `4a87fcb4a44dbffa.vercel-dns-017.com` (the apex ALIAS target in Vercel) |
   | `www` | CNAME | `cname.vercel-dns-017.com` (the `*` ALIAS target in Vercel) |
   | `@` | MX | `10 mx1.improvmx.com`, `20 mx2.improvmx.com` |
   | `@` | TXT | `v=spf1 include:spf.improvmx.com ~all` |
   | `_dmarc` | TXT | `v=DMARC1; p=none; rua=mailto:support@werewolf-ui.dev` |
   | `resend._domainkey` | TXT | the full key from Vercel |
   | `send` | CNAME | `send.forge.rmta.net` |
   | `rsend` | CNAME | `rsend-apne1.forge.rmta.net` |
   | `@` | CAA | `0 issue` for `letsencrypt.org`, `pki.goog` and `sectigo.com` |

   Delete the imported wildcard `*` A records (Vercel adds the wildcard on its own and no other subdomain is in use) and the `_domainconnect` CNAME (Vercel's). The import can miss records: it left out `rsend` on 2026-12-07. Before the nameserver change, query a Cloudflare nameserver directly and compare each record with `ns1.vercel-dns.com`, for example `dig +short TXT resend._domainkey.werewolf-ui.dev @amalia.ns.cloudflare.com`. Only the apex A answers and CAA may differ: Cloudflare adds CAA entries for its own certificate authorities. If something breaks after the change, Nameservers, Restore Original Nameservers in Vercel puts the zone back. When Cloudflare shows the zone as Active, send a test mail to `support@werewolf-ui.dev` and request a Pro sign-in code.
7. **Custom domain.** Before the switch, compare the `workers.dev` address with the live site on the routes of step 1, and check that `/.well-known/werewolf-registry.json` lists the same `related` registries (it was empty on 2026-12-07 until the `WEREWOLF_RELATED_REGISTRIES` secret of step 4 was added). Then delete the `www` CNAME to Vercel in the zone (Cloudflare refuses a custom domain on a name that already has a record; `www` is down until the next step finishes) and add the custom domain right away: Worker, Settings, Domains & Routes, Add, Custom domain, Subdomain `www`. An empty Subdomain field means the apex, which fails while the apex still points at Vercel. Done on 2026-12-07. `wrangler.jsonc` holds the route, so a later deploy does not drop it:

   ```jsonc
   "routes": [{ "pattern": "www.werewolf-ui.dev", "custom_domain": true }]
   ```

8. **Apex redirect.** `werewolf-ui.dev` must answer 308 to `https://www.werewolf-ui.dev` with the path and query kept (the CLI refuses redirects, so it must use `www` directly). Use a Redirect Rule or a Bulk Redirect on the zone.
9. **Zone settings.** HSTS is sent by the app. Turn on Always Use HTTPS. Leave IP Geolocation on: `proxy.ts` reads `cf-ipcountry`. Do not enable Rocket Loader or Auto Minify (they rewrite scripts and break the Content Security Policy).
10. **Pro app.** In werewolf-pro, add the same adapter and a Worker with `basePath /pro`, deploy it, and set `WEREWOLF_PRO_ORIGIN` here to its address. Create a Workers Builds deploy hook for its production branch and store its URL as `PRO_DEPLOY_HOOK_URL` in the docs project (step 4). Move its secrets (database, Polar, Resend, session) from Vercel and keep the Polar webhook URL on `www.werewolf-ui.dev`. Generate one secret (`openssl rand -base64 32`) and store it as the runtime secret `WEREWOLF_PRO_PROXY_SECRET` in both Workers (`npx wrangler secret put WEREWOLF_PRO_PROXY_SECRET --name werewolf-ui-docs`, then `--name werewolf-pro`). With it, `lib/zone-proxy.ts` sends the visitor's address (`cf-connecting-ip`) to the zone as `x-forwarded-for` together with the secret, and the zone trusts that header only when the secret matches. Without it the zone sees only the docs Worker's address, and its sign-in rate limits share one bucket for every visitor.
11. **Verify the money path** on the new host before the old one is switched off: sign-in code mail, checkout redirect, Polar webhook delivery, `npx werewolf-ui login`.
12. **Retire Vercel.** After a week with no traffic, remove the Vercel projects and the repository secret `PRO_DEPLOY_HOOK_URL` there if it is still set. The old `werewolf-ui.vercel.app` address stops working then; the changelog and release notes that mention it are history and stay. Keep the Vercel team and its billing: the domain is registered through it and renews there. Moving the registration to Cloudflare Registrar is possible once the transfer lock after purchase ends.

## Known risks

- `proxy.ts` is a Next.js 16 Node proxy. The adapter supports it as experimental since 1.20.3.
- PostHog traffic goes through the `/ingest` rewrite to `eu.i.posthog.com`; check the browser network tab after cutover.
- Images use the Cloudflare Images binding. The Images free allowance applies; check the plan before launch.
