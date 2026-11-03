import { promptFor } from "@/lib/docs/home"
import { registryItemUrl } from "@/lib/site-url.mjs"
import type { Lang } from "@/lib/i18n"
import { CLI_VERSION } from "./release"
import type { Doc, Translated } from "./types"

const en = {
  title: "Installation",
  description: "Set up tokens and agent rules with the CLI, then add React components.",
  intro: `Werewolf installs with one CLI, published on npm as \`werewolf-ui@${CLI_VERSION}\` (alpha). \`init\` sets up your app once, \`add\` copies the components you need into it, and \`theme\` changes the look.`,
  requirements: {
    title: "1. Requirements",
    text: "Node 20+, React 19 and Tailwind CSS v4 in a Next.js app-router or Vite React TypeScript app. Configure compiler aliases (for example `@/*` in `tsconfig.json`) for your component imports. npm, pnpm, yarn and bun all work. Run the commands from the app directory, or use `--cwd` to select it within a workspace.",
  },
  init: {
    title: "2. Initialize your app",
    text: "Run init once. It creates `werewolf.json`, `tokens/seed.json` and `styles/werewolf.css`, adds the CSS import after your Tailwind import, and installs the agent rules. An existing valid seed is preserved. You do not need to add a CSS import by hand.",
    agents: "Init writes `AGENTS.md`, the [design skill](/docs/design-skill) and the rule file of each coding agent it finds (Cursor's rule is always included). Name your agents with `--agent`, for example `--agent claude,copilot`; [AI agents and MCP](/docs/agents) lists the files per agent.",
    manager: "The CLI detects your package manager from the lockfile or the `packageManager` field. If neither exists, choose one explicitly, for example with `--package-manager npm`. If several lockfiles exist or they disagree, select the app and package manager explicitly.",
  },
  add: {
    title: "3. Add components",
    text: "After init, add one or more components by name. Add installs their component and package dependencies, maps imports to your app's compiler aliases (by default `@/components/ui/<name>`) and preserves your seed and generated theme. Identical files are skipped.",
    newer: "The CLI carries its own copy of the catalog. A component that is newer than your CLI version returns `WW_COMPONENT`; install it from the registry instead, as shown in [Troubleshooting](/docs/troubleshooting).",
  },
  theme: {
    title: "4. Customize your theme",
    text: "Preview a theme with the Theme panel in the header: accent, gray tint and radius. Copy command gives you the theme command with your choices, or replace `<hex>` below with your own color. The command updates your seed and regenerates the stylesheet; omitted choices are preserved. [Theming](/docs/theming) covers every option.",
  },
  agent: {
    title: "5. Give your agent the rules",
    text: "Have your agent read the [design skill](/docs/design-skill) before it writes UI. To let it look up components and tokens on its own, connect the [MCP server](/docs/agents). Init does not change your MCP client's settings.",
  },
  lint: {
    title: "6. Check the result",
    text: "Lint reports hardcoded colors, unknown tokens, arbitrary spacing and other styling the system does not allow. `--fix` applies only proven edits.",
  },
  pro: {
    title: "Install Werewolf Pro",
    text: "Pro screens, blocks and effects install with the same `add`, from the private `@werewolf-pro` registry. Your license sits on the account you bought Pro with, or the email a team owner invited: the key is not in the Polar receipt. Pro is in pre-sale; [Pro pricing](https://www.werewolf-ui.dev/pro/pricing) says when installation opens.",
    login: "Sign in once from your app directory. The CLI shows a code and opens the browser, where you confirm it while signed in to Pro. The key is saved on your computer, never in the app, and `werewolf.json` gains the `@werewolf-pro` registry. Then add items by name with the namespace; they are copied into your project like the free components, with their dependencies.",
    ci: "CI has no browser. Under CLI keys on your [account page](https://www.werewolf-ui.dev/pro/account), create a key (it is shown once) and save it as the `WEREWOLF_PRO_KEY` secret. Commit the registry entry below: `${WEREWOLF_PRO_KEY}` is read from the environment, so never write the key itself into the file. Without the variable, the CLI uses the key saved by `login`. Deleting a key on the account page stops it at once.",
  },
  prompt: {
    title: "Let your agent run the setup",
    text: "Prefer not to type commands? Paste this into your coding agent from the app directory. Replace `<id>` with your agent's id, or leave it: the prompt lists the ids, so the agent can pick its own.",
  },
  next: {
    title: "Next steps",
    items: [
      "[Using components](/docs/usage): sizes, token classes, dark and light mode.",
      "[Theming](/docs/theming): accent, gray tint, radius and token export.",
      "[AI agents and MCP](/docs/agents): rule files per agent and the MCP server.",
      "[CLI](/docs/cli): every command, option and exit code.",
    ],
  },
  registry: {
    title: "Alternative: registry and manual setup",
    text: "Use this alternative if you already install components through a component registry. It adds the component, its dependencies and `styles/werewolf.css`. This flow does not initialize the Werewolf CLI or install its agent rules.",
    import: 'Import the stylesheet once in your root CSS, after `@import "tailwindcss"`, using a path relative to that file. From `app/globals.css`, the import is:',
    rest: "For this manual setup, use the Theme panel in the header (Copy CSS or Download) and replace `styles/werewolf.css`. Copy the [design skill](/docs/design-skill) into the folder your agent reads rules from.",
  },
  byHand: "Need only the default token stylesheet? [Download tokens.css](/tokens.css).",
}

const vi: typeof en = {
  title: "Cài đặt",
  description: "Dùng CLI để cài token và luật cho agent, rồi thêm component React.",
  intro: `Werewolf cài bằng một CLI, đã có trên npm với tên \`werewolf-ui@${CLI_VERSION}\` (alpha). \`init\` thiết lập app một lần, \`add\` copy các component bạn cần vào app, còn \`theme\` đổi giao diện.`,
  requirements: {
    title: "1. Yêu cầu",
    text: "Node 20+, React 19 và Tailwind CSS v4 trong app Next.js app-router hoặc Vite React TypeScript. Thiết lập compiler alias (ví dụ `@/*` trong `tsconfig.json`) cho import component. Dùng được npm, pnpm, yarn và bun. Chạy lệnh trong thư mục app, hoặc dùng `--cwd` để chọn app trong workspace.",
  },
  init: {
    title: "2. Khởi tạo app",
    text: "Chạy init một lần. Lệnh tạo `werewolf.json`, `tokens/seed.json` và `styles/werewolf.css`, thêm CSS import sau import Tailwind, và cài luật cho agent. Seed hợp lệ đã có được giữ nguyên. Bạn không cần tự thêm CSS import.",
    agents: "Init ghi `AGENTS.md`, [design skill](/docs/design-skill) và file luật của từng agent code mà nó tìm thấy (luôn có luật của Cursor). Chỉ định agent bằng `--agent`, ví dụ `--agent claude,copilot`; trang [AI agent và MCP](/docs/agents) liệt kê file của từng agent.",
    manager: "CLI nhận diện package manager từ lockfile hoặc trường `packageManager`. Nếu chưa có cả hai, chọn rõ bằng `--package-manager npm` chẳng hạn. Nếu có nhiều lockfile hoặc thông tin không khớp, hãy chọn rõ app và package manager.",
  },
  add: {
    title: "3. Thêm component",
    text: "Sau init, thêm một hoặc nhiều component theo tên. Add cài các dependency component và package, ánh xạ import theo compiler alias của app (mặc định `@/components/ui/<name>`) và giữ nguyên seed cùng theme đã tạo. File có nội dung giống nhau được bỏ qua.",
    newer: "CLI mang theo bản catalog của riêng nó. Component mới hơn phiên bản CLI của bạn sẽ báo `WW_COMPONENT`; khi đó cài qua registry như hướng dẫn ở [Xử lý sự cố](/docs/troubleshooting).",
  },
  theme: {
    title: "4. Đổi theme",
    text: "Xem thử theme bằng panel Giao diện trên header: màu accent, độ ám xám và bo góc. Nút Copy lệnh cho bạn lệnh theme với các lựa chọn đó, hoặc thay `<hex>` bên dưới bằng màu của bạn. Lệnh cập nhật seed và tạo lại stylesheet; các lựa chọn không truyền vào được giữ nguyên. Trang [Theme](/docs/theming) có đủ mọi tùy chọn.",
  },
  agent: {
    title: "5. Đưa luật cho agent",
    text: "Cho agent đọc [design skill](/docs/design-skill) trước khi viết UI. Để agent tự tra component và token, kết nối [MCP server](/docs/agents). Init không thay đổi cài đặt MCP của client.",
  },
  lint: {
    title: "6. Kiểm tra kết quả",
    text: "Lint báo màu viết cứng, token không tồn tại, khoảng cách tùy ý và các style khác mà hệ thống không cho phép. `--fix` chỉ áp dụng chỉnh sửa đã xác định chắc chắn.",
  },
  pro: {
    title: "Cài Werewolf Pro",
    text: "Screen, block và effect Pro cài bằng cùng lệnh `add`, từ registry riêng `@werewolf-pro`. License gắn với tài khoản bạn dùng khi mua Pro, hoặc email được chủ team mời: key không nằm trong biên lai Polar. Pro đang trong đợt đặt trước; [bảng giá Pro](https://www.werewolf-ui.dev/pro/vi/pricing) ghi rõ khi nào mở cài đặt.",
    login: "Đăng nhập một lần trong thư mục app. CLI hiện một mã và mở trình duyệt, bạn xác nhận mã khi đang đăng nhập Pro. Key được lưu trên máy bạn, không bao giờ nằm trong app, và `werewolf.json` có thêm registry `@werewolf-pro`. Sau đó thêm item theo tên kèm namespace; item được copy vào dự án giống component miễn phí, cùng các dependency của nó.",
    ci: "CI không có trình duyệt. Ở mục CLI keys trên [trang tài khoản](https://www.werewolf-ui.dev/pro/vi/account), tạo một key (chỉ hiện một lần) rồi lưu thành secret `WEREWOLF_PRO_KEY`. Commit mục registry bên dưới: `${WEREWOLF_PRO_KEY}` được đọc từ biến môi trường, nên đừng bao giờ ghi key thật vào file. Nếu không có biến này, CLI dùng key đã lưu qua `login`. Xóa key trên trang tài khoản thì key ngừng hoạt động ngay.",
  },
  prompt: {
    title: "Để agent tự cài",
    text: "Không muốn tự gõ lệnh? Dán đoạn này vào agent code khi đang ở thư mục app. Thay `<id>` bằng id của agent, hoặc để nguyên: prompt đã liệt kê các id nên agent tự chọn được.",
  },
  next: {
    title: "Bước tiếp theo",
    items: [
      "[Dùng component](/docs/usage): kích thước, class token, chế độ tối và sáng.",
      "[Theme](/docs/theming): accent, độ ám xám, bo góc và xuất token.",
      "[AI agent và MCP](/docs/agents): file luật cho từng agent và MCP server.",
      "[CLI](/docs/cli): mọi lệnh, tùy chọn và mã thoát.",
    ],
  },
  registry: {
    title: "Cách khác: registry và cài thủ công",
    text: "Dùng cách này nếu bạn đang cài component qua registry component. Lệnh thêm component, các dependency và `styles/werewolf.css`. Luồng này không khởi tạo CLI Werewolf hay cài luật cho agent.",
    import: 'Import stylesheet một lần trong CSS gốc, sau `@import "tailwindcss"`, bằng đường dẫn tính từ file đó. Từ `app/globals.css`, dòng import là:',
    rest: "Với cách cài thủ công này, dùng panel Giao diện trên header (Copy CSS hoặc Tải werewolf.css) và thay `styles/werewolf.css`. Copy [design skill](/docs/design-skill) vào thư mục mà agent đọc luật.",
  },
  byHand: "Chỉ cần stylesheet token mặc định? [Tải tokens.css](/tokens.css).",
}

const copy: Translated<typeof en> = { en, vi }

export const PRO_REGISTRY_ENTRY = `{
  "registries": {
    "@werewolf-pro": {
      "url": "https://www.werewolf-ui.dev/pro/r/{name}.json",
      "headers": { "Authorization": "Bearer \${WEREWOLF_PRO_KEY}" }
    }
  }
}`

export const IMPORT_LINE = '@import "../styles/werewolf.css";'

export function installationDoc(lang: Lang): Doc {
  const c = copy[lang]
  return {
    path: "/docs/installation",
    title: c.title,
    description: c.description,
    intro: c.intro,
    sections: [
      { id: "requirements", title: c.requirements.title, blocks: [{ type: "p", text: c.requirements.text }] },
      { id: "import-the-tokens", title: c.init.title, blocks: [
        { type: "code", lang: "bash", code: "npx werewolf-ui init" },
        { type: "p", text: c.init.text },
        { type: "p", text: c.init.agents },
        { type: "p", text: c.init.manager },
      ] },
      { id: "add-a-component", title: c.add.title, blocks: [
        { type: "code", lang: "bash", code: "npx werewolf-ui add button\nnpx werewolf-ui add button input dialog" },
        { type: "p", text: c.add.text },
        { type: "p", text: c.add.newer },
      ] },
      { id: "accent", title: c.theme.title, blocks: [
        { type: "p", text: c.theme.text },
        { type: "code", lang: "bash", code: 'npx werewolf-ui theme --accent "<hex>"' },
      ] },
      { id: "agent-rules", title: c.agent.title, blocks: [{ type: "p", text: c.agent.text }] },
      { id: "lint", title: c.lint.title, blocks: [
        { type: "code", lang: "bash", code: "npx werewolf-ui lint src\nnpx werewolf-ui lint src --fix" },
        { type: "p", text: c.lint.text },
      ] },
      { id: "werewolf-pro", title: c.pro.title, blocks: [
        { type: "p", text: c.pro.text },
        { type: "code", lang: "bash", code: "npx werewolf-ui login https://www.werewolf-ui.dev/pro\nnpx werewolf-ui add @werewolf-pro/<name>" },
        { type: "p", text: c.pro.login },
        { type: "p", text: c.pro.ci },
        { type: "code", lang: "json", code: PRO_REGISTRY_ENTRY },
      ] },
      { id: "agent-prompt", title: c.prompt.title, blocks: [
        { type: "p", text: c.prompt.text },
        { type: "code", lang: "text", code: promptFor("<id>") },
      ] },
      { id: "next-steps", title: c.next.title, blocks: [{ type: "list", items: c.next.items }] },
      { id: "registry-manual", title: c.registry.title, blocks: [
        { type: "p", text: c.registry.text },
        { type: "code", lang: "bash", code: `npx shadcn add ${registryItemUrl("button")}` },
        { type: "p", text: c.registry.import },
        { type: "code", lang: "css", code: IMPORT_LINE },
        { type: "p", text: c.registry.rest },
      ] },
    ],
    outro: c.byHand,
  }
}
