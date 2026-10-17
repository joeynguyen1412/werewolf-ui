import { registryItemUrl } from "@/lib/site-url.mjs"
import type { Lang } from "@/lib/i18n"
import type { Doc, DocSection, Translated } from "./types"

type Copy = {
  title: string
  description: string
  intro: string
  requirements: { title: string; text: string }
  init: { title: string; text: string; manager: string }
  add: { title: string; text: string }
  accent: { title: string; text: string; note: string }
  agent: { title: string; text: string }
  tools: { title: string; automation: string; conflicts: string }
  lint: { title: string; text: string }
  mcp: { title: string; text: string; note: string }
  exports: { title: string; text: string }
  help: { title: string; text: string }
  registry: { title: string; text: string; import: string; accent: string }
  byHand: string
}

const copy: Translated<Copy> = {
  en: {
    title: "Installation",
    description: "Set up tokens and agent rules with the CLI, then add React components.",
    intro: "Werewolf is a set of tokens and React components. Start with the published werewolf-ui CLI alpha: init sets up your app, then add installs the components you need.",
    requirements: {
      title: "1. Requirements",
      text: "Node 20+, React 19 and Tailwind CSS v4 in a Next.js app-router or Vite React TypeScript app. Configure compiler aliases for your component imports. Run the commands from the app directory, or use --cwd to select it within a workspace.",
    },
    init: {
      title: "2. Initialize your app",
      text: "Run init once. It creates werewolf.json, tokens/seed.json and styles/werewolf.css, adds the CSS import after your Tailwind import, and installs agent rules. An existing valid seed is preserved. You do not need to add a CSS import by hand.",
      manager: "The CLI detects your package manager from the lockfile or packageManager field. If neither exists, choose one explicitly, for example with --package-manager npm. If several lockfiles exist or they disagree, select the app and package manager explicitly.",
    },
    add: {
      title: "3. Add components",
      text: "After init, add one or more components by name. Add installs their component and package dependencies, maps imports to your app's compiler aliases and preserves your existing seed and generated theme. Identical files are skipped.",
    },
    accent: {
      title: "4. Customize your theme",
      text: 'Preview a theme with the Theme panel in the header: accent, gray tint and radius. Copy command gives you the theme command with your choices, or replace <hex> below with your chosen hex color. The theme command updates your app\'s seed and generated stylesheet. You can also set --gray-tint and --radius-base (sharp, default, round, pill); omitted choices are preserved.',
      note: "Use theme to change a CLI-managed theme. Replacing the generated stylesheet with a downloaded file counts as a user edit and requires explicit overwrite on later generation.",
    },
    agent: {
      title: "5. Give your agent the rules",
      text: "Init installs .agents/skills/werewolf-design/SKILL.md, a managed block in AGENTS.md and .cursor/rules/werewolf.mdc. Have your agent read the [design skill](/docs/design-skill) before writing UI. MCP configuration is a separate step.",
    },
    tools: {
      title: "CLI tools",
      automation: "For scripts and coding agents, add --yes --json to CLI commands to accept the planned operation and receive structured output. Every command has --help. Component APIs remain draft in the alpha.",
      conflicts: "The CLI preserves user edits: --yes never overwrites user edits. Review a conflict before passing --overwrite with the exact generated file path. Add requires explicit overwrite for differing component files, including dependencies. File writes roll back on failure, but package installations are not rolled back.",
    },
    lint: {
      title: "Check styling",
      text: "Lint reports static styling violations. --fix applies only proven edits. Ambiguous colors remain errors with suggestions; dynamic styles remain warnings. Inspect coverage even when the exit code is zero.",
    },
    mcp: {
      title: "Connect your agent with MCP",
      text: "Add this process entry to a compatible client's MCP settings. Replace /absolute/path/to/app with an existing directory. The pinned published alpha exposes five read-only tools: list_components, search, get_component, generate_theme and lint. Init does not change your client's settings.",
      note: "The client needs Node 20+ with `npx` on its PATH. The first launch downloads the package; the bundled catalog then works offline. MCP never installs components, fixes files or writes a theme to your app. Stdout is protocol traffic; diagnostics use stderr. Use the CLI separately to apply changes.",
    },
    exports: {
      title: "Export tokens",
      text: "Export your initialized app's tokens to a chosen directory. Use --platform web, ios or android; the default is web. Run a separate command for each platform you need. Native output contains tokens with touch sizes, not native components.",
    },
    help: {
      title: "Find docs and command options",
      text: "Docs prints a component's page URL, or the installation page without a name. It opens a browser only in an interactive terminal. The site describes its latest version, which can differ from your installed alpha.",
    },
    registry: {
      title: "Alternative: registry and manual setup",
      text: "Use this alternative if you already install components through the public registry. It adds the component, its dependencies and styles/werewolf.css. This flow does not initialize the Werewolf CLI or install its agent rules.",
      import: 'Import the stylesheet once in your root CSS, after @import "tailwindcss", using a path relative to that file. From app/globals.css, the import is:',
      accent: "For this manual setup, use the Theme panel in the header (Copy CSS or Download) and replace styles/werewolf.css. Copy the [design skill](/docs/design-skill) into the folder your agent reads rules from.",
    },
    byHand: "Need only the default token stylesheet? [Download tokens.css](/tokens.css).",
  },
  vi: {
    title: "Cài đặt",
    description: "Dùng CLI để cài token và luật cho agent, rồi thêm component React.",
    intro: "Werewolf gồm token và component React. Bắt đầu với CLI alpha werewolf-ui đã có trên npm: init thiết lập app, rồi add cài các component bạn cần.",
    requirements: {
      title: "1. Yêu cầu",
      text: "Node 20+, React 19 và Tailwind CSS v4 trong app Next.js app-router hoặc Vite React TypeScript. Thiết lập compiler alias cho import component. Chạy lệnh trong thư mục app, hoặc dùng --cwd để chọn app trong workspace.",
    },
    init: {
      title: "2. Khởi tạo app",
      text: "Chạy init một lần. Lệnh tạo werewolf.json, tokens/seed.json và styles/werewolf.css, thêm CSS import sau import Tailwind, và cài luật cho agent. Seed hợp lệ đã có được giữ nguyên. Bạn không cần tự thêm CSS import.",
      manager: "CLI nhận diện package manager từ lockfile hoặc trường packageManager. Nếu chưa có cả hai, chọn rõ bằng --package-manager npm chẳng hạn. Nếu có nhiều lockfile hoặc thông tin không khớp, hãy chọn rõ app và package manager.",
    },
    add: {
      title: "3. Thêm component",
      text: "Sau init, thêm một hoặc nhiều component theo tên. Add cài các dependency component và package, ánh xạ import theo compiler alias của app, và giữ nguyên seed cùng theme đã tạo. File có nội dung giống nhau được bỏ qua.",
    },
    accent: {
      title: "4. Đổi theme",
      text: "Xem thử theme bằng panel Giao diện trên header: màu accent, độ ám xám và bo góc. Nút Copy lệnh cho bạn lệnh theme với các lựa chọn đó, hoặc thay <hex> bên dưới bằng mã hex bạn chọn. Lệnh theme cập nhật seed và stylesheet của app. Bạn có thể đặt thêm --gray-tint và --radius-base (sharp, default, round, pill); các lựa chọn không truyền vào được giữ nguyên.",
      note: "Dùng theme để đổi theme do CLI quản lý. Thay stylesheet đã tạo bằng file tải về được tính là chỉnh sửa của bạn, nên lần tạo sau cần chỉ định ghi đè.",
    },
    agent: {
      title: "5. Đưa luật cho agent",
      text: "Init cài .agents/skills/werewolf-design/SKILL.md, một phần do CLI quản lý trong AGENTS.md và .cursor/rules/werewolf.mdc. Cho agent đọc [design skill](/docs/design-skill) trước khi viết UI. Cấu hình MCP là bước riêng.",
    },
    tools: {
      title: "Công cụ CLI",
      automation: "Với script và agent code, thêm --yes --json vào lệnh CLI để chấp nhận thao tác đã lên kế hoạch và nhận kết quả có cấu trúc. Mỗi lệnh đều có --help. API component vẫn ở trạng thái draft trong bản alpha.",
      conflicts: "CLI giữ nguyên chỉnh sửa của bạn: --yes không ghi đè chúng. Xem xét xung đột trước khi truyền --overwrite cùng đường dẫn chính xác của file đã tạo. Add cần chỉ định ghi đè cho file component có nội dung khác, kể cả dependency. Khi ghi file thất bại, CLI hoàn tác file nhưng không hoàn tác việc cài package.",
    },
    lint: {
      title: "Kiểm tra style",
      text: "Lint báo vi phạm style tĩnh. --fix chỉ áp dụng chỉnh sửa đã xác định chắc chắn. Màu chưa xác định rõ vẫn là lỗi kèm gợi ý; style động vẫn là cảnh báo. Kiểm tra phạm vi đã phân tích ngay cả khi mã thoát là 0.",
    },
    mcp: {
      title: "Kết nối agent qua MCP",
      text: "Thêm cấu hình tiến trình này vào phần MCP của client tương thích. Thay /absolute/path/to/app bằng thư mục đã tồn tại. Bản alpha được ghim phiên bản cung cấp năm công cụ chỉ đọc: list_components, search, get_component, generate_theme và lint. Init không thay đổi cài đặt client.",
      note: "Client cần Node 20+ và `npx` trên PATH. Lần chạy đầu tải package; sau đó catalog trong package dùng được offline. MCP không cài component, sửa file hay ghi theme vào app. Stdout dành cho giao thức; thông báo lỗi dùng stderr. Dùng CLI riêng để áp dụng thay đổi.",
    },
    exports: {
      title: "Xuất token",
      text: "Xuất token của app đã khởi tạo vào thư mục bạn chọn. Dùng --platform web, ios hoặc android; mặc định là web. Chạy lệnh riêng cho từng nền tảng bạn cần. Bản native chứa token với kích thước cho cảm ứng, chưa có component native.",
    },
    help: {
      title: "Tìm tài liệu và tùy chọn lệnh",
      text: "Docs in URL trang của component, hoặc trang cài đặt nếu không truyền tên. Lệnh chỉ mở trình duyệt trong terminal tương tác. Site mô tả phiên bản mới nhất và có thể khác bản alpha bạn đang cài.",
    },
    registry: {
      title: "Cách khác: registry và cài thủ công",
      text: "Dùng cách này nếu bạn đang cài component qua registry công khai. Lệnh thêm component, các dependency và styles/werewolf.css. Luồng này không khởi tạo CLI Werewolf hay cài luật cho agent.",
      import: 'Import stylesheet một lần trong CSS gốc, sau @import "tailwindcss", bằng đường dẫn tính từ file đó. Từ app/globals.css, dòng import là:',
      accent: "Với cách cài thủ công này, dùng panel Giao diện trên header (Copy CSS hoặc Tải werewolf.css) và thay styles/werewolf.css. Copy [design skill](/docs/design-skill) vào thư mục mà agent đọc luật.",
    },
    byHand: "Chỉ cần stylesheet token mặc định? [Tải tokens.css](/tokens.css).",
  },
}
export const IMPORT_LINE = '@import "../styles/werewolf.css";'

const MCP_CONFIG = JSON.stringify({
  command: "npx",
  args: ["--yes", "werewolf-ui@0.1.0-alpha.0", "mcp", "--cwd", "/absolute/path/to/app"],
}, null, 2)

function cliTools(c: Copy): DocSection[] {
  return [
    { id: "lint", title: c.lint.title, blocks: [
      { type: "code", lang: "bash", code: "npx werewolf-ui lint src --json\nnpx werewolf-ui lint src --fix --yes --json" },
      { type: "p", text: c.lint.text },
    ] },
    { id: "mcp", title: c.mcp.title, blocks: [
      { type: "p", text: c.mcp.text },
      { type: "code", lang: "json", code: MCP_CONFIG },
      { type: "p", text: c.mcp.note },
    ] },
    { id: "export-tokens", title: c.exports.title, blocks: [
      { type: "p", text: c.exports.text },
      { type: "code", lang: "bash", code: "npx werewolf-ui tokens build --platform ios --out exported-tokens" },
    ] },
    { id: "help", title: c.help.title, blocks: [
      { type: "code", lang: "bash", code: "npx werewolf-ui docs button\nnpx werewolf-ui add --help" },
      { type: "p", text: c.help.text },
    ] },
  ]
}

function setupSections(c: Copy): DocSection[] {
  return [
    { id: "requirements", title: c.requirements.title, blocks: [{ type: "p", text: c.requirements.text }] },
    { id: "import-the-tokens", title: c.init.title, blocks: [
      { type: "code", lang: "bash", code: "npx werewolf-ui init" },
      { type: "p", text: c.init.text },
      { type: "p", text: c.init.manager },
      { type: "code-tabs", tabs: [
        { label: "npm", code: "npx werewolf-ui init --package-manager npm" },
        { label: "pnpm", code: "npx werewolf-ui init --package-manager pnpm" },
        { label: "yarn", code: "npx werewolf-ui init --package-manager yarn" },
        { label: "bun", code: "npx werewolf-ui init --package-manager bun" },
      ] },
    ] },
    { id: "add-a-component", title: c.add.title, blocks: [
      { type: "code", lang: "bash", code: "npx werewolf-ui add button\nnpx werewolf-ui add button input dialog" },
      { type: "p", text: c.add.text },
    ] },
    { id: "accent", title: c.accent.title, blocks: [
      { type: "p", text: c.accent.text },
      { type: "code", lang: "bash", code: 'npx werewolf-ui theme --accent "<hex>"' },
      { type: "p", text: c.accent.note },
    ] },
    { id: "agent-rules", title: c.agent.title, blocks: [{ type: "p", text: c.agent.text }] },
  ]
}

export function installationDoc(lang: Lang): Doc {
  const c = copy[lang]
  return {
    path: "/docs/installation",
    title: c.title,
    description: c.description,
    intro: c.intro,
    sections: [
      ...setupSections(c),
      { id: "coming", title: c.tools.title, blocks: [
        { type: "p", text: c.tools.automation },
        { type: "p", text: c.tools.conflicts },
      ], sections: cliTools(c) },
      { id: "registry-manual", title: c.registry.title, blocks: [
        { type: "p", text: c.registry.text },
        { type: "code", lang: "bash", code: `npx shadcn add ${registryItemUrl("button")}` },
        { type: "p", text: c.registry.import },
        { type: "code", lang: "css", code: IMPORT_LINE },
        { type: "p", text: c.registry.accent },
      ] },
    ],
    outro: c.byHand,
  }
}
