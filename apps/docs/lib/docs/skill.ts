import fs from "node:fs";
import path from "node:path";

import type { Lang } from "@/lib/i18n";
import { parseMarkdown } from "./markdown";
import type { RulePairId } from "@/components/rule-pairs";
import type { Block, Doc, DocSection, Translated } from "./types";
import {
  joinSkill,
  loadSkillFiles,
} from "../../../../packages/core/src/skill-files.mjs";

export const SKILL_FILE = "skills/werewolf-design/SKILL.md";

export type SkillRule = { number: number; title: string; blocks: Block[] };
/** A `## ` section with no numbered rules in it, such as "The one idea" or "Before you hand UI back". */
export type SkillSection = { title: string; blocks: Block[] };
export type Skill = {
  intro: Block[];
  /** Sections before the first group of rules. */
  lead: SkillSection[];
  groups: { title: string; rules: SkillRule[] }[];
  /** Sections after the last group of rules: the hand-back checklist and the review notes. */
  closing: SkillSection[];
};

function repoRoot(): string {
  const candidates = [process.cwd(), path.join(process.cwd(), "../..")];
  const root = candidates.find((dir) =>
    fs.existsSync(path.join(dir, SKILL_FILE)),
  );
  if (!root) throw new Error(`${SKILL_FILE} not found (cwd ${process.cwd()})`);
  return root;
}

function readSkillFile(): string {
  return joinSkill(loadSkillFiles(repoRoot()));
}

const VI_SKILL = path.join("lib", "dictionaries", "vi-copy", "skill.md");

function readViSkill(): string {
  const candidates = [
    path.join(process.cwd(), VI_SKILL),
    path.join(process.cwd(), "apps", "docs", VI_SKILL),
  ];
  const file = candidates.find((f) => fs.existsSync(f));
  if (!file) throw new Error(`${VI_SKILL} not found (cwd ${process.cwd()})`);
  return fs.readFileSync(file, "utf8");
}

/** English is the file agents install. Vietnamese is a rendering of the same rules for the docs page. */
export function skillFor(lang: Lang): Skill {
  return parseSkill(lang === "vi" ? readViSkill() : readSkillFile());
}

/** The rules as the skill file writes them, so the page and the file never disagree. */
export function parseSkill(source: string = readSkillFile()): Skill {
  const body = source.replace(/^---\n[\s\S]*?\n---\n/, "");
  const [head, ...groupSources] = body.split(/^## /m);
  const intro = parseMarkdown(head.replace(/^# .*$/m, "")).filter(
    (b) => b.type === "p",
  );
  const groups: Skill["groups"] = [];
  const lead: SkillSection[] = [];
  const closing: SkillSection[] = [];
  for (const source of groupSources) {
    const [titleLine, ...rest] = source.split("\n");
    const text = rest.join("\n");
    if (!/^### /m.test(text)) {
      (groups.length === 0 ? lead : closing).push({
        title: titleLine.trim(),
        blocks: parseMarkdown(text),
      });
      continue;
    }
    if (closing.length > 0)
      throw new Error(
        `rule group "${titleLine.trim()}" in ${SKILL_FILE} comes after a closing section`,
      );
    const rules = text
      .split(/^### /m)
      .slice(1)
      .map((ruleSource): SkillRule => {
        const [heading, ...ruleBody] = ruleSource.split("\n");
        const m = /^(\d+)\.\s+(.*)$/.exec(heading.trim());
        if (!m)
          throw new Error(
            `rule heading "${heading}" in ${SKILL_FILE} is not "N. Title"`,
          );
        return {
          number: Number(m[1]),
          title: m[2],
          blocks: parseMarkdown(ruleBody.join("\n")),
        };
      });
    groups.push({ title: titleLine.trim(), rules });
  }
  return { intro, lead, groups, closing };
}

type Copy = {
  title: string;
  description: string;
  intro: string;
  whatsIn: { title: string; text: string };
  useIt: { title: string; text: string };
  manual: { title: string; text: string };
  rules: string;
};

const copy: Translated<Copy> = {
  en: {
    title: "Design skill",
    description:
      "A rules file your coding agent reads before it writes UI: type, spacing, surfaces and motion.",
    intro:
      "The design skill is a rules file for your coding agent. Tokens decide the values; the skill decides how they go together: type sizes, spacing, corners, motion. Your agent reads it before it writes a screen.",
    whatsIn: {
      title: "1. What's in it",
      text: "Each rule has one thing to write and one to avoid. Pick a rule to read it in full.",
    },
    useIt: {
      title: "2. Install with the CLI",
      text: "Run `npx werewolf-ui init` once in a [supported app](/docs/installation). It installs `.agents/skills/werewolf-design/SKILL.md` and the other files in that folder, a managed block in `AGENTS.md` and the rule file of each selected agent (`.cursor/rules/werewolf.mdc` is always included; see [AI agents and MCP](/docs/agents)). Have your agent read the skill before writing UI.",
    },
    manual: {
      title: "3. Manual setup",
      text: "For a manual or registry setup, copy the folder `skills/werewolf-design/` into the folder your agent reads rules from. `SKILL.md` is the entry. The rules below come from that folder.",
    },
    rules: "The rules",
  },
  vi: {
    title: "Design skill",
    description:
      "File luật để agent code đọc trước khi viết UI: chữ, khoảng cách, bề mặt và chuyển động.",
    intro:
      "Design skill là file luật cho agent code. Token quyết định giá trị, còn skill quyết định cách ghép chúng lại: cỡ chữ, khoảng cách, góc bo, chuyển động. Agent đọc file này trước khi viết một màn hình.",
    whatsIn: {
      title: "1. Trong file có gì",
      text: "Mỗi luật có một cách nên viết và một cách nên tránh. Chọn một luật để đọc đầy đủ.",
    },
    useIt: {
      title: "2. Cài bằng CLI",
      text: "Chạy `npx werewolf-ui init` một lần trong [app được hỗ trợ](/docs/installation). Lệnh cài thư mục `.agents/skills/werewolf-design/` (bắt đầu từ `SKILL.md`), một phần do CLI quản lý trong `AGENTS.md` và file luật của từng agent được chọn (luôn có `.cursor/rules/werewolf.mdc`; xem [AI agent và MCP](/docs/agents)). Cho agent đọc skill trước khi viết UI.",
    },
    manual: {
      title: "3. Cài thủ công",
      text: "Nếu cài thủ công hoặc qua registry, copy thư mục `skills/werewolf-design/` vào chỗ agent của bạn đọc luật. `SKILL.md` là file vào. File cài vào dự án giữ nguyên tiếng Anh, vì agent đọc bản gốc. Phần dưới là bản tiếng Việt của các luật đó.",
    },
    rules: "Các luật",
  },
};

/** Rules the page also shows as a rendered pair, placed after the rule's first paragraph. One caption line per side. */
const pairs: Record<number, { id: RulePairId; text: Translated<string> }> = {
  6: {
    id: "rule-gaps",
    text: {
      en: "Do: the title and its description sit closer than the button below them.\nAvoid: one gap for everything, so nothing reads as a group.",
      vi: "Nên: tiêu đề và mô tả đứng gần nhau hơn so với nút bên dưới.\nTránh: một khoảng cách cho mọi thứ, nên không gì đọc thành một nhóm.",
    },
  },
  11: {
    id: "rule-nesting",
    text: {
      en: "Do: a sunken block inside the Card.\nAvoid: a Card inside a Card, two borders and two paddings.",
      vi: "Nên: một khối sunken bên trong Card.\nTránh: Card trong Card, hai lớp viền và hai lớp padding.",
    },
  },
  22: {
    id: "rule-metrics",
    text: {
      en: "Do: related numbers share one frame, divided by a border.\nAvoid: a row of small Cards, one per number.",
      vi: "Nên: các con số liên quan chung một khung, chia bằng đường viền.\nTránh: một hàng Card nhỏ, mỗi số một Card.",
    },
  },
  24: {
    id: "rule-ring",
    text: {
      en: "Do: the featured plan has a Badge and the primary Button.\nAvoid: an accent ring that reads as focus nobody gave it.",
      vi: "Nên: gói nổi bật có Badge và Button chính.\nTránh: viền accent trông như focus mà không ai bấm.",
    },
  },
};

function withPair(rule: SkillRule, lang: Lang): Block[] {
  const pair = pairs[rule.number];
  if (!pair) return rule.blocks;
  const [first, ...rest] = rule.blocks;
  return [first, { type: "demo", id: pair.id, text: pair.text[lang] }, ...rest];
}

export const ruleId = (n: number) => `rule-${n}`;

const groupId = (title: string) =>
  `group-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;

export function designSkillDoc(lang: Lang, skill?: Skill): Doc {
  const c = copy[lang];
  const shown = skill ?? skillFor(lang);
  // Anchors stay on the English titles, so both languages share one link.
  const ids = lang === "vi" && skill == null ? skillFor("en") : shown;
  if (ids.groups.length !== shown.groups.length)
    throw new Error("Vietnamese design skill has a different group count");
  if (
    ids.lead.length !== shown.lead.length ||
    ids.closing.length !== shown.closing.length
  )
    throw new Error("Vietnamese design skill has a different section count");
  const index: Block[] = shown.groups.flatMap((group) => [
    { type: "p" as const, text: `**${group.title}**` },
    {
      type: "list" as const,
      items: group.rules.map(
        (r) => `[${r.number}. ${r.title}](#${ruleId(r.number)})`,
      ),
    },
  ]);
  const rules: DocSection[] = shown.groups.map((group, index) => {
    const source = ids.groups[index];
    if (!source || source.rules.length !== group.rules.length)
      throw new Error(`design skill group ${index} does not match`);
    return {
      id: groupId(source.title),
      title: group.title,
      blocks: [],
      sections: group.rules.map((r, ruleIndex) => {
        if (r.number !== source.rules[ruleIndex].number)
          throw new Error(`design skill rule ${r.number} does not match`);
        return {
          id: ruleId(r.number),
          title: `${r.number}. ${r.title}`,
          blocks: withPair(r, lang),
        };
      }),
    };
  });
  // Anchors come from the English titles; the hand-back checklist keeps its old anchor.
  const sectionId = (title: string) =>
    title === "Before you hand UI back"
      ? "checklist"
      : groupId(title).replace(/^group-/, "");
  const lead: DocSection[] = shown.lead.map((s, i) => ({
    id: sectionId(ids.lead[i].title),
    title: s.title,
    blocks: s.blocks,
  }));
  const closing: DocSection[] = shown.closing.map((s, i) => ({
    id: sectionId(ids.closing[i].title),
    title: s.title,
    blocks: s.blocks,
  }));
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
      {
        id: "rules",
        title: c.rules,
        blocks: [],
        sections: [...lead, ...rules, ...closing],
      },
    ],
  };
}
