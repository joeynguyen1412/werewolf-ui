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
    none: "Nothing yet: every component on the site is in the published CLI.",
    rows: [
      ["2026-11-01", `With the pill radius, boxes taller than one line keep finite corners: ${link("MessageList", "message-list")}, ${link("Image", "image")} (and the slides of ${link("Carousel", "carousel")}), ${link("EmojiPicker", "emoji-picker")}, the card ${link("RadioGroup", "radio-group")} tile, the rectangular ${link("Skeleton", "skeleton")} and code blocks in ${link("RichTextEditor", "rich-text-editor")} use radius-container; ${link("ConversationList", "conversation-list")} rows use radius-item.`],
      ["2026-10-30", `New ${link("Carousel", "carousel")}: one slide at a time, with previous and next buttons and a dot for each slide on a glass pill.`],
    ],
  },
  history: {
    title: "Site updates",
    text: `Changes to the site and registry, newest first. Every component below ships in ${CLI_VERSION}.`,
    head: ["Date", "Change"],
    rows: [
      ["2026-10-29", `${link("OtpInput", "otp-input")} draws six joined cells by default, and \`variant="split"\` draws two groups with a dash between them. ${link("Slider", "slider")} is a track split at each handle, with a thin bar handle centered on it.`],
      ["2026-10-28", `New ${link("RichTextEditor", "rich-text-editor")}: a formatted text field with a toolbar, links, a character limit and HTML in and out.`],
      ["2026-10-26", `New ${link("Logo", "logo")} with brand marks and country flags. The glass materials add \`material-clear\`, a specular rim on every level and edge refraction in Chromium.`],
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
      "0.1.0-alpha.4": "Runs in any React TypeScript project: an app without `next` or `vite` is set up as framework `react`. The catalog adds Logo and RichTextEditor (78 items, 75 components) and ships the updated OtpInput and Slider and `material-clear`, listed under Site updates. New lint rules `WW_PLACEHOLDER` (filler text, links and images that point nowhere) and `WW_VIEWPORT_HEIGHT` (`vh` page heights, with an exact `h-dvh` fix). Installed files that differ are reported as conflicts, so existing apps keep their copy until you pass `--overwrite`.",
      "0.1.0-alpha.3": "New `login` and `logout`: sign in to a remote registry in the browser, and the key is saved on your computer, never in the app. `add @<namespace>/<item>` installs from a registry listed under `registries` in `werewolf.json` or saved by `login`, which is how Werewolf Pro items install. GroupAvatar shows members as overlapping round avatars. The catalog is the same 76 items as 0.1.0-alpha.2.",
      "0.1.0-alpha.2": "The catalog adds 20 components: AttachmentPreview, AvatarStack, ButtonGroup, Chart, Checklist, CodeBlock, Composer, ConversationList, EmojiPicker, FileUpload, FilterBar, GroupAvatar, MessageActions, MessageBubble, MessageList, Navbar, OtpInput, ResizablePanels, SortableList and Timeline (73 in all). Nine chart tokens, the updated components and design rules listed under Site updates, and dependency counts in the MCP catalog. Installed files that differ are reported as conflicts, so existing apps keep their copy until you pass `--overwrite`.",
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
    none: "Chưa có gì: mọi component trên site đều đã có trong bản CLI đã phát hành.",
    rows: [
      ["2026-11-01", `Với bo góc pill, các khung cao hơn một dòng giữ góc bo hữu hạn: ${link("MessageList", "message-list")}, ${link("Image", "image")} (và các slide của ${link("Carousel", "carousel")}), ${link("EmojiPicker", "emoji-picker")}, thẻ card của ${link("RadioGroup", "radio-group")}, ${link("Skeleton", "skeleton")} dạng chữ nhật và khối code trong ${link("RichTextEditor", "rich-text-editor")} dùng radius-container; hàng của ${link("ConversationList", "conversation-list")} dùng radius-item.`],
      ["2026-10-30", `Thêm ${link("Carousel", "carousel")}: một slide mỗi lần, với nút trước và sau, và một chấm cho mỗi slide trên viên kính.`],
    ],
  },
  history: {
    title: "Cập nhật site",
    text: `Các thay đổi trên site và registry, mới nhất trước. Mọi component bên dưới đều có trong ${CLI_VERSION}.`,
    head: ["Ngày", "Thay đổi"],
    rows: [
      ["2026-10-29", `${link("OtpInput", "otp-input")} mặc định là sáu ô liền nhau, và \`variant="split"\` chia thành hai nhóm có gạch nối ở giữa. ${link("Slider", "slider")} thành rãnh chia đôi tại mỗi tay cầm, với tay cầm dạng thanh mảnh nằm giữa rãnh.`],
      ["2026-10-28", `Thêm ${link("RichTextEditor", "rich-text-editor")}: ô nhập văn bản có định dạng, với thanh công cụ, liên kết, giới hạn ký tự và nhận, xuất HTML.`],
      ["2026-10-26", `Thêm ${link("Logo", "logo")} với logo thương hiệu và cờ quốc gia. Các lớp kính có thêm \`material-clear\`, viền sáng ở mọi cấp và khúc xạ ở mép trên Chromium.`],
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
      "0.1.0-alpha.4": "Chạy được trong mọi dự án React TypeScript: app không có `next` hay `vite` được thiết lập với framework `react`. Catalog thêm Logo và RichTextEditor (78 mục, 75 component), kèm OtpInput, Slider và `material-clear` đã cập nhật ở mục Cập nhật site. Thêm luật lint `WW_PLACEHOLDER` (chữ giữ chỗ, liên kết và ảnh không trỏ đi đâu) và `WW_VIEWPORT_HEIGHT` (chiều cao trang theo `vh`, có sửa chính xác sang `h-dvh`). File đã cài mà khác bản mới sẽ được báo là xung đột, nên app hiện có giữ bản của mình cho đến khi bạn truyền `--overwrite`.",
      "0.1.0-alpha.3": "Thêm lệnh `login` và `logout`: đăng nhập registry riêng trên trình duyệt, khóa được lưu trên máy bạn, không bao giờ nằm trong app. `add @<namespace>/<item>` cài từ registry khai báo trong `registries` của `werewolf.json` hoặc đã lưu qua `login`, đây là cách cài các item Werewolf Pro. GroupAvatar hiện thành viên thành các avatar tròn chồng lên nhau. Catalog vẫn là 76 mục như 0.1.0-alpha.2.",
      "0.1.0-alpha.2": "Catalog thêm 20 component: AttachmentPreview, AvatarStack, ButtonGroup, Chart, Checklist, CodeBlock, Composer, ConversationList, EmojiPicker, FileUpload, FilterBar, GroupAvatar, MessageActions, MessageBubble, MessageList, Navbar, OtpInput, ResizablePanels, SortableList và Timeline (tổng 73). Thêm chín token biểu đồ, các component và quy tắc thiết kế đã cập nhật ở mục Cập nhật site, và số dependency trong catalog MCP. File đã cài mà khác bản mới sẽ được báo là xung đột, nên app hiện có giữ bản của mình cho đến khi bạn truyền `--overwrite`.",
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
      { id: "since-release", title: c.site.title, blocks: c.site.rows.length
        ? [{ type: "p", text: c.site.text }, { type: "table", head: c.history.head, rows: c.site.rows }]
        : [{ type: "p", text: c.site.none }] },
      { id: "site-updates", title: c.history.title, blocks: [
        { type: "p", text: c.history.text },
        { type: "table", head: c.history.head, rows: c.history.rows },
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
