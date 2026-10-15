import type { Metadata } from "next"
import Link from "next/link"
import { IconCheck, IconPlus, IconForbid } from "@tabler/icons-react"

import { cn } from "@/registry/werewolf/lib/utils"
import { Token } from "@/registry/werewolf/ui/token"
import { readTokenValues } from "@/lib/token-values"
import { groupTokens } from "@/lib/token-groups"
import { LiveTokenValue } from "@/components/live-token-value"
import { getDictionary } from "@/lib/dictionaries"
import { localePath, type Lang } from "@/lib/i18n"
import { pageMetadata } from "@/lib/seo"
import { MotionDemo } from "./motion-demo"

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const lang = (await params).lang as Lang
  const dict = getDictionary(lang)
  return pageMetadata({ lang, path: "/docs/tokens", title: `${dict.nav.tokens} · ${dict.titles.suffix}` })
}

type Mode = "dark" | "light"
type Values = Record<Mode, Record<string, string>>
const MODES: Mode[] = ["dark", "light"]

const foundationCopy = {
  en: {
    spacing: "Spacing", type: "Typography", focus: "Border and focus ring", shadow: "Shadow", blur: "Blur and material",
    spacingNote: "The spacing scale is 2, 4, 8, 12, 16, 24, 32, 48, 64 and 96px. The endpoints are spacing-2xs and spacing-5xl. The four spacing-safe-* tokens are the safe area insets of the screen (env(safe-area-inset-*, 0px)), 0 except on devices with a notch or a home indicator when the page sets viewport-fit=cover. Add them to a component's own padding at the screen edge it touches, as Sheet and Toast do: pb-[calc(var(--spacing-xl)+var(--spacing-safe-bottom))]. They are web only.",
    panelNote: "Panel widths by role: size-panel-sidebar 256px (Sidebar), size-panel-popover 288px (Popover, mobile Sidebar), size-panel-sm 320px (Tooltip maximum, HoverCard, small Sheet), size-panel-md 384px (Toast), size-panel-lg 448px (medium Sheet). Use them as w-panel-sidebar, max-w-panel-sm or min-w-panel-md. Dialog keeps container widths (max-w-md).",
    zNote: "Six stacking steps, 10 apart. A layer that can open from inside another sits above it: Popover and menus above Dialog and Sheet, Toast above modals, Tooltip above everything. Use them as z-sticky, z-overlay, z-popover, z-toast and z-tooltip; never a number like z-50. The focused skip link uses z-tooltip. Web only.",
    focusNote: "The 2px outline has a 2px gap in --ring-offset-color, which defaults to the page background. Raised surfaces set their own offset color; material uses its opaque fallback surface. The gap composes with elevation shadows. Forced colors keep only the outline. Ring contrast is at least 3:1 in both modes.",
    typeNote: "Geist for UI text, JetBrains Mono for code. Size/line-height: xs 12/16, sm 14/20, md 16/24, lg 18/28, xl 20/28px. Every text size includes its line-height token. Body stays 14/20px. Headings: h3 20/28, h2 24/32, h1 32/40px. Inputs stay 14px on mouse and 16px on touch.",
    shadowNote: "Floating layers only. Light shadows pair a tight contact layer with a soft spread layer. Dark shadows keep their existing drop layer and inset top edge. Cards on the page use a border.",
    blurNote: "Glass blur: thin 8px, thick 16px, refract 20px. Saturation: 1.2, 1.4 and 1.8. Each material utility includes its fill, blur, highlights and solid fallbacks.",
  },
  vi: {
    spacing: "Khoảng cách", type: "Kiểu chữ", focus: "Viền và vòng focus", shadow: "Bóng đổ", blur: "Độ mờ và chất liệu",
    spacingNote: "Thang khoảng cách là 2, 4, 8, 12, 16, 24, 32, 48, 64 và 96px. Hai đầu thang là spacing-2xs và spacing-5xl. Bốn token spacing-safe-* là vùng an toàn của màn hình (env(safe-area-inset-*, 0px)). Chúng bằng 0, trừ trên thiết bị có tai thỏ hoặc thanh home khi trang đặt viewport-fit=cover. Cộng chúng vào padding của component ở cạnh màn hình mà component chạm vào, như Sheet và Toast: pb-[calc(var(--spacing-xl)+var(--spacing-safe-bottom))]. Chỉ dùng cho web.",
    panelNote: "Chiều rộng panel theo vai trò: size-panel-sidebar 256px (Sidebar), size-panel-popover 288px (Popover, Sidebar trên di động), size-panel-sm 320px (Tooltip tối đa, HoverCard, Sheet nhỏ), size-panel-md 384px (Toast), size-panel-lg 448px (Sheet vừa). Dùng dưới dạng w-panel-sidebar, max-w-panel-sm hoặc min-w-panel-md. Dialog vẫn dùng chiều rộng container (max-w-md).",
    zNote: "Sáu bậc xếp lớp, cách nhau 10. Lớp nào mở được từ bên trong lớp khác thì nằm trên lớp đó: Popover và menu trên Dialog và Sheet, Toast trên lớp modal, Tooltip trên tất cả. Dùng dưới dạng z-sticky, z-overlay, z-popover, z-toast và z-tooltip, không dùng số như z-50. Skip link khi focus dùng z-tooltip. Chỉ dùng cho web.",
    focusNote: "Viền 2px cách phần tử 2px, với khoảng trống tô bằng --ring-offset-color, mặc định là nền trang. Bề mặt nổi đặt màu riêng; chất liệu dùng nền đặc dự phòng. Bóng của khoảng trống kết hợp với bóng độ cao. Chế độ màu bắt buộc chỉ giữ viền. Tương phản vòng focus đạt ít nhất 3:1 ở cả hai chế độ.",
    typeNote: "Geist cho giao diện, JetBrains Mono cho code. Cỡ chữ/chiều cao dòng: xs 12/16, sm 14/20, md 16/24, lg 18/28, xl 20/28px. Mỗi cỡ chữ có token chiều cao dòng tương ứng. Đoạn văn giữ 14/20px. Tiêu đề: h3 20/28, h2 24/32, h1 32/40px. Input giữ 14px với chuột và 16px trên cảm ứng.",
    shadowNote: "Chỉ dùng cho lớp nổi. Bóng sáng kết hợp một lớp tiếp xúc gọn và một lớp lan mềm. Bóng tối giữ lớp đổ và viền sáng bên trong hiện có. Card trên trang dùng viền.",
    blurNote: "Độ mờ chất liệu: thin 8px, thick 16px, refract 20px. Độ bão hòa: 1.2, 1.4 và 1.8. Mỗi tiện ích chất liệu gồm màu nền, độ mờ, viền sáng và nền đặc dự phòng.",
  },
} as const


// Every section lists its tokens from the build (lib/token-groups.ts), so a new token appears in its section on its
// own. Demos that draw one item per token read the token through var(), since Tailwind can't see class names built
// at runtime. The demos below with literal classes show states, not one item per token.
const SOLIDS = [
  { name: "accent", fill: "bg-accent text-text-on-accent", hover: "overlay-hover-on-accent", pressed: "overlay-pressed-on-accent" },
  { name: "danger", fill: "bg-danger text-text-on-danger", hover: "overlay-hover-on-danger", pressed: "overlay-pressed-on-danger" },
  { name: "success", fill: "bg-success text-text-on-success", hover: "overlay-hover-on-success", pressed: "overlay-pressed-on-success" },
  { name: "warning", fill: "bg-warning text-text-on-warning", hover: "overlay-hover-on-warning", pressed: "overlay-pressed-on-warning" },
  { name: "info", fill: "bg-info text-text-on-info", hover: "overlay-hover-on-info", pressed: "overlay-pressed-on-info" },
  { name: "surface", fill: "bg-background-surface text-text-primary border border-border", hover: "overlay-hover", pressed: "overlay-pressed" },
  { name: "danger soft", fill: "bg-background-danger text-text-danger", hover: "overlay-hover", pressed: "overlay-pressed" },
]
// Busy content behind blur and the material levels. Solids carry no text, as the color rules require.
const BACKDROP = ["bg-red", "bg-blue", "bg-yellow", "bg-teal", "bg-purple", "bg-green", "bg-orange", "bg-accent"]

const step = (token: string, prefix: string) => token.slice(prefix.length)
const cssVar = (token: string) => `var(--${token})`

export default async function TokensPage({ params }: { params: Promise<{ lang: string }> }) {
  const lang = (await params).lang as Lang
  const c = foundationCopy[lang]
  const values: Values = { dark: readTokenValues("dark"), light: readTokenValues("light") }
  const groups = groupTokens(Object.keys(values.dark))
  // Type roles are the tokens named <role>-size, such as heading-1-size or body-size.
  const roles = groups.Typography.filter((t) => t.endsWith("-size") && !t.startsWith("font-")).map((t) => t.slice(0, -"-size".length))

  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-3xl px-xl py-2xl">
      <header className="flex flex-col gap-md border-b border-border pb-2xl">
        <h1 className="text-heading-1">Tokens</h1>
        <p className="max-w-prose text-body text-text-secondary">
          Every token except colors, grouped by what it sets. Values follow the theme and accent settings at the top of the page. Colors have their own page,{" "}
          <Link href={localePath(lang, "/docs/foundations/colors")} className="text-text-primary underline underline-offset-2">
            Colors
          </Link>
          ; the state and material colors also show here next to their demos. A table shows dark and light only where they differ.
        </p>
      </header>

      <Section title={c.spacing} note={c.spacingNote}>
        <div className="flex flex-col gap-sm">
          {groups.Spacing.map((token) => (
            <div key={token} className="flex items-center gap-lg">
              <span className="w-36"><Token className="font-mono">{token}</Token></span>
              <code className="w-28 font-mono text-xs text-text-tertiary">p-{step(token, "spacing-")}</code>
              <span className="w-12 font-mono text-xs text-text-secondary"><LiveTokenValue token={token} fallback={values.dark[token]} /></span>
              <span className="h-4 rounded-inner bg-accent" style={{ width: cssVar(token) }} />
            </div>
          ))}
        </div>
      </Section>

      <Section title="Size" note={<>Control heights, one ladder of four steps, used as <code className="font-mono text-text-primary">h-element-md</code>, and the smallest hit area. md is the default control; for a dense region set <code className="font-mono text-text-primary">size=&quot;sm&quot;</code> on its controls. On touch screens <Token className="font-mono">size-element-md</Token> grows to 36px, <Token className="font-mono">size-element-lg</Token> to 44px, <Token className="font-mono">size-element-xl</Token> to 48px and <Token className="font-mono">size-target-min</Token> to 44px, so the values below change on a touch screen. <Token className="font-mono">size-element-sm</Token> stays 28px.</>}>
        <div className="flex flex-col gap-sm">
          {groups.Size.filter((token) => !token.startsWith("size-panel-")).map((token) => (
            <div key={token} className="flex items-center gap-lg">
              <span className="w-36"><Token className="font-mono">{token}</Token></span>
              <span className="w-12 font-mono text-xs text-text-secondary"><LiveTokenValue token={token} fallback={values.dark[token]} /></span>
              <span className="w-16 rounded-inner bg-accent" style={{ height: cssVar(token) }} />
            </div>
          ))}
        </div>
              <p className="max-w-prose text-sm text-text-secondary">{c.panelNote}</p>
        <div className="flex flex-col gap-sm">
          {groups.Size.filter((token) => token.startsWith("size-panel-")).map((token) => (
            <div key={token} className="flex items-center gap-lg">
              <span className="w-36"><Token className="font-mono">{token}</Token></span>
              <code className="w-28 font-mono text-xs text-text-tertiary">w-{step(token, "size-")}</code>
              <span className="w-12 font-mono text-xs text-text-secondary"><LiveTokenValue token={token} fallback={values.dark[token]} /></span>
              <span className="h-4 max-w-full rounded-inner bg-accent" style={{ width: cssVar(token) }} />
            </div>
          ))}
        </div>
      </Section>

      <Section title="Radius" note={<>Set by <Token className="font-mono">seed.radius-base</Token>. Nest smaller inside larger: inner in element, element in container. Rows inside a padded menu use item, so their corners line up with the menu's.</>}>
        <div className="flex flex-wrap gap-xl">
          {groups.Radius.map((token) => (
            <div key={token} className="flex flex-col items-center gap-sm">
              <span className="size-16 border border-border-strong bg-background-surface" style={{ borderRadius: cssVar(token) }} />
              <Token className="font-mono">{token}</Token>
              <code className="font-mono text-xs text-text-secondary">rounded-{step(token, "radius-")}</code>
              <span className="font-mono text-xs text-text-tertiary"><LiveTokenValue token={token} fallback={values.dark[token]} /></span>
            </div>
          ))}
        </div>
      </Section>

      <Section title={c.focus} note={c.focusNote}>
        <Modes>
          <div className="flex flex-wrap items-center gap-xl">
            <span className="flex h-element-md items-center rounded-element border border-border px-lg text-sm text-text-secondary">border</span>
            <span className="flex h-element-md items-center rounded-element border border-border-strong px-lg text-sm text-text-secondary">border-border-strong</span>
            <span className="focus-ring flex h-element-md items-center rounded-element border border-border px-lg text-sm text-text-secondary">focus-ring</span>
          </div>
        </Modes>
        <TokenTable tokens={groups["Border and focus ring"]} values={values} />
      </Section>

      <Section title={c.type} note={c.typeNote}>
        <div className="flex flex-col gap-md">
          {roles.map((role) => (
            <div key={role} className="flex items-baseline gap-lg">
              <code className="w-28 shrink-0 font-mono text-xs text-text-tertiary">text-{role}</code>
              <span
                className="text-text-primary"
                style={{ fontSize: cssVar(`${role}-size`), fontWeight: cssVar(`${role}-weight`), lineHeight: cssVar(`${role}-leading`) }}
              >
                Invite people to your workspace
              </span>
            </div>
          ))}
        </div>
        <TokenTable tokens={groups.Typography} values={values} />
      </Section>

      <Section title="Motion" note={<><Token className="font-mono">duration-fast</Token> for state changes in place, <Token className="font-mono">duration-medium</Token> for menus and popovers, <Token className="font-mono">duration-slow</Token> for dialogs and sheets. <Token className="font-mono">ease-enter</Token> for things arriving, <Token className="font-mono">ease-exit</Token> for things leaving.</>}>
        <MotionDemo />
        <TokenTable tokens={groups.Motion} values={values} />
      </Section>

      <Section title={c.shadow} note={c.shadowNote}>
        <Modes>
          <div className="grid grid-cols-3 gap-lg">
            {groups.Shadow.map((token) => (
              <div key={token} className="flex h-24 flex-col items-start justify-end gap-xs rounded-container border border-border bg-background-raised p-md" style={{ boxShadow: cssVar(token) }}>
                <Token className="font-mono">{token}</Token>
              </div>
            ))}
          </div>
        </Modes>
        <TokenTable tokens={groups.Shadow} values={values} />
      </Section>

      <Section
        title={c.blur}
        note={
          <>
            {c.blurNote}{" "}Glass layers come in three levels, one class each: <code className="font-mono text-text-primary">material-thin</code> for bars,{" "}
            <code className="font-mono text-text-primary">material-thick</code> for sheets, popovers, dialogs and menus,{" "}
            <code className="font-mono text-text-primary">material-refract</code> for fixed-size elements only. The class draws the fill, the backdrop blur and
            saturation, a 1px edge highlight and a top highlight, and turns solid where backdrop blur is missing, under reduced transparency and in forced
            colors. Each fill is solved so primary and secondary text keep 4.5:1 over any backdrop, blur not counted, so it is less see-through than
            decorative glass. At most two glass layers on a screen, never on list rows, cards or the page.
          </>
        }
      >
        <Modes>
          <div className="relative overflow-hidden rounded-container border border-border">
            <div aria-hidden className="grid grid-cols-8 gap-sm p-lg">
              {[...BACKDROP, ...BACKDROP.slice().reverse(), ...BACKDROP, ...BACKDROP.slice().reverse(), ...BACKDROP].map((c, i) => (
                <span key={i} className={cn("h-12 rounded-inner", c)} />
              ))}
            </div>
            <div className="absolute inset-x-0 top-0 flex h-element-lg items-center justify-between px-lg material-thin">
              <p className="text-sm font-medium text-text-primary">material-thin</p>
              <p className="text-sm text-text-secondary">Bar</p>
            </div>
            <div className="absolute inset-x-lg top-1/2 flex -translate-y-1/2 gap-sm">
              {groups["Blur and material"].filter((t) => /^blur-(?!material)/.test(t)).map((token) => (
                <span
                  key={token}
                  className="flex h-12 flex-1 items-center justify-center rounded-element"
                  style={{ backdropFilter: `blur(${cssVar(token)})`, WebkitBackdropFilter: `blur(${cssVar(token)})` }}
                >
                  <code className="rounded-inner bg-background-raised px-xs font-mono text-xs text-text-primary">backdrop-{token}</code>
                </span>
              ))}
            </div>
            <div className="absolute bottom-md left-lg w-panel-sidebar rounded-container p-lg shadow-med ring-1 ring-border material-thick">
              <p className="font-medium text-text-primary">material-thick</p>
              <p className="text-sm text-text-secondary">Secondary text stays readable over anything behind it.</p>
            </div>
            <span
              aria-label="material-refract"
              role="img"
              className="absolute right-lg bottom-md flex size-element-xl items-center justify-center rounded-full shadow-med material-refract"
            >
              <IconPlus size={20} className="text-icon-primary" aria-hidden />
            </span>
          </div>
        </Modes>
        <TokenTable tokens={groups["Blur and material"]} values={values} />
      </Section>

      <Section title="Opacity" note={<>Three roles and no free scale: <Token className="font-mono">opacity-pending</Token> on content kept on screen while the next content loads, <Token className="font-mono">opacity-disabled</Token> on non-text content in a disabled control (a swatch, an image), <Token className="font-mono">opacity-subtle</Token> on decorative imagery. Never use opacity to make text lighter; secondary text uses <Token className="font-mono">color-text-secondary</Token>, which keeps its contrast.</>}>
        <Modes>
          <div className="grid grid-cols-3 gap-lg">
            {groups.Opacity.map((token) => (
              <div key={token} className="flex flex-col gap-sm">
                <div className="flex h-24 items-center justify-center rounded-container border border-border bg-background-surface p-md">
                  <div className="flex w-full flex-col gap-xs" style={{ opacity: cssVar(token) }} aria-hidden>
                    <OpacitySample token={token} />
                  </div>
                </div>
                <Token className="font-mono">{token}</Token>
              </div>
            ))}
          </div>
        </Modes>
        <TokenTable tokens={groups.Opacity} values={values} />
      </Section>

      <Section title="Z-index" note={c.zNote}>
        <TokenTable tokens={groups["Z-index"]} values={values} />
      </Section>

      <Section title="Hover, pressed and disabled" note="Accent and status solids get their own hover and pressed layers (overlay-hover-on-accent, ...). Neutral fills keep overlay-hover and overlay-pressed.">
        <Modes>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-border font-mono text-xs text-text-tertiary">
                  {["fill", "default", "hover", "pressed"].map((h) => (
                    <th key={h} scope="col" className="py-sm pr-md font-regular">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {SOLIDS.map((s) => (
                  <tr key={s.name} className="border-b border-border">
                    <th scope="row" className="py-sm pr-md font-mono text-xs font-regular text-text-secondary">{s.name}</th>
                    {["", s.hover, s.pressed].map((layer, i) => (
                      <td key={i} className="py-sm pr-md">
                        <span className={cn("flex h-element-sm items-center gap-xs rounded-element px-md text-sm font-medium", s.fill, layer)}>
                          <IconCheck size={16} />
                          {["Default", "Hover", "Pressed"][i]}
                        </span>
                      </td>
                    ))}
                  </tr>
                ))}
                <tr>
                  <th scope="row" className="py-sm pr-md font-mono text-xs font-regular text-text-secondary">disabled</th>
                  <td className="py-sm pr-md" colSpan={3}>
                    <span className="inline-flex h-element-sm items-center gap-xs rounded-element bg-background-disabled px-md text-sm font-medium text-text-disabled">
                      <IconForbid size={16} className="text-icon-disabled" />
                      Disabled
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </Modes>
        <TokenTable tokens={groups["Hover, pressed and disabled"]} values={values} />
      </Section>
    </main>
  )
}

// What each role is for, drawn at that opacity. Pending dims real content, text included, only while it waits;
// disabled and subtle never carry text.
function OpacitySample({ token }: { token: string }) {
  if (token === "opacity-pending") {
    return (
      <>
        <span className="text-sm text-text-primary">Revenue is up this month.</span>
        <span className="text-sm text-text-secondary">Updated a moment ago</span>
      </>
    )
  }
  if (token === "opacity-disabled") {
    return (
      <span className="flex justify-center gap-sm">
        {["bg-red", "bg-blue", "bg-green", "bg-accent"].map((c) => (
          <span key={c} className={cn("size-6 rounded-inner border border-border-strong", c)} />
        ))}
      </span>
    )
  }
  return (
    <span className="relative mx-auto block h-12 w-full overflow-hidden rounded-inner bg-background-gray">
      <span className="absolute -top-lg right-xl size-12 rounded-full bg-blue" />
      <span className="absolute -bottom-xl left-lg size-10 rounded-full bg-purple" />
    </span>
  )
}

function Section({ title, note, children }: { title: string; note: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-lg">
      <div className="flex flex-col gap-xs">
        <h2 className="text-heading-3">{title}</h2>
        <p className="max-w-prose text-sm leading-5 text-text-secondary">{note}</p>
      </div>
      {children}
    </section>
  )
}

function Modes({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-lg lg:grid-cols-2">
      {MODES.map((mode) => (
        <div key={mode} data-theme={mode} className="flex flex-col gap-lg rounded-container border border-border p-xl">
          <span className="font-mono text-xs text-text-tertiary">{mode}</span>
          {children}
        </div>
      ))}
    </div>
  )
}

/** A section's tokens with their current values: one value column, or dark and light when any value differs. */
function TokenTable({ tokens, values }: { tokens: string[]; values: Values }) {
  const byMode = tokens.some((t) => values.dark[t] !== values.light[t])
  const modes: Mode[] = byMode ? MODES : ["dark"]
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-border-strong font-mono text-xs text-text-tertiary">
            {["token", ...(byMode ? MODES : ["value"])].map((h) => (
              <th key={h} scope="col" className="py-sm pr-lg font-regular">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {tokens.map((token) => {
            const color = token.startsWith("color-")
            return (
              <tr key={token} className="border-b border-border">
                <td className="py-sm pr-lg whitespace-nowrap">
                  <Token swatch={color ? cssVar(token) : undefined} className="font-mono">{token}</Token>
                </td>
                {modes.map((mode) => (
                  <td key={mode} className="py-sm pr-lg">
                    <span className="flex items-center gap-sm font-mono text-xs text-text-secondary">
                      {color && (
                        <span data-theme={mode} className="inline-flex rounded-inner border border-border">
                          <span className="size-4 rounded-inner" style={{ backgroundColor: cssVar(token) }} />
                        </span>
                      )}
                      <LiveTokenValue token={token} fallback={values[mode][token]} mode={byMode ? mode : undefined} />
                    </span>
                  </td>
                ))}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
