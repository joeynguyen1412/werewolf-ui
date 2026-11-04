import type { Lang } from "@/lib/i18n"
import { SITE_URL } from "@/lib/site-url.mjs"
import { COLOR_MODE_NEXT_CLI } from "./release"
import type { Block, Doc, DocSection, Translated } from "./types"

type Risk = {
  id: string
  title: string
  problem: string
  fix: string
  code?: string
  codeLang?: string
  after?: string
}
type Path = { id: string; title: string; text: string; items: string[] }
type Copy = {
  title: string
  description: string
  intro: string
  before: { title: string; items: string[]; code: string }
  changes: { title: string; head: string[]; rows: string[][]; after: string }
  risksTitle: string
  risksIntro: string
  risks: Risk[]
  pathsTitle: string
  pathsIntro: string
  paths: Path[]
  agent: { title: string; text: string }
  undo: { title: string; text: string; items: string[] }
}

const BRIDGE_MAP = `@import "tailwindcss";
@import "../styles/werewolf.css";

@theme inline {
  --color-blue-500: var(--color-blue);
  --color-white: var(--color-text-on-blue);
  --radius-lg: var(--radius-container);
  --shadow-md: var(--shadow-med);
  --font-weight-bold: var(--font-weight-semibold);
  --text-2xl: var(--font-size-xl);
  --ease-in-out: var(--ease-standard);
}`

const BRIDGE_COPY = `@import "tailwindcss";
@import "../styles/werewolf.css";

@theme {
  --color-blue-500: …;
  --radius-lg: …;
  --shadow-md: …;
}`

const SEPARATE_FOLDERS = `{
  "aliases": {
    "ui": "@/components/werewolf/ui",
    "lib": "@/lib/werewolf",
    "hooks": "@/hooks/werewolf"
  },
  "directories": {
    "ui": "src/components/werewolf/ui",
    "lib": "src/lib/werewolf",
    "hooks": "src/hooks/werewolf"
  }
}`

const BODY_SIZE = `@layer base {
  body {
    font-size: var(--font-size-md);
  }
}`

const agentPrompt = (lang: Lang) =>
  lang === "vi"
    ? `Đọc ${SITE_URL}/docs/migration.md trước. Tạo một branch mới. Chạy \`npx werewolf-ui@latest init --agent <id> --yes --json\` và không thêm --overwrite. Sau đó chạy \`npx werewolf-ui lint --json\`, tóm tắt cho tôi những class bị báo \`WW_CLASS_REMOVED\`, những rủi ro trong trang hướng dẫn áp dụng cho app này, và cách bạn đề xuất (chuyển một lần, từng màn hình, hay chỉ thử). Chưa sửa code UI cho tới khi tôi chọn.`
    : `Read ${SITE_URL}/docs/migration.md first. Create a new branch. Run \`npx werewolf-ui@latest init --agent <id> --yes --json\` and don't add --overwrite. Then run \`npx werewolf-ui lint --json\` and summarize for me the classes it reports as \`WW_CLASS_REMOVED\`, which risks in the guide apply to this app, and the path you suggest (switch at once, screen by screen, or just try it). Don't change UI code until I choose.`

const en: Copy = {
  title: "Migrate an existing app",
  description:
    "What changes when Werewolf joins an app that already runs, what can break, how to fix it, and three ways to move over.",
  intro:
    "Werewolf works best from the first prompt, but it can join an app that already ships. How far and how fast you go is your decision. Read what init changes and the risks first, then pick a path. Nothing here happens on its own: every step is a command you or your agent runs, and you can undo all of it.",
  before: {
    title: "Before you start",
    items: [
      'Meet the [installation requirements](/docs/installation): Node.js 20+, React 19 and Tailwind CSS v4, one CSS file with `@import "tailwindcss";`, an import alias and a lockfile. React 18 or Tailwind CSS v3 must be upgraded first, in its own commit.',
      "Work on a new branch. Init has no preview mode, so git is your preview and your undo.",
      "Commit everything else first, so the diff shows only what Werewolf changed.",
    ],
    code: "git switch -c try-werewolf",
  },
  changes: {
    title: "What init changes",
    head: ["File", "What happens"],
    rows: [
      ["`werewolf.json`", "Created: paths, aliases, package manager and color mode."],
      ["`tokens/seed.json`", "Created only if missing. Choose another path with `--seed`."],
      ["`styles/werewolf.css`", "Created: every token and the Tailwind theme. Choose another path with `--output`."],
      ["Your app CSS file", 'One line added after `@import "tailwindcss";`. Nothing else in the file changes.'],
      [
        "`AGENTS.md`, plus `CLAUDE.md` or `GEMINI.md` for those agents",
        "A block between `<!-- werewolf:start -->` and `<!-- werewolf:end -->` is added or refreshed. The rest of the file stays.",
      ],
      [
        "Agent rule files",
        "Created, for example `.agents/skills/werewolf-design/SKILL.md` and `.cursor/rules/werewolf.mdc`.",
      ],
      [
        "`.werewolf/managed.json`",
        "Created: a hash of each file Werewolf generated, so a later run can tell your edits apart.",
      ],
    ],
    after:
      "Init never edits your components, pages or `package.json`, and installs no packages. If it would overwrite a file you edited, it stops with `WW_CONFLICT` and writes nothing. Running it again changes nothing that is already current.",
  },
  risksTitle: "What can break, and how to fix it",
  risksIntro:
    "Each risk below says what you will see, why, and what to do. The first one affects almost every existing app.",
  risks: [
    {
      id: "tailwind-theme",
      title: "Classes from Tailwind's default theme stop working",
      problem:
        "After init, classes from Tailwind's default theme produce no CSS: palette colors (a color name with a shade, plus white and black), `rounded-lg`, `shadow-md`, `font-bold`, `text-2xl`, `ease-in-out` and others. The elements stay, but lose those styles. `styles/werewolf.css` clears Tailwind's default colors, fonts, font weights, text sizes, radius, shadows, easing, blur and opacity values, so only Werewolf tokens exist. Spacing (`px-4`), sizes, layout, breakpoints and theme values your own CSS defines after the Werewolf import keep working.",
      fix: "List every affected class. Lint reports each one as `WW_CLASS_REMOVED`, with its file and line. `--fix` cannot choose a token for you, so these need a decision: replace them with tokens now, or add a bridge so they keep working while you migrate.",
      code: "npx werewolf-ui lint --json",
      codeLang: "bash",
    },
    {
      id: "bridge-map",
      title: "Bridge A: point old class names at Werewolf tokens",
      problem:
        "Old classes keep working and take the Werewolf look right away. Add an `@theme inline` block after the Werewolf import with one line for each name you use. Lint still reports the bridged classes, so the list shrinks as you replace them.",
      fix: "Delete each line once no class needs it, and the whole block at the end.",
      code: BRIDGE_MAP,
      codeLang: "css",
    },
    {
      id: "bridge-copy",
      title: "Bridge B: keep the old look exactly",
      problem:
        "Copy the lines for the classes you use from `node_modules/tailwindcss/theme.css` into a `@theme` block after the Werewolf import. Old screens look as before, and new Werewolf screens sit beside them, so the two looks mix until you finish.",
      fix: "Treat it as temporary: lint still reports these classes, and the values are not tokens, so they won't follow your theme or dark and light mode.",
      code: BRIDGE_COPY,
      codeLang: "css",
    },
    {
      id: "base-styles",
      title: "The page background, text and font change",
      problem:
        "Werewolf styles `body`: background `color-background-page`, text `color-text-primary`, the Geist font stack and a 14px body size. Every element also gets `color-border` as its default border color. Text without a size class becomes 14px, and plain `border` classes change color. Werewolf does not load the Geist font file; without it the system font shows.",
      fix: "Keep the new base if you want the Werewolf look. Otherwise, override the parts you need in your own `@layer base` after the Werewolf import; later rules in the same layer win. To show Werewolf's typeface, load Geist in your app (SIL Open Font License); see [Typography](/docs/typography).",
      code: BODY_SIZE,
      codeLang: "css",
    },
    {
      id: "color-mode",
      title: "The color mode follows your app, if init reads it right",
      problem:
        "Both light and dark tokens are installed. Init puts on `:root` the mode your app shows today: a class or `data-theme` on `<html>`, a theme provider's `forcedTheme` or `defaultTheme`, `<meta name=\"color-scheme\">`, `color-scheme` on `:root`, or a `prefers-color-scheme` media query (system). With none of these it starts light. Its JSON result and hint name the file and line that decided. A wrong guess flips native controls and scrollbars too. Tailwind `dark:` variants don't follow Werewolf's theme; lint reports them as `WW_DARK_VARIANT`. " + COLOR_MODE_NEXT_CLI.en,
      fix: 'Pass `--color-mode light`, `dark` or `system` to init, or change it later with `theme --color-mode`. If your app has a theme switch, set `data-theme="light"` or `"dark"` on `<html>` from it, and replace `dark:` variants as you migrate: tokens switch on their own. See [Theming](/docs/theming). ' + COLOR_MODE_NEXT_CLI.en,
      code: "npx werewolf-ui theme --color-mode system",
      codeLang: "bash",
    },
    {
      id: "variables",
      title: "Your CSS variables have the same name as a token",
      problem:
        "Werewolf defines variables such as `--color-accent`, `--color-border`, `--radius-element` and `--font-family-sans`. If your CSS defines the same name, whichever comes later wins: Werewolf components may take your color, or your screens may take Werewolf's.",
      fix: "Search your CSS for names in the [Tokens](/docs/tokens) list. Rename yours (for example `--color-brand`) and update the classes that use them.",
      code: 'grep -rn -e "--color-accent" -e "--color-border" src',
      codeLang: "bash",
    },
    {
      id: "components",
      title: "A component with the same file name already exists",
      problem:
        "`add` writes to `components/ui` by default. If `button.tsx` already exists there with other content, `add` stops with `WW_CONFLICT` and keeps yours. `--overwrite` replaces it, and Werewolf's props may differ from yours, so every screen that uses it can break. `lib/utils.ts` (the `cn` helper) is the same case.",
      fix: "Install Werewolf into its own folders, so old and new components live side by side. After init, edit both `aliases` and `directories` in `werewolf.json`, then run `add`. Each alias and its directory must point at the same folder through your `tsconfig.json` paths, or the CLI stops with `WW_PROJECT_ALIAS`. Keep the `ui` alias ending in `/ui`.",
      code: SEPARATE_FOLDERS,
      codeLang: "json",
      after:
        'This example assumes `"@/*": ["./src/*"]`. Move each screen to the new components, then delete the old file when nothing imports it.',
    },
    {
      id: "packages",
      title: "`add` installs packages",
      problem:
        "Some components need npm packages (an icon set, an editor engine). `add` installs them with your package manager, which can add packages or change versions you already have.",
      fix: "Check the component page first: it shows how many npm packages each component brings in. Review the `package.json` and lockfile diff before you commit.",
    },
    {
      id: "agents",
      title: "Your agent follows Werewolf rules everywhere",
      problem:
        "Init writes rules your agent reads on every task. It builds new UI with Werewolf tokens, and may restyle old screens it touches, even when you asked for something else.",
      fix: 'Tell your agent the scope in each prompt, for example "only migrate the settings page". To pause the rules, remove the block between the markers in `AGENTS.md`; the next init run adds it back.',
    },
    {
      id: "paths",
      title: "A Werewolf path is already taken",
      problem:
        "If `tokens/seed.json` or `styles/werewolf.css` would land on a file you own, init stops with `WW_CONFLICT` (or reports an invalid seed) and writes nothing.",
      fix: "Choose other paths.",
      code: "npx werewolf-ui init --seed design/werewolf-seed.json --output src/styles/werewolf.css",
      codeLang: "bash",
    },
  ],
  pathsTitle: "Choose a path",
  pathsIntro: "There is no single right way. Pick by the size of the app and how much change you can ship at once.",
  paths: [
    {
      id: "switch-at-once",
      title: "Switch at once",
      text: "For a small app or a prototype, when you can review every screen in one pass.",
      items: [
        "Run init on a branch.",
        "Replace every class lint reports with tokens, and set `data-theme` on `<html>`.",
        "Replace your components with Werewolf ones (`--overwrite` only after you check their props).",
        "Merge when lint is clean and every screen looks right.",
      ],
    },
    {
      id: "screen-by-screen",
      title: "Move screen by screen",
      text: "For most apps that already ship. The app keeps working after every step.",
      items: [
        "Run init on a branch, add Bridge A or B, set `data-theme`, and install Werewolf into its own folders.",
        "Check every screen, then merge. Nothing has moved yet, but new screens can use Werewolf.",
        "Move one screen at a time: its classes to tokens, its components to Werewolf ones. Lint shows what is left.",
        "When lint is clean, delete the bridge and the old components.",
      ],
    },
    {
      id: "try-it",
      title: "Try it first",
      text: "To decide before you commit to anything.",
      items: [
        "Run init on a throwaway branch.",
        "Build one new screen with Werewolf and compare it with the rest of the app.",
        "Keep the branch if you like it, or delete it: nothing else changed.",
      ],
    },
  ],
  agent: {
    title: "Let your agent plan it",
    text: "Paste this into your coding agent. It reads this guide, runs init on a branch, and asks you to choose before it changes any UI code. Replace `<id>` with your agent's id.",
  },
  undo: {
    title: "Undo",
    text: "On a branch, switch back and delete it. If you already merged, remove these:",
    items: [
      "The `@import` line init added to your CSS file, and any bridge you added.",
      "`werewolf.json`, `tokens/seed.json`, `styles/werewolf.css` and `.werewolf/`.",
      "The block between `<!-- werewolf:start -->` and `<!-- werewolf:end -->` in `AGENTS.md`, `CLAUDE.md` and `GEMINI.md`, and the agent rule files init created.",
      "Components and packages that `add` installed, if you added any.",
    ],
  },
}

const vi: Copy = {
  title: "Chuyển app có sẵn",
  description:
    "Những gì thay đổi khi đưa Werewolf vào một app đang chạy, những gì có thể hỏng, cách sửa, và ba cách chuyển.",
  intro:
    "Werewolf phát huy hiệu quả nhất khi được dùng ngay từ prompt đầu tiên, nhưng bạn vẫn có thể áp dụng nó cho một app đang chạy thật. Chuyển đổi đến đâu, nhanh hay chậm, hoàn toàn do bạn quyết định. Trước khi bắt đầu, hãy đọc qua những gì lệnh init sẽ thay đổi và các rủi ro đi kèm, rồi chọn hướng đi phù hợp. Không có bước nào tự động chạy: mỗi bước là một lệnh do bạn hoặc agent thực hiện, và bước nào cũng có thể hoàn tác.",
  before: {
    title: "Trước khi bắt đầu",
    items: [
      'App đáp ứng [yêu cầu cài đặt](/docs/installation): Node.js 20+, React 19 và Tailwind CSS v4, một file CSS có `@import "tailwindcss";`, import alias và lockfile. App còn React 18 hoặc Tailwind CSS v3 thì nâng cấp trước, trong một commit riêng.',
      "Làm trên một branch mới. Init không có chế độ xem trước, nên git là chỗ xem trước và hoàn tác.",
      "Commit hết thay đổi khác trước, để diff chỉ còn phần Werewolf đổi.",
    ],
    code: "git switch -c try-werewolf",
  },
  changes: {
    title: "Init thay đổi những gì",
    head: ["File", "Chuyện gì xảy ra"],
    rows: [
      ["`werewolf.json`", "Tạo mới: đường dẫn, alias, package manager và chế độ màu."],
      ["`tokens/seed.json`", "Chỉ tạo khi chưa có. Chọn đường dẫn khác bằng `--seed`."],
      ["`styles/werewolf.css`", "Tạo mới: toàn bộ token và theme Tailwind. Chọn đường dẫn khác bằng `--output`."],
      ["File CSS của app", 'Thêm đúng một dòng sau `@import "tailwindcss";`. Phần còn lại giữ nguyên.'],
      [
        "`AGENTS.md`, cùng `CLAUDE.md` hoặc `GEMINI.md` với các agent đó",
        "Thêm hoặc làm mới khối giữa `<!-- werewolf:start -->` và `<!-- werewolf:end -->`. Phần còn lại của file giữ nguyên.",
      ],
      [
        "File luật cho agent",
        "Tạo mới, ví dụ `.agents/skills/werewolf-design/SKILL.md` và `.cursor/rules/werewolf.mdc`.",
      ],
      [
        "`.werewolf/managed.json`",
        "Tạo mới: hash của từng file Werewolf sinh ra, để lần chạy sau phân biệt được chỗ bạn đã sửa.",
      ],
    ],
    after:
      "Init không bao giờ sửa component, trang hay `package.json` của bạn, và không cài package nào. Nếu phải ghi đè một file bạn đã sửa, init dừng với `WW_CONFLICT` và không ghi gì. Chạy lại lần nữa thì không đổi những gì đã cập nhật.",
  },
  risksTitle: "Những gì có thể hỏng, và cách sửa",
  risksIntro:
    "Mỗi rủi ro dưới đây nói bạn sẽ thấy gì, vì sao, và cần làm gì. Rủi ro đầu tiên gặp ở gần như mọi app có sẵn.",
  risks: [
    {
      id: "tailwind-theme",
      title: "Class từ theme mặc định của Tailwind không còn tác dụng",
      problem:
        "Sau init, các class dùng theme mặc định của Tailwind không sinh CSS nữa: màu trong bảng màu (tên màu kèm sắc độ, cùng trắng và đen), `rounded-lg`, `shadow-md`, `font-bold`, `text-2xl`, `ease-in-out` và nhiều class khác. Phần tử vẫn còn nhưng mất các style đó. `styles/werewolf.css` xoá màu, font, độ đậm, cỡ chữ, bo góc, bóng, easing, blur và opacity mặc định của Tailwind, để chỉ còn token của Werewolf. Spacing (`px-4`), kích thước, layout, breakpoint và các giá trị theme do CSS của bạn khai báo sau import Werewolf vẫn chạy.",
      fix: "Liệt kê mọi class bị ảnh hưởng. Lint báo từng class là `WW_CLASS_REMOVED`, kèm file và dòng. `--fix` không tự chọn token thay bạn được, nên phải quyết: thay bằng token ngay, hoặc thêm một cầu nối để class cũ vẫn chạy trong lúc chuyển.",
      code: "npx werewolf-ui lint --json",
      codeLang: "bash",
    },
    {
      id: "bridge-map",
      title: "Cầu nối A: trỏ tên class cũ sang token Werewolf",
      problem:
        "Class cũ vẫn chạy và mang ngay giao diện Werewolf. Thêm một khối `@theme inline` sau import Werewolf, mỗi tên bạn dùng một dòng. Lint vẫn báo các class đã nối, nên danh sách ngắn dần khi bạn thay.",
      fix: "Xoá từng dòng khi không còn class nào cần, và xoá cả khối khi xong.",
      code: BRIDGE_MAP,
      codeLang: "css",
    },
    {
      id: "bridge-copy",
      title: "Cầu nối B: giữ y nguyên giao diện cũ",
      problem:
        "Chép các dòng ứng với class bạn dùng từ `node_modules/tailwindcss/theme.css` vào một khối `@theme` sau import Werewolf. Màn hình cũ giữ nguyên, màn hình Werewolf mới nằm cạnh, nên hai giao diện lẫn nhau cho tới khi chuyển xong.",
      fix: "Chỉ dùng tạm: lint vẫn báo các class này, và các giá trị không phải token nên không theo theme hay chế độ sáng tối.",
      code: BRIDGE_COPY,
      codeLang: "css",
    },
    {
      id: "base-styles",
      title: "Nền trang, màu chữ và font thay đổi",
      problem:
        "Werewolf style cho `body`: nền `color-background-page`, chữ `color-text-primary`, bộ font Geist và cỡ chữ 14px. Mọi phần tử còn nhận `color-border` làm màu viền mặc định. Chữ không có class cỡ chữ thành 14px, và class `border` trơn đổi màu. Werewolf không tải file font Geist; thiếu nó thì font hệ thống hiện ra.",
      fix: "Giữ base mới nếu muốn giao diện Werewolf. Nếu không, ghi đè phần cần trong `@layer base` của bạn, đặt sau import Werewolf; luật sau trong cùng layer thắng. Muốn có font của Werewolf, tự tải Geist vào app (giấy phép SIL Open Font License); xem [Typography](/docs/typography).",
      code: BODY_SIZE,
      codeLang: "css",
    },
    {
      id: "color-mode",
      title: "Chế độ màu theo app của bạn, nếu init đọc đúng",
      problem:
        "Cả token sáng và tối đều được cài. Init đặt lên `:root` chế độ app đang hiển thị: class hoặc `data-theme` trên `<html>`, `forcedTheme` hay `defaultTheme` của theme provider, `<meta name=\"color-scheme\">`, `color-scheme` trên `:root`, hoặc media query `prefers-color-scheme` (system). Không có dấu hiệu nào thì bắt đầu bằng sáng. Kết quả JSON và gợi ý của init ghi file và dòng đã quyết định. Đoán sai thì control gốc của trình duyệt và thanh cuộn cũng đổi theo. Variant `dark:` của Tailwind không theo theme của Werewolf; lint báo là `WW_DARK_VARIANT`. " + COLOR_MODE_NEXT_CLI.vi,
      fix: 'Truyền `--color-mode light`, `dark` hoặc `system` cho init, hoặc đổi sau bằng `theme --color-mode`. Nếu app có nút đổi theme, cho nó đặt `data-theme="light"` hoặc `"dark"` trên `<html>`, và thay dần các variant `dark:`: token tự đổi theo. Xem [Theming](/docs/theming). ' + COLOR_MODE_NEXT_CLI.vi,
      code: "npx werewolf-ui theme --color-mode system",
      codeLang: "bash",
    },
    {
      id: "variables",
      title: "Biến CSS của bạn trùng tên token",
      problem:
        "Werewolf khai báo các biến như `--color-accent`, `--color-border`, `--radius-element` và `--font-family-sans`. Nếu CSS của bạn có biến cùng tên, cái nào đứng sau thì thắng: component Werewolf có thể lấy màu của bạn, hoặc màn hình của bạn lấy màu Werewolf.",
      fix: "Tìm trong CSS của bạn các tên có trong danh sách [Tokens](/docs/tokens). Đổi tên biến của bạn (ví dụ `--color-brand`) và sửa các class dùng chúng.",
      code: 'grep -rn -e "--color-accent" -e "--color-border" src',
      codeLang: "bash",
    },
    {
      id: "components",
      title: "Đã có component trùng tên file",
      problem:
        "`add` mặc định ghi vào `components/ui`. Nếu ở đó đã có `button.tsx` với nội dung khác, `add` dừng với `WW_CONFLICT` và giữ bản của bạn. `--overwrite` sẽ thay nó, mà props của Werewolf có thể khác của bạn, nên mọi màn hình đang dùng có thể hỏng. `lib/utils.ts` (hàm `cn`) cũng vậy.",
      fix: "Cài Werewolf vào thư mục riêng để component cũ và mới sống cạnh nhau. Sau init, sửa cả `aliases` và `directories` trong `werewolf.json`, rồi mới chạy `add`. Mỗi alias và thư mục của nó phải trỏ cùng một chỗ qua `paths` trong `tsconfig.json`, nếu không CLI dừng với `WW_PROJECT_ALIAS`. Giữ alias `ui` kết thúc bằng `/ui`.",
      code: SEPARATE_FOLDERS,
      codeLang: "json",
      after:
        'Ví dụ này giả sử `"@/*": ["./src/*"]`. Chuyển từng màn hình sang component mới, rồi xoá file cũ khi không còn chỗ nào import.',
    },
    {
      id: "packages",
      title: "`add` cài thêm package",
      problem:
        "Một số component cần package npm (bộ icon, engine soạn thảo). `add` cài chúng bằng package manager của bạn, có thể thêm package hoặc đổi version bạn đang dùng.",
      fix: "Xem trang component trước: trang ghi số package npm mỗi component kéo theo. Xem diff `package.json` và lockfile trước khi commit.",
    },
    {
      id: "agents",
      title: "Agent áp luật Werewolf ở mọi chỗ",
      problem:
        "Init ghi luật mà agent đọc trong mọi task. Agent sẽ dựng UI mới bằng token Werewolf, và có thể đổi style màn hình cũ nó chạm vào, kể cả khi bạn nhờ việc khác.",
      fix: 'Nói rõ phạm vi trong mỗi prompt, ví dụ "chỉ chuyển trang settings". Muốn tạm tắt luật, xoá khối giữa hai marker trong `AGENTS.md`; lần chạy init sau sẽ thêm lại.',
    },
    {
      id: "paths",
      title: "Đường dẫn Werewolf cần đã có file",
      problem:
        "Nếu `tokens/seed.json` hoặc `styles/werewolf.css` trùng một file của bạn, init dừng với `WW_CONFLICT` (hoặc báo seed không hợp lệ) và không ghi gì.",
      fix: "Chọn đường dẫn khác.",
      code: "npx werewolf-ui init --seed design/werewolf-seed.json --output src/styles/werewolf.css",
      codeLang: "bash",
    },
  ],
  pathsTitle: "Chọn cách chuyển",
  pathsIntro: "Không có một cách đúng duy nhất. Chọn theo cỡ app và lượng thay đổi bạn ship được một lần.",
  paths: [
    {
      id: "switch-at-once",
      title: "Chuyển một lần",
      text: "Cho app nhỏ hoặc prototype, khi bạn duyệt hết các màn hình trong một lượt.",
      items: [
        "Chạy init trên một branch.",
        "Thay mọi class lint báo bằng token, và đặt `data-theme` trên `<html>`.",
        "Thay component của bạn bằng component Werewolf (chỉ `--overwrite` sau khi đã xem props).",
        "Merge khi lint sạch và mọi màn hình đều ổn.",
      ],
    },
    {
      id: "screen-by-screen",
      title: "Chuyển từng màn hình",
      text: "Cho phần lớn app đang chạy thật. App vẫn chạy sau mỗi bước.",
      items: [
        "Chạy init trên một branch, thêm cầu nối A hoặc B, đặt `data-theme`, và cài Werewolf vào thư mục riêng.",
        "Kiểm tra mọi màn hình rồi merge. Chưa có gì chuyển, nhưng màn hình mới đã dùng được Werewolf.",
        "Chuyển từng màn hình: class sang token, component sang component Werewolf. Lint cho biết còn lại gì.",
        "Khi lint sạch, xoá cầu nối và component cũ.",
      ],
    },
    {
      id: "try-it",
      title: "Thử trước",
      text: "Để quyết định trước khi cam kết điều gì.",
      items: [
        "Chạy init trên một branch dùng xong bỏ.",
        "Dựng một màn hình mới bằng Werewolf và so với phần còn lại của app.",
        "Thích thì giữ branch, không thì xoá: không có gì khác bị đổi.",
      ],
    },
  ],
  agent: {
    title: "Để agent lên kế hoạch",
    text: "Dán đoạn này vào AI agent của bạn. Nó đọc hướng dẫn này, chạy init trên một branch, và hỏi bạn chọn trước khi sửa code UI. Thay `<id>` bằng id agent của bạn.",
  },
  undo: {
    title: "Hoàn tác",
    text: "Nếu đang ở branch riêng, chuyển về branch cũ và xoá nó. Nếu đã merge, gỡ những thứ sau:",
    items: [
      "Dòng `@import` init đã thêm vào file CSS, và mọi cầu nối bạn đã thêm.",
      "`werewolf.json`, `tokens/seed.json`, `styles/werewolf.css` và `.werewolf/`.",
      "Khối giữa `<!-- werewolf:start -->` và `<!-- werewolf:end -->` trong `AGENTS.md`, `CLAUDE.md` và `GEMINI.md`, cùng các file luật agent init đã tạo.",
      "Component và package `add` đã cài, nếu có.",
    ],
  },
}

const copy: Translated<Copy> = { en, vi }

function riskSection(risk: Risk): DocSection {
  const blocks: Block[] = [
    { type: "p", text: risk.problem },
    { type: "p", text: risk.fix },
  ]
  if (risk.code) blocks.push({ type: "code", code: risk.code, lang: risk.codeLang })
  if (risk.after) blocks.push({ type: "p", text: risk.after })
  return { id: risk.id, title: risk.title, blocks }
}

export function migrationDoc(lang: Lang): Doc {
  const c = copy[lang]
  return {
    path: "/docs/migration",
    title: c.title,
    description: c.description,
    intro: c.intro,
    sections: [
      {
        id: "before",
        title: c.before.title,
        blocks: [
          { type: "list", items: c.before.items },
          { type: "code", code: c.before.code, lang: "bash" },
        ],
      },
      {
        id: "agent-prompt",
        title: c.agent.title,
        blocks: [
          { type: "p", text: c.agent.text },
          { type: "code", code: agentPrompt(lang), lang: "text" },
        ],
      },
      {
        id: "changes",
        title: c.changes.title,
        blocks: [
          { type: "table", head: c.changes.head, rows: c.changes.rows },
          { type: "p", text: c.changes.after },
        ],
      },
      {
        id: "risks",
        title: c.risksTitle,
        blocks: [{ type: "p", text: c.risksIntro }],
        sections: c.risks.map(riskSection),
      },
      {
        id: "paths",
        title: c.pathsTitle,
        blocks: [{ type: "p", text: c.pathsIntro }],
        sections: c.paths.map((path) => ({
          id: path.id,
          title: path.title,
          blocks: [
            { type: "p", text: path.text },
            { type: "list", items: path.items },
          ],
        })),
      },
      {
        id: "undo",
        title: c.undo.title,
        blocks: [
          { type: "p", text: c.undo.text },
          { type: "list", items: c.undo.items },
        ],
      },
    ],
  }
}
