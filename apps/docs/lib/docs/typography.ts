import type { Lang } from "@/lib/i18n"
import { ruleId, type Skill } from "./skill"
import type { Doc, Translated } from "./types"

type Copy = {
  title: string
  description: string
  intro: string
  typefaces: {
    title: string
    text: string
    license: string
    family: string[]
    head: string[]
    sample: string
  }
  ownFont: {
    title: string
    fallback: string
    priority: string
    next: string
    system: string
    note: string
  }
  roles: {
    title: string
    text: string
    head: string[]
    names: Record<string, string>
    sample: string
  }
  sizes: {
    title: string
    text: string
    head: string[]
    uses: Record<string, string>
  }
  rules: { title: string; text: string }
}

const copy: Translated<Copy> = {
  en: {
    title: "Typography",
    description: "Geist for the interface, JetBrains Mono for code, and a type scale tuned around 14px.",
    intro:
      "Two typefaces: Geist for interface text and Kbd hints, and JetBrains Mono for code, IDs and numbers in tables. Content text is 14px, and the scale is tuned around it.",
    typefaces: {
      title: "Typefaces",
      text: "Geist is the interface font, including Kbd hints. JetBrains Mono is for code, IDs and numbers in tables.",
      license: "Both are licensed under the SIL Open Font License 1.1. You can replace either one.",
      family: ["Interface", "Code"],
      head: ["Use", "Stack", "Token"],
      sample: "The quick brown fox jumps over the lazy dog. 0123456789",
    },
    ownFont: {
      title: "Use your own font",
      fallback:
        "Geist and JetBrains Mono are defaults, not requirements. Werewolf loads no font file, and each stack ends in `ui-sans-serif, system-ui, sans-serif` (code: `ui-monospace, monospace`). If a font is missing, the browser shows the system font and nothing breaks.",
      priority:
        "If your app already loads a font, yours wins. Point the token at it, in your own CSS after the Werewolf import. The page background, `font-sans` and `font-mono` all follow the token, so you change it once and no component needs an edit.",
      next: "A font from `next/font` or any other provider shows up as a CSS variable. Put that variable first and keep the system keywords last.",
      system: "To use only the system font, leave the named font out.",
      note: "A font with different metrics can move line breaks. The type roles and sizes stay the same.",
    },
    roles: {
      title: "Type roles",
      text: "A role sets size, weight and leading together. Use a role for headings and body text, never one role's size with another's weight.",
      head: ["Role", "Size", "Weight", "Leading"],
      names: {
        "heading-1": "Heading 1",
        "heading-2": "Heading 2",
        "heading-3": "Heading 3",
        body: "Body",
      },
      sample: "Body text, 14px, for paragraphs and table cells.",
    },
    sizes: {
      title: "UI sizes",
      text: "The size/line-height pairs are 12/16, 14/20, 16/24, 18/28 and 20/28px. Each `text-*` size sets its paired `line-height-*` token. Body stays 14/20px.",
      head: ["Token", "Size", "Line height", "Use for"],
      uses: {
        "font-size-xs": "Badges, tokens, captions and timestamps.",
        "font-size-sm":
          "Body copy, table cells, descriptions, helper and error text, and default (`md`) and `lg` controls. Also used in `sm` controls.",
        "font-size-md": "Headings and `xl` controls.",
        "font-size-lg": "Larger interface text.",
        "font-size-xl": "Larger headings.",
        "font-size-input":
          "Inputs, selects and textareas. 16px on touch screens, so iOS Safari does not zoom the page on focus.",
      },
    },
    rules: {
      title: "Rules",
      text: "Four rules from the design skill, each with one thing to write and one to avoid.",
    },
  },
  vi: {
    title: "Kiểu chữ",
    description: "Geist cho giao diện, JetBrains Mono cho code, và thang chữ chỉnh quanh cỡ 14px.",
    intro:
      "Hai font: Geist cho chữ trên giao diện và gợi ý phím Kbd, JetBrains Mono cho code, ID và số trong bảng. Chữ nội dung cỡ 14px, và cả thang chữ được chỉnh quanh cỡ này.",
    typefaces: {
      title: "Font",
      text: "Geist là font của giao diện, gồm cả gợi ý phím Kbd. JetBrains Mono dùng cho code, ID và số trong bảng.",
      license: "Cả hai dùng giấy phép SIL Open Font License 1.1. Bạn có thể thay một trong hai.",
      family: ["Giao diện", "Code"],
      head: ["Dùng cho", "Chuỗi font", "Token"],
      sample: "Quá nhiều khoảng trắng làm chữ khó đọc. 0123456789",
    },
    ownFont: {
      title: "Dùng font của bạn",
      fallback:
        "Geist và JetBrains Mono là mặc định, không bắt buộc. Werewolf không tải file font nào, và mỗi chuỗi font kết thúc bằng `ui-sans-serif, system-ui, sans-serif` (code: `ui-monospace, monospace`). Nếu thiếu font, trình duyệt hiện font hệ thống và không có gì hỏng.",
      priority:
        "Nếu app của bạn đã tải font, font của bạn được ưu tiên. Trỏ token tới font đó, trong CSS của bạn đặt sau import Werewolf. Nền trang, `font-sans` và `font-mono` đều theo token, nên bạn đổi một lần và không phải sửa component nào.",
      next: "Font từ `next/font` hoặc nhà cung cấp khác xuất hiện dưới dạng biến CSS. Đặt biến đó đầu tiên và giữ các từ khoá hệ thống ở cuối.",
      system: "Muốn chỉ dùng font hệ thống, bỏ tên font đi.",
      note: "Font có số đo khác có thể làm đổi chỗ xuống dòng. Vai trò chữ và các cỡ chữ vẫn giữ nguyên.",
    },
    roles: {
      title: "Vai trò chữ",
      text: "Một vai trò đặt cỡ chữ, độ đậm và khoảng cách dòng cùng lúc. Dùng vai trò cho tiêu đề và đoạn văn, đừng ghép cỡ chữ của vai trò này với độ đậm của vai trò khác.",
      head: ["Vai trò", "Cỡ chữ", "Độ đậm", "Khoảng cách dòng"],
      names: {
        "heading-1": "Tiêu đề 1",
        "heading-2": "Tiêu đề 2",
        "heading-3": "Tiêu đề 3",
        body: "Đoạn văn",
      },
      sample: "Đoạn văn cỡ 14px, dùng cho văn bản và ô trong bảng.",
    },
    sizes: {
      title: "Cỡ chữ trên giao diện",
      text: "Các cặp cỡ chữ/chiều cao dòng là 12/16, 14/20, 16/24, 18/28 và 20/28px. Mỗi cỡ `text-*` dùng token `line-height-*` tương ứng. Đoạn văn giữ 14/20px.",
      head: ["Token", "Cỡ chữ", "Chiều cao dòng", "Dùng cho"],
      uses: {
        "font-size-xs": "Badge, token, chú thích và mốc thời gian.",
        "font-size-sm": "Đoạn văn, ô trong bảng, mô tả, gợi ý, lỗi và control `sm`, `md`, `lg`.",
        "font-size-md": "Tiêu đề và control `xl`.",
        "font-size-lg": "Chữ giao diện lớn hơn.",
        "font-size-xl": "Tiêu đề lớn hơn.",
        "font-size-input":
          "Input, select và textarea. Cỡ 16px trên màn hình cảm ứng, để iOS Safari không phóng to trang khi focus.",
      },
    },
    rules: {
      title: "Quy tắc",
      text: "Bốn luật lấy từ design skill, mỗi luật có một cách nên viết và một cách nên tránh.",
    },
  },
}

const OWN_FONT_APP = [
  ":root {",
  "  --font-family-sans: var(--font-inter), ui-sans-serif, system-ui, sans-serif;",
  "  --font-family-mono: var(--font-fira-code), ui-monospace, monospace;",
  "}",
].join("\n")

const OWN_FONT_NEXT = [
  'import { Inter } from "next/font/google"',
  "",
  'const inter = Inter({ subsets: ["latin"], variable: "--font-inter" })',
  "",
  "<html className={inter.variable}>",
].join("\n")

const OWN_FONT_SYSTEM = [
  ":root {",
  "  --font-family-sans: ui-sans-serif, system-ui, sans-serif;",
  "  --font-family-mono: ui-monospace, monospace;",
  "}",
].join("\n")

/** Skill rules that carry a type rule: sentence case, never change letter spacing, no bold, inline code at 0.9em. */
export const TYPE_RULES = [2, 3, 4, 5]
export const ROLES = ["heading-1", "heading-2", "heading-3", "body"] as const
export const SIZE_TOKENS = [
  "font-size-xs",
  "font-size-sm",
  "font-size-md",
  "font-size-lg",
  "font-size-xl",
  "font-size-input",
] as const

/**
 * `tokens` is the dark token JSON of the build (type values are the same in both modes), so a changed scale shows up
 * here without anyone retyping it.
 */
export function typographyDoc(lang: Lang, tokens: Record<string, string>, skill: Skill): Doc {
  const c = copy[lang]
  const get = (name: string) => {
    if (!(name in tokens)) throw new Error(`token ${name} is missing from the build`)
    return String(tokens[name])
  }
  const rules = skill.groups.flatMap((g) => g.rules).filter((r) => TYPE_RULES.includes(r.number))
  return {
    path: "/docs/typography",
    title: c.title,
    description: c.description,
    intro: c.intro,
    sections: [
      {
        id: "typefaces",
        title: c.typefaces.title,
        blocks: [
          { type: "p", text: c.typefaces.text },
          {
            type: "table",
            head: c.typefaces.head,
            rows: [
              [c.typefaces.family[0], get("font-family-sans"), "`font-family-sans`"],
              [c.typefaces.family[1], get("font-family-mono"), "`font-family-mono`"],
            ],
          },
          { type: "demo", id: "typefaces", text: c.typefaces.sample },
          { type: "p", text: c.typefaces.license },
        ],
      },
      {
        id: "own-font",
        title: c.ownFont.title,
        blocks: [
          { type: "p", text: c.ownFont.fallback },
          { type: "p", text: c.ownFont.priority },
          { type: "code", lang: "css", code: OWN_FONT_APP },
          { type: "p", text: c.ownFont.next },
          { type: "code", lang: "tsx", code: OWN_FONT_NEXT },
          { type: "p", text: c.ownFont.system },
          { type: "code", lang: "css", code: OWN_FONT_SYSTEM },
          { type: "p", text: c.ownFont.note },
        ],
      },
      {
        id: "type-roles",
        title: c.roles.title,
        blocks: [
          { type: "p", text: c.roles.text },
          {
            type: "demo",
            id: "type-roles",
            text: [...ROLES.slice(0, 3).map((r) => c.roles.names[r]), c.roles.sample].join("\n"),
          },
          {
            type: "table",
            head: c.roles.head,
            rows: ROLES.map((role) => [
              `\`${role}\``,
              get(`${role}-size`),
              get(`${role}-weight`),
              get(`${role}-leading`),
            ]),
          },
        ],
      },
      {
        id: "ui-sizes",
        title: c.sizes.title,
        blocks: [
          { type: "p", text: c.sizes.text },
          {
            type: "table",
            head: c.sizes.head,
            rows: SIZE_TOKENS.map((token) => [`\`${token}\``, get(token), get(token.replace("font-size-", "line-height-")), c.sizes.uses[token]]),
          },
        ],
      },
      {
        id: "rules",
        title: c.rules.title,
        blocks: [{ type: "p", text: c.rules.text }],
        sections: rules.map((r) => ({
          id: ruleId(r.number),
          title: r.title,
          blocks: r.blocks,
        })),
      },
    ],
  }
}
