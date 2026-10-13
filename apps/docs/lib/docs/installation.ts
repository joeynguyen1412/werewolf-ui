import { registryItemUrl } from "@/lib/site-url.mjs"
import type { Lang } from "@/lib/i18n"
import type { Doc, Translated } from "./types"

type Copy = {
  title: string
  description: string
  intro: string
  requirements: { title: string; text: string }
  add: { title: string; text: string }
  tokens: { title: string; text: string; note: string }
  agent: { title: string; text: string }
  accent: { title: string; text: string }
  coming: { title: string; text: string }
  byHand: string
}

const copy: Translated<Copy> = {
  en: {
    title: "Installation",
    description: "Add Werewolf to a React and Tailwind project: one command and one import line.",
    intro:
      "Werewolf is a set of tokens and React components. Your project needs both: the tokens give every value, and the components only use the tokens.",
    requirements: {
      title: "1. Requirements",
      text: "React 19 and Tailwind CSS v4.",
    },
    add: {
      title: "2. Add a component",
      text: "This also adds `styles/werewolf.css`, the tokens every component uses, and any other component it needs.",
    },
    tokens: {
      title: "3. Import the tokens once",
      text: 'In your root CSS file, after `@import "tailwindcss"`, import `styles/werewolf.css` with a path relative to that CSS file.',
      note: 'In a Next.js app the root CSS file is usually `app/globals.css`, so the line is `@import "../styles/werewolf.css";`. Do this once. Every component after that just works.',
    },
    agent: {
      title: "4. Give your agent the rules",
      text: "Have your agent read the [design skill](/docs/design-skill) before it writes UI.",
    },
    accent: {
      title: "5. Pick your own accent",
      text: "Use the accent picker in the header, then copy or download the file and replace `styles/werewolf.css`.",
    },
    coming: {
      title: "6. Local CLI alpha",
      text: "Local init, add and theme are implemented for review. This package is not published. Build and install a local tarball from the repository before running these commands. The public registry flow above remains available.",
    },
    byHand: "Prefer to set it up by hand? [Download tokens.css](/tokens.css).",
  },
  vi: {
    title: "Cài đặt",
    description: "Thêm Werewolf vào project React và Tailwind: một lệnh và một dòng import.",
    intro:
      "Werewolf gồm token và component React. Project của bạn cần cả hai: token quyết định mọi giá trị, còn component chỉ dùng token.",
    requirements: { title: "1. Yêu cầu", text: "React 19 và Tailwind CSS v4." },
    add: {
      title: "2. Thêm một component",
      text: "Lệnh này thêm luôn `styles/werewolf.css`, bộ token mà mọi component dùng, cùng các component khác mà nó cần.",
    },
    tokens: {
      title: "3. Import token một lần",
      text: 'Trong file CSS gốc, ngay sau `@import "tailwindcss"`, import `styles/werewolf.css` bằng đường dẫn tính từ file CSS đó.',
      note: 'Với app Next.js, file CSS gốc thường là `app/globals.css`, nên dòng cần thêm là `@import "../styles/werewolf.css";`. Chỉ cần làm một lần, các component cài sau sẽ tự có style.',
    },
    agent: {
      title: "4. Đưa luật cho agent",
      text: "Cho agent đọc [design skill](/docs/design-skill) trước khi viết UI.",
    },
    accent: {
      title: "5. Chọn màu accent riêng",
      text: "Dùng ô chọn màu trên header, rồi copy hoặc tải file về và thay `styles/werewolf.css`.",
    },
    coming: {
      title: "6. Local CLI alpha",
      text: "Local init, add and theme are implemented for review. This package is not published. Build and install a local tarball from the repository before running these commands. The public registry flow above remains available.",
    },
    byHand: "Muốn tự cài tay? [Tải tokens.css](/tokens.css).",
  },
}

export const IMPORT_LINE = '@import "../styles/werewolf.css";'

export function installationDoc(lang: Lang): Doc {
  const c = copy[lang]
  return {
    path: "/docs/installation",
    title: c.title,
    description: c.description,
    intro: c.intro,
    sections: [
      {
        id: "requirements",
        title: c.requirements.title,
        blocks: [{ type: "p", text: c.requirements.text }],
      },
      {
        id: "add-a-component",
        title: c.add.title,
        blocks: [
          {
            type: "code",
            lang: "bash",
            code: `npx shadcn add ${registryItemUrl("button")}`,
          },
          { type: "p", text: c.add.text },
        ],
      },
      {
        id: "import-the-tokens",
        title: c.tokens.title,
        blocks: [
          { type: "p", text: c.tokens.text },
          { type: "code", lang: "css", code: IMPORT_LINE },
          { type: "p", text: c.tokens.note },
        ],
      },
      {
        id: "agent-rules",
        title: c.agent.title,
        blocks: [{ type: "p", text: c.agent.text }],
      },
      {
        id: "accent",
        title: c.accent.title,
        blocks: [{ type: "p", text: c.accent.text }],
      },
      {
        id: "coming",
        title: c.coming.title,
        blocks: [
          { type: "p", text: c.coming.text },
          { type: "code", lang: "bash", code: 'npx werewolf-ui init --yes --json\nnpx werewolf-ui add button input dialog --yes --json\nnpx werewolf-ui theme --accent "<hex>" --yes --json' },
          { type: "p", text: "The alpha requires Node 20+, React 19 and Tailwind CSS v4 in a Next.js app-router or Vite React TypeScript app with compiler aliases. Use --cwd to select the app. Init installs tokens, their CSS import and agent rules. Component APIs remain draft. Consumer lint, platform token export with decided native touch sizing (tokens build) and the five-tool MCP stdio server are available in the installed local tarball. The npm package is not published. Read the CLI README for export commands, seed preservation and rollback limits." },
          { type: "code", lang: "bash", code: 'npx werewolf-ui lint src --json\nnpx werewolf-ui lint src --fix --yes --json' },
          { type: "p", text: "Lint reports static styling and repairs only proven edits. Ambiguous colors remain errors with suggestions; dynamic styles remain warnings. It checks repaired content before writing and rolls back on write failure. Read coverage even when the exit code is zero." },
          { type: "code", lang: "bash", code: 'npx werewolf-ui mcp --cwd /absolute/path/to/app' },
          { type: "p", text: "Configure a compatible MCP client to launch that local process with an explicit existing root. It exposes read-only catalog, search, component, theme and lint tools. Stdout is protocol traffic even with --json; diagnostics use stderr. MCP never installs, fixes or writes consumer files. See docs/mcp.md in the repository for the client-neutral configuration and verified client boundary." },
          { type: "code", lang: "bash", code: "npx werewolf-ui docs button\nnpx werewolf-ui add --help" },
          { type: "p", text: "Docs prints the page URL for a component, or this installation page without a name, and opens it only in an interactive terminal. Each command prints its own options with --help." },
          { type: "p", text: "Theme preserves omitted choices and seed metadata; --yes never overwrites user edits. Edited generated CSS requires its exact --overwrite path. Add preserves existing theme bytes and refuses differing components, including dependencies, without explicit component overwrite. Read the CLI README for rollback limits and local tarball instructions." },
        ],
      },
    ],
    outro: c.byHand,
  }
}
