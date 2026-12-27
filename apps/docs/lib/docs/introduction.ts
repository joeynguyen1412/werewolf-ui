import type { Lang } from "@/lib/i18n"
import { components } from "@/lib/nav"
import { CLI_VERSION } from "./release"
import { SPECS } from "@/lib/specs"
import { hasAngular, hasSvelte, hasVue } from "@/lib/framework-support"
import type { Doc, Translated } from "./types"

/** Components that also come in Vue. */
const VUE_COUNT = Object.values(SPECS).filter(hasVue).length
/** Components that also come in Svelte. */
const SVELTE_COUNT = Object.values(SPECS).filter(hasSvelte).length
/** Components that also come in Angular. */
const ANGULAR_COUNT = Object.values(SPECS).filter(hasAngular).length

const en = (count: number) => ({
  title: "Introduction",
  description:
    "Werewolf UI is an agent-ready design system for React, Vue, Svelte and Angular with semantic tokens, JSON specs, an MCP server and checks. What is in it and how the docs are organized.",
  intro:
    "Werewolf is an agent-ready design system built for Agent Experience (AX). It gives AI coding agents structured context, semantic tokens, machine-readable component specs, an offline MCP server and deterministic checks, so screen 10 follows the same design as screen 1.",
  get: {
    title: "What you get",
    items: [
      "**Tokens**: color, size, radius, spacing, type and motion by role, generated for dark and light mode from three choices. Every theme passes contrast checks before it builds.",
      `**Components**: ${count} React components on Tailwind CSS v4, ${VUE_COUNT} of them also in Vue, ${SVELTE_COUNT} in Svelte and ${ANGULAR_COUNT} in Angular, copied into your project as source you own. Browse them on [Components](/components).`,
      "**CLI**: `npx werewolf-ui` sets up tokens and agent rules, adds components, changes the theme, checks styling and exports tokens.",
      "**Agent rules**: the [design skill](/docs/design-skill) plus rule files for Cursor, Claude Code, Codex, Copilot, Windsurf, Gemini CLI, Cline and any agent that reads `AGENTS.md`.",
      "**MCP server**: eight tools that let your agent look up components, tokens and the design skill offline, check pages running on your computer and operate them through the agent bridge.",
      "**Docs for agents**: a Markdown version of every page and [llms.txt](/llms.txt).",
    ],
  },
  how: {
    title: "How it works",
    steps: [
      {
        title: "One seed",
        text: "`tokens/seed.json` holds three choices: accent color, gray tint and radius. The theme generator turns them into every token for both modes and refuses a theme that fails contrast.",
      },
      {
        title: "Tokens by role",
        text: "Components use token classes such as `bg-background-surface` and `text-text-secondary`, never raw colors. Change the seed and every component follows.",
      },
      {
        title: "Rules for your agent",
        text: "The design skill tells your agent which token, size and spacing to pick. `npx werewolf-ui lint` catches what slips through.",
      },
    ],
  },
  platforms: {
    title: "Platforms",
    text: "Web components need React 19 and Tailwind CSS v4 in a React TypeScript app, such as Next.js or Vite, Vue 3 and Tailwind CSS v4 in a Vue or Nuxt app, Svelte 5 and Tailwind CSS v4 in a Svelte or SvelteKit app, or Angular 21 or 22 and Tailwind CSS v4 in an Angular app, for the components that have a version there, and are copied into your repository as source files you own and edit freely. Tokens also export to CSS, JSON, SwiftUI and Compose. Native components (SwiftUI and Compose) are generated from the same JSON specs as the web components (`init --platform ios` or `--platform android`, then `add <name> --platform ios` or `--platform android`) and are marked not to edit by hand, because rerunning the CLI regenerates them when tokens or specs update. Customize native components through design tokens, props, the theme runtime and `WerewolfStrings`, or wrap them in your own views when you need custom behavior.",
  },
  status: {
    title: "Release status",
    text: `The CLI is published on npm as \`werewolf-ui@${CLI_VERSION}\`. Werewolf is before 1.0, so component APIs are still drafts and can change between releases; each component page shows its spec status. The [changelog](/docs/changelog) lists what changed.`,
  },
  pro: {
    title: "Free core and Templates",
    text: "Tokens, components, the CLI and the MCP server are free under the MIT license. Templates are the paid part: whole apps, page blocks and effects, bought once on the [Templates page](https://www.werewolf-ui.dev/pro). The docs and Templates share one sign-in: sign in on the Templates page with your email and a 6-digit code, and the header shows your account on every page.",
  },
  map: {
    title: "How these docs are organized",
    head: ["Section", "Pages"],
    rows: [
      ["Get started", "[Introduction](/docs/introduction), [Installation](/docs/installation), [Migrate an existing app](/docs/migration), [Design skill](/docs/design-skill)"],
      ["Guides", "[Using components](/docs/usage), [Screen patterns](/docs/screen-patterns), [Theming](/docs/theming), [AI agents and MCP](/docs/agents), [Accessibility](/docs/accessibility)"],
      ["Foundations", "[Colors](/docs/foundations/colors), [Typography](/docs/typography), [Iconography](/docs/iconography), [Motion](/docs/motion), [Tokens](/docs/tokens)"],
      ["Reference", "[CLI](/docs/cli), [Troubleshooting and FAQ](/docs/troubleshooting), [Changelog](/docs/changelog)"],
    ],
    next: "New here? Start with [Installation](/docs/installation).",
  },
  built: {
    title: "Built by Joey Nguyen",
    text: "Joey Nguyen designs and maintains Werewolf UI, building agent experience at werewolf-ui.dev. Reach him on [GitHub](https://github.com/joeynguyen1412), [X](https://x.com/itsjoeyng) or [support@werewolf-ui.dev](mailto:support@werewolf-ui.dev).",
  },
})

const vi = (count: number): ReturnType<typeof en> => ({
  title: "Giới thiệu",
  description:
    "Werewolf UI là design system cho React, Vue, Svelte và Angular, sẵn sàng cho agent, có semantic token, spec JSON, MCP server và bộ kiểm tra. Gồm những gì và tài liệu được sắp xếp ra sao.",
  intro:
    "Werewolf là agent-ready design system xây cho Agent Experience (AX). Hệ thống cung cấp cho AI coding agent ngữ cảnh có cấu trúc, semantic token, spec component máy đọc được, MCP server offline và bộ kiểm tra tự động, để màn hình thứ 10 vẫn theo đúng thiết kế của màn hình đầu tiên.",
  get: {
    title: "Bạn nhận được gì",
    items: [
      "**Token**: màu, kích thước, bo góc, khoảng cách, chữ và chuyển động theo vai trò, tạo cho cả chế độ tối và sáng từ ba lựa chọn. Mọi theme phải qua kiểm tra tương phản mới được build.",
      `**Component**: ${count} component React trên Tailwind CSS v4, trong đó ${VUE_COUNT} component có cả bản Vue, ${SVELTE_COUNT} component có bản Svelte và ${ANGULAR_COUNT} component có bản Angular, copy vào dự án dưới dạng mã nguồn của bạn. Xem tất cả ở [Component](/components).`,
      "**CLI**: `npx werewolf-ui` cài token và luật cho agent, thêm component, đổi theme, kiểm tra style và xuất token.",
      "**Luật cho agent**: [design skill](/docs/design-skill) cùng file luật cho Cursor, Claude Code, Codex, Copilot, Windsurf, Gemini CLI, Cline và mọi agent đọc `AGENTS.md`.",
      "**MCP server**: tám công cụ để agent tra component, token và design skill offline, kiểm tra các trang đang chạy trên máy bạn và thao tác trên chúng qua agent bridge.",
      "**Tài liệu cho agent**: bản Markdown của mọi trang và [llms.txt](/llms.txt).",
    ],
  },
  how: {
    title: "Cách hoạt động",
    steps: [
      {
        title: "Một seed",
        text: "`tokens/seed.json` chứa ba lựa chọn: màu accent, độ ám xám và bo góc. Bộ tạo theme biến chúng thành mọi token cho cả hai chế độ, và từ chối theme không đạt tương phản.",
      },
      {
        title: "Token theo vai trò",
        text: "Component dùng class token như `bg-background-surface` và `text-text-secondary`, không bao giờ dùng màu thô. Đổi seed là mọi component đổi theo.",
      },
      {
        title: "Luật cho agent",
        text: "Design skill chỉ cho agent chọn token, kích thước và khoảng cách nào. `npx werewolf-ui lint` bắt những gì còn sót.",
      },
    ],
  },
  platforms: {
    title: "Nền tảng",
    text: "Component web cần React 19 và Tailwind CSS v4 trong một app React TypeScript, ví dụ Next.js hoặc Vite, Vue 3 và Tailwind CSS v4 trong một app Vue hoặc Nuxt, Svelte 5 và Tailwind CSS v4 trong một app Svelte hoặc SvelteKit, hoặc Angular 21 hay 22 và Tailwind CSS v4 trong một app Angular, với các component đã có bản ở đó, và được copy vào repository dưới dạng mã nguồn của bạn để tự do chỉnh sửa. Token còn xuất được ra CSS, JSON, SwiftUI và Compose. Component native (SwiftUI và Compose) được sinh từ cùng spec JSON với component web (`init --platform ios` hoặc `--platform android`, rồi `add <name> --platform ios` hoặc `--platform android`) và được đánh dấu không sửa tay, vì chạy lại CLI sẽ sinh lại chúng khi token hoặc spec cập nhật. Hãy tùy biến component native qua design token, prop, theme runtime và `WerewolfStrings`, hoặc bọc chúng trong view của bạn khi cần hành vi riêng.",
  },
  status: {
    title: "Trạng thái phát hành",
    text: `CLI đã có trên npm với tên \`werewolf-ui@${CLI_VERSION}\`. Werewolf chưa tới 1.0, nên API của component vẫn là bản nháp và có thể đổi giữa các bản phát hành; trang mỗi component ghi trạng thái spec của nó. [Changelog](/docs/changelog) liệt kê những gì đã thay đổi.`,
  },
  pro: {
    title: "Core miễn phí và Templates",
    text: "Token, component, CLI và MCP server miễn phí theo giấy phép MIT. Templates là phần trả phí: app hoàn chỉnh, block và hiệu ứng, mua một lần trên [trang Templates](https://www.werewolf-ui.dev/pro). Docs và Templates dùng chung một lần đăng nhập: đăng nhập trên trang Templates bằng email và mã 6 số, header sẽ hiện tài khoản của bạn trên mọi trang.",
  },
  map: {
    title: "Tài liệu được sắp xếp thế nào",
    head: ["Mục", "Trang"],
    rows: [
      ["Bắt đầu", "[Giới thiệu](/docs/introduction), [Cài đặt](/docs/installation), [Chuyển app có sẵn](/docs/migration), [Design skill](/docs/design-skill)"],
      ["Hướng dẫn", "[Dùng component](/docs/usage), [Mẫu màn hình](/docs/screen-patterns), [Theme](/docs/theming), [AI agent và MCP](/docs/agents), [Khả năng tiếp cận](/docs/accessibility)"],
      ["Nền tảng", "[Màu sắc](/docs/foundations/colors), [Kiểu chữ](/docs/typography), [Icon](/docs/iconography), [Chuyển động](/docs/motion), [Token](/docs/tokens)"],
      ["Tra cứu", "[CLI](/docs/cli), [Xử lý sự cố và FAQ](/docs/troubleshooting), [Changelog](/docs/changelog)"],
    ],
    next: "Mới bắt đầu? Đọc [Cài đặt](/docs/installation) trước.",
  },
  built: {
    title: "Xây dựng bởi Joey Nguyen",
    text: "Joey Nguyen thiết kế và duy trì Werewolf UI, xây dựng trải nghiệm agent tại werewolf-ui.dev. Liên hệ qua [GitHub](https://github.com/joeynguyen1412), [X](https://x.com/itsjoeyng) hoặc [support@werewolf-ui.dev](mailto:support@werewolf-ui.dev).",
  },
})

const copy: Translated<typeof en> = { en, vi }

export function introductionDoc(lang: Lang): Doc {
  const c = copy[lang](components.length)
  return {
    path: "/docs/introduction",
    title: c.title,
    description: c.description,
    intro: c.intro,
    sections: [
      { id: "what-you-get", title: c.get.title, blocks: [{ type: "list", items: c.get.items }] },
      {
        id: "how-it-works",
        title: c.how.title,
        blocks: [
          {
            type: "steps",
            items: c.how.steps.map((s) => ({ title: s.title, blocks: [{ type: "p" as const, text: s.text }] })),
          },
        ],
      },
      { id: "platforms", title: c.platforms.title, blocks: [{ type: "p", text: c.platforms.text }] },
      { id: "alpha", title: c.status.title, blocks: [{ type: "p", text: c.status.text }] },
      { id: "free-and-pro", title: c.pro.title, blocks: [{ type: "p", text: c.pro.text }] },
      {
        id: "docs-map",
        title: c.map.title,
        blocks: [
          { type: "table", head: c.map.head, rows: c.map.rows },
          { type: "p", text: c.map.next },
        ],
      },
      { id: "built-by", title: c.built.title, blocks: [{ type: "p", text: c.built.text }] },
    ],
  }
}
