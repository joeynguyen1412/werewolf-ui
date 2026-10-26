import type { Lang } from "@/lib/i18n"
import type { Doc, Translated } from "./types"

type Env = Record<string, string | undefined>

export const AGENTS = [
  { id: "cursor", label: "Cursor" },
  { id: "claude", label: "Claude Code" },
  { id: "copilot", label: "Copilot" },
  { id: "windsurf", label: "Windsurf" },
  { id: "gemini", label: "Gemini CLI" },
  { id: "cline", label: "Cline" },
  { id: "other", label: "Other" },
] as const

export type AgentId = (typeof AGENTS)[number]["id"]

export const INIT_COMMAND = "npx werewolf-ui@latest init"

const AGENT_ID_HINT =
  "Use your tool's id: cursor, claude, copilot, windsurf, gemini, cline, or other (Codex and anything else)."

export const promptFor = (id: AgentId | "<id>") =>
  [
    `Run \`${INIT_COMMAND} --agent ${id} --yes --json\`.`,
    ...(id === "<id>" ? [AGENT_ID_HINT] : []),
    "Don't add --overwrite. If there's a conflict, stop and show me. Then tell me which files were created, updated or unchanged.",
  ].join(" ")

export const PRO_SCREENS = ["activity", "business", "conversion", "operations"] as const
export type ProScreen = (typeof PRO_SCREENS)[number]

export const worksWithEnabled = (env: Env = process.env) => env.NEXT_PUBLIC_HOME_WORKS_WITH === "1"

export type InsideId = "tokens" | "components" | "cli" | "rules" | "mcp" | "docs"

type DemoUi = {
  card: {
    title: string
    description: string
    name: string
    namePlaceholder: string
    notifications: string
    cancel: string
    save: string
  }
  table: {
    invoice: string
    status: string
    amount: string
    paid: string
    due: string
  }
  dialog: {
    trigger: string
    title: string
    description: string
    cancel: string
    confirm: string
  }
}

export type HomeCopy = {
  h1: { before: string; shimmer: string; after: string }
  subhead: string
  primary: string
  secondary: string
  setup: { title: string }
  prompt: {
    lead: string
    agentsLabel: string
    other: string
    copy: string
    copied: string
    copyFailed: string
    terminal: string
  }
  specimen: { label: string; button: string; sample: string; note: string; dark: string; light: string }
  worksWith: string
  intro: {
    title: string
    text: string
    before: string
    after: string
    /** Names the drag handle. */
    slider: string
    /** Read as the handle moves; {n} is the share of the frame the default screen shows. */
    sliderValue: string
    beforeNotes: string[]
    afterNotes: string[]
  }
  inside: {
    title: string
    cards: { id: InsideId; title: string; text: string }[]
    cli: { done: string[] }
    rules: string[]
    mcp: { call: string; reply: string }
    docsSample: { en: string; vi: string }
    demo: {
      button: string
      switch: string
      checkbox: string
      language: string
      mode: string
      dark: string
      light: string
      invite: string
      done: string
      fresh: string
      due: string
      search: string
      progress: string
      pause: string
      play: string
    }
  }
  playground: { title: string; text: string }
  pro: {
    title: string
    text: string
    cta: string
    screensLabel: string
    fallback: string
    screens: Record<ProScreen, string>
  }
  guides: { title: string; cards: { title: string; text: string; href: string }[] }
  faq: { title: string; items: { q: string; a: string }[] }
  banner: { cta: string }
  demoUi: DemoUi
}

const copy: Translated<HomeCopy> = {
  en: {
    h1: { before: "Ship apps that look ", shimmer: "designed", after: " from the first prompt." },
    subhead: "Your AI writes the code. Werewolf makes it look right.",
    primary: "Get Started",
    secondary: "Browse components",
    setup: { title: "Set it up from your agent" },
    prompt: {
      lead: "Paste this into your coding agent. It sets everything up.",
      agentsLabel: "Your coding agent",
      other: "Other",
      copy: "Copy prompt",
      copied: "Copied",
      copyFailed: "Copy failed. The prompt is selected, press Cmd+C or Ctrl+C.",
      terminal: "Prefer the terminal?",
    },
    specimen: {
      label: "Button, size lg",
      button: "Save changes",
      sample: "Secondary text on a surface.",
      note: "Measured on this page",
      dark: "dark",
      light: "light",
    },
    worksWith: "Works with Cursor, Claude Code, Codex, Copilot, Windsurf, Gemini CLI and Cline",
    intro: {
      title: "Same prompt. Different result.",
      text: "One CRM screen from one prompt. Drag the handle: left is what your AI ships by default, right is the same prompt with Werewolf installed.",
      before: "Default AI",
      after: "With Werewolf",
      slider: "Compare the two screens",
      sliderValue: "{n}% default AI",
      beforeNotes: [
        "Colors picked by hand: a purple brand, a hex per avatar, and no dark mode.",
        "Every row repeats a green privacy pill, so nothing stands out.",
        "Four header buttons, stat cards and filters push the table down.",
      ],
      afterNotes: [
        "Every color is a token, so the screen follows your theme and dark mode.",
        "Privacy is quiet text; only lead type and status carry color.",
        "One primary action, and the table starts right under the title.",
      ],
    },
    inside: {
      title: "What's in the box",
      cards: [
        {
          id: "tokens",
          title: "Tokens",
          text: "Color, radius and spacing by role, so a new theme breaks nothing.",
        },
        {
          id: "components",
          title: "Components",
          text: "React and Tailwind v4, copied into your project.",
        },
        { id: "cli", title: "CLI", text: "One command sets up tokens and rules." },
        {
          id: "rules",
          title: "Agent rules",
          text: "Rules your agent reads before it touches UI.",
        },
        { id: "mcp", title: "MCP", text: "Your agent looks components up instead of guessing." },
        {
          id: "docs",
          title: "Bilingual docs",
          text: "English and Vietnamese, for people and for AI.",
        },
      ],
      cli: { done: ["Tokens ready", "Agent rules written", "Components can be added"] },
      rules: [
        "Use alias tokens. Never hardcode a color.",
        "Pick one size per region.",
        "Hover and pressed are overlays.",
      ],
      mcp: { call: 'get_component("button")', reply: "props, variants, tokens, examples" },
      docsSample: { en: "Every component with live examples.", vi: "Toàn bộ component kèm ví dụ chạy thật." },
      demo: {
        button: "Save",
        switch: "Email notifications",
        checkbox: "Remember me",
        language: "Sample language",
        mode: "Sample mode",
        dark: "Dark",
        light: "Light",
        invite: "Invite",
        done: "Done",
        fresh: "New",
        due: "Due",
        search: "Search",
        progress: "Upload",
        pause: "Pause the moving components",
        play: "Play the moving components",
      },
    },
    playground: {
      title: "Try a theme on this page",
      text: "Pick a mode, or open Customize for accent, gray tint and radius. The screen below, and the whole site, follow.",
    },
    pro: {
      title: "Whole screens, built from the same parts",
      text: "Dashboards made only from Werewolf components and tokens, part of the Pro pre-sale. Each one follows the theme you pick here.",
      cta: "Explore Pro",
      screensLabel: "Pro screens",
      fallback: "See every screen on the Pro page.",
      screens: {
        activity: "Product activity",
        business: "Business review",
        conversion: "Conversion and retention",
        operations: "Service operations",
      },
    },
    guides: {
      title: "Start here",
      cards: [
        { title: "Installation", text: "Add Werewolf to a new or existing project.", href: "/docs/installation" },
        {
          title: "Foundations",
          text: "Color, type, radius and the rules behind them.",
          href: "/docs/foundations/colors",
        },
        { title: "Components", text: "Every component with live examples.", href: "/components" },
      ],
    },
    faq: {
      title: "Questions",
      items: [
        {
          q: "What is Werewolf?",
          a: "A design system made for building with AI. Tokens, components and rules your coding agent follows.",
        },
        {
          q: "Which AI tools does it work with?",
          a: "`init` creates rules for Cursor, Claude Code, Codex, Copilot, Windsurf, Gemini CLI and Cline.",
        },
        {
          q: 'Why not just prompt "make it look nice"?',
          a: "That prompt gives a different look every time. Werewolf gives your agent the same rules every time, so screen 10 matches screen 1.",
        },
        { q: "Do I need to know design?", a: "No. The design decisions are already in the tokens and rules." },
        {
          q: "How do I start, and what stack does it need?",
          a: "Easiest way: copy the prompt above into your AI tool and let it run `init`. Components and the CLI need React 19 and Tailwind v4 (Next.js or Vite). Tokens also export to CSS, JSON, SwiftUI and Compose.",
        },
        {
          q: "What's free and what's Pro?",
          a: "Tokens, components, the CLI and the MCP server are free under MIT. Pro is in pre-sale: whole screens and large agent components, bought once on the Pro page, with installation opening in January 2027.",
        },
      ],
    },
    banner: { cta: "Get Started" },
    demoUi: {
      card: {
        title: "Workspace",
        description: "Settings for your team.",
        name: "Name",
        namePlaceholder: "Acme",
        notifications: "Email notifications",
        cancel: "Cancel",
        save: "Save",
      },
      table: {
        invoice: "Invoice",
        status: "Status",
        amount: "Amount",
        paid: "Paid",
        due: "Due",
      },
      dialog: {
        trigger: "Delete workspace",
        title: "Delete this workspace?",
        description: "This can't be undone.",
        cancel: "Cancel",
        confirm: "Delete",
      },
    },
  },
  vi: {
    h1: { before: "Ship app nhìn như ", shimmer: "có designer", after: ", ngay từ prompt đầu tiên." },
    subhead: "AI viết code, Werewolf lo phần đẹp.",
    primary: "Bắt đầu",
    secondary: "Xem components",
    setup: { title: "Cài đặt ngay trong agent của bạn" },
    prompt: {
      lead: "Dán đoạn này vào AI agent bạn đang dùng. Nó tự cài phần còn lại.",
      agentsLabel: "AI agent của bạn",
      other: "Khác",
      copy: "Copy prompt",
      copied: "Đã copy",
      copyFailed: "Không copy được. Prompt đã được chọn sẵn, nhấn Cmd+C hoặc Ctrl+C.",
      terminal: "Thích dùng terminal?",
    },
    specimen: {
      label: "Button, size lg",
      button: "Lưu thay đổi",
      sample: "Chữ phụ trên nền surface.",
      note: "Đo ngay trên trang này",
      dark: "tối",
      light: "sáng",
    },
    worksWith: "Dùng được với Cursor, Claude Code, Codex, Copilot, Windsurf, Gemini CLI và Cline",
    intro: {
      title: "Cùng một prompt, khác hẳn kết quả.",
      text: "Một màn CRM từ cùng một prompt. Kéo thanh ở giữa: bên trái là UI AI tự làm, bên phải là cùng prompt đó có cài Werewolf.",
      before: "AI tự làm",
      after: "Có Werewolf",
      slider: "So sánh hai màn hình",
      sliderValue: "{n}% bản AI tự làm",
      beforeNotes: [
        "Màu chọn bằng mắt: tím thương hiệu, mỗi avatar một mã hex, không có dark mode.",
        "Dòng nào cũng lặp lại một nhãn quyền xem màu xanh, nên không gì nổi bật.",
        "Bốn nút ở đầu trang, thẻ số liệu và bộ lọc đẩy bảng xuống dưới.",
      ],
      afterNotes: [
        "Mọi màu đều là token, nên màn hình theo theme và dark mode của bạn.",
        "Quyền xem là chữ phụ; chỉ loại lead và trạng thái có màu.",
        "Một hành động chính, và bảng bắt đầu ngay dưới tiêu đề.",
      ],
    },
    inside: {
      title: "Có gì bên trong",
      cards: [
        { id: "tokens", title: "Tokens", text: "Màu, bo góc, khoảng cách theo vai trò, đổi theme không vỡ." },
        { id: "components", title: "Components", text: "React và Tailwind v4, copy thẳng vào dự án." },
        { id: "cli", title: "CLI", text: "Một lệnh là có token và rule." },
        { id: "rules", title: "Agent rules", text: "Rule agent đọc trước khi động vào UI." },
        { id: "mcp", title: "MCP", text: "Agent tra đúng component thay vì đoán." },
        { id: "docs", title: "Docs song ngữ", text: "Tiếng Anh và tiếng Việt, cho người và cho AI." },
      ],
      cli: { done: ["Token đã sẵn sàng", "Đã ghi rule cho agent", "Có thể thêm component"] },
      rules: ["Dùng alias token. Không hardcode màu.", "Mỗi vùng chọn một size.", "Hover và pressed là lớp phủ."],
      mcp: { call: 'get_component("button")', reply: "props, variants, tokens, examples" },
      docsSample: { en: "Every component with live examples.", vi: "Toàn bộ component kèm ví dụ chạy thật." },
      demo: {
        button: "Lưu",
        switch: "Thông báo qua email",
        checkbox: "Ghi nhớ đăng nhập",
        language: "Ngôn ngữ mẫu",
        mode: "Chế độ mẫu",
        dark: "Tối",
        light: "Sáng",
        invite: "Mời",
        done: "Xong",
        fresh: "Mới",
        due: "Đến hạn",
        search: "Tìm kiếm",
        progress: "Tải lên",
        pause: "Dừng dải component đang chạy",
        play: "Chạy lại dải component",
      },
    },
    playground: {
      title: "Thử theme ngay trên trang này",
      text: "Chọn chế độ sáng tối, hoặc mở Tùy chỉnh để đổi accent, độ ám xám và bo góc. Màn hình bên dưới, và cả trang, đổi theo.",
    },
    pro: {
      title: "Màn hình hoàn chỉnh, ghép từ cùng bộ component",
      text: "Dashboard làm hoàn toàn từ component và token của Werewolf, thuộc đợt mở bán trước của Pro. Mỗi màn hình theo đúng theme bạn chọn ở đây.",
      cta: "Xem Pro",
      screensLabel: "Màn hình Pro",
      fallback: "Xem toàn bộ màn hình trên trang Pro.",
      screens: {
        activity: "Hoạt động sản phẩm",
        business: "Báo cáo kinh doanh",
        conversion: "Chuyển đổi và giữ chân",
        operations: "Vận hành dịch vụ",
      },
    },
    guides: {
      title: "Bắt đầu từ đây",
      cards: [
        { title: "Cài đặt", text: "Thêm Werewolf vào dự án mới hoặc dự án đang có.", href: "/docs/installation" },
        { title: "Nền tảng", text: "Màu, chữ, bo góc và quy tắc đằng sau.", href: "/docs/foundations/colors" },
        { title: "Components", text: "Toàn bộ component kèm ví dụ chạy thật.", href: "/components" },
      ],
    },
    faq: {
      title: "Câu hỏi",
      items: [
        {
          q: "Werewolf là gì?",
          a: "Một design system làm cho việc build bằng AI. Có token, component và rule để agent làm theo.",
        },
        {
          q: "Dùng với AI tool nào?",
          a: "`init` tạo rule cho Cursor, Claude Code, Codex, Copilot, Windsurf, Gemini CLI và Cline.",
        },
        {
          q: 'Sao không prompt "làm đẹp vào" là xong?',
          a: "Prompt đó mỗi lần ra một kiểu. Werewolf đưa agent cùng một bộ rule, nên màn thứ 10 vẫn khớp màn đầu tiên.",
        },
        { q: "Có cần biết design không?", a: "Không. Phần quyết định design đã nằm sẵn trong token và rule." },
        {
          q: "Bắt đầu thế nào, cần stack gì?",
          a: "Cách dễ nhất: copy prompt ở trên dán vào AI tool, để nó tự chạy `init`. Component và CLI cần React 19 và Tailwind v4 (Next.js hoặc Vite). Token còn xuất được ra CSS, JSON, SwiftUI và Compose.",
        },
        {
          q: "Cái gì miễn phí, cái gì là Pro?",
          a: "Token, component, CLI và MCP server miễn phí theo MIT. Pro đang mở bán trước: các màn hình hoàn chỉnh và component lớn cho agent, mua một lần trên trang Pro, cài đặt mở từ tháng 1/2027.",
        },
      ],
    },
    banner: { cta: "Bắt đầu" },
    demoUi: {
      card: {
        title: "Workspace",
        description: "Cài đặt cho team của bạn.",
        name: "Tên",
        namePlaceholder: "Acme",
        notifications: "Thông báo qua email",
        cancel: "Hủy",
        save: "Lưu",
      },
      table: {
        invoice: "Hóa đơn",
        status: "Trạng thái",
        amount: "Số tiền",
        paid: "Đã trả",
        due: "Đến hạn",
      },
      dialog: {
        trigger: "Xóa workspace",
        title: "Xóa workspace này?",
        description: "Không thể hoàn tác.",
        cancel: "Hủy",
        confirm: "Xóa",
      },
    },
  },
}

export const homeCopy = (lang: Lang): HomeCopy => copy[lang]

export const h1Text = (c: HomeCopy) => `${c.h1.before}${c.h1.shimmer}${c.h1.after}`

export function homeDoc(lang: Lang, labels: { getStarted: string }): Doc {
  const c = copy[lang]
  return {
    path: "/",
    title: h1Text(c),
    description: "",
    intro: c.subhead,
    sections: [
      {
        id: "prompt",
        title: c.prompt.agentsLabel,
        blocks: [
          { type: "p", text: c.prompt.lead },
          { type: "code", code: promptFor("<id>"), lang: "text" },
          { type: "p", text: `${c.prompt.terminal} \`${INIT_COMMAND}\`` },
          { type: "code", code: "npx werewolf-ui init", lang: "bash" },
          { type: "code", code: "npx werewolf-ui mcp", lang: "bash" },
        ],
      },
      {
        id: "inside",
        title: c.inside.title,
        blocks: [{ type: "list", items: c.inside.cards.map((card) => `**${card.title}.** ${card.text}`) }],
      },
      {
        id: "guides",
        title: c.guides.title,
        blocks: [{ type: "list", items: c.guides.cards.map((card) => `[${card.title}](${card.href}): ${card.text}`) }],
      },
      {
        id: "faq",
        title: c.faq.title,
        blocks: [{ type: "list", items: c.faq.items.map((item) => `**${item.q}** ${item.a}`) }],
      },
      {
        id: "get-started",
        title: labels.getStarted,
        blocks: [{ type: "p", text: `[${labels.getStarted}](/docs/installation)` }],
      },
    ],
  }
}
