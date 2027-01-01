import type * as React from "react"
import Link from "next/link"

import { cn } from "@/registry/werewolf/lib/utils"
import { Button } from "@/registry/werewolf/ui/button"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/registry/werewolf/ui/accordion"
import { BlogPostRow } from "@/components/blog-view"
import { Inline } from "@/components/doc-view"
import { BLOG_PATH, type BlogPost } from "@/lib/blog"
import { getDictionary } from "@/lib/dictionaries"
import { homeCopy } from "@/lib/docs/home"
import { localePath, type Lang } from "@/lib/i18n"
import { SPECS } from "@/lib/specs"
import { WEB_SCENARIOS } from "@/lib/interaction-scenarios"
import { nativeInstallCommand } from "@/lib/native-page"
import { HomeScene } from "./home/home-scene"
import { AgentBridgeDemo } from "./home/agent-bridge-demo"
import { AgentLoop } from "./home/agent-loop"
import { Bridge } from "./home/bridge"
import { ComponentWall } from "./home/component-wall"
import { CopyPrompt } from "./home/copy-prompt"
import { Platforms } from "./home/platforms"
import { SeedPlayground } from "./home/seed-playground"
import { Proof } from "./home/proof"
import { ProEffects } from "./home/zone-effects"
import { ProScreens } from "./home/zone-screens"
import { Reveal } from "./home/reveal"
import { SameBehavior } from "./home/same-behavior"
import { revealItem } from "./home/reveal-item"
import { SmoothScroll } from "./home/smooth-scroll"
import { TitleText } from "./home/title-text"

/**
 * One homepage section. Sections are separated by whitespace only (no rule, no eyebrow): the heading opens the
 * section. `split` puts the head in a narrow left column beside the body from lg, for sections whose body is a
 * list or a single object.
 */
function Section({
  id,
  title,
  text,
  split = false,
  first = false,
  belowFold = false,
  children,
}: {
  id: string
  title: string
  text?: React.ReactNode
  split?: boolean
  first?: boolean
  belowFold?: boolean
  children: React.ReactNode
}) {
  return (
    <section aria-labelledby={id} data-below-fold={belowFold ? "" : undefined}>
      <Reveal
        stagger
        className={cn(
          "mx-auto grid w-full max-w-6xl gap-2xl px-md md:px-xl",
          // The first section clears the hero panel by more than the sections clear each other.
          first ? "pt-5xl pb-4xl" : "py-4xl",
          split && "lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-4xl",
        )}
      >
        <div className="flex min-w-0 flex-col gap-md">
          <h2 id={id} {...revealItem(0)} className="font-display text-display-2 text-balance">
            <TitleText>{title}</TitleText>
          </h2>
          {text && (
            <div {...revealItem(1)} className="max-w-2xl text-md text-text-secondary">
              {text}
            </div>
          )}
        </div>
        <div {...revealItem(text ? 2 : 1)} className="min-w-0">
          {children}
        </div>
      </Reveal>
    </section>
  )
}

/** The Button spec's own words for the agent loop and the platforms: nothing here is typed in by hand. */
function buttonFacts() {
  const spec = SPECS.button
  const variants = spec.props.variant?.values ?? []
  const sizes = spec.props.size?.values ?? []
  return { variants, sizes }
}

export function HomePage({
  lang,
  tokenNames,
  proZone = false,
  posts = [],
}: {
  lang: Lang
  tokenNames: ReadonlySet<string>
  proZone?: boolean
  /** The latest posts, newest first. Drafts are only here in `npm run dev`, like everywhere else on the blog. */
  posts?: readonly BlogPost[]
}) {
  const dict = getDictionary(lang)
  const c = homeCopy(lang)
  const count = Object.keys(SPECS).length
  const nativeCount = Object.values(SPECS).filter((spec) => spec.native).length
  const facts = buttonFacts()
  const inline = (text: string) => <Inline text={text} lang={lang} tokenNames={tokenNames} />
  return (
    <main className="flex flex-col pl-safe-left pr-safe-right">
      <ProEffects enabled={proZone} stylesheet={false} motion />
      <SmoothScroll />
      <HomeScene lang={lang} copy={c} />

      <Section id="proof" title={c.proof.title} text={c.proof.text} split belowFold>
        <Proof lang={lang} copy={c.proof} />
      </Section>

      <Bridge copy={c.bridge} />

      <AgentLoop
        copy={c.loop}
        inside={c.inside}
        button={{ variants: facts.variants, sizes: facts.sizes }}
        count={count}
      />

      <Section id="agent-bridge" title={c.agentBridge.title} text={c.agentBridge.text} belowFold>
        <AgentBridgeDemo lang={lang} copy={c.agentBridge} />
      </Section>

      <Section id="seed" title={c.seed.title} text={c.seed.text} belowFold>
        <SeedPlayground dict={dict} copy={c.seed} dashboard={c.dashboard} />
      </Section>

      <ComponentWall
        lang={lang}
        copy={c.wall}
        count={count}
        nativeCount={nativeCount}
        browse={c.secondary}
      />

      <Platforms
        copy={c.platforms}
        counts={{ components: count, native: nativeCount }}
        variants={facts.variants}
        installs={{
          web: "npx werewolf-ui add button",
          ios: nativeInstallCommand("button", "ios"),
          android: nativeInstallCommand("button", "android"),
        }}
      />

      <Section
        id="same-behavior"
        title={c.behavior.title}
        text={c.behavior.text.replace("{n}", String(WEB_SCENARIOS))}
        split
        belowFold
      >
        <SameBehavior lang={lang} copy={c.behavior} />
      </Section>

      {/* Pro gets its own dark showcase, wider than the other sections, with the heading inside it (Joey, 2026-10-31). */}
      <section aria-labelledby="pro" data-below-fold="" className="mx-auto w-full max-w-7xl px-md py-4xl md:px-xl">
        <Reveal>
          <ProScreens
            lang={lang}
            enabled={proZone}
            copy={c.pro}
            title={
              <h2 id="pro" className="font-display text-display-2 text-balance">
                <TitleText>{c.pro.title}</TitleText>
              </h2>
            }
          />
        </Reveal>
      </section>

      {posts.length ? (
        <Section id="blog" title={c.blog.title} text={dict.blog.description} split belowFold>
          <div className="flex flex-col items-start gap-lg">
            <ul className="flex w-full flex-col gap-md">
              {posts.map((post) => (
                <li key={post.slug}>
                  <BlogPostRow post={post} lang={lang} />
                </li>
              ))}
            </ul>
            <Button asChild size="md" variant="secondary">
              <Link href={localePath(lang, BLOG_PATH)}>{c.blog.all}</Link>
            </Button>
          </div>
        </Section>
      ) : null}

      <Section id="faq" title={c.faq.title} split belowFold>
        <Accordion headingLevel={3}>
          {c.faq.items.map((item, index) => (
            <AccordionItem key={item.q} value={`q${index}`}>
              <AccordionTrigger>{item.q}</AccordionTrigger>
              <AccordionContent>
                <p className="text-text-secondary">{inline(item.a)}</p>
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </Section>

      <section aria-labelledby="final" className="relative isolate px-md pt-4xl pb-5xl text-center md:px-xl">
        <Reveal stagger className="mx-auto flex max-w-4xl flex-col items-center gap-2xl">
          <h2 id="final" {...revealItem(0)} className="font-display text-display-1 text-balance">
            {c.h1.before}
            <span data-shimmer="">{c.h1.shimmer}</span>
            {c.h1.after}
          </h2>
          <div {...revealItem(1)} className="w-full max-w-2xl text-start">
            <CopyPrompt
              copy={c.prompt}
              migrate={{ lang, copy: c.migrate }}
              action={
                <Button asChild size="md" variant="glossy">
                  <Link href={localePath(lang, "/docs/installation")} data-pro-motion="magnetic">
                    {c.primary}
                  </Link>
                </Button>
              }
            />
          </div>
          <p {...revealItem(2)} className="text-md text-text-secondary">
            {c.banner.free}
          </p>
        </Reveal>
      </section>
    </main>
  )
}
