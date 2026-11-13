import type { Lang } from "@/lib/i18n"
import { CLI_VERSION, RELEASES } from "./release"
import type { Doc, Translated } from "./types"

const link = (title: string, name: string) => `[${title}](/components/${name})`

const en = {
  title: "Changelog",
  description: "Releases of the werewolf-ui CLI, and what changed on the site and registry since.",
  intro:
    "The CLI and its catalog change only when a new version is published to npm. Components reach the site and its registry first. Component APIs are still drafts, so props can change between releases.",
  site: {
    title: `Since ${CLI_VERSION}`,
    text: "On the site and registry, not yet in the published CLI. Install updated components from the registry, as shown in [Troubleshooting](/docs/troubleshooting). CLI changes arrive with the next version.",
    none: "Nothing yet: every component on the site is in the published CLI.",
    rows: [] as string[][],
  },
  history: {
    title: "Site updates",
    text: `Changes to the site and registry, newest first. Every component below ships in ${CLI_VERSION}.`,
    head: ["Date", "Change"],
    rows: [
      ["2026-11-13", "Seven more components are generated for SwiftUI and Jetpack Compose: Card, Spinner, EmptyState, Alert, Token, Kbd and Skeleton. On iOS and Android, a component page's Preview has the same Preview and Code tabs as on the web."],
      ["2026-11-12", "A component page with native support switches the whole page between Web, iOS and Android, and adds a Platform support table for its props. Separator is generated for native. The homepage gains sections after the scroll scene."],
      ["2026-11-11", "Button, Badge, Switch, Input and Label are generated for SwiftUI and Jetpack Compose, and their component pages show native install steps and code."],
      ["2026-11-10", "NumberInput scrubs its value from the whole field. The site and README drop the leftover pre-sale wording. On phones the content panel is cropped under the header."],
      ["2026-11-09", "Navbar gets one submenu of links and collapses from its own width. NumberInput can drag its value. New icon size tokens, `size-icon-sm`, `-md` and `-lg`."],
      ["2026-11-08", "Toast takes six positions and centers its content. Segmented Tabs corners follow the track radius at every preset. New inline size tokens, `size-inline-xs`, `-sm` and `-md`. A guide for a custom font and icon set."],
      ["2026-11-07", "Segmented Tabs get a tighter track with an edged segment. The design skill is a router with one reference file per rule group. Icons stay on Tabler."],
      ["2026-11-06", "FilterBar is removed: build the row from Input, Select and Button. Terms and Privacy list every case."],
      ["2026-11-05", "A Screen patterns page with the app shell layer order and rules 27 to 31. On this page is a reading rail."],
      ["2026-11-04", "Docs pages get the sticky heading bar of a component page, with Copy page in it, and a plain-text prompt wraps inside its code block. The header logo is 32px and pops its dots on hover. The footer shows a werewolf-ui wordmark, a copyright line and new Terms and Privacy pages, and the header fades on list and component pages. The changelog has a note for every CLI release, and every site address is www.werewolf-ui.dev. The Installation, Usage, Theming, Migration, Troubleshooting and CLI pages get a wording and spacing pass, and the CLI page a `check` section."],
      ["2026-11-03", `Without a brand, the phone Sheet of ${link("Sidebar", "sidebar")} puts its close button in a row of its own, and the new \`sheetTitle\` prop names the menu beside it. Component pages keep Copy page and the favorite in a bar under the header. The theme panel is packaged as a site kit for the Pro zone to reuse.`],
      ["2026-11-03", "The components library uses the docs sidebar, which lists every group and component, and each component opens as its own page. A new [Migrate an existing app](/docs/migration) guide lists every risk with its fix, and the homepage says what init needs. Agents that open the site root get the English pages."],
      ["2026-11-02", `${link("Button", "button")}'s \`loadingText\` cross-fades in place while the width slides to fit. The design skill names five ways agent-built UI fails and adds four rules on icons, focus rings, AI features and alignment. The homepage shows six CRM dashboard blocks.`],
      ["2026-11-01", `With the pill radius, boxes taller than one line keep finite corners: ${link("MessageList", "message-list")}, ${link("Image", "image")} (and the slides of ${link("Carousel", "carousel")}), ${link("EmojiPicker", "emoji-picker")}, the card ${link("RadioGroup", "radio-group")} tile, the rectangular ${link("Skeleton", "skeleton")} and code blocks in ${link("RichTextEditor", "rich-text-editor")} use radius-container; ${link("ConversationList", "conversation-list")} rows use radius-item.`],
      ["2026-10-31", `The glossy ${link("Button", "button")} variants get a brighter rim and a stronger glow along the bottom edge. The homepage plays a scroll scene with six dashboard blocks.`],
      ["2026-10-30", `New ${link("Carousel", "carousel")}: one slide at a time, with previous and next buttons and a dot for each slide on a glass pill. New ${link("Counter", "counter")}, a compact minus, value and plus count, and ${link("TimePicker", "time-picker")}, a list of hours and minutes for a time of day. ${link("DropdownMenu", "dropdown-menu")} and ${link("ContextMenu", "context-menu")} add submenus that stay open while the pointer moves to them. The glossy Button variants get a glass gloss. ${link("Toast", "toast")} stacks toasts, newest in front, and spreads them on hover or focus; the site confirms copies, favorites and theme actions with a toast.`],
      ["2026-10-29", `${link("Progress", "progress")} adds circle and half-circle tracks. ${link("Slider", "slider")} adds \`variant="steps"\`, a stop at each step, and \`showValue\`, the number beside the track.`],
      ["2026-10-29", `${link("OtpInput", "otp-input")} draws six joined cells by default, and \`variant="split"\` draws two groups with a dash between them. ${link("Slider", "slider")} is a track split at each handle, with a thin bar handle centered on it.`],
      ["2026-10-28", `New ${link("RichTextEditor", "rich-text-editor")}: a formatted text field with a toolbar, links, a character limit and HTML in and out.`],
      ["2026-10-26", `New ${link("Logo", "logo")} with brand marks and country flags. The glass materials add \`material-clear\`, a specular rim on every level and edge refraction in Chromium.`],
      ["2026-10-24", `New ${link("ButtonGroup", "button-group")}, ${link("CodeBlock", "code-block")}, ${link("FileUpload", "file-upload")} and ${link("Timeline", "timeline")}. Slider shows its value in a tooltip while dragging. More props for Input, Button, Select, Tabs, Badge, Token, Card, Dialog, AlertDialog and Avatar. These docs are rewritten with new guides and a CLI reference.`],
      ["2026-10-23", `Chat components: ${link("MessageList", "message-list")}, ${link("MessageBubble", "message-bubble")}, ${link("MessageActions", "message-actions")}, ${link("Composer", "composer")}, ${link("EmojiPicker", "emoji-picker")}, ${link("AttachmentPreview", "attachment-preview")} and ${link("ConversationList", "conversation-list")}, plus ${link("AvatarStack", "avatar-stack")} and ${link("GroupAvatar", "group-avatar")}.`],
      ["2026-10-22", `New ${link("Checklist", "checklist")}, ${link("SortableList", "sortable-list")}, ${link("Navbar", "navbar")} and ${link("ResizablePanels", "resizable-panels")}. The site and registry move to www.werewolf-ui.dev; the old Vercel address keeps working.`],
      ["2026-10-21", "One header for every page, with search and Sign in. Docs and Pro share one sign-in."],
      ["2026-10-19", `New ${link("Chart", "chart")}: eleven chart forms with one API.`],
      ["2026-10-18", `New ${link("OtpInput", "otp-input")}.`],
    ],
  },
  releases: {
    title: "CLI releases",
    notes: {
      "0.1.0-beta.2": "Native components (PR 357 to PR 381): `init --platform ios` or `--platform android` sets up a SwiftPM, Xcode or Gradle app with the native tokens and runtime, and `add <name> --platform ios` or `--platform android` writes a generated SwiftUI or Jetpack Compose component into it. Generated: Alert, Badge, Button, Card, EmptyState, Input, Kbd, Label, Separator, Skeleton, Spinner, Switch and Token, for iOS 16 and Android minSdk 24. A component without native status returns `WW_NATIVE_UNSUPPORTED`. The MCP tools filter by platform and return the generated source (PR 363), and the rules `init` writes tell agents to install native components with `--platform` (PR 362). MCP also lists screens, effects and motion pieces from related registries without returning their source (PR 314). `init` installs the design skill as `SKILL.md` plus `references/`, and the new MCP tool `get_skill_file` reads one of its files (PR 317). New tokens `size-inline-xs`, `-sm` and `-md` (PR 327) and `size-icon-sm`, `-md` and `-lg` (PR 343). The catalog drops FilterBar (PR 315), so it has 80 items and 77 components, and ships the component updates listed under Site updates since 0.1.0-beta.1, among them the Navbar submenu, NumberInput drag, Toast positions and Segmented Tabs.",
      "0.1.0-beta.1": "Color modes (PR 300): `init` installs light and dark tokens and puts on `:root` the mode your app shows today, or light for a new app, and an app set up before color modes keeps dark. Choose it with `init --color-mode light|dark|system` or change it later with `theme --color-mode`, which saves `colorMode` in `werewolf.json`. `--json` names the file and line that decided, `add` and `tokens build` follow the mode, and the MCP `generate_theme` tool takes `colorMode` (light by default). `add` also takes the full https URL of a registry item JSON, as in `npx werewolf-ui add https://www.werewolf-ui.dev/r/button.json` (PR 307). That request sends no keys and refuses redirects, and a site URL of a component the CLI already has installs from the packed catalog, so the theme `init` wrote stays. Installs are guarded (PR 306): package install scripts do not run, files from a remote registry land only in the configured ui, components, lib, hooks and styles folders, registry requests refuse redirects, `check` keeps local pages on this computer, and package managers resolve from outside `node_modules`. The catalog ships the Sidebar close row and `sheetTitle` (PR 299), still 81 items and 78 components, and `--help` says beta instead of local alpha.",
      "0.1.0-beta.0": "The first beta. New `check <url...>` command and a sixth MCP tool, `check_page`: they screenshot pages running on your computer at desktop and phone width, in dark and light, and name render problems that lint cannot see. The browser is not bundled: install `playwright-core` in your app or set `CHROME_PATH`. `init` now lists every unmet requirement in one run. The rules it writes point your agent to [llms.txt](/llms.txt), the Markdown version of every docs page, `check` after a UI change and the MCP setup, and no longer say dark is the default. The design skill names five ways agent-built UI fails and adds four rules. The catalog adds Carousel, Counter and TimePicker (81 items, 78 components) and ships the component updates listed under Site updates since 0.1.0-alpha.4, among them DropdownMenu submenus, Progress shapes, Slider steps, Toast stacking and Button gloss and `loadingText`. Component descriptions list every variant and size. Installed files that differ are reported as conflicts, so existing apps keep their copy until you pass `--overwrite`.",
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
    "CLI và catalog của nó chỉ đổi khi có phiên bản mới trên npm. Component lên site và registry trước. API component vẫn là bản nháp, nên prop có thể đổi giữa các bản.",
  site: {
    title: `Kể từ ${CLI_VERSION}`,
    text: "Đã có trên site và registry, chưa có trong bản CLI đã phát hành. Cài các component đã cập nhật qua registry như hướng dẫn ở [Xử lý sự cố](/docs/troubleshooting). Thay đổi của CLI có trong phiên bản tiếp theo.",
    none: "Chưa có gì: mọi component trên site đều đã có trong bản CLI đã phát hành.",
    rows: [] as string[][],
  },
  history: {
    title: "Cập nhật site",
    text: `Các thay đổi trên site và registry, mới nhất trước. Mọi component bên dưới đều có trong ${CLI_VERSION}.`,
    head: ["Ngày", "Thay đổi"],
    rows: [
      ["2026-11-13", "Thêm bảy component được sinh cho SwiftUI và Jetpack Compose: Card, Spinner, EmptyState, Alert, Token, Kbd và Skeleton. Trên iOS và Android, phần Preview của trang component có tab Preview và Code như trên web."],
      ["2026-11-12", "Trang component có hỗ trợ native chuyển cả trang giữa Web, iOS và Android, và có thêm bảng Hỗ trợ nền tảng cho các prop. Separator được sinh cho native. Trang chủ có thêm các phần sau cảnh cuộn."],
      ["2026-11-11", "Button, Badge, Switch, Input và Label được sinh cho SwiftUI và Jetpack Compose, và trang component của chúng có các bước cài và code native."],
      ["2026-11-10", "NumberInput kéo giá trị từ cả ô nhập. Site và README bỏ phần chữ còn sót về bán trước. Trên điện thoại, panel nội dung được cắt dưới header."],
      ["2026-11-09", "Navbar có một menu con chứa link và thu gọn theo chiều rộng của chính nó. NumberInput kéo được giá trị. Token kích thước icon mới: `size-icon-sm`, `-md` và `-lg`."],
      ["2026-11-08", "Toast có sáu vị trí và căn giữa nội dung. Góc của Segmented Tabs theo bo góc của track ở mọi preset. Token kích thước inline mới: `size-inline-xs`, `-sm` và `-md`. Hướng dẫn dùng font và bộ icon riêng."],
      ["2026-11-07", "Segmented Tabs có track gọn hơn và segment có viền. Design skill thành một router với mỗi nhóm luật một file tham chiếu. Icon vẫn dùng Tabler."],
      ["2026-11-06", "Bỏ FilterBar: dựng hàng lọc bằng Input, Select và Button. Điều khoản và Quyền riêng tư liệt kê mọi trường hợp."],
      ["2026-11-05", "Trang Mẫu màn hình với thứ tự lớp của app shell và luật 27 đến 31. On this page là một thanh tiến độ đọc."],
      ["2026-11-04", "Trang docs có thanh tiêu đề dính như trang component, với nút Copy page trong đó, và prompt dạng chữ thường xuống dòng trong khối code. Logo trên header cỡ 32px và các chấm bật lên khi hover. Footer có chữ werewolf-ui mờ, dòng bản quyền và hai trang mới Điều khoản và Quyền riêng tư, và header mờ dần trên trang danh sách và trang component. Changelog có ghi chú cho mọi bản CLI, và mọi địa chỉ của site là www.werewolf-ui.dev. Các trang Cài đặt, Cách dùng, Theming, Chuyển app, Xử lý sự cố và CLI được rà lại câu chữ và khoảng cách, và trang CLI có thêm mục `check`."],
      ["2026-11-03", `Khi không có brand, Sheet trên điện thoại của ${link("Sidebar", "sidebar")} đặt nút đóng trên một hàng riêng, và prop mới \`sheetTitle\` ghi tên menu bên cạnh nút đó. Trang component giữ nút Copy page và yêu thích trên một thanh dưới header. Bảng theme được đóng gói thành site kit để vùng Pro dùng lại.`],
      ["2026-11-03", "Thư viện component dùng sidebar của docs, liệt kê mọi nhóm và mọi component, và mỗi component mở thành một trang riêng. Hướng dẫn mới [Chuyển một app có sẵn](/docs/migration) liệt kê từng rủi ro kèm cách sửa, và trang chủ ghi rõ init cần gì. Agent mở trang gốc của site sẽ nhận trang tiếng Anh."],
      ["2026-11-02", `\`loadingText\` của ${link("Button", "button")} chuyển mờ tại chỗ trong khi chiều rộng trượt cho vừa. Design skill gọi tên năm kiểu lỗi thường gặp ở UI do agent làm và thêm bốn luật về icon, vòng focus, tính năng AI và căn lề. Trang chủ có sáu khối dashboard CRM.`],
      ["2026-11-01", `Với bo góc pill, các khung cao hơn một dòng giữ góc bo hữu hạn: ${link("MessageList", "message-list")}, ${link("Image", "image")} (và các slide của ${link("Carousel", "carousel")}), ${link("EmojiPicker", "emoji-picker")}, thẻ card của ${link("RadioGroup", "radio-group")}, ${link("Skeleton", "skeleton")} dạng chữ nhật và khối code trong ${link("RichTextEditor", "rich-text-editor")} dùng radius-container; hàng của ${link("ConversationList", "conversation-list")} dùng radius-item.`],
      ["2026-10-31", `Các biến thể glossy của ${link("Button", "button")} có viền sáng hơn và quầng sáng mạnh hơn ở mép dưới. Trang chủ có cảnh cuộn với sáu khối dashboard.`],
      ["2026-10-30", `Thêm ${link("Carousel", "carousel")}: một slide mỗi lần, với nút trước và sau, và một chấm cho mỗi slide trên viên kính. Thêm ${link("Counter", "counter")}, bộ đếm gọn gồm nút trừ, giá trị và nút cộng, và ${link("TimePicker", "time-picker")}, danh sách giờ và phút để chọn giờ trong ngày. ${link("DropdownMenu", "dropdown-menu")} và ${link("ContextMenu", "context-menu")} có thêm menu con, vẫn mở khi con trỏ đi sang. Các biến thể glossy của Button có lớp bóng kính. ${link("Toast", "toast")} xếp chồng các thông báo, mới nhất ở trước, và xòe ra khi hover hoặc focus; site xác nhận việc copy, yêu thích và thao tác theme bằng toast.`],
      ["2026-10-29", `${link("Progress", "progress")} có thêm rãnh hình tròn và nửa hình tròn. ${link("Slider", "slider")} có thêm \`variant="steps"\`, một điểm dừng ở mỗi bước, và \`showValue\`, số hiện bên cạnh rãnh.`],
      ["2026-10-29", `${link("OtpInput", "otp-input")} mặc định là sáu ô liền nhau, và \`variant="split"\` chia thành hai nhóm có gạch nối ở giữa. ${link("Slider", "slider")} thành rãnh chia đôi tại mỗi tay cầm, với tay cầm dạng thanh mảnh nằm giữa rãnh.`],
      ["2026-10-28", `Thêm ${link("RichTextEditor", "rich-text-editor")}: ô nhập văn bản có định dạng, với thanh công cụ, liên kết, giới hạn ký tự và nhận, xuất HTML.`],
      ["2026-10-26", `Thêm ${link("Logo", "logo")} với logo thương hiệu và cờ quốc gia. Các lớp kính có thêm \`material-clear\`, viền sáng ở mọi cấp và khúc xạ ở mép trên Chromium.`],
      ["2026-10-24", `Thêm ${link("ButtonGroup", "button-group")}, ${link("CodeBlock", "code-block")}, ${link("FileUpload", "file-upload")} và ${link("Timeline", "timeline")}. Slider hiện giá trị trong tooltip khi kéo. Thêm prop cho Input, Button, Select, Tabs, Badge, Token, Card, Dialog, AlertDialog và Avatar. Tài liệu này được viết lại, có thêm hướng dẫn và tài liệu CLI.`],
      ["2026-10-23", `Component chat: ${link("MessageList", "message-list")}, ${link("MessageBubble", "message-bubble")}, ${link("MessageActions", "message-actions")}, ${link("Composer", "composer")}, ${link("EmojiPicker", "emoji-picker")}, ${link("AttachmentPreview", "attachment-preview")} và ${link("ConversationList", "conversation-list")}, cùng ${link("AvatarStack", "avatar-stack")} và ${link("GroupAvatar", "group-avatar")}.`],
      ["2026-10-22", `Thêm ${link("Checklist", "checklist")}, ${link("SortableList", "sortable-list")}, ${link("Navbar", "navbar")} và ${link("ResizablePanels", "resizable-panels")}. Site và registry chuyển sang www.werewolf-ui.dev; địa chỉ Vercel cũ vẫn hoạt động.`],
      ["2026-10-21", "Một header chung cho mọi trang, có tìm kiếm và Đăng nhập. Docs và Pro dùng chung một lần đăng nhập."],
      ["2026-10-19", `Thêm ${link("Chart", "chart")}: mười một dạng biểu đồ với một API.`],
      ["2026-10-18", `Thêm ${link("OtpInput", "otp-input")}.`],
    ],
  },
  releases: {
    title: "Các bản CLI",
    notes: {
      "0.1.0-beta.2": "Component native (PR 357 đến PR 381): `init --platform ios` hoặc `--platform android` thiết lập app SwiftPM, Xcode hoặc Gradle với token và runtime native, và `add <name> --platform ios` hoặc `--platform android` ghi component SwiftUI hoặc Jetpack Compose được sinh sẵn vào app. Đã sinh: Alert, Badge, Button, Card, EmptyState, Input, Kbd, Label, Separator, Skeleton, Spinner, Switch và Token, cho iOS 16 và Android minSdk 24. Component chưa có trạng thái native trả về `WW_NATIVE_UNSUPPORTED`. Các tool MCP lọc theo nền tảng và trả mã nguồn đã sinh (PR 363), và luật mà `init` ghi bảo agent cài component native bằng `--platform` (PR 362). MCP còn liệt kê màn hình, hiệu ứng và chuyển động từ các registry liên quan mà không trả mã nguồn của chúng (PR 314). `init` cài design skill dưới dạng `SKILL.md` cùng `references/`, và tool MCP mới `get_skill_file` đọc một file trong đó (PR 317). Token mới `size-inline-xs`, `-sm` và `-md` (PR 327) và `size-icon-sm`, `-md` và `-lg` (PR 343). Catalog bỏ FilterBar (PR 315), còn 80 mục và 77 component, và có các cập nhật component ghi ở Cập nhật site kể từ 0.1.0-beta.1, trong đó có menu con của Navbar, kéo giá trị NumberInput, vị trí Toast và Segmented Tabs.",
      "0.1.0-beta.1": "Chế độ màu (PR 300): `init` cài cả token sáng và tối và đặt lên `:root` chế độ app đang hiển thị, hoặc sáng nếu là app mới, còn app đã thiết lập trước khi có chế độ màu vẫn giữ chế độ tối. Chọn bằng `init --color-mode light|dark|system` hoặc đổi sau bằng `theme --color-mode`, lệnh này lưu `colorMode` trong `werewolf.json`. `--json` ghi file và dòng đã quyết định, `add` và `tokens build` theo chế độ đó, và công cụ MCP `generate_theme` nhận `colorMode` (mặc định là sáng). `add` còn nhận URL https đầy đủ tới file JSON của một registry item, ví dụ `npx werewolf-ui add https://www.werewolf-ui.dev/r/button.json` (PR 307). Yêu cầu này không gửi key nào và từ chối chuyển hướng, và URL trên site của component mà CLI đã có sẽ cài từ catalog đóng gói, nên theme mà `init` đã ghi được giữ nguyên. Việc cài được chặn rủi ro (PR 306): script cài đặt của package không chạy, file từ registry riêng chỉ được ghi vào các thư mục ui, components, lib, hooks và styles đã cấu hình, yêu cầu tới registry từ chối chuyển hướng, `check` giữ trang local trên máy này, và package manager được tìm ngoài `node_modules`. Catalog có hàng nút đóng và `sheetTitle` của Sidebar (PR 299), vẫn 81 mục và 78 component, và `--help` ghi beta thay cho local alpha.",
      "0.1.0-beta.0": "Bản beta đầu tiên. Thêm lệnh `check <url...>` và công cụ MCP thứ sáu, `check_page`: chúng chụp màn hình các trang đang chạy trên máy bạn ở độ rộng desktop và điện thoại, ở cả chế độ tối và sáng, và gọi tên các lỗi hiển thị mà lint không thấy được. Trình duyệt không đi kèm: cài `playwright-core` trong app hoặc đặt `CHROME_PATH`. `init` giờ liệt kê mọi yêu cầu còn thiếu trong một lần chạy. Luật nó ghi chỉ cho agent [llms.txt](/llms.txt), bản Markdown của mọi trang docs, chạy `check` sau mỗi lần sửa UI và cách cài MCP, và không còn nói chế độ tối là mặc định. Design skill gọi tên năm kiểu lỗi thường gặp ở UI do agent làm và thêm bốn luật. Catalog thêm Carousel, Counter và TimePicker (81 mục, 78 component) và có các bản cập nhật component ở mục Cập nhật site kể từ 0.1.0-alpha.4, trong đó có menu con của DropdownMenu, các dạng Progress, bước của Slider, Toast xếp chồng, lớp bóng và `loadingText` của Button. Mô tả component liệt kê mọi biến thể và kích cỡ. File đã cài mà khác bản mới sẽ được báo là xung đột, nên app hiện có giữ bản của mình cho đến khi bạn truyền `--overwrite`.",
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
            title: r.date ? `${r.version} (${r.date})` : r.version,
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
