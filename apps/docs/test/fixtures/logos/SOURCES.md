# Logo source files

Each file is the brand's SVG exactly as downloaded on 2026-10-27 (cline.svg on 2026-10-29), unedited. `registry/werewolf/lib/logo-data.ts` inlines
the inside of each one (only the XML declaration, editor metadata and whitespace between tags are dropped), and
`logo-sources.test.tsx` checks every shape there against these files.

| File | Source | License |
| --- | --- | --- |
| gemini.svg | https://www.gstatic.com/images/branding/productlogos/gemini/v4/192px.svg (Google product icon) | Google trademark, no open license; use per https://about.google/brand-resource-center/guidance/ |
| google.svg | https://www.gstatic.com/images/branding/productlogos/googleg/v6/192px.svg (Google product icon) | Google trademark, no open license; use per https://about.google/brand-resource-center/guidance/ |
| google-drive.svg | https://www.gstatic.com/images/branding/productlogos/drive_2020q4/v10/192px.svg (Google product icon) | Google trademark, no open license; use per https://about.google/brand-resource-center/guidance/ |
| google-cloud.svg | https://www.gstatic.com/images/branding/productlogos/google_cloud/v8/192px.svg (Google product icon) | Google trademark, no open license; use per https://about.google/brand-resource-center/guidance/ |
| google-meet.svg | https://www.gstatic.com/images/branding/productlogos/meet_2020q4/v8/192px.svg (Google product icon) | Google trademark, no open license; use per https://about.google/brand-resource-center/guidance/ |
| chrome.svg | https://www.gstatic.com/images/branding/productlogos/chrome/v7/192px.svg (Google product icon) | Google trademark, no open license; use per https://about.google/brand-resource-center/guidance/ |
| instagram.svg | https://upload.wikimedia.org/wikipedia/commons/9/95/Instagram_logo_2022.svg, page https://commons.wikimedia.org/wiki/File:Instagram_logo_2022.svg (author: Instagram, source: instagram.com) | As tagged on Commons: PD-Shape, PD-textlogo, Trademarked (Instagram, Meta) |
| zalo.svg | https://page.widget.zalo.me/static/images/2.0/Logo.svg (Zalo's own widget CDN; the app icon, no wordmark) | Zalo (VNG) trademark; no license published with the file |
| cline.svg | https://raw.githubusercontent.com/cline/cline/0905884ab51cc10207902a07d992157568a0ed95/assets/branding/cline-app-icon.svg (Cline's own repository, `assets/branding/cline-app-icon.svg` at commit `0905884`, last changed 2026-09-17; the app icon, no wordmark) | Repository license Apache-2.0; the Cline name and mark are Cline's trademarks |

Instagram: the official file is in Meta's brand pack (https://www.meta.com/brand/resources/instagram/instagram-brand/,
IG_brand_asset_pack_2023.zip). Its gradient glyph SVG (`Instagram_Glyph_Gradient.svg`) is one embedded raster image
clipped by a path, so it breaks the no-raster rule; the Commons vector above is used instead.

Cline: Simple Icons 16.36.0 has a Cline outline, but it is not the mark in Cline's current branding folder
(`assets/branding/logos/`), so the full-color mark is Cline's own app icon. The one-color files there
(`cline-icon-dark.svg`, `cline-icon-white.svg`) are a single fill each, so the app icon (white mark on its own dark
tile) is used; `colored={false}` still draws the Simple Icons outline.
