import type { Lang } from "@/lib/i18n"
import { componentPath } from "@/lib/nav"
import { registryItemUrl } from "@/lib/site-url.mjs"
import { CLI_VERSION, componentsNewerThanCli } from "./release"
import type { Doc, DocSection, Translated } from "./types"

type Item = { id: string; title: string; text: string; code?: string }

const en = {
  title: "Troubleshooting and FAQ",
  description: "Fixes for common CLI errors and styling surprises, and answers to common questions.",
  intro: "Most problems show up as a diagnostic code. Find yours below, or check the full list in the [CLI reference](/docs/cli).",
  problemsTitle: "Common problems",
  newer: {
    title: "`add` says a component does not exist (`WW_COMPONENT`)",
    text: `The CLI installs from the catalog it was published with. If the name is spelled right, the component is newer than \`werewolf-ui@${CLI_VERSION}\`. Install it by its registry URL with the command below instead. \`add\` keeps the theme \`init\` wrote.`,
    list: "Components on this site that are newer than the published CLI:",
    none: "None right now: the published CLI has every component on this site.",
  },
  problems: [
    {
      id: "conflict",
      title: "A command reports a conflict (`WW_CONFLICT`)",
      text: "A file the CLI wants to write differs from what it generated, usually because you or your agent edited it. Nothing was written. Compare the file, keep your change or move it aside, then rerun with `--overwrite` and that exact path.",
      code: "npx werewolf-ui add button --overwrite src/components/ui/button.tsx",
    },
    {
      id: "ambiguous",
      title: "Init cannot choose the app or package manager (`WW_PROJECT_AMBIGUOUS`)",
      text: "You ran it at a workspace root, or the project has several lockfiles, stylesheets or frameworks. Point it at the app and name the package manager.",
      code: "npx werewolf-ui init --cwd ./apps/web --package-manager pnpm",
    },
    {
      id: "alias",
      title: "Init finds no import aliases (`WW_PROJECT_ALIAS`)",
      text: "Add a path alias to `tsconfig.json` (or `jsconfig.json`), for example `\"paths\": { \"@/*\": [\"./src/*\"] }`, then run init again.",
    },
    {
      id: "css-import",
      title: "Init cannot place the CSS import (`WW_CSS_IMPORT`)",
      text: "Your app stylesheet needs exactly one `@import \"tailwindcss\";`. If you have more than one candidate stylesheet, name it with `--css`.",
    },
    {
      id: "not-initialized",
      title: "`add`, `theme` or `tokens build` says the app is not initialized (`WW_NOT_INITIALIZED`)",
      text: "Run `npx werewolf-ui init` in the same directory first, or pass the same `--cwd` you used for init.",
    },
    {
      id: "class-does-nothing",
      title: "A Tailwind class does nothing",
      text: "The token stylesheet clears Tailwind's palette, radius, shadow and font weight scales, so a palette class (a hue with a number), `rounded-lg` or `font-bold` produces no CSS. Use the token classes instead (`bg-accent`, `rounded-element`, `font-medium`). Lint reports these as `WW_CLASS_REMOVED`.",
    },
    {
      id: "invisible-text",
      title: "Text on an accent button is invisible",
      text: "With the default accent, the dark mode accent equals the main text color. On `bg-accent` use only `text-text-on-accent` and `text-icon-on-accent`. Lint reports wrong pairs as `WW_SOLID_PAIR`.",
    },
    {
      id: "dark-variant",
      title: "Dark mode styles do not apply",
      text: "Tokens switch with `data-theme`, so `dark:` variants are not used (lint reports `WW_DARK_VARIANT`). `:root` follows `colorMode` in `werewolf.json`; set `data-theme=\"light\"` or `\"dark\"` to switch.",
    },
    {
      id: "npx-wolf",
      title: "`npx wolf` runs something else",
      text: "`wolf` is an unrelated npm package. Always write `npx werewolf-ui`. The `wolf` alias exists only after a global install (`npm i -g werewolf-ui`).",
    },
    {
      id: "mcp-no-tools",
      title: "The MCP client shows no tools",
      text: "Check that the client can run Node 20+ and `npx`, that the `--cwd` path exists and is absolute, and that nothing else writes to stdout. Startup errors go to stderr, so look at the client's MCP log.",
    },
    {
      id: "lint-coverage",
      title: "Lint passes but the screen still looks wrong",
      text: "Lint reads static classes and styles only. Classes built at runtime are reported as `WW_DYNAMIC` warnings, not checked. Read `data.coverage` in the `--json` result, and keep class names whole in your code.",
    },
  ] as Item[],
  faqTitle: "Questions",
  faq: [
    {
      id: "faq-design",
      title: "Do I need to know design?",
      text: "No. The design decisions are already in the tokens and the design skill. You pick an accent, a gray tint and a radius.",
    },
    {
      id: "faq-override",
      title: "Can I change one token by hand?",
      text: "Change the seed instead: the generator keeps every pair readable, which a hand edit cannot promise. If you need a role that no token covers, open an issue; a missing token is treated as a bug.",
    },
    {
      id: "faq-stack",
      title: "Can I use the tokens without React or Tailwind?",
      text: "Yes. `tokens build` exports plain CSS variables, JSON, SwiftUI and Compose. Web components need React 19 and Tailwind CSS v4; native SwiftUI and Compose components install with `init --platform` and `add --platform`.",
    },
    {
      id: "faq-native-edit",
      title: "Can I edit generated SwiftUI or Compose files by hand?",
      text: "No. Unlike React web components (which are copied into your repository for you to edit freely), native SwiftUI and Compose files are generated from specs and marked not to edit by hand, because rerunning `init` or `add` regenerates them when tokens or specs update. Customize them through `tokens/seed.json`, component props, the theme runtime (`WerewolfRoot` or `WerewolfTheme`) and `WerewolfStrings`. When you need custom layout or behavior, wrap the generated component in your own view or composable instead.",
    },
    {
      id: "faq-icons",
      title: "Do I have to use Tabler Icons?",
      text: "No. The docs and components use Tabler, but any icon set or icon font works, and an icon library your app already has comes first. See [Use your own icons](/docs/iconography) and follow the sizes on [Iconography](/docs/iconography).",
    },
    {
      id: "faq-font",
      title: "Do I have to use Geist and JetBrains Mono?",
      text: "No. Werewolf loads no font file, and each font token ends in system fonts, so a missing font falls back to the system font. A font your app already loads comes first: point `--font-family-sans` at it. See [Use your own font](/docs/typography).",
    },
    {
      id: "faq-update",
      title: "How do I update a component?",
      text: "Run `add` again with a newer CLI. Identical files are skipped and any file that differs reports a conflict, so you can review the change before passing its path to `--overwrite`. From the release after 0.2.4, [`update`](/docs/cli) does this for the whole app: it replaces the files you have not edited and lists the ones you have.",
    },
    {
      id: "faq-pro",
      title: "What is free and what is paid?",
      text: "Tokens, components, the CLI and the MCP server are free under MIT. Templates are paid: whole apps, page blocks and effects, on the [Templates page](https://www.werewolf-ui.dev/pro). For questions about Templates, write to support@werewolf-ui.dev.",
    },
    {
      id: "faq-help",
      title: "Where do I report a bug?",
      text: "Open an issue on [GitHub](https://github.com/joeynguyen1412/werewolf-ui/issues) with the command, its `--json` output and your framework.",
    },
  ] as Item[],
}

const vi: typeof en = {
  title: "Xử lý sự cố và FAQ",
  description: "Cách sửa lỗi CLI và style hay gặp, và trả lời các câu hỏi thường gặp.",
  intro: "Phần lớn sự cố hiện ra dưới dạng một mã chẩn đoán. Tìm mã của bạn bên dưới, hoặc xem danh sách đầy đủ trong [tài liệu CLI](/docs/cli).",
  problemsTitle: "Sự cố thường gặp",
  newer: {
    title: "`add` báo component không tồn tại (`WW_COMPONENT`)",
    text: `CLI cài từ catalog có sẵn lúc nó được phát hành. Nếu tên đúng chính tả, component đó mới hơn \`werewolf-ui@${CLI_VERSION}\`. Hãy cài bằng URL registry của nó với lệnh bên dưới. \`add\` giữ theme mà \`init\` đã ghi.`,
    list: "Các component trên site này mới hơn bản CLI đã phát hành:",
    none: "Hiện chưa có: bản CLI đã phát hành có đủ mọi component trên site.",
  },
  problems: [
    {
      id: "conflict",
      title: "Lệnh báo xung đột (`WW_CONFLICT`)",
      text: "File mà CLI muốn ghi khác với bản nó đã tạo, thường vì bạn hoặc agent đã sửa. Chưa có gì được ghi. So sánh file, giữ chỉnh sửa của bạn hoặc chuyển nó sang chỗ khác, rồi chạy lại với `--overwrite` và đúng đường dẫn đó.",
      code: "npx werewolf-ui add button --overwrite src/components/ui/button.tsx",
    },
    {
      id: "ambiguous",
      title: "Init không chọn được app hoặc package manager (`WW_PROJECT_AMBIGUOUS`)",
      text: "Bạn chạy ở thư mục gốc của workspace, hoặc dự án có nhiều lockfile, stylesheet hay framework. Chỉ rõ app và package manager.",
      code: "npx werewolf-ui init --cwd ./apps/web --package-manager pnpm",
    },
    {
      id: "alias",
      title: "Init không tìm thấy import alias (`WW_PROJECT_ALIAS`)",
      text: "Thêm path alias vào `tsconfig.json` (hoặc `jsconfig.json`), ví dụ `\"paths\": { \"@/*\": [\"./src/*\"] }`, rồi chạy lại init.",
    },
    {
      id: "css-import",
      title: "Init không đặt được CSS import (`WW_CSS_IMPORT`)",
      text: "Stylesheet của app cần đúng một dòng `@import \"tailwindcss\";`. Nếu có nhiều stylesheet có thể chọn, chỉ rõ bằng `--css`.",
    },
    {
      id: "not-initialized",
      title: "`add`, `theme` hoặc `tokens build` báo app chưa khởi tạo (`WW_NOT_INITIALIZED`)",
      text: "Chạy `npx werewolf-ui init` trong cùng thư mục trước, hoặc truyền đúng `--cwd` bạn đã dùng cho init.",
    },
    {
      id: "class-does-nothing",
      title: "Class Tailwind không có tác dụng",
      text: "Stylesheet token xóa bảng màu, bo góc, đổ bóng và độ đậm chữ gốc của Tailwind, nên class bảng màu (tên màu kèm số), `rounded-lg` hay `font-bold` không sinh CSS. Dùng class token thay thế (`bg-accent`, `rounded-element`, `font-medium`). Lint báo các class này là `WW_CLASS_REMOVED`.",
    },
    {
      id: "invisible-text",
      title: "Chữ trên nút accent bị mất",
      text: "Với accent mặc định, accent ở chế độ tối trùng màu chữ chính. Trên `bg-accent` chỉ dùng `text-text-on-accent` và `text-icon-on-accent`. Lint báo cặp sai là `WW_SOLID_PAIR`.",
    },
    {
      id: "dark-variant",
      title: "Style cho chế độ tối không có tác dụng",
      text: "Token đổi theo `data-theme`, nên không dùng biến thể `dark:` (lint báo `WW_DARK_VARIANT`). `:root` theo `colorMode` trong `werewolf.json`; đặt `data-theme=\"light\"` hoặc `\"dark\"` để đổi chế độ.",
    },
    {
      id: "npx-wolf",
      title: "`npx wolf` chạy một thứ khác",
      text: "`wolf` là một package npm không liên quan. Luôn viết `npx werewolf-ui`. Alias `wolf` chỉ có sau khi cài global (`npm i -g werewolf-ui`).",
    },
    {
      id: "mcp-no-tools",
      title: "Client MCP không hiện công cụ nào",
      text: "Kiểm tra client chạy được Node 20+ và `npx`, đường dẫn `--cwd` tồn tại và là đường dẫn tuyệt đối, và không có gì khác ghi ra stdout. Lỗi khởi động ghi ra stderr, nên hãy xem log MCP của client.",
    },
    {
      id: "lint-coverage",
      title: "Lint qua nhưng màn hình vẫn sai",
      text: "Lint chỉ đọc class và style tĩnh. Class ghép lúc chạy được báo là cảnh báo `WW_DYNAMIC`, không được kiểm tra. Xem `data.coverage` trong kết quả `--json`, và giữ tên class nguyên vẹn trong code.",
    },
  ],
  faqTitle: "Câu hỏi",
  faq: [
    {
      id: "faq-design",
      title: "Tôi có cần biết thiết kế không?",
      text: "Không. Các quyết định thiết kế đã nằm trong token và design skill. Bạn chỉ chọn accent, độ ám xám và bo góc.",
    },
    {
      id: "faq-override",
      title: "Tôi có thể tự sửa một token không?",
      text: "Hãy đổi seed: bộ tạo theme giữ mọi cặp màu dễ đọc, điều mà sửa tay không đảm bảo được. Nếu cần một vai trò chưa có token, hãy mở issue; thiếu token được xem là lỗi.",
    },
    {
      id: "faq-stack",
      title: "Dùng token mà không có React hay Tailwind được không?",
      text: "Được. `tokens build` xuất biến CSS thuần, JSON, SwiftUI và Compose. Component web cần React 19 và Tailwind CSS v4; component native SwiftUI và Compose cài bằng `init --platform` và `add --platform`.",
    },
    {
      id: "faq-native-edit",
      title: "Tôi có thể sửa tay file SwiftUI hoặc Compose đã sinh không?",
      text: "Không. Khác với component React trên web (được copy vào repository để bạn tự do chỉnh sửa), file SwiftUI và Compose được sinh từ spec và đánh dấu không sửa tay, vì chạy lại `init` hoặc `add` sẽ sinh lại chúng khi token hoặc spec cập nhật. Hãy tùy biến qua `tokens/seed.json`, prop của component, theme runtime (`WerewolfRoot` hoặc `WerewolfTheme`) và `WerewolfStrings`. Khi cần bố cục hay hành vi riêng, hãy bọc component đã sinh trong view hoặc composable của riêng bạn.",
    },
    {
      id: "faq-icons",
      title: "Có bắt buộc dùng Tabler Icons không?",
      text: "Không. Docs và component dùng Tabler, nhưng bộ icon hay icon font nào cũng được, và thư viện icon app của bạn đã có được ưu tiên. Xem [Dùng icon của bạn](/docs/iconography) và theo đúng kích thước ở trang [Icon](/docs/iconography).",
    },
    {
      id: "faq-font",
      title: "Có bắt buộc dùng Geist và JetBrains Mono không?",
      text: "Không. Werewolf không tải file font nào, và mỗi token font kết thúc bằng font hệ thống, nên thiếu font thì dùng font hệ thống. Font app của bạn đã tải được ưu tiên: trỏ `--font-family-sans` tới nó. Xem [Dùng font của bạn](/docs/typography).",
    },
    {
      id: "faq-update",
      title: "Cập nhật component thế nào?",
      text: "Chạy lại `add` với CLI mới hơn. File giống hệt được bỏ qua, file nào khác sẽ báo xung đột, để bạn xem thay đổi trước khi truyền đường dẫn của nó vào `--overwrite`. Từ bản sau 0.2.4, lệnh [`update`](/docs/cli) làm việc này cho cả app: thay các file bạn chưa sửa và liệt kê các file bạn đã sửa.",
    },
    {
      id: "faq-pro",
      title: "Cái gì miễn phí, cái gì trả phí?",
      text: "Token, component, CLI và MCP server miễn phí theo MIT. Templates là phần trả phí: app hoàn chỉnh, block và hiệu ứng, trên [trang Templates](https://www.werewolf-ui.dev/pro). Câu hỏi về Templates, gửi tới support@werewolf-ui.dev.",
    },
    {
      id: "faq-help",
      title: "Báo lỗi ở đâu?",
      text: "Mở issue trên [GitHub](https://github.com/joeynguyen1412/werewolf-ui/issues) kèm lệnh đã chạy, kết quả `--json` và framework bạn dùng.",
    },
  ],
}

const copy: Translated<typeof en> = { en, vi }

const itemSection = (item: Item): DocSection => ({
  id: item.id,
  title: item.title,
  blocks: [
    { type: "p", text: item.text },
    ...(item.code ? [{ type: "code" as const, lang: "bash", code: item.code }] : []),
  ],
})

export function troubleshootingDoc(lang: Lang, newer = componentsNewerThanCli()): Doc {
  const c = copy[lang]
  const example = newer[0]?.name ?? "button"
  const newerSection: DocSection = {
    id: "component-not-found",
    title: c.newer.title,
    blocks: [
      { type: "p", text: c.newer.text },
      { type: "code", lang: "bash", code: `npx werewolf-ui add ${registryItemUrl(example)}` },
      { type: "p", text: newer.length ? c.newer.list : c.newer.none },
      { type: "list", items: newer.map((n) => `[${n.title}](${componentPath(n.name)})`) },
    ],
  }
  return {
    path: "/docs/troubleshooting",
    title: c.title,
    description: c.description,
    intro: c.intro,
    sections: [
      { id: "problems", title: c.problemsTitle, blocks: [], sections: [newerSection, ...c.problems.map(itemSection)] },
      { id: "faq", title: c.faqTitle, blocks: [], sections: c.faq.map(itemSection) },
    ],
  }
}
