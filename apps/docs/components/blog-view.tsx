import Link from "next/link"
import { IconArrowLeft, IconNews, IconRss } from "@tabler/icons-react"

import { Badge } from "@/registry/werewolf/ui/badge"
import { EmptyState } from "@/registry/werewolf/ui/empty-state"
import { Image } from "@/registry/werewolf/ui/image"
import { cn } from "@/registry/werewolf/lib/utils"
import { CopyPageButton } from "@/components/copy-page-button"
import { BlockView, Inline, SectionView, type Ctx } from "@/components/doc-view"
import { HomeCompare } from "@/components/home/home-compare"
import { LinkPending } from "@/components/nav-pending"
import { OnThisPage } from "@/components/on-this-page"
import { BLOG_PATH, blogPostPath, formatPostDate, translationNote, type BlogPost } from "@/lib/blog"
import { getDictionary } from "@/lib/dictionaries"
import type { DemoId } from "@/lib/docs/types"
import { localePath, type Lang } from "@/lib/i18n"

// The blog uses the docs reading column (720px) and the docs block renderer, so a post reads like the rest of the
// site: same type roles, code blocks, tables and anchors. Only the list rows are new.

const columnClassName =
  "mx-auto flex w-full min-w-0 max-w-[720px] flex-col pl-[calc(var(--spacing-md)+var(--spacing-safe-left))] pr-[calc(var(--spacing-md)+var(--spacing-safe-right))] md:pl-[calc(var(--spacing-xl)+var(--spacing-safe-left))] md:pr-[calc(var(--spacing-xl)+var(--spacing-safe-right))]"

const quietLinkClassName =
  "relative inline-flex min-h-(--size-target-min) items-center gap-xs rounded-inner text-sm text-text-secondary outline-hidden transition-control duration-fast ease-standard hover:text-text-primary focus-visible:focus-ring"

const NO_TOKENS: ReadonlySet<string> = new Set()

/** Covers keep the share image's shape (1200 by 630), so one picture serves the page, the cards and link previews. */
const COVER_RATIO = "40 / 21"

/**
 * The post's cover. Decorative: the title next to it already says what the post is. The page shows it at once; list
 * cards load it as they come near the screen.
 */
function Cover({
  post,
  eager,
  ratio = COVER_RATIO,
  className,
}: {
  post: BlogPost
  eager?: boolean
  ratio?: string
  className?: string
}) {
  if (!post.cover) return null
  return (
    <Image
      src={post.cover}
      placeholderSrc={post.coverPlaceholder}
      alt=""
      ratio={ratio}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      className={cn("w-full border border-border", className)}
    />
  )
}

/** The live samples a post can place with a ```demo <id> fence, in the language the post is written in. */
function postDemo(id: DemoId, lang: Lang) {
  return id === "home-compare" ? <HomeCompare lang={lang} /> : null
}

function Tags({ tags }: { tags: readonly string[] }) {
  if (!tags.length) return null
  return (
    <ul className="flex flex-wrap gap-xs">
      {tags.map((tag) => (
        <li key={tag}>
          <Badge variant="outline">{tag}</Badge>
        </li>
      ))}
    </ul>
  )
}

/** Date and reading time. The post page adds the author; a card leaves it out, since every post here has the same one. */
function Meta({ post, lang, author }: { post: BlogPost; lang: Lang; author?: boolean }) {
  const dict = getDictionary(lang).blog
  return (
    <p className="flex flex-wrap items-center gap-x-sm gap-y-2xs font-mono text-xs text-text-tertiary">
      <time dateTime={post.date}>{formatPostDate(post.date, lang)}</time>
      {author ? (
        <>
          <span aria-hidden>·</span>
          <span>{post.author}</span>
        </>
      ) : null}
      <span aria-hidden>·</span>
      <span>{dict.readingTime.replace("{minutes}", String(post.readingMinutes))}</span>
    </p>
  )
}

/** The card pads its cover by spacing-sm, so the cover's corners are the card's less that gap: concentric in every preset. */
const COVER_RADIUS = "rounded-[max(calc(var(--radius-container)_-_var(--spacing-sm)_-_var(--border-width)),0px)]"

/**
 * One post in a list: the blog page's rows and the homepage's latest posts. The cover is 4:3 in every card and sits
 * beside the text. The title and description stop at three lines, so the text never outgrows the cover and the cover
 * reaches all three edges it sits by. A card under 35rem (phones) stacks them.
 */
export function BlogPostRow({ post, lang, className }: { post: BlogPost; lang: Lang; className?: string }) {
  const dict = getDictionary(lang).blog
  const href = localePath(lang, blogPostPath(post.slug))
  return (
    <Link
      href={href}
      data-slot="blog-post-row"
      className={cn(
        "@container relative block rounded-container border border-border bg-background-surface p-sm outline-hidden transition-control duration-fast ease-standard hover:overlay-hover focus-visible:focus-ring",
        className,
      )}
    >
      <div className="flex flex-col gap-sm @min-[35rem]:flex-row">
        <Cover
          post={post}
          ratio="4:3"
          className={cn("@min-[35rem]:w-[max(45%,17.75rem)] @min-[35rem]:shrink-0 @min-[35rem]:self-start", COVER_RADIUS)}
        />
        <div className="flex min-w-0 flex-1 flex-col justify-center gap-sm p-sm">
          <span className="flex flex-wrap items-center gap-sm">
            <Meta post={post} lang={lang} />
            {post.draft ? <Badge variant="warning">{dict.draft}</Badge> : null}
          </span>
          <span className="line-clamp-3 text-heading-3 text-balance text-text-primary">{post.title}</span>
          <span className="line-clamp-3 text-body text-text-secondary">{post.description}</span>
          <Tags tags={post.tags} />
        </div>
      </div>
      <LinkPending href={href} />
    </Link>
  )
}

export function BlogIndex({ posts, lang }: { posts: readonly BlogPost[]; lang: Lang }) {
  const dict = getDictionary(lang).blog
  const feed = localePath(lang, `${BLOG_PATH}/rss.xml`)
  return (
    <main className={cn(columnClassName, "gap-3xl pt-3xl pb-5xl md:pt-5xl")}>
      <header className="flex flex-col items-start gap-lg">
        <h1 className="font-display text-display-1 text-balance">{dict.title}</h1>
        <p className="max-w-[640px] text-body text-text-secondary">{dict.description}</p>
        <a href={feed} className={quietLinkClassName}>
          <IconRss size={16} aria-hidden className="text-icon-secondary" />
          {dict.rss}
        </a>
      </header>
      {posts.length ? (
        <section aria-labelledby="blog-posts" className="flex flex-col gap-md">
          <h2 id="blog-posts" className="sr-only">
            {dict.posts}
          </h2>
          <ul className="flex flex-col gap-md">
            {posts.map((post) => (
              <li key={post.slug}>
                <BlogPostRow post={post} lang={lang} />
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <EmptyState
          className="rounded-container border border-border"
          icon={<IconNews size={20} />}
          title={dict.emptyTitle}
          description={dict.emptyText}
        />
      )}
    </main>
  )
}

export function BlogPostView({ post, lang }: { post: BlogPost; lang: Lang }) {
  const dict = getDictionary(lang)
  const ctx: Ctx = { lang, tokenNames: NO_TOKENS, renderDemo: (id) => postDemo(id, post.lang) }
  const note = translationNote(post, lang)
  const outline = post.sections.map((s) => ({
    id: s.id,
    title: s.title,
    children: s.sections?.map((c) => ({ id: c.id, title: c.title })),
  }))
  return (
    <div className="mx-auto w-full xl:grid xl:grid-cols-[minmax(0,1fr)_calc(14rem+var(--spacing-lg))] xl:items-start">
      <article lang={post.lang} className={cn(columnClassName, "pb-5xl")}>
        <header className="flex flex-col items-start gap-lg pt-3xl pb-3xl md:pt-5xl md:pb-4xl">
          <Link href={localePath(lang, BLOG_PATH)} className={quietLinkClassName}>
            <IconArrowLeft size={16} aria-hidden className="text-icon-secondary rtl:rotate-180" />
            {dict.blog.back}
            <LinkPending href={localePath(lang, BLOG_PATH)} />
          </Link>
          <div className="flex flex-wrap items-center gap-sm">
            <Meta post={post} lang={lang} author />
            {post.draft ? <Badge variant="warning">{dict.blog.draft}</Badge> : null}
          </div>
          <h1 className="font-display text-display-2 text-balance">{post.title}</h1>
          <p className="text-lg text-text-secondary">{post.description}</p>
          <Tags tags={post.tags} />
          <CopyPageButton label={dict.nav.copyPage} copiedLabel={dict.nav.copied} size="md" />
          <Cover post={post} eager className="mt-md" />
        </header>
        <main className="flex min-w-0 flex-col gap-4xl">
          {note || post.draft ? (
            <div className="flex flex-col gap-sm rounded-container border border-border bg-background-surface p-lg text-sm text-text-secondary">
              {note ? <p lang={lang}>{note}</p> : null}
              {post.draft ? (
                <p lang={lang}>
                  <Inline text={dict.blog.draftNote} lang={lang} tokenNames={NO_TOKENS} />
                </p>
              ) : null}
            </div>
          ) : null}
          {post.lead.length ? (
            <div className="flex flex-col gap-md">
              {post.lead.map((block, i) => (
                <BlockView key={i} block={block} ctx={ctx} />
              ))}
            </div>
          ) : null}
          {post.sections.map((section) => (
            <SectionView key={section.id} section={section} level={2} ctx={ctx} />
          ))}
        </main>
      </article>
      <OnThisPage sections={outline} label={dict.nav.onThisPage} className="ml-0 pe-md pt-3xl md:pt-5xl" />
    </div>
  )
}
