import type { CodeBlockHighlighter } from "@/registry/werewolf/ui/code-block"

// Sample code for the CodeBlock examples and preview, by name so the printed code can declare the same strings.
export const codeSamples: Record<string, string> = {
  codeSampleTsx: [
    'import { Button } from "@/components/ui/button"',
    "",
    "export default function Page() {",
    "  // Save the draft before leaving.",
    '  return <Button variant="solid" onClick={() => save(42)}>Save</Button>',
    "}",
  ].join("\n"),
  codeSampleCss: [
    ":root {",
    "  --radius-container: 12px;",
    "  --spacing-lg: 16px;",
    "}",
  ].join("\n"),
  codeSampleJson: [
    "{",
    '  "name": "@werewolf/code-block",',
    '  "type": "registry:ui",',
    '  "private": false,',
    '  "version": 1,',
    '  "dependencies": ["@tabler/icons-react"],',
    '  "registryDependencies": ["@werewolf/utils", "@werewolf/button"]',
    "}",
  ].join("\n"),
  codeSampleLong:
    "npx shadcn@latest add https://ui.example.com/r/code-block.json https://ui.example.com/r/button.json --overwrite --yes",
  codeSampleText: "Werewolf UI\nTokens first, components second.\nEvery color comes from a token.",
  codeSampleSql: "SELECT name, email\nFROM users\nWHERE active = true\nORDER BY name;",
}

const SQL_KEYWORDS = /\b(SELECT|FROM|WHERE|ORDER|BY|AND|OR|true|false)\b/

/** A tiny SQL highlighter for the "Your own highlighter" example: keywords in purple, the rest plain. */
export const highlightSql: CodeBlockHighlighter = (code) =>
  code.split("\n").map((line) =>
    line
      .split(/(\b(?:SELECT|FROM|WHERE|ORDER|BY|AND|OR|true|false)\b)/)
      .filter(Boolean)
      .map((text) => ({ text, className: SQL_KEYWORDS.test(text) ? "text-text-purple" : undefined }))
  )

export const highlightSqlSource = [
  "const SQL_KEYWORDS = /\\b(SELECT|FROM|WHERE|ORDER|BY|AND|OR|true|false)\\b/",
  "const highlightSql: CodeBlockHighlighter = (code) =>",
  "  code.split(\"\\n\").map((line) =>",
  "    line",
  "      .split(/(\\b(?:SELECT|FROM|WHERE|ORDER|BY|AND|OR|true|false)\\b)/)",
  "      .filter(Boolean)",
  "      .map((text) => ({ text, className: SQL_KEYWORDS.test(text) ? \"text-text-purple\" : undefined }))",
  "  )",
].join("\n")

/** const declarations for the samples a printed example reads. */
export function codeSampleSetup(roots: Set<string>): string[] {
  return [
    ...Object.keys(codeSamples)
      .filter((name) => roots.has(name))
      .map((name) => `const ${name} = ${JSON.stringify(codeSamples[name])}`),
    ...(roots.has("highlightSql") ? [highlightSqlSource] : []),
  ]
}
