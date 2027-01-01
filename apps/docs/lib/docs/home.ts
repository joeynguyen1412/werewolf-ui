import { AGENT_BRIDGE_COMPONENT_COUNT } from "@/lib/agent-bridge-coverage"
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

export const AGENTS = [
  { id: "claude", label: "Claude Code" },
  { id: "cursor", label: "Cursor" },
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

export const PRO_SCREENS = ["files", "cash-health", "board", "effects"] as const
/** The Pro screens drawn live from /pro; the last item is the effects board, drawn on this page. */
export const PRO_EFFECTS = ["aurora", "shimmer", "glow", "spotlight", "magnetic", "grain"] as const
export type ProEffect = (typeof PRO_EFFECTS)[number]
export type ProScreen = (typeof PRO_SCREENS)[number]

/**
 * What the AXIS runs of December 12, 2026 left in the code, from docs/axis/2026-12-12-baseline-beta9.md: the plain
 * Tailwind setup and the one with the skill, the MCP server and a final `lint --fix`. `runs` is finished runs.
 */
export const AXIS_RESULT = {
  plain: { runs: 36, colors: 718, lint: 5690 },
  werewolf: { runs: 35, colors: 0, lint: 0 },
} as const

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
  /** The agents `init` writes rules for, in plain text under the hero actions. */
  worksWith: { label: string; agents: string[]; /** Small print under the names: they belong to their owners. */ notice: string }
  /** The chat in the hero: what the person asks and what the agent answers. A picture, never read out. */
  chat: { you: string; agent: string; placeholder: string; send: string; prompt: string; reply: string }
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
  /** The measured result under the illustrated comparison. The numbers are AXIS_RESULT. */
  proof: {
    title: string
    text: string
    /** Names the table for screen readers. */
    caption: string
    plain: string
    werewolf: string
    /** "{n}" is the number of finished runs. */
    runs: string
    rows: Record<"colors" | "lint", string>
    note: string
    link: string
  }
  inside: {
    rules: string[]
    mcp: { call: string; reply: string }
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
  /** The sentence between the comparison and the agent loop; its words light up as the section scrolls. */
  bridge: { title: string; text: string }
  /** The four moves an agent makes, each with the session panel it shows. Replaces "What's in the box" on the page. */
  loop: {
    title: string
    text: string
    stepsLabel: string
    /** "{n}" is the step, "{total}" the count. */
    counter: string
    steps: { title: string; text: string; tab: string }[]
    session: {
      written: string
      agent: string
      read: string
      ready: string
      done: string
      /** "{n}" is the component count. */
      components: string
      buttonRule: string
      variant: string
      size: string
      token: string
      dark: string
      light: string
      error: string
      lintMessage: string
      lintClean: string
    }
  }
  /** The agent-bridge and offline MCP section: three illustrated cards for structured snapshots, safety and local MCP. */
  agentBridge: {
    title: string
    text: string
    pillars: { title: string; text: string }[]
    visual: {
      controlName: string
      secretLabel: string
      omitted: string
      readOnly: string
      allow: string
      localLabel: string
    }
    tools: {
      buildLabel: string
      browserLabel: string
      docsLink: string
    }
  }
  /** The theme section: the page's real theme, driven from three choices. */
  seed: {
    title: string
    text: string
    accents: Record<"neutral" | "blue" | "purple" | "green" | "orange" | "pink", string>
    commandLabel: string
    contrast: {
      title: string
      accent: string
      primary: string
      secondary: string
      fail: string
    }
    demo: {
      title: string
      status: string
      publish: string
      requests: string
      quota: string
      preview: string
      production: string
      autoDeploy: string
      strictChecks: string
      webhookLabel: string
      notifyFailure: string
      reset: string
      save: string
      checksTitle: string
      checks: { name: string; meta: string; status: string; variant: "success" | "info" | "warning" | "purple" }[]
    }
  }
  /** `title` holds "{n}", the number of components. */
  wall: {
    title: string
    text: string
    /** Over each group of frameworks. "{native}" is how many components generate for iOS and Android. */
    frameworks: { web: string; native: string }
    samples: Record<
      | "cancel" | "getStarted" | "email" | "emailPlaceholder" | "notifications" | "paid" | "due" | "failed" | "beta"
      | "grid" | "list" | "board" | "alertTitle" | "alertText" | "volume" | "uploading" | "remember" | "revenue"
      | "previous" | "bubble" | "rating" | "code",
      string
    >
  }
  /** One spec, three outputs. Code comes from the spec itself; these are the words around it. */
  platforms: {
    title: string
    text: string
    source: string
    specFile: string
    sizes: { web: string; native: string }
    fields: { name: string; variant: string; native: string }
    native: { ios: string; android: string }
  }
  /** One Combobox interaction, pictured in React, Vue and Svelte. `text` holds "{n}", the number of scenarios. */
  behavior: {
    title: string
    text: string
    /** The two steps, each followed by the keys on a key cap. */
    type: string
    press: string
    /** The pictures' text alternatives. "{framework}" is the framework pictured. */
    alt: { typed: string; picked: string }
    caption: string
    link: string
  }
  pro: {
    title: string
    text: string
    cta: string
    screensLabel: string
    /** The link over each screenshot, to that screen on the Pro site. "{name}" is the screen's name. */
    open: string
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
  /** The latest posts above the questions; the section is left out while no post is published. */
  blog: { title: string; all: string }
  faq: { title: string; items: { q: string; a: string }[] }
  banner: { free: string }
}

const copy: Translated<HomeCopy> = {
  en: {
    h1: { before: "The design system built for ", shimmer: "Agent Experience", after: "." },
    subhead: "Context, MCP tools, role tokens and deterministic checks for AI coding agents. Every screen ships designed from the first prompt.",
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
        "The page takes Werewolf's font and base styles, and the color mode follows your app.",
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
    chat: {
      you: "You",
      agent: "Agent",
      placeholder: "Message your agent",
      send: "Send",
      prompt: "Build a CRM dashboard for my contacts.",
      reply: "Done: six blocks, all from Werewolf tokens and components.",
    },
    worksWith: {
      label: "Works with",
      agents: ["Cursor", "Claude Code", "Codex", "Copilot", "Windsurf", "Gemini CLI", "Cline"],
      notice: "All product names and logos belong to their respective owners. Their use here does not mean affiliation or endorsement.",
    },
    intro: {
      title: "Same prompt. Different result.",
      text: "One contacts screen from one prompt. Drag the handle: left is what your AI ships by default, right is the same prompt with Werewolf installed. This is an illustrative example, not a measured result.",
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
    proof: {
      title: "Measured over 108 agent runs.",
      text: "Three coding agents built four React screens, three times each, in three setups: plain Tailwind, Werewolf, and Werewolf with its skill and MCP server. This is what the first and the last left in the code.",
      caption: "Hardcoded colors and lint errors left in the code, by setup",
      plain: "Plain Tailwind",
      werewolf: "Werewolf, skill and MCP",
      runs: "{n} finished runs",
      rows: { colors: "Hardcoded colors", lint: "Lint errors" },
      note: "Counted with Werewolf's own linter, which the agents in the last setup were told to run before finishing. The AXIS score was 96 out of 100 in every setup, and runs with Werewolf took longer.",
      link: "Read the benchmark",
    },
    inside: {
      rules: [
        "Use alias tokens. Never hardcode a color.",
        "Pick one size per region.",
        "Hover and pressed are overlays.",
      ],
      mcp: { call: 'get_component("button")', reply: "props, variants, tokens, examples" },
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
    bridge: {
      title: "Screen 10 matches screen 1.",
      text: "A prompt alone gives a different look every time. Werewolf gives your agent the same context, tools and checks every time.",
    },
    loop: {
      title: "What your agent does differently",
      text: "Four moves between your prompt and the screen. Werewolf changes each one.",
      stepsLabel: "Steps",
      counter: "Step {n} of {total}",
      steps: [
        {
          title: "Reads the rules",
          text: "init writes a design skill and a block in AGENTS.md. The agent reads both before it writes UI.",
          tab: "AGENTS.md",
        },
        {
          title: "Looks components up",
          text: "The MCP server returns props, variants, tokens and examples, so the agent stops guessing.",
          tab: "MCP: werewolf-ui",
        },
        {
          title: "Writes with role tokens",
          text: "Colors, sizes and radii come from tokens named by role. No hex, no one-off values.",
          tab: "src/contacts/pipeline.tsx",
        },
        {
          title: "Gets checked",
          text: "lint flags what slipped through. check opens the page at two sizes, in dark and light.",
          tab: "Terminal",
        },
      ],
      session: {
        written: "Written by npx werewolf-ui init",
        agent: "agent",
        read: "Read",
        ready: "The rules are in context before the first line of UI.",
        done: "Done",
        components: "{n} components",
        buttonRule: "Use one solid button per view for the main action.",
        variant: "variant",
        size: "size",
        token: "token",
        dark: "dark",
        light: "light",
        error: "error",
        lintMessage: "A hardcoded color where a semantic color token is required.",
        lintClean: "0 errors",
      },
    },
    agentBridge: {
      title: "Your agent doesn't just write the UI. It can operate it.",
      text: `${AGENT_BRIDGE_COMPONENT_COUNT} Werewolf components expose their name, state and actions through AgentBridge. The local MCP server reads a structured snapshot and invokes the components' own handlers: no screenshots, no DOM guessing.`,
      pillars: [
        {
          title: "Structured snapshot",
          text: "Fields, buttons, menus, dialogs, tables, trees and navigation links report their accessible name, live state and valid actions as JSON.",
        },
        {
          title: "Safe by default",
          text: "Read-only until your app passes allow, which sees the risk of submit and delete actions and of anything you mark as payment. Password, payment, OTP fields and anything inside data-agent-sensitive are never listed.",
        },
        {
          title: "8 offline MCP tools",
          text: "Runs locally over stdio against localhost, with no API key and no hosted proxy. From specs, themes and lint to check_page and operate_page.",
        },
      ],
      visual: {
        controlName: "Email alerts",
        secretLabel: "API secret",
        omitted: "Omitted",
        readOnly: "read-only",
        allow: "allow",
        localLabel: "localhost, stdio",
      },
      tools: {
        buildLabel: "Build-time (6 read-only)",
        browserLabel: "Localhost browser (2)",
        docsLink: "Read MCP docs",
      },
    },
    seed: {
      title: "One seed. The whole theme.",
      text: "Three choices generate every value for dark and light: accent, gray tint and radius. The generator checks contrast and refuses to build a theme that fails. Try it: this page follows.",
      accents: { neutral: "Neutral", blue: "Blue", purple: "Purple", green: "Green", orange: "Orange", pink: "Pink" },
      commandLabel: "The same theme in your project",
      contrast: {
        title: "Contrast, checked on every build",
        accent: "Text on accent",
        primary: "Primary text on page",
        secondary: "Secondary text on surface",
        fail: "Fail",
      },
      demo: {
        title: "Deployments",
        status: "Live",
        publish: "Publish",
        requests: "API requests",
        quota: "Monthly quota, 68%",
        preview: "Preview",
        production: "Production",
        autoDeploy: "Auto-deploy",
        strictChecks: "Strict checks",
        webhookLabel: "Webhook URL",
        notifyFailure: "Notify team when a check fails",
        reset: "Reset",
        save: "Save",
        checksTitle: "Recent checks",
        checks: [
          { name: "Release v2.4.0", meta: "main, 2m ago", status: "Passed", variant: "success" },
          { name: "Token contrast", meta: "dark and light", status: "Verified", variant: "info" },
          { name: "MCP catalog", meta: "offline specs", status: "Synced", variant: "purple" },
          { name: "Native specs", meta: "iOS and Android", status: "Queued", variant: "warning" },
        ],
      },
    },
    wall: {
      title: "{n} components. One command each.",
      text: "Real source code, styled only with semantic tokens. Each one ships with a machine-readable JSON spec your agent can query.",
      frameworks: { web: "Web", native: "iOS and Android, {native} components" },
      samples: {
        cancel: "Cancel",
        getStarted: "Get started",
        email: "Email",
        emailPlaceholder: "you@example.com",
        notifications: "Email notifications",
        paid: "Paid",
        due: "Due",
        failed: "Failed",
        beta: "Beta",
        grid: "Grid",
        list: "List",
        board: "Board",
        alertTitle: "Your workspace is ready",
        alertText: "Invite a teammate to start reviewing.",
        volume: "Volume",
        uploading: "Uploading report.pdf",
        remember: "Remember me",
        revenue: "Revenue",
        previous: "vs. previous month",
        bubble: "Sure, sending it now.",
        rating: "Rating",
        code: "Verification code",
      },
    },
    platforms: {
      title: "One spec. Web, iOS and Android.",
      text: "Every component has a machine-readable JSON spec. For {native} of the {n}, the same spec also generates a SwiftUI view and a Compose function, real source code in your project. Tokens export with the same role names.",
      source: "Source",
      specFile: "components/{name}.spec.json",
      sizes: { web: "md, 32px with a mouse", native: "md, 36px on touch" },
      fields: { name: "name", variant: "variant", native: "native" },
      native: { ios: "ios: stable", android: "android: stable" },
    },
    behavior: {
      title: "Same keys. Same result.",
      text: "{n} shared scenarios test NumberInput, SortableList, Combobox and ten more components in React, Vue, Svelte and, in part, Angular, in unit tests and in Chromium.",
      type: "Type",
      press: "Press",
      alt: {
        typed: "{framework} Combobox after typing da: the list shows Đà Nẵng and Đà Lạt.",
        picked: "{framework} Combobox after pressing Enter: the field holds Đà Nẵng.",
      },
      caption: "In Combobox, typing without accents finds Đà Nẵng. Each picture is that framework's own component, taken in Chromium.",
      link: "How it is tested",
    },
    pro: {
      title: "Whole apps, ready to ship",
      text: "Templates add complete apps built only from Werewolf components and tokens. Each one follows your theme, in light and dark.",
      cta: "Explore Templates",
      screensLabel: "Template screens",
      open: "Open {name} in Templates",
      screens: {
        files: "File browser",
        "cash-health": "Cash flow",
        board: "Task board",
        effects: "Effects",
      },
      details: {
        files: "Folders and files in a grid or a list.",
        "cash-health": "Money in, money out and the bills to approve.",
        board: "List, board and timeline over one set of tasks.",
        effects: "Aurora, shimmer, glow, spotlight and motion, ready to switch on.",
      },
      badge: "Available",
      counter: "{n} of {total}",
      effects: {
        aurora: { name: "Aurora", text: "A slow wash of color behind a hero or a footer." },
        shimmer: { name: "Shimmer", text: "Light that runs across one word." },
        glow: { name: "Glow", text: "A soft halo around the main action." },
        spotlight: { name: "Spotlight", text: "A light that follows the pointer." },
        magnetic: { name: "Magnetic", text: "A button that leans toward the pointer." },
        grain: { name: "Grain", text: "Fine film grain over a surface." },
      },
      effectsOff: "The effects play with Templates.",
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
    blog: { title: "From the blog", all: "All posts" },
    faq: {
      title: "Questions",
      items: [
        {
          q: "What is Werewolf?",
          a: "An agent-ready design system. It gives AI coding agents machine-readable tokens, component specs, design rules, an offline MCP server and deterministic checks so UI stays consistent from screen 1 to screen 100.",
        },
        {
          q: "What is Agent Experience (AX)?",
          a: "Just as UX shapes how people use software and DX shapes how developers build it, AX shapes how AI agents read, reason about and verify your codebase. For UI, good AX means your agent has clear context, structured tools and automated checks instead of guessing styles from prose.",
        },
        {
          q: "Which AI tools does it work with?",
          a: "`init` creates rules for Cursor, Claude Code, Codex, Copilot, Windsurf, Gemini CLI and Cline.",
        },
        {
          q: 'Why not just prompt "make it look nice"?',
          a: "Prose prompts produce a different layout and palette every run. An agent-ready design system replaces guesswork with shared rules, role tokens, MCP lookups and lint checks so screen 10 matches screen 1.",
        },
        { q: "Do I need to know design?", a: "No. The design decisions are already in the tokens and rules." },
        {
          q: "How do I start, and what stack does it need?",
          a: "Easiest way: copy the prompt above into your AI tool and let it run `init`. Components need React 19 and Tailwind CSS v4 in a React TypeScript app, such as Next.js or Vite; the components that have a Vue, Svelte or Angular version also install in a Vue, Nuxt, Svelte, SvelteKit or Angular app. Tokens also export to CSS, JSON, SwiftUI and Compose, and components that have a native version generate as SwiftUI and Compose from the same specs.",
        },
        {
          q: "What's free and what's paid?",
          a: "Tokens, components, the CLI and the MCP server are free under MIT. Templates are paid: whole apps, page blocks and effects, bought once on the Templates page.",
        },
      ],
    },
    banner: { free: "Tokens, specs, components, CLI and the MCP server are free under MIT." },
  },
  vi: {
    h1: { before: "Design system xây cho ", shimmer: "Agent Experience", after: "." },
    subhead: "Ngữ cảnh, MCP tools, role token và kiểm tra tự động cho AI coding agent. Mọi màn hình đều chỉn chu ngay từ prompt đầu tiên.",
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
        "Trang dùng font và style nền của Werewolf, và chế độ màu theo app của bạn.",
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
    chat: {
      you: "Bạn",
      agent: "Agent",
      placeholder: "Nhắn cho agent",
      send: "Gửi",
      prompt: "Làm một dashboard CRM cho danh sách liên hệ của tôi.",
      reply: "Xong: sáu khối, đều từ token và component của Werewolf.",
    },
    worksWith: {
      label: "Dùng được với",
      agents: ["Cursor", "Claude Code", "Codex", "Copilot", "Windsurf", "Gemini CLI", "Cline"],
      notice: "Mọi tên sản phẩm và logo thuộc về chủ sở hữu tương ứng. Việc nhắc đến ở đây không có nghĩa là liên kết hay được họ xác nhận.",
    },
    intro: {
      title: "Cùng một prompt, khác hẳn kết quả.",
      text: "Một màn danh bạ từ cùng một prompt. Kéo thanh ở giữa: bên trái là UI AI tự làm, bên phải là cùng prompt đó có cài Werewolf. Đây là ví dụ minh họa, không phải kết quả đo được.",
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
    proof: {
      title: "Đo qua 108 lần chạy agent.",
      text: "Ba coding agent dựng bốn màn hình React, mỗi màn ba lần, với ba cấu hình: Tailwind thuần, Werewolf, và Werewolf kèm skill và MCP server. Đây là những gì cấu hình đầu và cấu hình cuối để lại trong code.",
      caption: "Số màu viết cứng và lỗi lint còn lại trong code, theo cấu hình",
      plain: "Tailwind thuần",
      werewolf: "Werewolf, skill và MCP",
      runs: "{n} lần chạy xong",
      rows: { colors: "Màu viết cứng", lint: "Lỗi lint" },
      note: "Đếm bằng chính linter của Werewolf, và agent ở cấu hình cuối được dặn chạy linter trước khi kết thúc. Điểm AXIS là 96 trên 100 ở cả ba cấu hình, và các lần chạy có Werewolf tốn nhiều thời gian hơn.",
      link: "Đọc bài đo",
    },
    inside: {
      rules: ["Dùng alias token. Không hardcode màu.", "Mỗi vùng chọn một size.", "Hover và pressed là lớp phủ."],
      mcp: { call: 'get_component("button")', reply: "props, variants, tokens, examples" },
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
    bridge: {
      title: "Màn 10 khớp màn 1.",
      text: "Chỉ một prompt thì mỗi lần ra một kiểu. Werewolf đưa agent cùng một bộ ngữ cảnh, công cụ và kiểm tra, lần nào cũng vậy.",
    },
    loop: {
      title: "Agent của bạn làm khác đi thế nào",
      text: "Bốn bước từ prompt đến màn hình. Werewolf thay đổi cả bốn.",
      stepsLabel: "Các bước",
      counter: "Bước {n}/{total}",
      steps: [
        {
          title: "Đọc luật",
          text: "init ghi một design skill và một khối trong AGENTS.md. Agent đọc cả hai trước khi viết UI.",
          tab: "AGENTS.md",
        },
        {
          title: "Tra component",
          text: "MCP server trả về props, variants, token và ví dụ, nên agent không phải đoán.",
          tab: "MCP: werewolf-ui",
        },
        {
          title: "Viết bằng token theo vai trò",
          text: "Màu, size và bo góc lấy từ token đặt tên theo vai trò. Không hex, không giá trị làm riêng.",
          tab: "src/contacts/pipeline.tsx",
        },
        {
          title: "Được kiểm tra",
          text: "lint bắt những gì lọt qua. check mở trang ở hai kích thước, ở dark và light.",
          tab: "Terminal",
        },
      ],
      session: {
        written: "Do npx werewolf-ui init ghi",
        agent: "agent",
        read: "Đọc",
        ready: "Luật đã nằm trong ngữ cảnh trước dòng UI đầu tiên.",
        done: "Xong",
        components: "{n} component",
        buttonRule: "Mỗi view dùng một nút solid cho hành động chính.",
        variant: "variant",
        size: "size",
        token: "token",
        dark: "dark",
        light: "light",
        error: "lỗi",
        lintMessage: "Màu hardcode ở chỗ cần color token theo ngữ nghĩa.",
        lintClean: "0 lỗi",
      },
    },
    agentBridge: {
      title: "Agent không chỉ viết UI. Agent vận\u00a0hành được nó.",
      text: `${AGENT_BRIDGE_COMPONENT_COUNT} component của Werewolf khai báo tên, trạng thái và hành động qua AgentBridge. MCP server chạy cục bộ đọc snapshot dạng JSON và gọi thẳng handler của component: không chụp ảnh màn hình, không đoán DOM.`,
      pillars: [
        {
          title: "Snapshot có cấu trúc",
          text: "Trường nhập, nút, menu, dialog, bảng, cây và link điều hướng tự xuất tên accessibility, trạng thái sống và danh sách hành động hợp lệ.",
        },
        {
          title: "An toàn mặc định",
          text: "Chỉ đọc cho tới khi app truyền allow, và allow thấy được rủi ro của nút submit, nút xoá và những gì bạn đánh dấu là thanh toán. Trường mật khẩu, thanh toán, OTP và vùng data-agent-sensitive không bao giờ lọt vào snapshot.",
        },
        {
          title: "8 công cụ MCP cục bộ",
          text: "Chạy stdio ngay trên máy (localhost), không API key, không cloud proxy. Từ spec, theme, lint tới check_page và operate_page.",
        },
      ],
      visual: {
        controlName: "Cảnh báo email",
        secretLabel: "API secret",
        omitted: "Tự ẩn",
        readOnly: "read-only",
        allow: "allow",
        localLabel: "localhost, stdio",
      },
      tools: {
        buildLabel: "Build-time (6 chỉ đọc)",
        browserLabel: "Trình duyệt localhost (2)",
        docsLink: "Xem tài liệu MCP",
      },
    },
    seed: {
      title: "Một seed. Cả theme.",
      text: "Ba lựa chọn tạo ra mọi giá trị cho dark và light: accent, độ ám xám và bo góc. Generator kiểm tra độ tương phản và từ chối build theme không đạt. Thử đi: cả trang này đổi theo.",
      accents: { neutral: "Trung tính", blue: "Xanh dương", purple: "Tím", green: "Xanh lá", orange: "Cam", pink: "Hồng" },
      commandLabel: "Cùng theme này trong dự án của bạn",
      contrast: {
        title: "Độ tương phản, kiểm tra ở mỗi lần build",
        accent: "Chữ trên accent",
        primary: "Chữ chính trên page",
        secondary: "Chữ phụ trên surface",
        fail: "Không đạt",
      },
      demo: {
        title: "Triển khai",
        status: "Đang chạy",
        publish: "Xuất bản",
        requests: "Lượt gọi API",
        quota: "Hạn mức tháng, 68%",
        preview: "Xem trước",
        production: "Production",
        autoDeploy: "Tự động triển khai",
        strictChecks: "Kiểm tra nghiêm ngặt",
        webhookLabel: "Webhook URL",
        notifyFailure: "Báo nhóm khi có lỗi kiểm tra",
        reset: "Đặt lại",
        save: "Lưu",
        checksTitle: "Kiểm tra gần đây",
        checks: [
          { name: "Bản phát hành v2.4.0", meta: "main, 2 phút trước", status: "Đạt", variant: "success" },
          { name: "Tương phản token", meta: "tối và sáng", status: "Đã xác minh", variant: "info" },
          { name: "Catalog MCP", meta: "spec offline", status: "Đã đồng bộ", variant: "purple" },
          { name: "Spec native", meta: "iOS và Android", status: "Đang chờ", variant: "warning" },
        ],
      },
    },
    wall: {
      title: "{n} component. Mỗi cái một lệnh.",
      text: "Mã nguồn thật, chỉ dùng semantic token để tạo style. Mỗi component đi kèm một spec JSON máy đọc được để agent tra cứu.",
      frameworks: { web: "Web", native: "iOS và Android, {native} component" },
      samples: {
        cancel: "Hủy",
        getStarted: "Bắt đầu",
        email: "Email",
        emailPlaceholder: "ban@example.com",
        notifications: "Thông báo qua email",
        paid: "Đã trả",
        due: "Đến hạn",
        failed: "Lỗi",
        beta: "Beta",
        grid: "Lưới",
        list: "Danh sách",
        board: "Bảng",
        alertTitle: "Workspace đã sẵn sàng",
        alertText: "Mời đồng đội vào để cùng duyệt.",
        volume: "Âm lượng",
        uploading: "Đang tải report.pdf",
        remember: "Ghi nhớ tôi",
        revenue: "Doanh thu",
        previous: "so với tháng trước",
        bubble: "Được, mình gửi ngay.",
        rating: "Đánh giá",
        code: "Mã xác minh",
      },
    },
    platforms: {
      title: "Một spec. Web, iOS và Android.",
      text: "Mỗi component có một spec JSON máy đọc được. Với {native} trong {n} component, chính spec đó còn sinh ra view SwiftUI và hàm Compose, là mã nguồn thật nằm trong dự án của bạn. Token xuất ra với cùng tên theo vai trò.",
      source: "Nguồn",
      specFile: "components/{name}.spec.json",
      sizes: { web: "md, 32px khi dùng chuột", native: "md, 36px khi chạm" },
      fields: { name: "name", variant: "variant", native: "native" },
      native: { ios: "ios: stable", android: "android: stable" },
    },
    behavior: {
      title: "Cùng thao tác, cùng kết quả.",
      text: "{n} kịch bản dùng chung kiểm thử NumberInput, SortableList, Combobox và mười component khác trên React, Vue, Svelte và một phần Angular, bằng unit test và trên Chromium.",
      type: "Gõ",
      press: "Bấm",
      alt: {
        typed: "Combobox bản {framework} sau khi gõ da: danh sách hiện Đà Nẵng và Đà Lạt.",
        picked: "Combobox bản {framework} sau khi bấm Enter: ô đã nhận Đà Nẵng.",
      },
      caption: "Trong Combobox, gõ không dấu vẫn tìm ra Đà Nẵng. Mỗi ảnh là component của chính framework đó, chụp trên Chromium.",
      link: "Xem cách kiểm thử",
    },
    pro: {
      title: "Nguyên màn hình, sẵn sàng ship",
      text: "Templates có sẵn các app hoàn chỉnh, chỉ dùng component và token của Werewolf. Màn nào cũng theo theme của bạn, cả sáng lẫn tối.",
      cta: "Xem Templates",
      screensLabel: "Màn hình trong Templates",
      open: "Mở {name} trong Templates",
      screens: {
        files: "Trình duyệt tệp",
        "cash-health": "Dòng tiền",
        board: "Bảng công việc",
        effects: "Hiệu ứng",
      },
      details: {
        files: "Thư mục và tệp, dạng lưới hoặc danh sách.",
        "cash-health": "Tiền vào, tiền ra và các hóa đơn cần duyệt.",
        board: "Danh sách, bảng và tiến độ trên cùng một bộ công việc.",
        effects: "Aurora, shimmer, glow, spotlight và chuyển động, bật là có.",
      },
      badge: "Đã mở bán",
      counter: "{n} / {total}",
      effects: {
        aurora: { name: "Aurora", text: "Một lớp màu trôi chậm sau hero hay footer." },
        shimmer: { name: "Shimmer", text: "Vệt sáng lướt qua một chữ." },
        glow: { name: "Glow", text: "Quầng sáng nhẹ quanh nút chính." },
        spotlight: { name: "Spotlight", text: "Vùng sáng chạy theo con trỏ." },
        magnetic: { name: "Magnetic", text: "Nút hơi nghiêng về phía con trỏ." },
        grain: { name: "Grain", text: "Lớp hạt phim mịn phủ lên bề mặt." },
      },
      effectsOff: "Hiệu ứng chạy khi có Templates.",
    },
    guides: {
      title: "Bắt đầu từ đây",
      cards: [
        { title: "Cài đặt", text: "Thêm Werewolf vào dự án mới hoặc dự án đang có.", href: "/docs/installation" },
        { title: "Nền tảng", text: "Màu, chữ, bo góc và quy tắc đằng sau.", href: "/docs/foundations/colors" },
        { title: "Components", text: "Toàn bộ component kèm ví dụ chạy thật.", href: "/components" },
      ],
    },
    blog: { title: "Từ blog", all: "Xem tất cả bài viết" },
    faq: {
      title: "Câu hỏi",
      items: [
        {
          q: "Werewolf là gì?",
          a: "Một agent-ready design system. Werewolf cung cấp cho AI coding agent hệ token, spec component, luật thiết kế, MCP server offline và bộ kiểm tra tự động để giao diện nhất quán từ màn hình đầu tiên đến màn hình thứ 100.",
        },
        {
          q: "Agent Experience (AX) là gì?",
          a: "Nếu UX là trải nghiệm cho người dùng và DX là trải nghiệm cho lập trình viên, thì AX là trải nghiệm cho AI agent khi đọc, hiểu và kiểm chứng codebase của bạn. Với UI, AX tốt nghĩa là agent có đủ ngữ cảnh, công cụ có cấu trúc và bước kiểm tra tự động thay vì tự đoán style từ lời nhắc.",
        },
        {
          q: "Dùng với AI tool nào?",
          a: "`init` tạo luật cho Cursor, Claude Code, Codex, Copilot, Windsurf, Gemini CLI và Cline.",
        },
        {
          q: 'Sao không prompt "làm đẹp vào" là xong?',
          a: "Prompt bằng văn xuôi mỗi lần lại ra một bố cục và bảng màu khác nhau. Một agent-ready design system thay việc đoán mò bằng bộ luật chung, role token, tra cứu MCP và kiểm tra lint để màn thứ 10 vẫn khớp màn đầu tiên.",
        },
        { q: "Có cần biết design không?", a: "Không. Phần quyết định design đã nằm sẵn trong token và luật." },
        {
          q: "Bắt đầu thế nào, cần stack gì?",
          a: "Cách dễ nhất: copy prompt ở trên dán vào AI tool, để nó tự chạy `init`. Component cần React 19 và Tailwind CSS v4 trong một app React TypeScript, ví dụ Next.js hoặc Vite; các component đã có bản Vue, Svelte hoặc Angular cũng cài được vào app Vue, Nuxt, Svelte, SvelteKit hoặc Angular. Token còn xuất được ra CSS, JSON, SwiftUI và Compose, và component có bản native thì được sinh ra SwiftUI và Compose từ cùng spec.",
        },
        {
          q: "Cái gì miễn phí, cái gì trả phí?",
          a: "Token, component, CLI và MCP server miễn phí theo MIT. Templates là phần trả phí: app hoàn chỉnh, block và hiệu ứng, mua một lần trên trang Templates.",
        },
      ],
    },
    banner: { free: "Token, spec, component, CLI và MCP server miễn phí theo MIT." },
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
        id: "loop",
        title: c.loop.title,
        blocks: [
          { type: "p", text: c.loop.text },
          { type: "list", items: c.loop.steps.map((step) => `**${step.title}.** ${step.text}`) },
        ],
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
