import fs from "node:fs"
import path from "node:path"

import type { Lang } from "@/lib/i18n"
import { parseMarkdown } from "./markdown"
import type { Block, Doc, DocSection, Translated } from "./types"

export const SKILL_FILE = "skills/werewolf-design/SKILL.md"

export type SkillRule = { number: number; title: string; blocks: Block[] }
export type Skill = {
  intro: Block[]
  groups: { title: string; rules: SkillRule[] }[]
  /** The closing section, "Before you hand UI back": a title and a bullet list. */
  checklist: { title: string; blocks: Block[] } | null
}

function readSkillFile(): string {
  const candidates = [path.join(process.cwd(), SKILL_FILE), path.join(process.cwd(), "../..", SKILL_FILE)]
  const file = candidates.find((f) => fs.existsSync(f))
  if (!file) throw new Error(`${SKILL_FILE} not found (cwd ${process.cwd()})`)
  return fs.readFileSync(file, "utf8")
}

/** The rules as the skill file writes them, so the page and the file never disagree. */
export function parseSkill(source: string = readSkillFile()): Skill {
  const body = source.replace(/^---\n[\s\S]*?\n---\n/, "")
  const [head, ...groupSources] = body.split(/^## /m)
  const intro = parseMarkdown(head.replace(/^# .*$/m, "")).filter((b) => b.type === "p")
  const groups: Skill["groups"] = []
  let checklist: Skill["checklist"] = null
  for (const source of groupSources) {
    const [titleLine, ...rest] = source.split("\n")
    const text = rest.join("\n")
    if (!/^### /m.test(text)) {
      checklist = { title: titleLine.trim(), blocks: parseMarkdown(text) }
      continue
    }
    const rules = text
      .split(/^### /m)
      .slice(1)
      .map((ruleSource): SkillRule => {
        const [heading, ...ruleBody] = ruleSource.split("\n")
        const m = /^(\d+)\.\s+(.*)$/.exec(heading.trim())
        if (!m) throw new Error(`rule heading "${heading}" in ${SKILL_FILE} is not "N. Title"`)
        return {
          number: Number(m[1]),
          title: m[2],
          blocks: parseMarkdown(ruleBody.join("\n")),
        }
      })
    groups.push({ title: titleLine.trim(), rules })
  }
  return { intro, groups, checklist }
}

type Copy = {
  title: string
  description: string
  intro: string
  whatsIn: { title: string; text: string }
  useIt: { title: string; text: string }
  manual: { title: string; text: string }
  rules: string
}

const copy: Translated<Copy> = {
  en: {
    title: "Design skill",
    description: "A rules file your coding agent reads before it writes UI: type, spacing, surfaces and motion.",
    intro:
      "The design skill is a rules file for your coding agent. Tokens decide the values; the skill decides how they go together: type sizes, spacing, corners, motion. Your agent reads it before it writes a screen.",
    whatsIn: {
      title: "1. What's in it",
      text: "Each rule has one thing to write and one to avoid. Pick a rule to read it in full.",
    },
    useIt: {
      title: "2. Install with the CLI",
      text: "Run `npx werewolf-ui init` once in a [supported app](/docs/installation). It installs `.agents/skills/werewolf-design/SKILL.md`, a managed block in `AGENTS.md` and `.cursor/rules/werewolf.mdc`. Have your agent read the skill before writing UI.",
    },
    manual: {
      title: "3. Manual setup",
      text: "For a manual or registry setup, copy `skills/werewolf-design/SKILL.md` into the folder your agent reads rules from. The rules below come from that file.",
    },
    rules: "The rules",
  },
  vi: {
    title: "Design skill",
    description: "File luật để agent code đọc trước khi viết UI: chữ, khoảng cách, bề mặt và chuyển động.",
    intro:
      "Design skill là file luật cho agent code. Token quyết định giá trị, còn skill quyết định cách ghép chúng lại: cỡ chữ, khoảng cách, góc bo, chuyển động. Agent đọc file này trước khi viết một màn hình.",
    whatsIn: {
      title: "1. Trong file có gì",
      text: "Mỗi luật có một cách nên viết và một cách nên tránh. Chọn một luật để đọc đầy đủ.",
    },
    useIt: {
      title: "2. Cài bằng CLI",
      text: "Chạy `npx werewolf-ui init` một lần trong [app được hỗ trợ](/docs/installation). Lệnh cài `.agents/skills/werewolf-design/SKILL.md`, một phần do CLI quản lý trong `AGENTS.md` và `.cursor/rules/werewolf.mdc`. Cho agent đọc skill trước khi viết UI.",
    },
    manual: {
      title: "3. Cài thủ công",
      text: "Nếu cài thủ công hoặc qua registry, copy file `skills/werewolf-design/SKILL.md` vào thư mục mà agent của bạn đọc luật. Các luật bên dưới lấy từ file đó.",
    },
    rules: "Các luật",
  },
}

export const ruleId = (n: number) => `rule-${n}`

export function designSkillDoc(lang: Lang, skill: Skill = parseSkill()): Doc {
  const c = copy[lang]
  const index: Block[] = skill.groups.flatMap((group) => [
    { type: "p" as const, text: `**${group.title}**` },
    {
      type: "list" as const,
      items: group.rules.map((r) => `[${r.number}. ${r.title}](#${ruleId(r.number)})`),
    },
  ])
  const rules: DocSection[] = skill.groups.map((group) => ({
    id: `group-${group.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
    title: group.title,
    blocks: [],
    sections: group.rules.map((r) => ({
      id: ruleId(r.number),
      title: `${r.number}. ${r.title}`,
      blocks: r.blocks,
    })),
  }))
  if (skill.checklist)
    rules.push({
      id: "checklist",
      title: skill.checklist.title,
      blocks: skill.checklist.blocks,
    })
  return {
    path: "/docs/design-skill",
    title: c.title,
    description: c.description,
    intro: c.intro,
    sections: [
      {
        id: "whats-in-it",
        title: c.whatsIn.title,
        blocks: [{ type: "p", text: c.whatsIn.text }, ...index],
      },
      {
        id: "use-it-today",
        title: c.useIt.title,
        blocks: [{ type: "p", text: c.useIt.text }],
      },
      {
        id: "coming",
        title: c.manual.title,
        blocks: [{ type: "p", text: c.manual.text }],
      },
      { id: "rules", title: c.rules, blocks: [], sections: rules },
    ],
  }
}
