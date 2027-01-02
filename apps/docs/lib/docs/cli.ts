import fs from "node:fs"
import path from "node:path"

import type { Lang } from "@/lib/i18n"
import { parseMarkdown } from "./markdown"
import { CLI_VERSION } from "./release"
import type { Block, Doc, DocSection, Translated } from "./types"

export const CLI_REFERENCE_FILE = "docs/cli.md"

function readReference(): string {
  const candidates = [path.join(process.cwd(), CLI_REFERENCE_FILE), path.join(process.cwd(), "../..", CLI_REFERENCE_FILE)]
  const file = candidates.find((f) => fs.existsSync(f))
  if (!file) throw new Error(`${CLI_REFERENCE_FILE} not found (cwd ${process.cwd()})`)
  return fs.readFileSync(file, "utf8")
}

/** The diagnostic code table of docs/cli.md, so the page lists exactly the codes the CLI test checks. */
export function diagnosticTable(source: string = readReference()): Extract<Block, { type: "table" }> {
  const section = source.split(/^## /m).find((s) => s.startsWith("Diagnostic codes"))
  const table = section && parseMarkdown(section.split("\n").slice(1).join("\n")).find((b) => b.type === "table")
  if (!table || table.type !== "table") throw new Error(`no diagnostic table in ${CLI_REFERENCE_FILE}`)
  return table
}

type Command = { id: string; name: string; text: string; code: string; options?: string[][] }

const en = {
  title: "CLI",
  description:
    "Every command, option and exit code of npx werewolf-ui: init, add, theme, lint, check, mcp and more, with JSON output for coding agents.",
  intro: `The CLI is published on npm as \`werewolf-ui\`; this page describes \`${CLI_VERSION}\`. Run every command from your app as \`npx werewolf-ui <command>\`. Do not use \`npx wolf\`: that runs an unrelated package.`,
  overview: {
    title: "Commands",
    head: ["Command", "What it does", "Writes files"],
    rows: [
      ["`init`", "Web setup, or tokens and the runtime for an iOS or Android app", "Yes"],
      ["`add <name...>`", "Component source and its dependencies", "Yes. Web also runs the package manager"],
      ["`update`", "Shows newer versions of your web components and token CSS, and writes them with `--apply`", "Only with `--apply`"],
      ["`login [registry]`", "Signs in to a remote registry in the browser and saves its key", "The key file outside the app; adds the registry to `werewolf.json`"],
      ["`logout [namespace]`", "Removes a saved key and revokes it at the registry", "The key file only"],
      ["`theme`", "Changes seed choices and regenerates the stylesheet", "Seed and stylesheet"],
      ["`lint [paths...]`", "Static styling checks, optional safe fixes", "Only with `--fix`"],
      ["`mcp`", "Local MCP server with eight tools, seven of them read-only", "Never"],
      ["`check <url...>`", "Screenshots running pages at desktop and phone width in both themes and names render problems", "Screenshots in a new temporary folder only"],
      ["`tokens build`", "Exports tokens for one platform", "Under `--out`"],
      ["`docs [component]`", "Prints the docs URL and opens it in a terminal", "Never"],
    ],
  },
  global: {
    title: "Options for every command",
    items: [
      "`--help` prints every command; `<command> --help` prints only that command.",
      "`--yes` is accepted everywhere. No command prompts, and `--yes` never authorizes an overwrite.",
      "`--json` prints exactly one result document on stdout and nothing else: `schemaVersion`, `command`, `ok`, `data` and `diagnostics`.",
      "`--cwd <path>` selects the app. Options take one value each, as `--cwd ./apps/web`, not `--cwd=./apps/web`.",
      "`--overwrite <path>` replaces one exact generated file after you review it. It is the only option you can repeat.",
    ],
  },
  commands: [
    {
      id: "init",
      name: "init",
      text: "Sets up an app once. Creates `werewolf.json` and the seed only if they are missing, writes the token stylesheet, adds one import after your Tailwind import, and installs the agent rules. A repeat run with no changes writes nothing.",
      code: "npx werewolf-ui init\nnpx werewolf-ui init --cwd ./apps/web --package-manager pnpm\nnpx werewolf-ui init --agent claude,copilot\nnpx werewolf-ui init --platform ios\nnpx werewolf-ui init --platform android --module app\nnpx werewolf-ui init --platform ios --project App.xcodeproj",
      options: [
        ["`--css`", "The app stylesheet that imports Tailwind"],
        ["`--seed`", "Seed path. Default `tokens/seed.json`"],
        ["`--output`", "Generated stylesheet. Default `styles/werewolf.css`"],
        ["`--package-manager`", "`npm`, `pnpm`, `yarn` or `bun`, when there is no lockfile or they disagree"],
        ["`--agent`", "`claude`, `copilot`, `windsurf`, `gemini`, `cline`, `cursor`, `codex`, `jules`, `amp`, `other` or `all`, as a comma list"],
        ["`--color-mode`", "`light`, `dark` or `system` on `:root`. Both modes are always installed. Default: the mode your app shows today, else `light`."],
        ["`--platform`", "`web` (default), `ios`, or `android`. `ios` and `android` write the project config, the seed when it is absent, the token files and the runtime. They do not run a package manager."],
        ["`--project`", "One Xcode project when the directory contains several."],
        ["`--module`", "One Gradle module, including a library module or a multi-module root."],
      ],
    },
    {
      id: "add",
      name: "add",
      text: "Requires init. Resolves registry dependencies, installs missing npm packages first, maps imports to your aliases, then writes the files. Identical files are skipped; a differing file conflicts until you pass its path to `--overwrite`. A name `@<namespace>/<item>` installs from a remote registry listed under `registries` in `werewolf.json`, or saved by `login`; bare names and `@werewolf/<item>` use the catalog packed into the CLI. An https URL to a registry item JSON installs that item: it is sent no keys, and redirects are refused.",
      code: "npx werewolf-ui add button input dialog\nnpx werewolf-ui add button --overwrite src/components/ui/button.tsx\nnpx werewolf-ui add @acme/settings-page\nnpx werewolf-ui add button --platform ios\nnpx werewolf-ui add button --platform android",
    },
    {
      id: "update",
      name: "update",
      text: "Since 0.2.5. Requires init. Finds the web components in your app, compares them and the token stylesheet with this version, and writes nothing until you add `--apply`. Files you have not edited are replaced, and new files or packages they need are added. A file you edited is listed and never written: to take its new version, pass its path to `add <name> --overwrite <path>`. Components from a remote registry and native files are left alone.",
      code: "npx werewolf-ui@latest update\nnpx werewolf-ui@latest update --apply",
    },
    {
      id: "login",
      name: "login",
      text: "Signs in to a remote registry with a code you confirm in the browser. The argument is the registry URL, a namespace you used before, or nothing when only one registry is known. The key is saved in your user config folder, readable only by you, and never written into the app. Inside an app without that registry, it also adds the registry to `werewolf.json`, reading the key from an environment variable so CI can install with its own key.",
      code: "npx werewolf-ui login https://acme.example/acme\nnpx werewolf-ui login @acme",
    },
    {
      id: "logout",
      name: "logout",
      text: "Removes the saved key for a namespace (the only one when you name none) and asks the registry to revoke it. The local key is removed even when the registry cannot be reached.",
      code: "npx werewolf-ui logout @acme",
    },
    {
      id: "theme",
      name: "theme",
      text: "Changes only the choices you pass and regenerates the stylesheet. Both modes must pass every contrast check before anything is written.",
      code: 'npx werewolf-ui theme --accent "<hex>" --gray-tint 0.25 --radius-base round',
      options: [
        ["`--accent`", "A 3 or 6 digit hex color"],
        ["`--gray-tint`", "A number from 0 to 1"],
        ["`--radius-base`", "`sharp`, `default`, `round`, `pill`, or a px value such as `6px`"],
        ["`--color-mode`", "`light`, `dark` or `system`, saved in `werewolf.json`."],
      ],
    },
    {
      id: "lint",
      name: "lint",
      text: "Checks `.js`, `.jsx`, `.ts`, `.tsx`, `.mjs` and `.css` files, up to 500 files and 1 MiB per file. Paths are project-relative files or folders, without globs. It installs nothing and works before init too. `--fix` applies only exact edits and reanalyzes before writing.",
      code: "npx werewolf-ui lint\nnpx werewolf-ui lint src --fix",
    },
    {
      id: "check",
      name: "check",
      text: "Opens up to five pages of your running app at 1440px and 390px, in dark and light, saves full-page screenshots to a temp folder, and reports problems lint can't see. Exits with 1 if it finds any. Needs `playwright-core` and Chromium in the app, or `CHROME_PATH`. Writes nothing to your app.",
      code: "npx werewolf-ui check http://localhost:3000",
    },
    {
      id: "mcp",
      name: "mcp",
      text: "Starts the local MCP server over stdio for a client to launch. Any existing directory works. See [AI agents and MCP](/docs/agents) for the client setup.",
      code: "npx werewolf-ui mcp --cwd ./my-app",
    },
    {
      id: "tokens-build",
      name: "tokens build",
      text: "Requires init. Exports DTCG 2025.10 JSON under `json/` (`base.tokens.json`, `light.tokens.json`, `dark.tokens.json`, `touch.tokens.json`, `werewolf.resolver.json`) plus one platform's files, without changing the seed.",
      code: "npx werewolf-ui tokens build --out exported-tokens\nnpx werewolf-ui tokens build --platform android --out exported-tokens",
      options: [
        ["`--platform`", "`web` (default), `ios` or `android`"],
        ["`--out`", "Required. A directory inside the project"],
      ],
    },
    {
      id: "docs",
      name: "docs",
      text: "Prints a component's page URL, or the installation page without a name. It opens a browser only in an interactive terminal without `--json`. The site describes its latest version, which can differ from your installed CLI.",
      code: "npx werewolf-ui docs\nnpx werewolf-ui docs date-picker",
    },
  ] as Command[],
  optionHead: ["Option", "Value"],
  exit: {
    title: "Exit codes",
    head: ["Code", "Meaning"],
    rows: [
      ["0", "Success. Lint found no errors, though warnings may remain."],
      ["1", "Operational failure: a conflict, a write or install failure. Lint found errors."],
      ["2", "Invalid arguments, an unknown component, an invalid seed, or an unsupported or ambiguous project."],
      ["130", "Cancelled."],
    ],
  },
  conflicts: {
    title: "Conflicts and overwrites",
    items: [
      "The CLI records what it generated in `.werewolf/managed.json`. Unchanged generated files update; files you edited return `WW_CONFLICT` with their exact path, and nothing is written.",
      "`--overwrite` selects only generated output, components in the current request or exported files. It can never select your seed, `werewolf.json`, your app stylesheet or `AGENTS.md`.",
      "File writes roll back on failure. Package installs are not rolled back.",
    ],
  },
  codes: {
    title: "Diagnostic codes",
    text: "Messages are in English and may change; codes are stable. [Troubleshooting](/docs/troubleshooting) explains the common ones.",
  },
  native: {
    title: "Native apps",
    lead: "`--platform ios` or `--platform android` on `init` writes `werewolf.json`, the seed when it is absent, the token files and the runtime. It does not run a package manager. `--project` selects one Xcode project. `--module` selects one Gradle module. `add <name> --platform ios` writes the Swift file. `add <name> --platform android` writes the Kotlin file and rewrites the package.",
    code: "npx werewolf-ui init --platform ios\nnpx werewolf-ui init --platform android --module app\nnpx werewolf-ui init --platform ios --project App.xcodeproj\nnpx werewolf-ui add button --platform ios\nnpx werewolf-ui add button --platform android",
    note: "A component with no native status returns `WW_NATIVE_UNSUPPORTED`. A remote name or an item URL with `--platform` is rejected. iOS files go in `Sources/Generated`. Android files go in `src/main/kotlin/<package>`. Unlike React web files that you own and edit freely, generated Swift and Kotlin files are marked not to edit by hand because rerunning `init` or `add` regenerates them when tokens or specs update (any local edit triggers `WW_CONFLICT` until you pass `--overwrite`). Customize native components through tokens, props, the theme runtime and `WerewolfStrings`, or wrap them in your own views. [Installation](/docs/installation) lists the directories, the package and the font notice.",
  },
}

const vi: typeof en = {
  title: "CLI",
  description:
    "Mọi lệnh, tùy chọn và mã thoát của npx werewolf-ui: init, add, theme, lint, check, mcp và các lệnh khác, có đầu ra JSON cho AI coding agent.",
  intro: `CLI có trên npm với tên \`werewolf-ui\`; trang này mô tả bản \`${CLI_VERSION}\`. Chạy mọi lệnh trong app dưới dạng \`npx werewolf-ui <lệnh>\`. Đừng dùng \`npx wolf\`: lệnh đó chạy một package không liên quan.`,
  overview: {
    title: "Các lệnh",
    head: ["Lệnh", "Làm gì", "Ghi file"],
    rows: [
      ["`init`", "Thiết lập web, hoặc token và runtime cho app iOS và Android", "Có"],
      ["`add <name...>`", "Mã nguồn component và dependency", "Có. Bản web còn chạy package manager"],
      ["`update`", "Cho xem bản mới hơn của component web và CSS token, và ghi chúng khi có `--apply`", "Chỉ khi có `--apply`"],
      ["`login [registry]`", "Đăng nhập registry riêng trên trình duyệt và lưu khóa", "File khóa ngoài app; thêm registry vào `werewolf.json`"],
      ["`logout [namespace]`", "Xóa khóa đã lưu và thu hồi nó ở registry", "Chỉ file khóa"],
      ["`theme`", "Đổi lựa chọn trong seed và tạo lại stylesheet", "Seed và stylesheet"],
      ["`lint [paths...]`", "Kiểm tra style tĩnh, có thể tự sửa an toàn", "Chỉ khi có `--fix`"],
      ["`mcp`", "MCP server chạy local với tám công cụ, bảy trong số đó chỉ đọc", "Không bao giờ"],
      ["`check <url...>`", "Chụp màn hình các trang đang chạy ở độ rộng desktop và điện thoại, cả hai theme, và gọi tên lỗi hiển thị", "Chỉ ảnh chụp trong một thư mục tạm mới"],
      ["`tokens build`", "Xuất token cho một nền tảng", "Trong `--out`"],
      ["`docs [component]`", "In URL tài liệu và mở nó trong terminal", "Không bao giờ"],
    ],
  },
  global: {
    title: "Tùy chọn cho mọi lệnh",
    items: [
      "`--help` in mọi lệnh; `<lệnh> --help` chỉ in lệnh đó.",
      "`--yes` dùng được ở mọi lệnh. Không lệnh nào hỏi lại, và `--yes` không bao giờ cho phép ghi đè.",
      "`--json` in đúng một bản kết quả ra stdout và không gì khác: `schemaVersion`, `command`, `ok`, `data` và `diagnostics`.",
      "`--cwd <path>` chọn app. Mỗi tùy chọn nhận một giá trị, viết `--cwd ./apps/web`, không viết `--cwd=./apps/web`.",
      "`--overwrite <path>` thay một file được tạo cụ thể sau khi bạn đã xem. Đây là tùy chọn duy nhất được lặp lại.",
    ],
  },
  commands: [
    {
      id: "init",
      name: "init",
      text: "Thiết lập app một lần. Chỉ tạo `werewolf.json` và seed nếu chưa có, ghi stylesheet token, thêm một dòng import sau import Tailwind, và cài luật cho agent. Chạy lại khi không có gì đổi thì không ghi gì.",
      code: "npx werewolf-ui init\nnpx werewolf-ui init --cwd ./apps/web --package-manager pnpm\nnpx werewolf-ui init --agent claude,copilot\nnpx werewolf-ui init --platform ios\nnpx werewolf-ui init --platform android --module app\nnpx werewolf-ui init --platform ios --project App.xcodeproj",
      options: [
        ["`--css`", "Stylesheet của app có import Tailwind"],
        ["`--seed`", "Đường dẫn seed. Mặc định `tokens/seed.json`"],
        ["`--output`", "Stylesheet được tạo. Mặc định `styles/werewolf.css`"],
        ["`--package-manager`", "`npm`, `pnpm`, `yarn` hoặc `bun`, khi không có lockfile hoặc thông tin không khớp"],
        ["`--agent`", "`claude`, `copilot`, `windsurf`, `gemini`, `cline`, `cursor`, `codex`, `jules`, `amp`, `other` hoặc `all`, phân cách bằng dấu phẩy"],
        ["`--color-mode`", "`light`, `dark` hoặc `system` trên `:root`. Luôn cài cả hai chế độ. Mặc định: chế độ app đang hiển thị, nếu không có thì `light`."],
        ["`--platform`", "`web` (mặc định), `ios` hoặc `android`. `ios` và `android` ghi cấu hình dự án, seed khi chưa có, file token và runtime. Hai giá trị này không chạy package manager."],
        ["`--project`", "Một project Xcode khi thư mục có nhiều project."],
        ["`--module`", "Một module Gradle, kể cả module thư viện hoặc root nhiều module."],
      ],
    },
    {
      id: "add",
      name: "add",
      text: "Cần init trước. Giải quyết dependency trong registry, cài package npm còn thiếu trước, ánh xạ import theo alias, rồi mới ghi file. File giống hệt được bỏ qua; file khác nội dung báo xung đột cho tới khi bạn truyền đường dẫn của nó vào `--overwrite`. Tên dạng `@<namespace>/<item>` cài từ registry riêng khai báo trong `registries` của `werewolf.json`, hoặc đã lưu qua `login`; tên không có namespace và `@werewolf/<item>` dùng catalog đóng gói trong CLI. Một URL https tới file JSON của registry item sẽ cài item đó: CLI không gửi key nào, và từ chối chuyển hướng.",
      code: "npx werewolf-ui add button input dialog\nnpx werewolf-ui add button --overwrite src/components/ui/button.tsx\nnpx werewolf-ui add @acme/settings-page\nnpx werewolf-ui add button --platform ios\nnpx werewolf-ui add button --platform android",
    },
    {
      id: "update",
      name: "update",
      text: "Có từ 0.2.5. Cần init trước. Tìm các component web trong app, so chúng và stylesheet token với phiên bản này, và không ghi gì cho tới khi bạn thêm `--apply`. File bạn chưa sửa được thay bằng bản mới, kèm file hoặc package mới mà chúng cần. File bạn đã sửa chỉ được liệt kê, không bao giờ bị ghi đè: muốn lấy bản mới, truyền đường dẫn của nó vào `add <name> --overwrite <path>`. Component từ registry riêng và file native được giữ nguyên.",
      code: "npx werewolf-ui@latest update\nnpx werewolf-ui@latest update --apply",
    },
    {
      id: "login",
      name: "login",
      text: "Đăng nhập registry riêng bằng một mã bạn xác nhận trên trình duyệt. Tham số là URL của registry, namespace bạn đã dùng trước đó, hoặc bỏ trống khi chỉ có một registry. Khóa được lưu trong thư mục cấu hình của người dùng, chỉ bạn đọc được, và không bao giờ ghi vào app. Khi chạy trong app chưa có registry đó, lệnh còn thêm registry vào `werewolf.json`, đọc khóa từ biến môi trường để CI cài bằng khóa riêng.",
      code: "npx werewolf-ui login https://acme.example/acme\nnpx werewolf-ui login @acme",
    },
    {
      id: "logout",
      name: "logout",
      text: "Xóa khóa đã lưu của một namespace (namespace duy nhất khi bạn không ghi tên) và yêu cầu registry thu hồi nó. Khóa trên máy vẫn được xóa kể cả khi không kết nối được registry.",
      code: "npx werewolf-ui logout @acme",
    },
    {
      id: "theme",
      name: "theme",
      text: "Chỉ đổi những lựa chọn bạn truyền vào và tạo lại stylesheet. Cả hai chế độ phải qua mọi kiểm tra tương phản trước khi ghi.",
      code: 'npx werewolf-ui theme --accent "<hex>" --gray-tint 0.25 --radius-base round',
      options: [
        ["`--accent`", "Màu hex 3 hoặc 6 ký tự"],
        ["`--gray-tint`", "Số từ 0 đến 1"],
        ["`--radius-base`", "`sharp`, `default`, `round`, `pill`, hoặc giá trị px như `6px`"],
        ["`--color-mode`", "`light`, `dark` hoặc `system`, lưu trong `werewolf.json`."],
      ],
    },
    {
      id: "lint",
      name: "lint",
      text: "Kiểm tra file `.js`, `.jsx`, `.ts`, `.tsx`, `.mjs` và `.css`, tối đa 500 file và 1 MiB mỗi file. Đường dẫn là file hoặc thư mục tính từ dự án, không dùng glob. Lint không cài gì và chạy được cả trước init. `--fix` chỉ áp dụng chỉnh sửa chính xác và phân tích lại trước khi ghi.",
      code: "npx werewolf-ui lint\nnpx werewolf-ui lint src --fix",
    },
    {
      id: "check",
      name: "check",
      text: "Mở tối đa năm trang của app đang chạy ở 1440px và 390px, cả tối và sáng, lưu ảnh chụp toàn trang vào một thư mục tạm, và báo những lỗi lint không thấy được. Thoát với mã 1 nếu tìm thấy lỗi. Cần `playwright-core` và Chromium trong app, hoặc `CHROME_PATH`. Không ghi gì vào app.",
      code: "npx werewolf-ui check http://localhost:3000",
    },
    {
      id: "mcp",
      name: "mcp",
      text: "Khởi động MCP server local qua stdio để client gọi. Thư mục nào đã tồn tại cũng được. Xem [AI agent và MCP](/docs/agents) để cài client.",
      code: "npx werewolf-ui mcp --cwd ./my-app",
    },
    {
      id: "tokens-build",
      name: "tokens build",
      text: "Cần init trước. Xuất JSON chuẩn DTCG 2025.10 trong `json/` (`base.tokens.json`, `light.tokens.json`, `dark.tokens.json`, `touch.tokens.json`, `werewolf.resolver.json`) cùng file của một nền tảng, không thay đổi seed.",
      code: "npx werewolf-ui tokens build --out exported-tokens\nnpx werewolf-ui tokens build --platform android --out exported-tokens",
      options: [
        ["`--platform`", "`web` (mặc định), `ios` hoặc `android`"],
        ["`--out`", "Bắt buộc. Một thư mục bên trong dự án"],
      ],
    },
    {
      id: "docs",
      name: "docs",
      text: "In URL trang của component, hoặc trang cài đặt nếu không truyền tên. Lệnh chỉ mở trình duyệt trong terminal tương tác và khi không có `--json`. Site mô tả phiên bản mới nhất, có thể khác bản CLI bạn đang cài.",
      code: "npx werewolf-ui docs\nnpx werewolf-ui docs date-picker",
    },
  ],
  optionHead: ["Tùy chọn", "Giá trị"],
  exit: {
    title: "Mã thoát",
    head: ["Mã", "Ý nghĩa"],
    rows: [
      ["0", "Thành công. Lint không thấy lỗi, có thể còn cảnh báo."],
      ["1", "Lỗi khi chạy: xung đột, ghi file hoặc cài package thất bại. Lint tìm thấy lỗi."],
      ["2", "Tham số sai, component không tồn tại, seed không hợp lệ, hoặc dự án không được hỗ trợ hay chưa rõ ràng."],
      ["130", "Đã hủy."],
    ],
  },
  conflicts: {
    title: "Xung đột và ghi đè",
    items: [
      "CLI ghi lại những gì nó tạo trong `.werewolf/managed.json`. File được tạo chưa bị sửa sẽ được cập nhật; file bạn đã sửa trả về `WW_CONFLICT` kèm đường dẫn chính xác, và không có gì được ghi.",
      "`--overwrite` chỉ chọn được file do CLI tạo, component trong lệnh hiện tại hoặc file được xuất. Nó không bao giờ chọn được seed, `werewolf.json`, stylesheet của app hay `AGENTS.md`.",
      "Ghi file thất bại thì được hoàn tác. Việc cài package thì không.",
    ],
  },
  codes: {
    title: "Mã chẩn đoán",
    text: "Thông báo bằng tiếng Anh và có thể đổi; mã thì cố định. Trang [Xử lý sự cố](/docs/troubleshooting) giải thích các mã hay gặp.",
  },
  native: {
    title: "App iOS và Android",
    lead: "`--platform ios` hoặc `--platform android` trên `init` ghi `werewolf.json`, seed khi chưa có, file token và runtime. Lệnh không chạy package manager. `--project` chọn một project Xcode. `--module` chọn một module Gradle. `add <name> --platform ios` ghi file Swift. `add <name> --platform android` ghi file Kotlin và đổi package.",
    code: "npx werewolf-ui init --platform ios\nnpx werewolf-ui init --platform android --module app\nnpx werewolf-ui init --platform ios --project App.xcodeproj\nnpx werewolf-ui add button --platform ios\nnpx werewolf-ui add button --platform android",
    note: "Component không có trạng thái native trả về `WW_NATIVE_UNSUPPORTED`. Tên registry từ xa hoặc URL item kèm `--platform` bị từ chối. File iOS nằm trong `Sources/Generated`. File Android nằm trong `src/main/kotlin/<package>`. Khác với file React trên web để bạn tự do chỉnh sửa, file Swift và Kotlin được sinh từ spec và đánh dấu không sửa tay vì chạy lại `init` hoặc `add` sẽ sinh lại chúng khi token hoặc spec cập nhật (mọi sửa tay đều báo `WW_CONFLICT` cho đến khi bạn truyền `--overwrite`). Tùy biến component native qua token, prop, theme runtime và `WerewolfStrings`, hoặc bọc chúng trong view của bạn. [Cài đặt](/docs/installation) liệt kê thư mục, package và thông báo font.",
  },
}

const copy: Translated<typeof en> = { en, vi }

export function cliDoc(lang: Lang, codes = diagnosticTable()): Doc {
  const c = copy[lang]
  const commands: DocSection[] = c.commands.map((cmd) => ({
    id: cmd.id,
    title: cmd.name,
    blocks: [
      { type: "code", lang: "bash", code: cmd.code },
      { type: "p", text: cmd.text },
      ...(cmd.options ? [{ type: "table" as const, head: c.optionHead, rows: cmd.options }] : []),
    ],
  }))
  return {
    path: "/docs/cli",
    title: c.title,
    description: c.description,
    intro: c.intro,
    sections: [
      { id: "commands", title: c.overview.title, blocks: [{ type: "table", head: c.overview.head, rows: c.overview.rows }], sections: commands },
      { id: "native", title: c.native.title, blocks: [
        { type: "p", text: c.native.lead },
        { type: "code", lang: "bash", code: c.native.code },
        { type: "p", text: c.native.note },
      ] },
      { id: "global-options", title: c.global.title, blocks: [{ type: "list", items: c.global.items }] },
      { id: "exit-codes", title: c.exit.title, blocks: [{ type: "table", head: c.exit.head, rows: c.exit.rows }] },
      { id: "conflicts", title: c.conflicts.title, blocks: [{ type: "list", items: c.conflicts.items }] },
      { id: "diagnostic-codes", title: c.codes.title, blocks: [{ type: "p", text: c.codes.text }, codes] },
    ],
  }
}
