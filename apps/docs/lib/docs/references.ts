// The References page. It is the one place in the repository allowed to name the projects Werewolf builds on, so its
// file is listed in the exemption of apps/docs/test/no-references.test.ts. Every row is something the repository
// really imports, copies data from or follows: add a row only with its repository link and license, and remove it
// when the dependency goes.
import type { Lang } from "@/lib/i18n"
import type { Block, Doc, Translated } from "./types"

type Text = Translated<string>
type Source = { name: string; repo: string; license: string; used: Text }

const gh = (path: string) => `[${path}](https://github.com/${path})`

const row = (s: Source, lang: Lang): string[] => [`**${s.name}**`, gh(s.repo), s.license, s.used[lang]]

/** The four projects the design follows most closely. They get their own table with what is kept and what is changed. */
const DIRECT: Source[] = [
  {
    name: "shadcn/ui",
    repo: "shadcn-ui/ui",
    license: "MIT",
    used: {
      en: "The registry model. `components.json` and `registry.json` use its schemas, components are copied into your project as source, and `@werewolf` is a namespaced registry served at `/r/{name}.json`. Werewolf replaces every color, size and class with its own tokens.",
      vi: "Mô hình registry. `components.json` và `registry.json` dùng schema của nó, component được chép vào dự án dưới dạng mã nguồn, và `@werewolf` là một registry có namespace, phục vụ tại `/r/{name}.json`. Werewolf thay mọi màu, kích thước và class bằng token của riêng mình.",
    },
  },
  {
    name: "cn",
    repo: "shadcn-ui/cn",
    license: "MIT",
    used: {
      en: "Class joining and Tailwind conflict resolution in `registry/werewolf/lib/utils.ts`. Pinned to exactly `0.4.0` and configured with every class Werewolf generates from its tokens.",
      vi: "Nối class và xử lý xung đột class Tailwind trong `registry/werewolf/lib/utils.ts`. Ghim đúng phiên bản `0.4.0` và được cấu hình với mọi class Werewolf sinh ra từ token.",
    },
  },
  {
    name: "Radix Primitives",
    repo: "radix-ui/primitives",
    license: "MIT",
    used: {
      en: "Behavior and accessibility with no styling, through 16 `@radix-ui/react-*` packages: accordion, alert-dialog, avatar, checkbox, dialog, popover, radio-group, select, slider, slot, switch, tabs, toast, toggle, toggle-group and tooltip. All visuals come from Werewolf tokens.",
      vi: "Hành vi và khả năng truy cập, không kèm style, qua 16 package `@radix-ui/react-*`: accordion, alert-dialog, avatar, checkbox, dialog, popover, radio-group, select, slider, slot, switch, tabs, toast, toggle, toggle-group và tooltip. Toàn bộ giao diện đến từ token của Werewolf.",
    },
  },
  {
    name: "UI SDK",
    repo: "vercel-labs/ui",
    license: "Apache-2.0",
    used: {
      en: "The idea of behaviors as the unit of reuse: keyboard navigation, roving focus, typeahead, selection and resizing written once and shared, and a page that agents can read and operate without screenshots. Werewolf writes its own (`registry/werewolf/lib/behaviors.ts`) and has no dependency on it; Toolbar, Tree and a virtualized list are on the backlog and the agent bridge is a proposal. Site: [ui-sdk.dev](https://ui-sdk.dev).",
      vi: "Ý tưởng coi behavior là đơn vị tái sử dụng: điều hướng bàn phím, roving focus, typeahead, chọn và đổi kích thước được viết một lần rồi dùng chung, cùng một trang mà agent có thể đọc và thao tác không cần ảnh chụp màn hình. Werewolf tự viết phần của mình (`registry/werewolf/lib/behaviors.ts`) và không phụ thuộc vào nó; Toolbar, Tree và virtualized list nằm trong backlog, còn agent bridge mới là đề xuất. Site: [ui-sdk.dev](https://ui-sdk.dev).",
    },
  },
  {
    name: "Tabler Icons",
    repo: "tabler/tabler-icons",
    license: "MIT",
    used: {
      en: "The icon set of the docs and the registry, through `@tabler/icons-react`. Your app can use any icon set; see [Iconography](/docs/iconography).",
      vi: "Bộ icon của docs và registry, qua `@tabler/icons-react`. App của bạn có thể dùng bất kỳ bộ icon nào; xem [Icon](/docs/iconography).",
    },
  },
  {
    name: "Glisse",
    repo: "0kzh/glisse",
    license: "MIT",
    used: {
      en: "A faithful implementation of Apple's Liquid Glass for the web, as React components whose glass bends, frosts and lights what is behind it, by Kelvin Zhang. Werewolf learned from this approach for its own liquid glass and writes that itself, with no dependency on it. Site: [glisse.kelvinzhang.com](https://glisse.kelvinzhang.com).",
      vi: "Bản hiện thực trung thành Liquid Glass của Apple cho web, dưới dạng component React có lớp kính uốn, làm mờ và chiếu sáng những gì ở phía sau, của Kelvin Zhang. Werewolf học cách làm này cho liquid glass của mình và tự viết phần đó, không phụ thuộc vào Glisse. Site: [glisse.kelvinzhang.com](https://glisse.kelvinzhang.com).",
    },
  },
]

const TOKENS: Source[] = [
  {
    name: "Style Dictionary",
    repo: "style-dictionary/style-dictionary",
    license: "Apache-2.0",
    used: {
      en: "Builds the two token layers into CSS, JSON, Tailwind, SwiftUI and Compose (`packages/tokens`).",
      vi: "Build hai tầng token thành CSS, JSON, Tailwind, SwiftUI và Compose (`packages/tokens`).",
    },
  },
  {
    name: "Color.js",
    repo: "color-js/color.js",
    license: "MIT",
    used: {
      en: "Color math, WCAG 2 contrast and APCA in the theme generator (`packages/tokens/src/theme.mjs`).",
      vi: "Tính toán màu, độ tương phản WCAG 2 và APCA trong bộ sinh theme (`packages/tokens/src/theme.mjs`).",
    },
  },
  {
    name: "Culori",
    repo: "Evercoder/culori",
    license: "MIT",
    used: {
      en: "Color conversion for the native outputs (`packages/tokens/src/build.mjs`, `native-theme.mjs`).",
      vi: "Chuyển đổi màu cho output native (`packages/tokens/src/build.mjs`, `native-theme.mjs`).",
    },
  },
]

const WEB: Source[] = [
  {
    name: "React",
    repo: "react/react",
    license: "MIT",
    used: { en: "Every registry component and the docs site.", vi: "Mọi component trong registry và site docs." },
  },
  {
    name: "Next.js",
    repo: "vercel/next.js",
    license: "MIT",
    used: { en: "The docs site in `apps/docs`, including the registry served at `/r/{name}.json`.", vi: "Site docs trong `apps/docs`, kể cả registry phục vụ tại `/r/{name}.json`." },
  },
  {
    name: "Tailwind CSS",
    repo: "tailwindlabs/tailwindcss",
    license: "MIT",
    used: {
      en: "The class system. The token build emits a Tailwind v4 `@theme` that points at the token variables, and the linter reads Tailwind's own utilities.",
      vi: "Hệ thống class. Bản build token sinh `@theme` Tailwind v4 trỏ tới các biến token, và linter đọc các utility của chính Tailwind.",
    },
  },
  {
    name: "Class Variance Authority",
    repo: "joe-bell/cva",
    license: "Apache-2.0",
    used: { en: "Variant classes in Button and MessageBubble.", vi: "Class theo variant trong Button và MessageBubble." },
  },
  {
    name: "date-fns",
    repo: "date-fns/date-fns",
    license: "MIT",
    used: { en: "Date handling in Calendar and DatePicker.", vi: "Xử lý ngày trong Calendar và DatePicker." },
  },
  {
    name: "React DayPicker",
    repo: "gpbl/react-day-picker",
    license: "MIT",
    used: { en: "The date grid under Calendar and DatePicker.", vi: "Lưới ngày bên dưới Calendar và DatePicker." },
  },
  {
    name: "Tiptap",
    repo: "ueberdosis/tiptap",
    license: "MIT",
    used: {
      en: "The editor engine of RichTextEditor (`@tiptap/react`, `@tiptap/pm`, `@tiptap/starter-kit`).",
      vi: "Engine soạn thảo của RichTextEditor (`@tiptap/react`, `@tiptap/pm`, `@tiptap/starter-kit`).",
    },
  },
  {
    name: "Lenis",
    repo: "darkroomengineering/lenis",
    license: "MIT",
    used: { en: "Smooth scrolling on the docs homepage only.", vi: "Cuộn mượt, chỉ trên trang chủ của docs." },
  },
  {
    name: "OpenNext for Cloudflare",
    repo: "opennextjs/opennextjs-cloudflare",
    license: "MIT",
    used: { en: "Builds the docs site for Cloudflare Workers.", vi: "Build site docs để chạy trên Cloudflare Workers." },
  },
  {
    name: "Flag Icons",
    repo: "lipis/flag-icons",
    license: "MIT",
    used: {
      en: "Source of the 68 country flags in `registry/werewolf/lib/flag-data.ts`, copied unchanged and checked by a test.",
      vi: "Nguồn của 68 lá cờ quốc gia trong `registry/werewolf/lib/flag-data.ts`, chép nguyên bản và có test kiểm tra.",
    },
  },
  {
    name: "Simple Icons",
    repo: "simple-icons/simple-icons",
    license: "CC0-1.0",
    used: {
      en: "Source of the brand marks in `registry/werewolf/lib/logo-data.ts`, checked by a test. Trademarks stay with their owners.",
      vi: "Nguồn của các logo thương hiệu trong `registry/werewolf/lib/logo-data.ts`, có test kiểm tra. Nhãn hiệu thuộc về chủ sở hữu của chúng.",
    },
  },
]

const TOOLING: Source[] = [
  {
    name: "Model Context Protocol SDK",
    repo: "modelcontextprotocol/typescript-sdk",
    license: "Apache-2.0",
    used: { en: "The MCP server in `packages/mcp` and its packed equivalence test.", vi: "MCP server trong `packages/mcp` và test tương đương trên bản đã đóng gói." },
  },
  {
    name: "Zod",
    repo: "colinhacks/zod",
    license: "MIT",
    used: { en: "Input schemas of the MCP tools.", vi: "Schema đầu vào của các tool MCP." },
  },
  {
    name: "esbuild",
    repo: "evanw/esbuild",
    license: "MIT",
    used: { en: "Bundles the CLI and the offline catalog.", vi: "Bundle CLI và catalog offline." },
  },
  {
    name: "PostCSS",
    repo: "postcss/postcss",
    license: "MIT",
    used: { en: "Reads CSS in the source-only linter.", vi: "Đọc CSS trong linter chỉ xét mã nguồn." },
  },
  {
    name: "TypeScript",
    repo: "microsoft/TypeScript",
    license: "Apache-2.0",
    used: { en: "Types for the docs and registry, and source analysis in the linter.", vi: "Kiểu dữ liệu cho docs và registry, và phân tích mã nguồn trong linter." },
  },
  {
    name: "JSONC Parser",
    repo: "microsoft/node-jsonc-parser",
    license: "MIT",
    used: { en: "Edits your project config files without losing comments.", vi: "Sửa file cấu hình của dự án mà không mất chú thích." },
  },
  {
    name: "node-semver",
    repo: "npm/node-semver",
    license: "ISC",
    used: { en: "Version checks for dependencies and package managers in the CLI.", vi: "Kiểm tra phiên bản dependency và package manager trong CLI." },
  },
  {
    name: "node-ignore",
    repo: "kaelzhang/node-ignore",
    license: "MIT",
    used: { en: "Honors `.gitignore` when the linter scans files.", vi: "Tôn trọng `.gitignore` khi linter quét file." },
  },
  {
    name: "Ajv",
    repo: "ajv-validator/ajv",
    license: "MIT",
    used: { en: "Validates component specs, screen recipes and registry indexes against their JSON Schemas.", vi: "Kiểm tra spec component, screen recipe và registry index theo JSON Schema của chúng." },
  },
  {
    name: "Vitest",
    repo: "vitest-dev/vitest",
    license: "MIT",
    used: { en: "Test runner for the docs, the registry and the packages.", vi: "Test runner cho docs, registry và các package." },
  },
  {
    name: "jsdom",
    repo: "jsdom/jsdom",
    license: "MIT",
    used: { en: "DOM for component tests.", vi: "DOM cho test component." },
  },
  {
    name: "Playwright",
    repo: "microsoft/playwright",
    license: "Apache-2.0",
    used: { en: "Browser checks: the render check and the packed consumer gate.", vi: "Kiểm tra trên trình duyệt: render check và cổng kiểm tra consumer đã đóng gói." },
  },
  {
    name: "fontTools",
    repo: "fonttools/fonttools",
    license: "MIT",
    used: {
      en: "Builds the Werewolf Dot display face from its JSON glyph grid in `packages/font`: the variable glyphs, the COLRv1 grid layer and the OpenType features.",
      vi: "Build font display Werewolf Dot từ lưới glyph JSON trong `packages/font`: glyph biến thiên, lớp lưới COLRv1 và các tính năng OpenType.",
    },
  },
]

const FONTS: Source[] = [
  {
    name: "Geist",
    repo: "vercel/geist-font",
    license: "OFL-1.1",
    used: { en: "The UI typeface (`font-family-sans`).", vi: "Font giao diện (`font-family-sans`)." },
  },
  {
    name: "JetBrains Mono",
    repo: "JetBrains/JetBrainsMono",
    license: "OFL-1.1",
    used: { en: "Code and technical text (`font-family-mono`).", vi: "Code và văn bản kỹ thuật (`font-family-mono`)." },
  },
]

type Standard = { name: string; url: string; used: Text }

const STANDARDS: Standard[] = [
  {
    name: "Design Tokens Community Group format",
    url: "https://github.com/design-tokens/community-group",
    used: {
      en: "The JSON shape of `tokens/seed.json` and `tokens/alias.json` (DTCG: `$value`, `$type`, references in braces).",
      vi: "Dạng JSON của `tokens/seed.json` và `tokens/alias.json` (DTCG: `$value`, `$type`, tham chiếu trong ngoặc nhọn).",
    },
  },
  {
    name: "Oklab and OKLCH",
    url: "https://bottosson.github.io/posts/oklab/",
    used: {
      en: "The color space the theme generator works in, so equal steps look equal. See [Colors](/docs/foundations/colors).",
      vi: "Không gian màu mà bộ sinh theme làm việc trong đó, để các bước bằng nhau nhìn cũng bằng nhau. Xem [Màu sắc](/docs/foundations/colors).",
    },
  },
  {
    name: "WCAG 2",
    url: "https://www.w3.org/TR/WCAG22/",
    used: {
      en: "Contrast ratios the generator enforces on every text and boundary pair in both modes. See [Accessibility](/docs/accessibility).",
      vi: "Tỉ lệ tương phản mà bộ sinh bắt buộc cho mọi cặp chữ và viền ở cả hai chế độ. Xem [Khả năng truy cập](/docs/accessibility).",
    },
  },
  {
    name: "APCA",
    url: "https://github.com/Myndex/SAPC-APCA",
    used: {
      en: "A second, perceptual contrast check next to WCAG 2, computed through Color.js.",
      vi: "Phép kiểm tra tương phản thứ hai theo cảm nhận thị giác, đi cùng WCAG 2, tính qua Color.js.",
    },
  },
  {
    name: "WAI-ARIA Authoring Practices",
    url: "https://www.w3.org/WAI/ARIA/apg/",
    used: {
      en: "Roles and keyboard patterns for dialogs, menus, tabs, selects and the other widgets, which the primitives implement.",
      vi: "Role và kiểu thao tác bàn phím cho dialog, menu, tab, select và các widget khác, do các primitive hiện thực.",
    },
  },
  {
    name: "Model Context Protocol",
    url: "https://modelcontextprotocol.io",
    used: {
      en: "The protocol of the MCP server. See [AI agents and MCP](/docs/agents).",
      vi: "Giao thức của MCP server. Xem [AI agent và MCP](/docs/agents).",
    },
  },
  {
    name: "SIL Open Font License 1.1",
    url: "https://openfontlicense.org",
    used: {
      en: "The license of both typefaces, which allows commercial use and bundling.",
      vi: "Giấy phép của cả hai font, cho phép dùng thương mại và đóng gói kèm.",
    },
  },
  {
    name: "Conventional Commits",
    url: "https://www.conventionalcommits.org",
    used: { en: "The commit message format of this repository.", vi: "Định dạng commit message của repo này." },
  },
]

type Part = { name: string; where: string; what: Text }

const PARTS: Part[] = [
  {
    name: "Two token layers",
    where: "`tokens/`, `packages/tokens/`",
    what: {
      en: "A seed of user choices and an alias layer of role tokens. Every alias is a reference, and the internal `_derived` layer never appears in output. See [Tokens](/docs/tokens) and [Theming](/docs/theming).",
      vi: "Một seed chứa lựa chọn của người dùng và một tầng alias gồm token theo vai trò. Mọi alias là tham chiếu, và tầng `_derived` nội bộ không bao giờ xuất hiện trong output. Xem [Token](/docs/tokens) và [Theme](/docs/theming).",
    },
  },
  {
    name: "Shared behaviors",
    where: "`registry/werewolf/lib/behaviors.ts`, `apps/docs/test/helpers/keyboard.ts`",
    what: {
      en: "One tested set of keyboard behaviors (`moveIndex`, `moveGridIndex`, `stepValue`, `useRovingFocus`, `useListNavigation`, `useTypeahead`) used by Command, Combobox, TimePicker, the RichTextEditor toolbar, EmojiPicker, Carousel, SortableList and ResizablePanels, with test helpers for roving focus, list navigation, typeahead and Escape. It is one registry item with no npm dependency.",
      vi: "Một bộ behavior bàn phím đã được test (`moveIndex`, `moveGridIndex`, `stepValue`, `useRovingFocus`, `useListNavigation`, `useTypeahead`), dùng chung cho Command, Combobox, TimePicker, toolbar của RichTextEditor, EmojiPicker, Carousel, SortableList và ResizablePanels, kèm test helper cho roving focus, điều hướng danh sách, typeahead và Escape. Đây là một registry item, không có dependency npm.",
    },
  },
  {
    name: "Registry",
    where: "`registry.json`, `registry/werewolf/`, `components.json`",
    what: {
      en: "Handwritten components delivered as source through the `@werewolf` namespace. Each has a JSON spec in `components/` that drives its docs page and its token-binding test.",
      vi: "Component viết tay, phân phối dưới dạng mã nguồn qua namespace `@werewolf`. Mỗi component có spec JSON trong `components/` để sinh trang docs và test ràng buộc token.",
    },
  },
  {
    name: "CLI and core",
    where: "`packages/cli/`, `packages/core/`",
    what: {
      en: "`init`, `add`, `theme`, `tokens build`, `docs` and `lint` run offline from a packed catalog. See [CLI](/docs/cli).",
      vi: "`init`, `add`, `theme`, `tokens build`, `docs` và `lint` chạy offline từ catalog đã đóng gói. Xem [CLI](/docs/cli).",
    },
  },
  {
    name: "MCP server",
    where: "`packages/mcp/`",
    what: {
      en: "The same catalog, theme generator and linter as tools for coding agents. See [AI agents and MCP](/docs/agents).",
      vi: "Cùng catalog, bộ sinh theme và linter, cung cấp dưới dạng tool cho coding agent. Xem [AI agent và MCP](/docs/agents).",
    },
  },
  {
    name: "Design skill",
    where: "`skills/werewolf-design/`",
    what: {
      en: "The design rules as a router plus reference files for agents. See [Design skill](/docs/design-skill).",
      vi: "Các quy tắc thiết kế dưới dạng một router cùng các file tham chiếu cho agent. Xem [Design skill](/docs/design-skill).",
    },
  },
  {
    name: "Native codegen",
    where: "`packages/core/src/native/`",
    what: {
      en: "SwiftUI and Compose tokens, theme runtime and a set of components generated from the same specs.",
      vi: "Token, theme runtime và một số component SwiftUI và Compose được sinh từ cùng các spec.",
    },
  },
  {
    name: "Docs as data",
    where: "`apps/docs/lib/docs/`",
    what: {
      en: "Each page is a typed object in English and Vietnamese. The page, `.md` version and `llms.txt` all print from it, so they cannot drift.",
      vi: "Mỗi trang là một object có kiểu bằng tiếng Anh và tiếng Việt. Trang web, bản `.md` và `llms.txt` đều in ra từ nó nên không thể lệch nhau.",
    },
  },
  {
    name: "Pro guard and release gate",
    where: "`packages/cli/scripts/`, `.github/workflows/`",
    what: {
      en: "A guard keeps Pro code out of this MIT repository, and a staged publish reruns every consumer layout before a release.",
      vi: "Một guard giữ mã Pro ngoài repo MIT này, và quy trình publish theo giai đoạn chạy lại mọi layout consumer trước khi phát hành.",
    },
  },
]

type Service = { name: string; url: string; what: Text }

const SERVICES: Service[] = [
  {
    name: "GitHub",
    url: "https://github.com/joeynguyen1412/werewolf-ui",
    what: {
      en: "The source repository (MIT) and GitHub Actions for the Pro guard, tests, consumer matrix and publishing.",
      vi: "Repo mã nguồn (MIT) và GitHub Actions cho Pro guard, test, ma trận consumer và publish.",
    },
  },
  {
    name: "npm",
    url: "https://www.npmjs.com/package/werewolf-ui",
    what: { en: "Publishes the `werewolf-ui` CLI package.", vi: "Phát hành package CLI `werewolf-ui`." },
  },
  {
    name: "Cloudflare",
    url: "https://www.cloudflare.com",
    what: {
      en: "Hosts the docs site, the registry and the Pro app at `werewolf-ui.dev` on Workers.",
      vi: "Host site docs, registry và ứng dụng Pro tại `werewolf-ui.dev` trên Workers.",
    },
  },
  {
    name: "Polar",
    url: "https://polar.sh",
    what: { en: "Checkout for the paid Pro library.", vi: "Thanh toán cho thư viện Pro trả phí." },
  },
]

type Copy = {
  title: string
  description: string
  intro: string
  direct: { title: string; text: string; head: string[] }
  standards: { title: string; text: string; head: string[] }
  libs: {
    title: string
    text: string
    head: string[]
    groups: { tokens: string; web: string; tooling: string; fonts: string }
  }
  parts: { title: string; text: string; head: string[] }
  services: { title: string; text: string; head: string[] }
}

const copy: Translated<Copy> = {
  en: {
    title: "References",
    description: "The projects, standards, architecture and services Werewolf is built on, with links to their repositories.",
    intro:
      "Everything this repository references, learns from or takes inspiration from. Each project has its own license and authors, and every repository is linked so you can read the source. Werewolf does not copy their design.",
    direct: {
      title: "What Werewolf follows most closely",
      text: "These projects shape how Werewolf is delivered and built. For each one, the table says what Werewolf takes and what it writes itself.",
      head: ["Project", "Repository", "License", "What Werewolf takes"],
    },
    standards: {
      title: "Standards and knowledge",
      text: "The specifications and ideas behind the tokens, the contrast rules and the components.",
      head: ["Name", "Link", "Used for"],
    },
    libs: {
      title: "Libraries and tools",
      text: "Versions are pinned in the `package.json` files, and licenses are the ones each project publishes. This list is for reading the source, not a license notice.",
      head: ["Project", "Repository", "License", "Used for"],
      groups: { tokens: "Tokens and theme", web: "Components and docs site", tooling: "CLI, MCP, linting and tests", fonts: "Fonts" },
    },
    parts: {
      title: "Architecture",
      text: "How the repository is put together.",
      head: ["Part", "Where", "What it is"],
    },
    services: {
      title: "Services",
      text: "The hosted systems the project depends on.",
      head: ["Service", "Link", "Used for"],
    },
  },
  vi: {
    title: "Tham khảo",
    description: "Các dự án, chuẩn kỹ thuật, kiến trúc và dịch vụ mà Werewolf được xây dựng trên đó, kèm link repo.",
    intro:
      "Mọi thứ repo này tham khảo, học hỏi hoặc lấy cảm hứng. Mỗi dự án đều có giấy phép và tác giả riêng, kèm link tới từng repo để bạn đọc mã nguồn. Werewolf không sao chép thiết kế của họ.",
    direct: {
      title: "Những gì Werewolf bám sát nhất",
      text: "Các dự án này định hình cách Werewolf được phân phối và xây dựng. Với mỗi dự án, bảng cho biết Werewolf lấy gì và tự viết phần nào.",
      head: ["Dự án", "Repo", "Giấy phép", "Werewolf lấy gì"],
    },
    standards: {
      title: "Chuẩn và kiến thức",
      text: "Các đặc tả và ý tưởng đứng sau token, quy tắc tương phản và component.",
      head: ["Tên", "Link", "Dùng để"],
    },
    libs: {
      title: "Thư viện và công cụ",
      text: "Phiên bản được ghim trong các file `package.json`, giấy phép là giấy phép mỗi dự án tự công bố. Danh sách này để đọc mã nguồn, không thay cho thông báo giấy phép.",
      head: ["Dự án", "Repo", "Giấy phép", "Dùng để"],
      groups: { tokens: "Token và theme", web: "Component và site docs", tooling: "CLI, MCP, lint và test", fonts: "Font" },
    },
    parts: {
      title: "Kiến trúc",
      text: "Cách repo được tổ chức.",
      head: ["Phần", "Vị trí", "Là gì"],
    },
    services: {
      title: "Dịch vụ",
      text: "Các hệ thống bên ngoài mà dự án phụ thuộc.",
      head: ["Dịch vụ", "Link", "Dùng để"],
    },
  },
}

export function referencesDoc(lang: Lang): Doc {
  const c = copy[lang]
  const libTable = (title: string, sources: Source[]): Block[] => [
    { type: "p", text: `**${title}**` },
    { type: "table", head: c.libs.head, rows: sources.map((s) => row(s, lang)) },
  ]
  return {
    path: "/docs/references",
    title: c.title,
    description: c.description,
    intro: c.intro,
    sections: [
      {
        id: "followed",
        title: c.direct.title,
        blocks: [
          { type: "p", text: c.direct.text },
          { type: "table", head: c.direct.head, rows: DIRECT.map((s) => row(s, lang)) },
        ],
      },
      {
        id: "standards",
        title: c.standards.title,
        blocks: [
          { type: "p", text: c.standards.text },
          {
            type: "table",
            head: c.standards.head,
            rows: STANDARDS.map((s) => [`**${s.name}**`, `[${s.url.replace(/^https:\/\//, "")}](${s.url})`, s.used[lang]]),
          },
        ],
      },
      {
        id: "libraries",
        title: c.libs.title,
        blocks: [
          { type: "p", text: c.libs.text },
          ...libTable(c.libs.groups.tokens, TOKENS),
          ...libTable(c.libs.groups.web, WEB),
          ...libTable(c.libs.groups.tooling, TOOLING),
          ...libTable(c.libs.groups.fonts, FONTS),
        ],
      },
      {
        id: "architecture",
        title: c.parts.title,
        blocks: [
          { type: "p", text: c.parts.text },
          { type: "table", head: c.parts.head, rows: PARTS.map((p) => [`**${p.name}**`, p.where, p.what[lang]]) },
        ],
      },
      {
        id: "services",
        title: c.services.title,
        blocks: [
          { type: "p", text: c.services.text },
          {
            type: "table",
            head: c.services.head,
            rows: SERVICES.map((s) => [`**${s.name}**`, `[${s.url.replace(/^https:\/\//, "")}](${s.url})`, s.what[lang]]),
          },
        ],
      },
    ],
  }
}
