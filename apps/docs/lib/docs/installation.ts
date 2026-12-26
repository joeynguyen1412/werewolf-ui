import { promptFor } from "@/lib/docs/home"
import { registryItemUrl } from "@/lib/site-url.mjs"
import type { Lang } from "@/lib/i18n"
import { format } from "@/lib/dictionaries"
import { nativeComponentTitles } from "@/lib/native-page"
import { SPECS } from "@/lib/specs"
import { hasAngular, hasSvelte, hasVue } from "@/lib/framework-support"
import { CLI_FRAMEWORKS, CLI_VERSION } from "./release"
import type { Doc, Translated } from "./types"

const en = {
  title: "Installation",
  description:
    "Set up Werewolf UI in a React, Vue, Svelte or Angular app with Tailwind CSS v4: run init for tokens and agent rules, then add components with npx werewolf-ui add.",
  intro: `Werewolf installs with one CLI, published on npm as \`werewolf-ui@${CLI_VERSION}\`. \`init\` sets up your app once, \`add\` copies the components you need into it, and \`theme\` changes the look.`,
  requirements: {
    title: "1. Requirements",
    text: "Init checks all of these and lists every one your app misses.",
    items: [
      "React 19, declared in `package.json` and installed, in a Next.js, Vite or other React TypeScript app (not Next.js and Vite in one `package.json`). A Vue or Nuxt app needs Vue 3 instead, a Svelte or SvelteKit app Svelte 5, and an Angular app Angular 21 or 22.",
      "Tailwind CSS v4, declared and installed, and one app CSS file with a single `@import \"tailwindcss\";` (`app/globals.css` or `src/app/globals.css` in Next.js, `src/index.css` in Vite, `src/style.css` or `src/assets/main.css` in Vue, `app/assets/css/main.css` or `assets/css/main.css` in Nuxt, `src/app.css` in Svelte and SvelteKit, `src/routes/layout.css` in SvelteKit, or `src/styles.css` in Angular), or pass `--css <file>`.",
      "TypeScript with an import alias for your components, for example `\"@/*\": [\"./src/*\"]` in `tsconfig.json`. A new Angular app has none, so add it there; `ng add tailwindcss` sets up Tailwind.",
      "Run the commands in the app root, not a workspace root, or select the app with `--cwd`.",
      "Node 20+, and one lockfile from npm, pnpm, yarn or bun, or pass `--package-manager`.",
    ],
  },
  init: {
    title: "2. Initialize your app",
    text: "Run init once. It creates `werewolf.json`, `tokens/seed.json` and `styles/werewolf.css`, adds the CSS import after your Tailwind import, and installs the agent rules. An existing valid seed is preserved. You do not need to add a CSS import by hand. Both light and dark tokens are installed. `:root` takes the mode your app already shows, or light for a new app, and you choose it with `--color-mode light|dark|system`.",
    agents: "Init writes `AGENTS.md`, the [design skill](/docs/design-skill) and the rule file of each coding agent it finds (Cursor's rule is always included). Name your agents with `--agent`, for example `--agent claude,copilot`; [AI agents and MCP](/docs/agents) lists the files per agent.",
    manager: "The CLI detects your package manager from the lockfile or the `packageManager` field. If neither exists, choose one explicitly, for example with `--package-manager npm`. If several lockfiles exist or they disagree, select the app and package manager explicitly.",
  },
  add: {
    title: "3. Add components",
    text: "After init, add one or more components by name. Add installs their component and package dependencies, maps imports to your app's compiler aliases (by default `@/components/ui/<name>`) and preserves your seed and generated theme. Identical files are skipped.",
    vue: "In a Vue or Nuxt app, `add` installs the Vue version of each component: a folder with one `.vue` file per part and an `index.ts` (`@/components/ui/button`), with the same names and props as React, and slots where React takes an element. {n} components have a Vue version, and their pages show it in the Code tab. A component without one returns `WW_COMPONENT`.",
    svelte: "In a Svelte or SvelteKit app, `add` installs the Svelte version of each component: a folder with one `.svelte` file per part and an `index.ts` (`$lib/components/ui/button` in SvelteKit), with the same names and props as React, and snippets where React takes an element. SvelteKit 3 uses `#lib` instead of `$lib` and needs the file name, as in `#lib/components/ui/button/index.js`. {n} components have a Svelte version, and their pages show it in the Code tab.",
    angular: "In an Angular app, `add` installs the Angular version of each component: one file per component (`@/components/ui/button`), with the same names and props as React. A part that stands around your content is an attribute on your own tag, as in `<button wwButton variant=\"secondary\">`; a component that draws its own insides is an element, as in `<ww-switch [(checked)]=\"on\" />`; and a template takes the place of an element React passes as a prop. {n} components have an Angular version, and their pages show it in the Code tab.",
    angularPending: "Angular support comes with the next CLI release: `werewolf-ui@{version}` does not install into an Angular app yet.",
    newer: "The CLI carries its own copy of the catalog. A component that is newer than your CLI version returns `WW_COMPONENT`; install it from the registry instead, as shown in [Troubleshooting](/docs/troubleshooting).",
  },
  native: {
    title: "Native apps",
    lead: "`init --platform ios` or `init --platform android` writes `werewolf.json`, the seed when it is absent, the token files and the runtime. It does not run a package manager and it does not install web components. `--project` selects one Xcode project when the directory contains several. `--module` selects a Gradle module, including a library module or a multi-module root.",
    dirs: "iOS files go in `Sources/Generated`, or `native.ios.directory` when that is set. Tokens go in `Tokens` and the runtime in `Runtime`. Android uses `native.android.package` when that is set, otherwise the app module namespace, otherwise `package` in `src/main/AndroidManifest.xml`, otherwise `dev.werewolfui`. The folder is `src/main/kotlin/<package>`, with `tokens` and `runtime` under it. Kotlin packages are `<package>.tokens` and `<package>.runtime`.",
    fonts: "Init checks Geist and JetBrains Mono by font file name and names only the families that are missing, with the SIL Open Font License, Version 1.1. It never adds font files.",
    list: "Native components today: {components}. `add <name> --platform ios` writes the Swift file beside `Tokens`. `add <name> --platform android` writes the Kotlin file beside `tokens` and rewrites the package. A component with no native status returns `WW_NATIVE_UNSUPPORTED`. A remote name or an item URL with `--platform` is rejected. [CLI](/docs/cli) lists every code.",
    tradeoff: "Unlike React web components (which are copied into your repository as source files you own and edit freely), native SwiftUI and Compose files are generated from component specs and marked not to edit by hand (`// Generated file, must not be edited by hand.`). Rerunning `init` or `add` regenerates them when tokens or specs update, and any hand edit triggers `WW_CONFLICT` until you review it and pass `--overwrite`. Customize native components through `tokens/seed.json` (`npx werewolf-ui theme`), component props, the theme runtime (`WerewolfRoot` on iOS, `WerewolfTheme` on Android) and `WerewolfStrings` for localized UI and accessibility labels. When you need product-specific layout, extra behavior or a different composition, wrap the generated component in your own SwiftUI `View` or Compose `@Composable` function rather than editing the generated file. See [Accessibility](/docs/accessibility) for Dynamic Type, font scaling and `WerewolfStrings` examples.",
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
    text: `Every component also has a registry item URL, and \`add\` takes that URL in place of a name. Like any \`add\`, it needs \`init\` first. It sends no keys, refuses redirects and keeps the theme \`init\` wrote.`,
    import: 'To set up the styles without the CLI, save the token stylesheet as `styles/werewolf.css` and import it once in your root CSS, after `@import "tailwindcss"`, using a path relative to that file. From `app/globals.css`, the import is:',
    rest: "For this manual setup, use the Theme panel in the header (Copy CSS or Download) and replace `styles/werewolf.css`. Copy the [design skill](/docs/design-skill) into the folder your agent reads rules from.",
  },
  byHand: "Need only the default token stylesheet? [Download tokens.css](/tokens.css).",
}

const vi: typeof en = {
  title: "Cài đặt",
  description:
    "Cài Werewolf UI vào app React, Vue, Svelte hoặc Angular dùng Tailwind CSS v4: chạy init để có token và luật cho agent, rồi thêm component bằng npx werewolf-ui add.",
  intro: `Werewolf cài bằng một CLI, đã có trên npm với tên \`werewolf-ui@${CLI_VERSION}\`. \`init\` thiết lập app một lần, \`add\` copy các component bạn cần vào app, còn \`theme\` đổi giao diện.`,
  requirements: {
    title: "1. Yêu cầu",
    text: "Init kiểm tra tất cả các mục này và liệt kê mọi mục app còn thiếu.",
    items: [
      "React 19, khai báo trong `package.json` và đã cài, trong app Next.js, Vite hoặc React TypeScript khác (không có cả Next.js và Vite trong một `package.json`). App Vue hoặc Nuxt cần Vue 3 thay cho React, app Svelte hoặc SvelteKit cần Svelte 5, app Angular cần Angular 21 hoặc 22.",
      "Tailwind CSS v4, đã khai báo và đã cài, cùng một file CSS của app có đúng một `@import \"tailwindcss\";` (`app/globals.css` hoặc `src/app/globals.css` với Next.js, `src/index.css` với Vite, `src/style.css` hoặc `src/assets/main.css` với Vue, `app/assets/css/main.css` hoặc `assets/css/main.css` với Nuxt, `src/app.css` với Svelte và SvelteKit, `src/routes/layout.css` với SvelteKit, hoặc `src/styles.css` với Angular), hoặc truyền `--css <file>`.",
      "TypeScript với import alias cho component, ví dụ `\"@/*\": [\"./src/*\"]` trong `tsconfig.json`. App Angular mới tạo chưa có alias, nên hãy thêm vào đó; còn `ng add tailwindcss` cài Tailwind.",
      "Chạy lệnh ở thư mục gốc của app, không phải workspace root, hoặc chọn app bằng `--cwd`.",
      "Node 20+, và một lockfile của npm, pnpm, yarn hoặc bun, hoặc truyền `--package-manager`.",
    ],
  },
  init: {
    title: "2. Khởi tạo app",
    text: "Chạy init một lần. Lệnh tạo `werewolf.json`, `tokens/seed.json` và `styles/werewolf.css`, thêm CSS import sau import Tailwind, và cài luật cho agent. Seed hợp lệ đã có được giữ nguyên. Bạn không cần tự thêm CSS import. Cả token sáng và tối đều được cài. `:root` theo chế độ app đang dùng, hoặc sáng nếu là app mới, và bạn chọn bằng `--color-mode light|dark|system`.",
    agents: "Init ghi `AGENTS.md`, [design skill](/docs/design-skill) và file luật của từng agent code mà nó tìm thấy (luôn có luật của Cursor). Chỉ định agent bằng `--agent`, ví dụ `--agent claude,copilot`; trang [AI agent và MCP](/docs/agents) liệt kê file của từng agent.",
    manager: "CLI nhận diện package manager từ lockfile hoặc trường `packageManager`. Nếu chưa có cả hai, chọn rõ bằng `--package-manager npm` chẳng hạn. Nếu có nhiều lockfile hoặc thông tin không khớp, hãy chọn rõ app và package manager.",
  },
  add: {
    title: "3. Thêm component",
    text: "Sau init, thêm một hoặc nhiều component theo tên. `add` cài component cùng các package nó cần, ánh xạ import theo compiler alias của app (mặc định `@/components/ui/<name>`) và giữ nguyên seed cùng theme đã tạo. File có nội dung giống nhau được bỏ qua.",
    vue: "Trong app Vue hoặc Nuxt, `add` cài bản Vue của từng component: một thư mục với mỗi phần là một file `.vue` và một `index.ts` (`@/components/ui/button`), cùng tên và prop như bản React, còn chỗ React nhận một element thì Vue dùng slot. {n} component đã có bản Vue, và trang của chúng hiện code Vue trong tab Code. Component chưa có bản Vue sẽ báo `WW_COMPONENT`.",
    svelte: "Trong app Svelte hoặc SvelteKit, `add` cài bản Svelte của từng component: một thư mục với mỗi phần là một file `.svelte` và một `index.ts` (`$lib/components/ui/button` với SvelteKit), cùng tên và prop như bản React, còn chỗ React nhận một element thì Svelte dùng snippet. SvelteKit 3 dùng `#lib` thay cho `$lib` và cần cả tên file, ví dụ `#lib/components/ui/button/index.js`. {n} component đã có bản Svelte, và trang của chúng hiện code Svelte trong tab Code.",
    angular: "Trong app Angular, `add` cài bản Angular của từng component: mỗi component là một file (`@/components/ui/button`), cùng tên và prop như bản React. Phần bao quanh nội dung của bạn là một attribute trên chính thẻ của bạn, ví dụ `<button wwButton variant=\"secondary\">`; component tự vẽ phần bên trong là một element, ví dụ `<ww-switch [(checked)]=\"on\" />`; còn chỗ React nhận một element thì Angular dùng template. {n} component đã có bản Angular, và trang của chúng hiện code Angular trong tab Code.",
    angularPending: "Bản CLI kế tiếp mới hỗ trợ Angular: `werewolf-ui@{version}` chưa cài được vào app Angular.",
    newer: "CLI mang theo bản catalog của riêng nó. Component mới hơn phiên bản CLI của bạn sẽ báo `WW_COMPONENT`; khi đó cài qua registry như hướng dẫn ở [Xử lý sự cố](/docs/troubleshooting).",
  },
  native: {
    title: "App iOS và Android",
    lead: "`init --platform ios` hoặc `init --platform android` ghi `werewolf.json`, seed khi chưa có, file token và runtime. Lệnh không chạy package manager và không cài component web. `--project` chọn một project Xcode khi thư mục có nhiều project. `--module` chọn module Gradle, kể cả module thư viện hoặc root nhiều module.",
    dirs: "File iOS nằm trong `Sources/Generated`, hoặc `native.ios.directory` nếu đã đặt. Token nằm trong `Tokens` và runtime trong `Runtime`. Android dùng `native.android.package` nếu đã có, nếu không thì namespace của module app, nếu không thì `package` trong `src/main/AndroidManifest.xml`, còn lại là `dev.werewolfui`. Thư mục là `src/main/kotlin/<package>`, với `tokens` và `runtime` bên trong. Package Kotlin là `<package>.tokens` và `<package>.runtime`.",
    fonts: "Init kiểm tra Geist và JetBrains Mono theo tên file font và chỉ nêu họ font còn thiếu, kèm SIL Open Font License, Version 1.1. Lệnh không thêm file font.",
    list: "Component native hiện có: {components}. `add <name> --platform ios` ghi file Swift cạnh `Tokens`. `add <name> --platform android` ghi file Kotlin cạnh `tokens` và đổi package. Component không có trạng thái native trả về `WW_NATIVE_UNSUPPORTED`. Tên registry từ xa hoặc URL item kèm `--platform` bị từ chối. [CLI](/docs/cli) liệt kê mọi mã.",
    tradeoff: "Khác với component React trên web (được copy vào repository dưới dạng mã nguồn của bạn để tự do chỉnh sửa), file native SwiftUI và Compose được sinh từ spec component và đánh dấu không sửa tay (`// Generated file, must not be edited by hand.`). Chạy lại `init` hoặc `add` sẽ sinh lại chúng khi token hoặc spec cập nhật, và mọi sửa tay sẽ báo `WW_CONFLICT` cho đến khi bạn xem lại và truyền `--overwrite`. Hãy tùy biến component native qua `tokens/seed.json` (`npx werewolf-ui theme`), prop của component, theme runtime (`WerewolfRoot` trên iOS, `WerewolfTheme` trên Android) và `WerewolfStrings` cho chữ UI cùng nhãn trợ năng theo ngôn ngữ. Khi cần bố cục riêng của sản phẩm, thêm hành vi hoặc cách ghép khác, hãy bọc component đã sinh trong SwiftUI `View` hoặc hàm `@Composable` của riêng bạn thay vì sửa trực tiếp file đã sinh. Xem [Khả năng tiếp cận](/docs/accessibility) để biết cách dùng Dynamic Type, cỡ chữ và ví dụ `WerewolfStrings`.",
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
    text: `Mỗi component còn có một URL registry item, và \`add\` nhận URL đó thay cho tên. Như mọi lệnh \`add\`, cần chạy \`init\` trước. Lệnh không gửi key nào, từ chối chuyển hướng và giữ theme mà \`init\` đã ghi.`,
    import: 'Để cài style mà không dùng CLI, lưu stylesheet token thành `styles/werewolf.css` và import một lần trong CSS gốc, sau `@import "tailwindcss"`, bằng đường dẫn tính từ file đó. Từ `app/globals.css`, dòng import là:',
    rest: "Với cách cài thủ công này, dùng panel Giao diện trên header (Copy CSS hoặc Tải werewolf.css) và thay `styles/werewolf.css`. Copy [design skill](/docs/design-skill) vào thư mục mà agent đọc luật.",
  },
  byHand: "Chỉ cần stylesheet token mặc định? [Tải tokens.css](/tokens.css).",
}

const copy: Translated<typeof en> = { en, vi }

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
        blocks: [
          { type: "p", text: c.requirements.text },
          { type: "list", items: c.requirements.items },
        ],
      },
      { id: "import-the-tokens", title: c.init.title, blocks: [
        { type: "code", lang: "bash", code: "npx werewolf-ui init" },
        { type: "p", text: c.init.text },
        { type: "p", text: c.init.agents },
        { type: "p", text: c.init.manager },
      ] },
      { id: "add-a-component", title: c.add.title, blocks: [
        { type: "code", lang: "bash", code: "npx werewolf-ui add button\nnpx werewolf-ui add button input dialog" },
        { type: "p", text: c.add.text },
        { type: "p", text: format(c.add.vue, { n: String(Object.values(SPECS).filter(hasVue).length) }) },
        { type: "p", text: format(c.add.svelte, { n: String(Object.values(SPECS).filter(hasSvelte).length) }) },
        {
          type: "p",
          text: [
            format(c.add.angular, { n: String(Object.values(SPECS).filter(hasAngular).length) }),
            ...(CLI_FRAMEWORKS.includes("angular") ? [] : [format(c.add.angularPending, { version: CLI_VERSION })]),
          ].join(" "),
        },
        { type: "p", text: c.add.newer },
      ] },
      { id: "native-apps", title: c.native.title, blocks: [
        { type: "code", lang: "bash", code: "npx werewolf-ui init --platform ios\nnpx werewolf-ui init --platform android\nnpx werewolf-ui add button --platform ios\nnpx werewolf-ui add button --platform android" },
        { type: "p", text: c.native.lead },
        { type: "p", text: c.native.dirs },
        { type: "p", text: c.native.fonts },
        { type: "p", text: format(c.native.list, { components: nativeComponentTitles(SPECS) }) },
        { type: "p", text: c.native.tradeoff },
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
      { id: "agent-prompt", title: c.prompt.title, blocks: [
        { type: "p", text: c.prompt.text },
        { type: "code", lang: "text", code: promptFor("<id>") },
      ] },
      { id: "next-steps", title: c.next.title, blocks: [{ type: "list", items: c.next.items }] },
      { id: "registry-manual", title: c.registry.title, blocks: [
        { type: "p", text: c.registry.text },
        { type: "code", lang: "bash", code: `npx werewolf-ui add ${registryItemUrl("button")}` },
        { type: "p", text: c.registry.import },
        { type: "code", lang: "css", code: IMPORT_LINE },
        { type: "p", text: c.registry.rest },
      ] },
    ],
    outro: c.byHand,
  }
}
