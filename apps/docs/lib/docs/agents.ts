import { AGENT_BRIDGE_COMPONENT_COUNT, AGENT_BRIDGE_FOUND_IN_PAGE, AGENT_BRIDGE_REGISTERED } from "@/lib/agent-bridge-coverage"
import { promptFor } from "@/lib/docs/home"
import type { Lang } from "@/lib/i18n"
import { CLI_VERSION } from "./release"
import type { Doc, Translated } from "./types"

export const MCP_CONFIG = JSON.stringify(
  { command: "npx", args: ["--yes", `werewolf-ui@${CLI_VERSION}`, "mcp", "--cwd", "/absolute/path/to/app"] },
  null,
  2,
)

const TOOL_ROWS = [
  ["`list_components`", '`{"status":"draft","limit":10}`'],
  ["`search`", '`{"query":"button","kind":"component"}`'],
  ["`get_component`", '`{"name":"button"}`'],
  ["`get_skill_file`", '`{"path":"references/type.md"}`'],
  ["`generate_theme`", '`{"seed":{"radius-base":"round"}}`'],
  ["`lint`", '`{"paths":["src/App.tsx"]}`'],
  ["`check_page`", '`{"url":"http://localhost:3000/settings"}`'],
  ["`operate_page`", '`{"url":"http://localhost:3000/settings","actions":[{"name":"Email alerts","action":"toggle"}]}`'],
]

const BRIDGE_SETUP = `"use client"

import { AgentBridge } from "@/lib/agent-bridge"

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <AgentBridge
      allow={(request) => request.risk === undefined}
      expose={process.env.NODE_ENV !== "production"}
    >
      {children}
    </AgentBridge>
  )
}`

const VUE_BRIDGE_SETUP = `<script setup lang="ts">
import { AgentBridge, type AgentRequest } from "@/lib/agent-bridge"

const allow = (request: AgentRequest) => request.risk === undefined
const expose = import.meta.env.DEV
</script>

<template>
  <AgentBridge :allow="allow" :expose="expose">
    <RouterView />
  </AgentBridge>
</template>`

const SVELTE_BRIDGE_SETUP = `<script lang="ts">
  import { dev } from "$app/environment"
  import AgentBridge, { type AgentRequest } from "$lib/agent-bridge.svelte"

  let { children } = $props()
  const allow = (request: AgentRequest) => request.risk === undefined
</script>

<AgentBridge {allow} expose={dev}>
  {@render children()}
</AgentBridge>`

const ANGULAR_BRIDGE_SETUP = `import { Component, isDevMode } from "@angular/core"
import { RouterOutlet } from "@angular/router"
import { AgentBridge, type AgentRequest } from "@/lib/agent-bridge"

@Component({
  selector: "app-root",
  imports: [AgentBridge, RouterOutlet],
  template: \`
    <ng-container wwAgentBridge [allow]="allow" [expose]="expose">
      <router-outlet />
    </ng-container>
  \`,
})
export class App {
  readonly allow = (request: AgentRequest) => request.risk === undefined
  readonly expose = isDevMode()
}`

const names = (list: readonly string[], and: string) => `${list.slice(0, -1).join(", ")} ${and} ${list[list.length - 1]}`

const AGENT_FILE_ROWS = [
  ["`claude`", "A block with `@AGENTS.md` in `CLAUDE.md`, and `.claude/skills/werewolf-design/SKILL.md`"],
  ["`cursor`", "`.cursor/rules/werewolf.mdc`"],
  ["`copilot`", "`.github/instructions/werewolf.instructions.md`"],
  ["`windsurf`", "`.windsurf/rules/werewolf.md` (or `.devin/rules/werewolf.md` when `.devin/` exists)"],
  ["`gemini`", "A block with `@./AGENTS.md` in `GEMINI.md`"],
  ["`cline`", "`.clinerules/werewolf.md`"],
  ["`codex`, `jules`, `amp`, `other`", "None: they read `AGENTS.md`"],
]

const en = {
  title: "AI agents and MCP",
  description: "Give your coding agent the rules, let it look things up through MCP, and review what it writes.",
  intro:
    "Werewolf is engineered around Agent Experience (AX). Your coding agent gets structured rules it reads before writing UI, an offline MCP server to query components and tokens, and deterministic checks (`lint`, `check_page` and `operate_page`) to verify its own work.",
  rules: {
    title: "Rules your agent reads",
    text: "`npx werewolf-ui init` always writes `AGENTS.md` (a managed block between `<!-- werewolf:start -->` and `<!-- werewolf:end -->`) and the [design skill](/docs/design-skill) folder `.agents/skills/werewolf-design/`, starting at `SKILL.md`. It adds each selected agent's own file. Without `--agent`, it keeps the Cursor rule and adds every agent it detects from the environment or project files.",
    head: ["`--agent`", "Files besides `AGENTS.md` and the skill"],
    note: "Your own text around the managed blocks stays untouched. Init never deletes files of agents you did not select.",
  },
  prompt: {
    title: "Let your agent install it",
    text: "Paste this prompt into your agent from the app directory. It asks the agent to run init with its own id and to stop on a conflict instead of overwriting your files.",
  },
  mcp: {
    title: "Connect the MCP server",
    text: "Add this process entry to your client's MCP settings and replace `/absolute/path/to/app` with your app directory. The exact version pin keeps the client from fetching a newer release you have not reviewed. The client needs Node 20+ with `npx` on its PATH.",
    note: "The first launch downloads the package; after that the bundled catalog works offline, with no hosted service or API key. Any existing directory works, init is optional. Stdout carries protocol messages only, so do not redirect stderr into it.",
  },
  tools: {
    title: "The eight tools",
    text: "Seven tools are read-only. `operate_page` is the exception: it changes the page of your running app, only through the components' own handlers and only for the actions your app allows. MCP never installs components, edits files or writes a theme: your agent uses the CLI for that.",
    head: ["Tool", "Example arguments", "Returns"],
    returns: [
      "Component summaries with their API status, paged",
      "Ranked components, tokens or rules",
      "Spec, source, examples, usage, dependencies and the install command",
      "One design-skill file. With no path, SKILL.md and the reference list",
      "Dark and light token maps and contrast checks for a seed",
      "Styling diagnostics and what was checked",
      "Screenshots at desktop and phone width in dark and light, each with named render problems. Only pages on your computer",
      "The page's agent bridge snapshot and the result of each action you ask for. Needs `AgentBridge` mounted (see below). Only pages on your computer",
    ],
  },
  discovery: {
    title: "Ready-made screens and effects",
    text: "`list_components` and `search` also return screens, effects and motion pieces from other registries you hold a key for, marked with their namespace, `kind` (`screen`, `effect` or `motion`) and `access`. `get_component` on one, such as `@namespace/name`, gives its usage, preview and install command. A registry you have no key for adds nothing: no entry, no name and no request for its index. The server sends the key that `npx werewolf-ui add` would send (the `werewolf.json` entry, or the key saved by `npx werewolf-ui login`) and shows only what the registry returns. MCP never returns their source: `npx werewolf-ui add` downloads it with your key. The server reads the indexes of the registries in `werewolf.json`, the ones you signed in to and the related registries this site lists, and keeps working offline. It uses a `werewolf.json` entry only for a registry this site lists as related, so an app you cloned cannot point a namespace at its own host and make the server send it an environment variable; sign in with `npx werewolf-ui login` to read any other registry. Set `WEREWOLF_UI_OFFLINE=1` in the MCP entry's environment to turn this off.",
  },
  bridge: {
    title: "Let your agent operate your app",
    setup: "`operate_page` reads and changes a page of your app running on this computer without a screenshot, through `AgentBridge`. Add the item, then mount the provider once near the root of the app, in a client component:",
    listed: `${AGENT_BRIDGE_COMPONENT_COUNT} components take part. ${names(AGENT_BRIDGE_REGISTERED, "and")} register themselves. The bridge finds the other ${AGENT_BRIDGE_FOUND_IN_PAGE.length} in the page: Button, Link, Breadcrumb links, Stepper, a Table column's sort, a Token's remove button, a List's pressable rows and swipe actions, and the links of Sidebar, Navbar, BottomNav and Pagination. Each entry has a name (its accessible name, with \` (2)\` for a repeat), a kind, its state and the actions it accepts. To list a row or a tile you draw yourself, add \`data-agent-control\` to it.`,
    seen: "The bridge lists what a person can reach: while a Dialog, AlertDialog or Sheet is open the page behind it is left out, and elements CSS does not draw are skipped. A Toast is listed with no actions. OtpInput and FileUpload are never listed. Before each read `operate_page` waits up to 5 seconds for anything `aria-busy` to finish loading.",
    safety: "Without `allow` every action returns `read-only`. A Button that submits or resets a form or uses a destructive variant, a destructive menu item and a danger swipe action reach `allow` with a `risk`. Mark the rest yourself with `data-agent-risk` (`submit`, `reset`, `destructive`, `payment` or `approval`; any other value reads as `destructive`), for example `data-agent-risk=\"payment\"` on a Pay button. An `allow` that approves everything also lets an agent press submit and delete buttons, so check `request.risk` there. Password, payment and one-time-code fields, and anything inside `data-agent-sensitive`, are never listed.",
    expose: "`expose` publishes the bridge on `window.__werewolfAgentBridge`, where `operate_page` and any script on the page find it. With `expose={process.env.NODE_ENV !== \"production\"}`, as above, `operate_page` works only against the development server. Inside the app, `useAgentBridge()` gives an in-app assistant the same snapshot and actions, and `currentAgentRequest()` tells an agent's change from a person's inside a change handler.",

    vue: "In a Vue or Nuxt app the same command installs the Vue `AgentBridge`, with the same props, snapshot and actions. Wrap the app once, in `App.vue` or a Nuxt layout. `@request` takes the place of `onRequest`, and `useAgentBridge()` and `currentAgentRequest()` work as in React:",
    svelte: "In a Svelte or SvelteKit app it installs the Svelte `AgentBridge`, with the same props, snapshot and actions. Wrap the app once, in `+layout.svelte` or your root component. `useAgentBridge()` and `currentAgentRequest()` come from the same file and work as in React:",
    angular: "In an Angular app it installs the Angular `AgentBridge`, with the same props, snapshot and actions. Wrap the app once, in the template of your root component. `(request)` takes the place of `onRequest`, and `useAgentBridge()`, called where `inject()` is allowed, and `currentAgentRequest()` come from the same file:",
  },
  markdown: {
    title: "Docs as Markdown",
    text: "Every page of this site has a Markdown version: add `.md` to the path, for example `/docs/installation.md` or `/vi/docs/installation.md`. [llms.txt](/llms.txt) lists every docs page and component with a link to its Markdown. Copy page in the docs header copies the page you are reading.",
  },
  review: {
    title: "Review what your agent wrote",
    text: "Ask your agent to run lint after every UI change and to fix what it reports. With `--json` it reads one result document; `--fix --yes` applies only edits the linter can prove. Check `data.coverage`: dynamic styles that lint cannot read are warnings, not passes.",
  },
}

const vi: typeof en = {
  title: "AI agent và MCP",
  description: "Đưa luật cho agent code, cho agent tra cứu qua MCP, và kiểm tra những gì nó viết.",
  intro:
    "Werewolf được xây xoay quanh Agent Experience (AX). Agent code của bạn có bộ luật có cấu trúc để đọc trước khi viết UI, MCP server chạy offline để tra cứu component và token, và các công cụ kiểm chứng tự động (`lint`, `check_page` và `operate_page`) để tự kiểm tra thành quả.",
  rules: {
    title: "Luật agent đọc",
    text: "`npx werewolf-ui init` luôn ghi `AGENTS.md` (một phần do CLI quản lý, giữa `<!-- werewolf:start -->` và `<!-- werewolf:end -->`) và thư mục [design skill](/docs/design-skill) `.agents/skills/werewolf-design/`, bắt đầu từ `SKILL.md`. Lệnh thêm file riêng của từng agent được chọn. Không có `--agent`, init giữ luật của Cursor và thêm mọi agent nó nhận ra từ môi trường hoặc file trong dự án.",
    head: ["`--agent`", "File ngoài `AGENTS.md` và skill"],
    note: "Nội dung của bạn quanh phần do CLI quản lý được giữ nguyên. Init không bao giờ xóa file của agent bạn không chọn.",
  },
  prompt: {
    title: "Để agent tự cài",
    text: "Dán prompt này vào agent khi đang ở thư mục app. Prompt yêu cầu agent chạy init với id của chính nó và dừng lại khi có xung đột thay vì ghi đè file của bạn.",
  },
  mcp: {
    title: "Kết nối MCP server",
    text: "Thêm cấu hình tiến trình này vào phần MCP của client và thay `/absolute/path/to/app` bằng thư mục app. Phiên bản được ghim chính xác để client không tự tải bản mới mà bạn chưa xem. Client cần Node 20+ và `npx` trên PATH.",
    note: "Lần chạy đầu tải package; sau đó catalog trong package dùng được offline, không cần dịch vụ online hay API key. Thư mục nào đã tồn tại cũng được, init không bắt buộc. Stdout chỉ dành cho giao thức, nên đừng chuyển stderr vào đó.",
  },
  tools: {
    title: "Tám công cụ",
    text: "Bảy công cụ chỉ đọc. `operate_page` là ngoại lệ: nó thay đổi trang của app đang chạy, chỉ qua hàm xử lý của chính các component và chỉ với những hành động app cho phép. MCP không cài component, sửa file hay ghi theme: agent dùng CLI cho những việc đó.",
    head: ["Công cụ", "Ví dụ tham số", "Trả về"],
    returns: [
      "Tóm tắt component kèm trạng thái API, có phân trang",
      "Component, token hoặc luật, xếp theo độ khớp",
      "Spec, mã nguồn, ví dụ, cách dùng, dependency và lệnh cài",
      "Một file của design skill. Không có path thì trả SKILL.md và danh sách reference",
      "Bảng token tối và sáng cùng kết quả kiểm tra tương phản cho một seed",
      "Lỗi style và phạm vi đã kiểm tra",
      "Ảnh chụp ở độ rộng desktop và điện thoại, chế độ tối và sáng, mỗi ảnh kèm lỗi hiển thị đã gọi tên. Chỉ trang trên máy bạn",
      "Trạng thái agent bridge của trang và kết quả từng hành động bạn yêu cầu. Cần gắn `AgentBridge` (xem bên dưới). Chỉ trang trên máy bạn",
    ],
  },
  discovery: {
    title: "Màn hình và hiệu ứng dựng sẵn",
    text: "`list_components` và `search` trả thêm màn hình, hiệu ứng và chuyển động từ các registry khác mà bạn có key, có ghi namespace, `kind` (`screen`, `effect` hoặc `motion`) và `access`. `get_component` với một mục, ví dụ `@namespace/name`, cho cách dùng, ảnh xem trước và lệnh cài. Registry mà bạn chưa có key thì không thêm gì: không mục nào, không tên nào và không gửi request đến index của nó. Server gửi đúng key mà `npx werewolf-ui add` sẽ gửi (mục trong `werewolf.json`, hoặc key đã lưu bằng `npx werewolf-ui login`) và chỉ hiện những gì registry trả về. MCP không bao giờ trả mã nguồn của chúng: `npx werewolf-ui add` tải mã nguồn bằng key của bạn. Server đọc index của các registry trong `werewolf.json`, các registry bạn đã đăng nhập và các registry liên quan mà site này liệt kê, và vẫn chạy khi offline. Server chỉ dùng mục trong `werewolf.json` cho registry mà site này liệt kê là liên quan, nên một app bạn clone về không thể trỏ namespace tới host của nó để server gửi biến môi trường tới đó; đăng nhập bằng `npx werewolf-ui login` để đọc các registry khác. Đặt `WEREWOLF_UI_OFFLINE=1` trong biến môi trường của cấu hình MCP để tắt.",
  },
  bridge: {
    title: "Để agent vận hành app của bạn",
    setup: "`operate_page` đọc và thay đổi một trang của app đang chạy trên máy bạn mà không cần chụp màn hình, thông qua `AgentBridge`. Thêm mục này, rồi gắn provider một lần gần gốc của app, trong một client component:",
    listed: `${AGENT_BRIDGE_COMPONENT_COUNT} component tham gia. ${names(AGENT_BRIDGE_REGISTERED, "và")} tự đăng ký. Bridge tìm thấy ${AGENT_BRIDGE_FOUND_IN_PAGE.length} component còn lại trong trang: Button, Link, link của Breadcrumb, Stepper, nút sắp xếp cột của Table, nút xoá của Token, dòng bấm được và swipe action của List, và các link của Sidebar, Navbar, BottomNav và Pagination. Mỗi mục có tên (tên accessibility, thêm \` (2)\` khi bị trùng), loại, trạng thái và các hành động nó nhận. Muốn liệt kê một dòng hay một ô bạn tự vẽ, thêm \`data-agent-control\` vào phần tử đó.`,
    seen: "Bridge chỉ liệt kê những gì người dùng chạm tới được: khi Dialog, AlertDialog hoặc Sheet đang mở, trang phía sau bị bỏ qua, và phần tử CSS không vẽ ra cũng bị bỏ qua. Toast được liệt kê nhưng không có hành động. OtpInput và FileUpload không bao giờ được liệt kê. Trước mỗi lần đọc, `operate_page` chờ tối đa 5 giây cho các phần đang `aria-busy` tải xong.",
    safety: "Không có `allow` thì mọi hành động trả về `read-only`. Button submit hoặc reset form hay dùng variant destructive, mục menu destructive và swipe action tone danger đến `allow` kèm `risk`. Những chỗ còn lại bạn tự đánh dấu bằng `data-agent-risk` (`submit`, `reset`, `destructive`, `payment` hoặc `approval`; giá trị khác được đọc là `destructive`), ví dụ `data-agent-risk=\"payment\"` trên nút Thanh toán. Một `allow` duyệt mọi thứ cũng cho agent bấm nút submit và nút xoá, nên hãy kiểm tra `request.risk` ở đó. Trường mật khẩu, thanh toán, mã OTP và mọi thứ nằm trong `data-agent-sensitive` không bao giờ được liệt kê.",
    expose: "`expose` công khai bridge ở `window.__werewolfAgentBridge`, nơi `operate_page` và mọi script trên trang tìm thấy nó. Với `expose={process.env.NODE_ENV !== \"production\"}` như trên, `operate_page` chỉ chạy với dev server. Trong app, `useAgentBridge()` cho trợ lý trong app cùng snapshot và hành động đó, còn `currentAgentRequest()` giúp phân biệt thay đổi của agent với thay đổi của người dùng trong change handler.",
    vue: "Trong app Vue hoặc Nuxt, cùng lệnh đó cài `AgentBridge` cho Vue, với cùng props, snapshot và hành động. Bọc app một lần, trong `App.vue` hoặc một layout của Nuxt. `@request` thay cho `onRequest`, còn `useAgentBridge()` và `currentAgentRequest()` dùng như trong React:",
    svelte: "Trong app Svelte hoặc SvelteKit, lệnh đó cài `AgentBridge` cho Svelte, với cùng props, snapshot và hành động. Bọc app một lần, trong `+layout.svelte` hoặc component gốc. `useAgentBridge()` và `currentAgentRequest()` lấy từ cùng file đó và dùng như trong React:",
    angular: "Trong app Angular, lệnh đó cài `AgentBridge` cho Angular, với cùng props, snapshot và hành động. Bọc app một lần, trong template của component gốc. `(request)` thay cho `onRequest`, còn `useAgentBridge()` (gọi ở nơi được phép dùng `inject()`) và `currentAgentRequest()` lấy từ cùng file đó:",
  },
  markdown: {
    title: "Tài liệu dạng Markdown",
    text: "Mọi trang của site đều có bản Markdown: thêm `.md` vào đường dẫn, ví dụ `/docs/installation.md` hoặc `/vi/docs/installation.md`. [llms.txt](/llms.txt) liệt kê mọi trang docs và component kèm link Markdown. Nút Copy trang trên header docs copy trang bạn đang đọc.",
  },
  review: {
    title: "Kiểm tra code agent viết",
    text: "Bảo agent chạy lint sau mỗi lần sửa UI và sửa những gì lint báo. Với `--json`, agent đọc một bản kết quả duy nhất; `--fix --yes` chỉ áp dụng chỉnh sửa mà linter chứng minh được. Xem `data.coverage`: style động mà lint không đọc được là cảnh báo, không phải đã đạt.",
  },
}

const copy: Translated<typeof en> = { en, vi }

export function agentsDoc(lang: Lang): Doc {
  const c = copy[lang]
  return {
    path: "/docs/agents",
    title: c.title,
    description: c.description,
    intro: c.intro,
    sections: [
      { id: "rules", title: c.rules.title, blocks: [
        { type: "p", text: c.rules.text },
        { type: "code", lang: "bash", code: "npx werewolf-ui init --agent claude,copilot" },
        { type: "table", head: c.rules.head, rows: AGENT_FILE_ROWS },
        { type: "p", text: c.rules.note },
      ] },
      { id: "prompt", title: c.prompt.title, blocks: [
        { type: "p", text: c.prompt.text },
        { type: "code", lang: "text", code: promptFor("<id>") },
      ] },
      { id: "mcp", title: c.mcp.title, blocks: [
        { type: "p", text: c.mcp.text },
        { type: "code", lang: "json", code: MCP_CONFIG },
        { type: "p", text: c.mcp.note },
      ] },
      { id: "tools", title: c.tools.title, blocks: [
        { type: "p", text: c.tools.text },
        { type: "table", head: c.tools.head, rows: TOOL_ROWS.map((row, i) => [...row, c.tools.returns[i]]) },
      ] },
      { id: "agent-bridge", title: c.bridge.title, blocks: [
        { type: "p", text: c.bridge.setup },
        { type: "code", lang: "bash", code: "npx werewolf-ui add agent-bridge" },
        { type: "code", lang: "tsx", code: BRIDGE_SETUP },
        { type: "p", text: c.bridge.listed },
        { type: "p", text: c.bridge.seen },
        { type: "p", text: c.bridge.safety },
        { type: "p", text: c.bridge.expose },
        { type: "p", text: c.bridge.vue },
        { type: "code", lang: "vue", code: VUE_BRIDGE_SETUP },
        { type: "p", text: c.bridge.svelte },
        { type: "code", lang: "svelte", code: SVELTE_BRIDGE_SETUP },
        { type: "p", text: c.bridge.angular },
        { type: "code", lang: "angular", code: ANGULAR_BRIDGE_SETUP },
      ] },
      { id: "discovery", title: c.discovery.title, blocks: [{ type: "p", text: c.discovery.text }] },
      { id: "markdown", title: c.markdown.title, blocks: [{ type: "p", text: c.markdown.text }] },
      { id: "review", title: c.review.title, blocks: [
        { type: "p", text: c.review.text },
        { type: "code", lang: "bash", code: "npx werewolf-ui lint src --json\nnpx werewolf-ui lint src --fix --yes --json" },
      ] },
    ],
  }
}
