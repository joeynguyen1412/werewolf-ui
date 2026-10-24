import type { Lang } from "@/lib/i18n"
import { CLI_VERSION, RELEASES } from "./release"
import type { Doc, Translated } from "./types"

const link = (title: string, name: string) => `[${title}](/components/${name})`

const en = {
  title: "Changelog",
  description: "Releases of the werewolf-ui CLI, and what changed on the site and registry since.",
  intro:
    "The CLI and its catalog change only when a new version is published to npm. Components reach the site and its registry first. Component APIs are drafts during the alpha, so props can change between releases.",
  site: {
    title: `Since ${CLI_VERSION}`,
    text: "On the site and registry, not yet in the published CLI. Install these components from the registry, as shown in [Troubleshooting](/docs/troubleshooting).",
    head: ["Date", "Change"],
    rows: [
      ["2026-10-24", `New ${link("ButtonGroup", "button-group")}, ${link("CodeBlock", "code-block")}, ${link("FileUpload", "file-upload")} and ${link("Timeline", "timeline")}. Slider shows its value in a tooltip while dragging. More props for Input, Button, Select, Tabs, Badge, Token, Card, Dialog, AlertDialog and Avatar. These docs are rewritten with new guides and a CLI reference.`],
      ["2026-10-23", `Chat components: ${link("MessageList", "message-list")}, ${link("MessageBubble", "message-bubble")}, ${link("MessageActions", "message-actions")}, ${link("Composer", "composer")}, ${link("EmojiPicker", "emoji-picker")}, ${link("AttachmentPreview", "attachment-preview")} and ${link("ConversationList", "conversation-list")}, plus ${link("AvatarStack", "avatar-stack")} and ${link("GroupAvatar", "group-avatar")}.`],
      ["2026-10-22", `New ${link("Checklist", "checklist")}, ${link("SortableList", "sortable-list")}, ${link("FilterBar", "filter-bar")}, ${link("Navbar", "navbar")} and ${link("ResizablePanels", "resizable-panels")}. The site and registry move to www.werewolf-ui.dev; werewolf-ui.vercel.app keeps working.`],
      ["2026-10-21", "One header for every page, with search and Sign in. Docs and Pro share one sign-in."],
      ["2026-10-19", `New ${link("Chart", "chart")}: eleven chart forms with one API.`],
      ["2026-10-18", `New ${link("OtpInput", "otp-input")}.`],
    ],
  },
  releases: {
    title: "CLI releases",
    notes: {
      "0.1.0-alpha.1": "The license changes to MIT. The catalog adds BottomNav, ContextMenu, DataTrend, HoverCard, NumberInput, Rating, ScrollArea and Stepper.",
      "0.1.0-alpha.0": "First public alpha: `init`, `add`, `theme`, `lint` with `--fix`, `tokens build` for web, iOS and Android, `docs`, and `mcp` with five read-only tools.",
    } as Record<string, string>,
  },
}

const vi: typeof en = {
  title: "Changelog",
  description: "Các bản phát hành của CLI werewolf-ui, và những gì đã đổi trên site và registry kể từ đó.",
  intro:
    "CLI và catalog của nó chỉ đổi khi có phiên bản mới trên npm. Component lên site và registry trước. API component là bản nháp trong giai đoạn alpha, nên prop có thể đổi giữa các bản.",
  site: {
    title: `Kể từ ${CLI_VERSION}`,
    text: "Đã có trên site và registry, chưa có trong bản CLI đã phát hành. Cài các component này qua registry như hướng dẫn ở [Xử lý sự cố](/docs/troubleshooting).",
    head: ["Ngày", "Thay đổi"],
    rows: [
      ["2026-10-24", `Thêm ${link("ButtonGroup", "button-group")}, ${link("CodeBlock", "code-block")}, ${link("FileUpload", "file-upload")} và ${link("Timeline", "timeline")}. Slider hiện giá trị trong tooltip khi kéo. Thêm prop cho Input, Button, Select, Tabs, Badge, Token, Card, Dialog, AlertDialog và Avatar. Tài liệu này được viết lại, có thêm hướng dẫn và tài liệu CLI.`],
      ["2026-10-23", `Component chat: ${link("MessageList", "message-list")}, ${link("MessageBubble", "message-bubble")}, ${link("MessageActions", "message-actions")}, ${link("Composer", "composer")}, ${link("EmojiPicker", "emoji-picker")}, ${link("AttachmentPreview", "attachment-preview")} và ${link("ConversationList", "conversation-list")}, cùng ${link("AvatarStack", "avatar-stack")} và ${link("GroupAvatar", "group-avatar")}.`],
      ["2026-10-22", `Thêm ${link("Checklist", "checklist")}, ${link("SortableList", "sortable-list")}, ${link("FilterBar", "filter-bar")}, ${link("Navbar", "navbar")} và ${link("ResizablePanels", "resizable-panels")}. Site và registry chuyển sang www.werewolf-ui.dev; werewolf-ui.vercel.app vẫn hoạt động.`],
      ["2026-10-21", "Một header chung cho mọi trang, có tìm kiếm và Đăng nhập. Docs và Pro dùng chung một lần đăng nhập."],
      ["2026-10-19", `Thêm ${link("Chart", "chart")}: mười một dạng biểu đồ với một API.`],
      ["2026-10-18", `Thêm ${link("OtpInput", "otp-input")}.`],
    ],
  },
  releases: {
    title: "Các bản CLI",
    notes: {
      "0.1.0-alpha.1": "Giấy phép đổi sang MIT. Catalog thêm BottomNav, ContextMenu, DataTrend, HoverCard, NumberInput, Rating, ScrollArea và Stepper.",
      "0.1.0-alpha.0": "Bản alpha công khai đầu tiên: `init`, `add`, `theme`, `lint` với `--fix`, `tokens build` cho web, iOS và Android, `docs`, và `mcp` với năm công cụ chỉ đọc.",
    },
  },
}

const copy: Translated<typeof en> = { en, vi }

export function changelogDoc(lang: Lang): Doc {
  const c = copy[lang]
  return {
    path: "/docs/changelog",
    title: c.title,
    description: c.description,
    intro: c.intro,
    sections: [
      { id: "since-release", title: c.site.title, blocks: [
        { type: "p", text: c.site.text },
        { type: "table", head: c.site.head, rows: c.site.rows },
      ] },
      {
        id: "releases",
        title: c.releases.title,
        blocks: [],
        sections: RELEASES.map((r) => {
          const note = c.releases.notes[r.version]
          if (!note) throw new Error(`changelog has no ${lang} note for ${r.version}`)
          return {
            id: `v${r.version.replace(/\./g, "-")}`,
            title: `${r.version} (${r.date})`,
            blocks: [
              { type: "p", text: note },
              { type: "code", lang: "bash", code: `npx werewolf-ui@${r.version} --version` },
            ],
          }
        }),
      },
    ],
  }
}
