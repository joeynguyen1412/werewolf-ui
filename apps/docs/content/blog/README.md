# Blog posts

Each post is one Markdown file per language in this folder: `<slug>.vi.md` and `<slug>.en.md`. The slug is the URL:
`axis-benchmark.vi.md` is `/vi/blog/axis-benchmark`, and `axis-benchmark.en.md` is `/blog/axis-benchmark`. Use lower
case words joined by hyphens.

A post written in one language only shows that text on both language pages, with a note that it is not translated
yet. Add the other file when the translation is ready.

## Front matter

```md
---
title: "Post title"
description: "One sentence. It is the lead under the title, the list text, the search and share description."
date: 2026-12-14
updated: 2026-12-20
author: Joey Nguyen
tags: AXIS, benchmark, Agent Experience
cover: /blog/axis-benchmark/cover.webp
image: /blog/axis-benchmark/og.png
draft: true
---
```

- `title`, `description`, `date` (YYYY-MM-DD) and `author` are required. A post with one missing fails the build.
- `updated` is optional: the day of the last real change.
- `tags` is a comma list. They show as badges, and in the feed and page metadata.
- `image` is optional: a 1200 by 630 share image under `apps/docs/public/`. Without it the site's own image is used.
  The page adds a version taken from the file's content (`og.png?v=95470c13`), so a new picture under the same name also
  replaces the old one in link previews.
- `cover` is optional: the picture at the top of the post and on its cards in the blog list and on the homepage. Same
  shape as the share image (40:21, for example 1600 by 840), under `apps/docs/public/blog/<slug>/`. It is decorative,
  so it has no alt text. Covers are monochrome halftone art in the site's style. Next to it, put a tiny blurred copy
  with `.blur` before the extension (`cover.webp` and `cover.blur.webp`, about 20 by 11 pixels): the page inlines it,
  so the card shows the picture's tones before the cover loads. A `cover` or `image` path that is not a file fails the
  build.
- `draft: true` keeps the post out of every build, the list, the homepage, the sitemap, the RSS feed and the Markdown routes.
  `npm run dev` still shows it, marked Draft, so it can be read at `http://localhost:3100/vi/blog/<slug>`. Set
  `draft: false` (or remove the line) to publish.

## Body

- `##` starts a section and `###` a subsection. Both get an anchor and a line in On this page. Text before the first
  `##` is the opening.
- Paragraphs, `-` and `1.` lists, fenced code with a language, tables, `> ` quotes, `` `code` ``, `**bold**` and
  `[links](/docs/agents)`. A site link is written without `/vi`: the page adds the language.
- A picture on its own line: `![What it shows](/blog/axis-benchmark/chart.png "16:9")`. Put the file in
  `apps/docs/public/blog/<slug>/`. The quoted ratio (`16:9`, `4:3`, `3:2`, `1:1`, `21:9` or a CSS ratio like
  `1200 / 800`) reserves the space before it loads and defaults to `16:9`; the picture is cropped to it.
- A live sample from the site, in a fence of its own: ` ```demo home-compare ` (the homepage comparison). The text
  inside the fence is what the Markdown version and the reading time use instead. An unknown id fails the build; the
  ids are `MARKDOWN_DEMOS` in `lib/docs/types.ts`.
- `<!-- comments -->` are notes for the writer and never show.
- No em dash, like the rest of the site.

## Check before publishing

```bash
npm run dev            # read it at /vi/blog/<slug> and /blog/<slug>
npm run verify         # from the repository root
```
