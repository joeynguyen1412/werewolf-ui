import type { Lang } from "@/lib/i18n"
import type { Doc, Translated } from "./types"

type CrmListKey =
  | "all"
  | "people"
  | "companies"
  | "important"
  | "recentlyViewed"
  | "recentlyAdded"
  | "recentlyContacted"
  | "stayInTouch"
  | "removed"
type CrmNavKey = "today" | "contacts" | "workflows" | "messages" | "activities" | "deals" | "reports" | "settings"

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

export const INIT_COMMAND = "npx werewolf-ui init"

const AGENT_ID_HINT =
  "Use your tool's id: cursor, claude, copilot, windsurf, gemini, cline, codex, or other for anything else."

export const promptFor = (id: AgentId | "<id>") =>
  [
    `Run \`${INIT_COMMAND} --agent ${id} --yes --json\`.`,
    ...(id === "<id>" ? [AGENT_ID_HINT] : []),
    "Don't add --overwrite. If there's a conflict, stop and show me. Then tell me which files were created, updated or unchanged.",
  ].join(" ")

export const PRO_SCREENS = ["activity", "business", "conversion", "effects"] as const
/** The Pro screens drawn live from /pro; the last item is the effects board, drawn on this page. */
export const PRO_EFFECTS = ["aurora", "shimmer", "glow", "spotlight", "magnetic", "grain"] as const
export type ProEffect = (typeof PRO_EFFECTS)[number]
export type ProScreen = (typeof PRO_SCREENS)[number]

export const worksWithEnabled = (env: Env = process.env) => env.NEXT_PUBLIC_HOME_WORKS_WITH === "1"

export type InsideId = "tokens" | "cli" | "rules" | "mcp"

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
  /** Items may hold `code` spans. */
  requirements: { title: string; summary: string; items: string[]; link: string }
  migrate: { label: string; newApp: string; existingApp: string; text: string; items: string[]; cta: string }
  prompt: {
    lead: string
    agentsLabel: string
    other: string
    copy: string
    copied: string
    copyFailed: string
    terminal: string
  }
  worksWith: string
  intro: {
    title: string
    text: string
    before: string
    after: string
    /** Names the drag handle. */
    slider: string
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
    demo: { mode: string; dark: string; light: string }
  }
  dashboard: {
    /** Names the sample screen for screen readers; the screen itself is a picture. */
    label: string
    workspace: string
    nav: Record<CrmNavKey, string>
    lists: { title: string; items: Record<CrmListKey, string> }
    /** The sections under the lists in the contact list column. */
    workflows: { title: string; items: string[] }
    segments: { title: string; items: string[]; add: string }
    tags: { title: string; items: string[] }
    breadcrumb: string
    search: string
    notifications: string
    actions: { import: string; addCompany: string; addPerson: string }
    stats: { title: string; labels: Record<"total" | "customers" | "proposal" | "unassigned", string>; comparison: string }
    pipeline: { title: string; statuses: Record<"lead" | "contacted" | "qualified" | "proposal" | "demo", string> }
    types: { title: string; items: Record<"customer" | "investor" | "lead" | "analyst", string> }
    owners: { title: string; unassigned: string }
    followups: {
      title: string
      items: Record<"quote" | "demo" | "proposal" | "checkin", string>
      due: Record<"today" | "tomorrow" | "friday" | "monday", string>
    }
    contacts: {
      title: string
      columns: { name: string; type: string; status: string; owner: string }
      noDomain: string
      /** "{n}" rows shown of "{total}". */
      showing: string
    }
  }
  playground: { title: string; text: string }
  pro: {
    title: string
    text: string
    cta: string
    screensLabel: string
    screens: Record<ProScreen, string>
    /** One line under each screen name in the showcase list. */
    details: Record<ProScreen, string>
    badge: string
    /** "{n}" is the screen number, "{total}" the count, for the frame's label. */
    counter: string
    effects: Record<ProEffect, { name: string; text: string }>
    /** Under the board when the effects are not loaded (no Pro zone). */
    effectsOff: string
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
    requirements: {
      title: "Init checks that your app has:",
      summary:
        "Your app needs Node.js 20+, React 19, Tailwind CSS v4, an import alias in `tsconfig.json` and a lockfile.",
      items: [
        "Node.js 20 or newer, and one lockfile from npm, pnpm, yarn or bun",
        "React 19 and Tailwind CSS v4 in `package.json`, installed",
        'One CSS file with `@import "tailwindcss";` (`app/globals.css` in Next.js, `src/index.css` in Vite), or `--css <file>`',
        'An import alias in `tsconfig.json` or `jsconfig.json`, such as `"@/*": ["./src/*"]`',
        "Run it in the app folder, not a workspace root, or pass `--cwd <app>`",
      ],
      link: "All requirements",
    },
    migrate: {
      label: "Your app",
      newApp: "New app",
      existingApp: "Existing app",
      text: "Werewolf can join an app that already ships, but it changes how the app looks. You choose how far to go. The guide lists every risk and how to fix it.",
      items: [
        "Tailwind's default colors, radius and shadows stop working until you bridge or replace them.",
        "The page takes Werewolf's font and base styles, and starts in dark mode until the next CLI version.",
        "Components with the same name are kept until you choose to replace them.",
      ],
      cta: "Read the migration guide",
    },
    prompt: {
      lead: "Paste this into your coding agent. It sets everything up.",
      agentsLabel: "Your coding agent",
      other: "Other",
      copy: "Copy prompt",
      copied: "Copied",
      copyFailed: "Copy failed. The prompt is selected, press Cmd+C or Ctrl+C.",
      terminal: "Prefer the terminal?",
    },
    worksWith: "Works with Cursor, Claude Code, Codex, Copilot, Windsurf, Gemini CLI and Cline",
    intro: {
      title: "Same prompt. Different result.",
      text: "One contacts screen from one prompt. Drag the handle: left is what your AI ships by default, right is the same prompt with Werewolf installed.",
      before: "Default AI",
      after: "With Werewolf",
      slider: "Compare the two screens",
      sliderValue: "{n}% default AI",
      beforeNotes: [
        "Gradients, glow and emoji everywhere, a new hex for every card, and no dark mode.",
        "Every card and every pill has its own color, so nothing stands out.",
        "Four header buttons and a filter row push the contacts down.",
      ],
      afterNotes: [
        "Every color is a token, so the screen follows your theme and dark mode.",
        "Charts in token colors; in the table only lead type and status carry color.",
        "One primary action, and the numbers start right under the title.",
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
        { id: "cli", title: "CLI", text: "One command sets up tokens and rules." },
        {
          id: "rules",
          title: "Agent rules",
          text: "Rules your agent reads before it touches UI.",
        },
        { id: "mcp", title: "MCP", text: "Your agent looks components up instead of guessing." },
      ],
      cli: { done: ["Tokens ready", "Agent rules written", "Components can be added"] },
      rules: [
        "Use alias tokens. Never hardcode a color.",
        "Pick one size per region.",
        "Hover and pressed are overlays.",
      ],
      mcp: { call: 'get_component("button")', reply: "props, variants, tokens, examples" },
      demo: {
        mode: "Sample mode",
        dark: "Dark",
        light: "Light",
      },
    },
    dashboard: {
      label: "Sample CRM screen built with Werewolf",
      workspace: "Kestrel CRM",
      nav: {
        today: "Today",
        contacts: "Contacts",
        workflows: "Workflows",
        messages: "Messages",
        activities: "Activities",
        deals: "Deals",
        reports: "Reports",
        settings: "Settings",
      },
      lists: {
        title: "Contact list",
        items: {
          all: "All contacts",
          people: "People",
          companies: "Companies",
          important: "Marked important",
          recentlyViewed: "Recently viewed",
          recentlyAdded: "Recently added",
          recentlyContacted: "Recently contacted",
          stayInTouch: "Stay in touch",
          removed: "Removed contacts",
        },
      },
      workflows: { title: "In workflows", items: ["In any workflow", "New leads pipeline"] },
      segments: { title: "My segments", items: ["CEOs"], add: "Add segment" },
      tags: { title: "Tags", items: ["CEO", "Partner", "Q4"] },
      breadcrumb: "Contacts",
      search: "Search contacts",
      notifications: "Notifications",
      actions: { import: "Import", addCompany: "Add company", addPerson: "Add person" },
      stats: {
        title: "Key numbers",
        labels: { total: "Total contacts", customers: "Customers", proposal: "In proposal", unassigned: "Unassigned" },
        comparison: "vs last week",
      },
      pipeline: {
        title: "Pipeline",
        statuses: { lead: "Lead", contacted: "Contacted", qualified: "Qualified", proposal: "Proposal", demo: "Demo" },
      },
      types: {
        title: "Contact types",
        items: { customer: "Customer", investor: "Investor", lead: "Lead", analyst: "Analyst" },
      },
      owners: { title: "Owners", unassigned: "Unassigned" },
      followups: {
        title: "Stay in touch",
        items: { quote: "Send the renewal quote", demo: "Book a demo", proposal: "Follow up on the proposal", checkin: "Check in after the demo" },
        due: { today: "Today", tomorrow: "Tomorrow", friday: "Fri", monday: "Mon" },
      },
      contacts: {
        title: "Contacts",
        columns: { name: "Name", type: "Lead type", status: "Lead status", owner: "Owner" },
        noDomain: "No domain",
        showing: "{n} of {total}",
      },
    },
    playground: {
      title: "Try a theme on this page",
      text: "Pick a mode, or open Customize for accent, gray tint and radius. The screen below, and the whole site, follow.",
    },
    pro: {
      title: "Whole screens, ready to ship",
      text: "Pro adds complete screens built only from Werewolf components and tokens. Each one follows your theme, in light and dark.",
      cta: "Explore Pro",
      screensLabel: "Pro screens",
      screens: {
        activity: "Product activity",
        business: "Business review",
        conversion: "Conversion and retention",
        effects: "Effects",
      },
      details: {
        activity: "Active users, events and the people behind them.",
        business: "Revenue, goals and the orders that made them.",
        conversion: "Funnels, cohorts and who stays.",
        effects: "Aurora, shimmer, glow, spotlight and motion, ready to switch on.",
      },
      badge: "Pre-sale open",
      counter: "{n} of {total}",
      effects: {
        aurora: { name: "Aurora", text: "A slow wash of color behind a hero or a footer." },
        shimmer: { name: "Shimmer", text: "Light that runs across one word." },
        glow: { name: "Glow", text: "A soft halo around the main action." },
        spotlight: { name: "Spotlight", text: "A light that follows the pointer." },
        magnetic: { name: "Magnetic", text: "A button that leans toward the pointer." },
        grain: { name: "Grain", text: "Fine film grain over a surface." },
      },
      effectsOff: "The effects play with Pro.",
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
          a: "Easiest way: copy the prompt above into your AI tool and let it run `init`. Components need React 19 and Tailwind CSS v4 in a React TypeScript app, such as Next.js or Vite. Tokens also export to CSS, JSON, SwiftUI and Compose.",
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
    secondary: "Xem các component",
    setup: { title: "Cài đặt ngay trong agent của bạn" },
    requirements: {
      title: "Init kiểm tra app của bạn có:",
      summary:
        "App cần Node.js 20+, React 19, Tailwind CSS v4, import alias trong `tsconfig.json` và một lockfile.",
      items: [
        "Node.js 20 trở lên, và một lockfile của npm, pnpm, yarn hoặc bun",
        "React 19 và Tailwind CSS v4 trong `package.json`, đã cài",
        'Một file CSS có `@import "tailwindcss";` (`app/globals.css` với Next.js, `src/index.css` với Vite), hoặc truyền `--css <file>`',
        'Import alias trong `tsconfig.json` hoặc `jsconfig.json`, ví dụ `"@/*": ["./src/*"]`',
        "Chạy trong thư mục app, không phải workspace root, hoặc truyền `--cwd <app>`",
      ],
      link: "Xem đủ yêu cầu",
    },
    migrate: {
      label: "App của bạn",
      newApp: "App mới",
      existingApp: "App có sẵn",
      text: "Werewolf có thể áp dụng vào app đang chạy, nhưng sẽ làm thay đổi giao diện của app. Chuyển đổi đến đâu là do bạn chọn. Phần hướng dẫn liệt kê đầy đủ các rủi ro kèm cách khắc phục.",
      items: [
        "Màu sắc, bo góc và đổ bóng mặc định của Tailwind sẽ không còn tác dụng cho đến khi bạn ánh xạ lại hoặc thay thế chúng.",
        "Trang dùng font và style nền của Werewolf, và tạm thời mặc định chế độ tối cho tới bản CLI tiếp theo.",
        "Các component trùng tên vẫn được giữ nguyên cho đến khi bạn chủ động chọn thay thế.",
      ],
      cta: "Đọc hướng dẫn chuyển app",
    },
    prompt: {
      lead: "Dán đoạn này vào AI agent bạn đang dùng. Nó tự cài phần còn lại.",
      agentsLabel: "AI agent của bạn",
      other: "Khác",
      copy: "Copy prompt",
      copied: "Đã copy",
      copyFailed: "Không copy được. Prompt đã được chọn sẵn, nhấn Cmd+C hoặc Ctrl+C.",
      terminal: "Thích dùng terminal?",
    },
    worksWith: "Dùng được với Cursor, Claude Code, Codex, Copilot, Windsurf, Gemini CLI và Cline",
    intro: {
      title: "Cùng một prompt, khác hẳn kết quả.",
      text: "Một màn danh bạ từ cùng một prompt. Kéo thanh ở giữa: bên trái là UI AI tự làm, bên phải là cùng prompt đó có cài Werewolf.",
      before: "AI tự làm",
      after: "Có Werewolf",
      slider: "So sánh hai màn hình",
      sliderValue: "{n}% bản AI tự làm",
      beforeNotes: [
        "Gradient, glow và emoji khắp nơi, mỗi thẻ một mã hex, không có dark mode.",
        "Thẻ nào, nhãn nào cũng có màu riêng, nên không có gì nổi lên.",
        "Bốn nút ở đầu trang và một hàng bộ lọc đẩy danh bạ xuống dưới.",
      ],
      afterNotes: [
        "Mọi màu đều là token, nên màn hình theo theme và dark mode của bạn.",
        "Biểu đồ dùng màu token; trong bảng chỉ loại và trạng thái có màu.",
        "Một hành động chính, và số liệu bắt đầu ngay dưới tiêu đề.",
      ],
    },
    inside: {
      title: "Có gì bên trong",
      cards: [
        { id: "tokens", title: "Tokens", text: "Màu, bo góc, khoảng cách theo vai trò, đổi theme không vỡ." },
        { id: "cli", title: "CLI", text: "Một lệnh là có token và luật." },
        { id: "rules", title: "Luật cho agent", text: "Luật agent đọc trước khi động vào UI." },
        { id: "mcp", title: "MCP", text: "Agent tra đúng component thay vì đoán." },
      ],
      cli: { done: ["Token đã sẵn sàng", "Đã ghi luật cho agent", "Có thể thêm component"] },
      rules: ["Dùng alias token. Không hardcode màu.", "Mỗi vùng chọn một size.", "Hover và pressed là lớp phủ."],
      mcp: { call: 'get_component("button")', reply: "props, variants, tokens, examples" },
      demo: {
        mode: "Chế độ mẫu",
        dark: "Tối",
        light: "Sáng",
      },
    },
    dashboard: {
      label: "Màn CRM mẫu làm bằng Werewolf",
      workspace: "Kestrel CRM",
      nav: {
        today: "Hôm nay",
        contacts: "Liên hệ",
        workflows: "Quy trình",
        messages: "Tin nhắn",
        activities: "Hoạt động",
        deals: "Giao dịch",
        reports: "Báo cáo",
        settings: "Cài đặt",
      },
      lists: {
        title: "Danh sách liên hệ",
        items: {
          all: "Tất cả liên hệ",
          people: "Cá nhân",
          companies: "Công ty",
          important: "Quan trọng",
          recentlyViewed: "Xem gần đây",
          recentlyAdded: "Thêm gần đây",
          recentlyContacted: "Liên hệ gần đây",
          stayInTouch: "Giữ liên lạc",
          removed: "Đã xoá",
        },
      },
      workflows: { title: "Trong quy trình", items: ["Mọi quy trình", "Pipeline lead mới"] },
      segments: { title: "Phân khúc của tôi", items: ["CEO"], add: "Thêm phân khúc" },
      tags: { title: "Thẻ", items: ["CEO", "Đối tác", "Q4"] },
      breadcrumb: "Liên hệ",
      search: "Tìm liên hệ",
      notifications: "Thông báo",
      actions: { import: "Nhập", addCompany: "Thêm công ty", addPerson: "Thêm người" },
      stats: {
        title: "Số liệu chính",
        labels: { total: "Tổng liên hệ", customers: "Khách hàng", proposal: "Đang báo giá", unassigned: "Chưa giao" },
        comparison: "so với tuần trước",
      },
      pipeline: {
        title: "Pipeline",
        statuses: { lead: "Lead", contacted: "Đã liên hệ", qualified: "Đủ điều kiện", proposal: "Báo giá", demo: "Demo" },
      },
      types: {
        title: "Loại liên hệ",
        items: { customer: "Khách hàng", investor: "Nhà đầu tư", lead: "Lead", analyst: "Phân tích" },
      },
      owners: { title: "Người phụ trách", unassigned: "Chưa giao" },
      followups: {
        title: "Cần liên hệ lại",
        items: { quote: "Gửi báo giá gia hạn", demo: "Đặt lịch demo", proposal: "Hỏi lại về báo giá", checkin: "Hỏi thăm sau demo" },
        due: { today: "Hôm nay", tomorrow: "Ngày mai", friday: "Th 6", monday: "Th 2" },
      },
      contacts: {
        title: "Danh bạ",
        columns: { name: "Tên", type: "Loại", status: "Trạng thái", owner: "Phụ trách" },
        noDomain: "Chưa có tên miền",
        showing: "{n} / {total}",
      },
    },
    playground: {
      title: "Thử theme ngay trên trang này",
      text: "Chọn chế độ sáng tối, hoặc mở Tùy chỉnh để đổi accent, độ ám xám và bo góc. Màn hình bên dưới, và cả trang, đổi theo.",
    },
    pro: {
      title: "Nguyên màn hình, sẵn sàng ship",
      text: "Pro có sẵn các màn hình hoàn chỉnh, chỉ dùng component và token của Werewolf. Màn nào cũng theo theme của bạn, cả sáng lẫn tối.",
      cta: "Xem Pro",
      screensLabel: "Màn hình Pro",
      screens: {
        activity: "Hoạt động sản phẩm",
        business: "Báo cáo kinh doanh",
        conversion: "Chuyển đổi và giữ chân",
        effects: "Hiệu ứng",
      },
      details: {
        activity: "Người dùng hoạt động, sự kiện và ai đứng sau chúng.",
        business: "Doanh thu, mục tiêu và các đơn hàng tạo nên chúng.",
        conversion: "Phễu chuyển đổi, cohort và ai ở lại.",
        effects: "Aurora, shimmer, glow, spotlight và chuyển động, bật là có.",
      },
      badge: "Đang mở bán trước",
      counter: "{n} / {total}",
      effects: {
        aurora: { name: "Aurora", text: "Một lớp màu trôi chậm sau hero hay footer." },
        shimmer: { name: "Shimmer", text: "Vệt sáng lướt qua một chữ." },
        glow: { name: "Glow", text: "Quầng sáng nhẹ quanh nút chính." },
        spotlight: { name: "Spotlight", text: "Vùng sáng chạy theo con trỏ." },
        magnetic: { name: "Magnetic", text: "Nút hơi nghiêng về phía con trỏ." },
        grain: { name: "Grain", text: "Lớp hạt phim mịn phủ lên bề mặt." },
      },
      effectsOff: "Hiệu ứng chạy khi có Pro.",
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
          a: "Một design system làm cho việc build bằng AI. Có token, component và luật để agent làm theo.",
        },
        {
          q: "Dùng với AI tool nào?",
          a: "`init` tạo luật cho Cursor, Claude Code, Codex, Copilot, Windsurf, Gemini CLI và Cline.",
        },
        {
          q: 'Sao không prompt "làm đẹp vào" là xong?',
          a: "Prompt đó mỗi lần ra một kiểu. Werewolf đưa agent cùng một bộ luật, nên màn thứ 10 vẫn khớp màn đầu tiên.",
        },
        { q: "Có cần biết design không?", a: "Không. Phần quyết định design đã nằm sẵn trong token và luật." },
        {
          q: "Bắt đầu thế nào, cần stack gì?",
          a: "Cách dễ nhất: copy prompt ở trên dán vào AI tool, để nó tự chạy `init`. Component cần React 19 và Tailwind CSS v4 trong một app React TypeScript, ví dụ Next.js hoặc Vite. Token còn xuất được ra CSS, JSON, SwiftUI và Compose.",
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
          { type: "p", text: c.prompt.terminal },
          { type: "code", code: INIT_COMMAND, lang: "bash" },
          { type: "code", code: "npx werewolf-ui mcp", lang: "bash" },
          { type: "p", text: c.requirements.title },
          { type: "list", items: c.requirements.items },
          { type: "p", text: `[${c.requirements.link}](/docs/installation)` },
        ],
      },
      {
        id: "existing-app",
        title: c.migrate.existingApp,
        blocks: [
          { type: "p", text: c.migrate.text },
          { type: "list", items: c.migrate.items },
          { type: "p", text: `[${c.migrate.cta}](/docs/migration)` },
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
