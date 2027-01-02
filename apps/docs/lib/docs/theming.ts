import { RADIUS_PRESET_NAMES, radiusScale } from "@werewolf-ui/tokens/radius"

import type { Lang } from "@/lib/i18n"
import { DEFAULT_SEED } from "@/lib/theme-defaults"
import type { Doc, Translated } from "./types"

const SEED_EXAMPLE = `{
  "seed": {
    "accent": { "$type": "color", "$value": "${DEFAULT_SEED.accent}" },
    "gray-tint": { "$type": "number", "$value": ${DEFAULT_SEED["gray-tint"]} },
    "radius-base": { "$type": "string", "$value": "${DEFAULT_SEED["radius-base"]}" }
  }
}`

const THEME_COMMANDS = `npx werewolf-ui theme --accent "<hex>"
npx werewolf-ui theme --gray-tint 0.25 --radius-base round
npx werewolf-ui theme --radius-base 6px`

const EXPORT_COMMANDS = `npx werewolf-ui tokens build --out exported-tokens
npx werewolf-ui tokens build --platform ios --out exported-tokens
npx werewolf-ui tokens build --platform android --out exported-tokens`

const NATIVE_RADIUS_SWIFT = `WerewolfRoot(colorMode: .system, radius: .round) {
    ContentView()
}`

const NATIVE_RADIUS_KOTLIN = `WerewolfTheme(radius = WerewolfRadius.Round) {
    AppContent()
}`

const radiusRows = () =>
  RADIUS_PRESET_NAMES.map((name) => {
    const r = radiusScale(name)
    return [`\`${name}\``, r.inner, r.element, r.container, r.page, r.shell]
  })

const en = {
  title: "Theming",
  description: "Change the accent, gray tint and radius, switch modes, and export tokens to other platforms.",
  intro:
    "A theme is three choices in one seed file. The generator derives every color, radius and focus ring for dark and light mode from them, so you never override tokens one by one.",
  seed: {
    title: "The seed",
    text: "`npx werewolf-ui init` creates `tokens/seed.json` with the defaults below. Only the theme command changes it after that.",
    head: ["Choice", "Values", "What it changes", "Default"],
    rows: [
      ["`accent`", "A 3 or 6 digit hex", "The accent tokens, the focus ring, and the hue of the grays when gray tint is above 0", `\`${DEFAULT_SEED.accent}\``],
      ["`gray-tint`", "0 to 1", "How much of the accent hue the neutral backgrounds, text, icons and borders take", `\`${DEFAULT_SEED["gray-tint"]}\``],
      ["`radius-base`", "`sharp`, `default`, `round`, `pill`, or a px value", "Every corner radius", `\`${DEFAULT_SEED["radius-base"]}\``],
    ],
  },
  preview: {
    title: "Preview on this site",
    text: "Open the Theme panel in the header and pick an accent, gray tint and radius. Every page of the docs, components included, updates live. Copy command gives you the matching theme command for your app.",
  },
  apply: {
    title: "Apply it to your app",
    text: "The theme command updates the seed and regenerates `styles/werewolf.css` together. Pass any of the three choices; omitted ones stay as they are. Both modes must pass every contrast check before anything is written, so a failed theme leaves the current one working.",
    edited: "If you edited the generated stylesheet by hand, the command reports a conflict instead of overwriting it. Review the file, then pass its path to `--overwrite`.",
  },
  accent: {
    title: "How the accent behaves",
    text: `The accent is for primary actions, selection, links and focus, not for decoration or large fills. When an accent is too dark or too light to reach 3:1 on the page in one mode, the generator adjusts it for that mode. The default \`${DEFAULT_SEED.accent}\` stays exact in light mode and turns near white in dark mode, with text on it picked for contrast. Because the dark accent then equals the main text color, links are always underlined.`,
  },
  radius: {
    title: "Radius presets",
    text: "Each preset sets five steps. A px value `N` gives `N` for elements, `N + 4` for containers, `N + 12` for pages and `N + 20` for shells (Dialog, Sheet and grouped RadioGroup panels), with the inner step `N - 4`, capped at 6px. `round` and `pill` have the same radii: `round` eases its corners (`corner-smoothing` 0.6, the iOS continuous corner) and `pill` keeps them circular (`corner-smoothing` 0), and so does `sharp`.",
    head: ["Preset", "`radius-inner`", "`radius-element`", "`radius-container`", "`radius-page`", "`radius-shell`"],
    native: "On iOS and Android you can also pick a preset at run time, over the seed: `WerewolfRoot(radius:)` in SwiftUI and `WerewolfTheme(radius =)` in Compose take `sharp`, `default`, `round` or `pill`, with the same steps, `radius-item` and corner smoothing as the table. Leave it out to keep the generated tokens. `radius-none` and `radius-full` do not change.",
  },
  modes: {
    title: "Dark and light mode",
    text: "`:root` takes the color mode set at init: light for a new app, the mode your app already shows when Werewolf joins it, or system (light, dark when the OS prefers dark), and you change it with `npx werewolf-ui theme --color-mode light|dark|system`. `data-theme=\"light\"` or `data-theme=\"dark\"` on any element switches it and everything inside it. Remember the visitor's choice in your own app code.",
  },
  touch: {
    title: "Touch sizes",
    text: "The stylesheet ends with one `@media (pointer: coarse)` block that raises control heights, hit areas and input text on touch screens. It follows the input, not the screen width, so an iPad with a trackpad keeps mouse sizes. You do not need your own media queries for sizes.",
  },
  exportTokens: {
    title: "Export tokens to other platforms",
    text: "Export the tokens of an initialized app to a directory inside it. Every export writes the five DTCG 2025.10 files under `json/` (`base.tokens.json`, `light.tokens.json`, `dark.tokens.json`, `touch.tokens.json` and `werewolf.resolver.json`), plus the files of one platform: `web/` (CSS and the Tailwind theme), `ios/` (SwiftUI) or `android/` (Compose). Run the command once per platform. The exported native files use the touch sizes and contain tokens only. For native components, run `init --platform ios` or `--platform android`, then `add <name> --platform ios` or `--platform android`.",
  },
  manual: {
    title: "Without the CLI",
    text: "In the Theme panel, Copy CSS or Download werewolf.css gives you the stylesheet for your choices; replace `styles/werewolf.css` with it. For the default theme only, [download tokens.css](/tokens.css). A stylesheet you replace by hand counts as your edit, so a later `theme` run asks for `--overwrite`.",
  },
}

const vi: typeof en = {
  title: "Theme",
  description: "Đổi accent, độ ám xám và bo góc, chuyển chế độ, và xuất token sang nền tảng khác.",
  intro:
    "Một theme là ba lựa chọn trong một file seed. Bộ tạo theme suy ra mọi màu, bo góc và vòng focus cho chế độ tối và sáng từ đó, nên bạn không bao giờ phải ghi đè từng token.",
  seed: {
    title: "Seed",
    text: "`npx werewolf-ui init` tạo `tokens/seed.json` với giá trị mặc định bên dưới. Sau đó chỉ lệnh theme thay đổi file này.",
    head: ["Lựa chọn", "Giá trị", "Thay đổi gì", "Mặc định"],
    rows: [
      ["`accent`", "Mã hex 3 hoặc 6 ký tự", "Các token accent, vòng focus, và sắc độ của màu xám khi độ ám xám lớn hơn 0", `\`${DEFAULT_SEED.accent}\``],
      ["`gray-tint`", "0 đến 1", "Mức sắc accent mà nền, chữ, icon và viền trung tính nhận vào", `\`${DEFAULT_SEED["gray-tint"]}\``],
      ["`radius-base`", "`sharp`, `default`, `round`, `pill`, hoặc giá trị px", "Mọi bo góc", `\`${DEFAULT_SEED["radius-base"]}\``],
    ],
  },
  preview: {
    title: "Xem thử trên site này",
    text: "Mở panel Giao diện trên header và chọn accent, độ ám xám và bo góc. Mọi trang docs, kể cả component, cập nhật ngay. Nút Copy lệnh cho bạn lệnh theme tương ứng để chạy trong app.",
  },
  apply: {
    title: "Áp dụng vào app",
    text: "Lệnh theme cập nhật seed và tạo lại `styles/werewolf.css` cùng lúc. Truyền lựa chọn nào cũng được; lựa chọn không truyền giữ nguyên. Cả hai chế độ phải qua mọi kiểm tra tương phản trước khi ghi, nên theme lỗi sẽ không làm hỏng theme hiện tại.",
    edited: "Nếu bạn đã tự sửa stylesheet được tạo, lệnh sẽ báo xung đột thay vì ghi đè. Xem lại file, rồi truyền đường dẫn của nó vào `--overwrite`.",
  },
  accent: {
    title: "Accent hoạt động thế nào",
    text: `Accent dành cho hành động chính, lựa chọn, link và focus, không dùng để trang trí hay tô nền lớn. Khi accent quá tối hoặc quá sáng để đạt 3:1 trên nền trang ở một chế độ, bộ tạo theme chỉnh nó cho chế độ đó. Màu mặc định \`${DEFAULT_SEED.accent}\` giữ nguyên ở chế độ sáng và thành gần trắng ở chế độ tối, chữ trên nó được chọn theo độ tương phản. Vì accent tối lúc đó trùng màu chữ chính, link luôn có gạch chân.`,
  },
  radius: {
    title: "Các mức bo góc",
    text: "Mỗi mức đặt năm bậc. Với giá trị px `N`, element bo `N`, container bo `N + 4`, page bo `N + 12` và shell bo `N + 20` (Dialog, Sheet và panel RadioGroup gom nhóm); bậc inner là `N - 4`, tối đa 6px. `round` và `pill` có cùng bán kính: `round` làm mượt góc (`corner-smoothing` 0.6, góc liên tục của iOS), còn `pill` giữ góc tròn (`corner-smoothing` 0); `sharp` cũng giữ góc tròn.",
    head: ["Mức", "`radius-inner`", "`radius-element`", "`radius-container`", "`radius-page`", "`radius-shell`"],
    native: "Trên iOS và Android bạn cũng có thể chọn một mức lúc chạy, đè lên seed: `WerewolfRoot(radius:)` trong SwiftUI và `WerewolfTheme(radius =)` trong Compose nhận `sharp`, `default`, `round` hoặc `pill`, với cùng các bậc, `radius-item` và độ làm mượt góc như bảng. Bỏ trống để giữ token đã sinh. `radius-none` và `radius-full` không đổi.",
  },
  modes: {
    title: "Chế độ tối và sáng",
    text: "`:root` theo chế độ màu chọn lúc init: sáng cho app mới, chế độ app đang dùng khi Werewolf vào một app có sẵn, hoặc system (sáng, tối khi hệ điều hành chọn tối), và bạn đổi bằng `npx werewolf-ui theme --color-mode light|dark|system`. `data-theme=\"light\"` hoặc `data-theme=\"dark\"` trên một phần tử chuyển nó và mọi thứ bên trong. App của bạn tự lưu lựa chọn sáng/tối của người dùng.",
  },
  touch: {
    title: "Kích thước cảm ứng",
    text: "Stylesheet kết thúc bằng một khối `@media (pointer: coarse)` nâng chiều cao control, vùng chạm và cỡ chữ input trên màn hình cảm ứng. Nó theo thiết bị nhập, không theo chiều rộng màn hình, nên iPad dùng trackpad vẫn giữ kích thước chuột. Bạn không cần tự viết media query cho kích thước.",
  },
  exportTokens: {
    title: "Xuất token sang nền tảng khác",
    text: "Xuất token của app đã khởi tạo vào một thư mục bên trong app. Mỗi lần xuất ghi năm file DTCG 2025.10 trong `json/` (`base.tokens.json`, `light.tokens.json`, `dark.tokens.json`, `touch.tokens.json` và `werewolf.resolver.json`), cộng file của một nền tảng: `web/` (CSS và theme Tailwind), `ios/` (SwiftUI) hoặc `android/` (Compose). Chạy lệnh một lần cho mỗi nền tảng. File native xuất ra dùng kích thước cảm ứng và chỉ chứa token. Để dùng component native, chạy `init --platform ios` hoặc `--platform android`, rồi `add <name> --platform ios` hoặc `--platform android`.",
  },
  manual: {
    title: "Không dùng CLI",
    text: "Trong panel Giao diện, Copy CSS hoặc Tải werewolf.css cho bạn stylesheet theo lựa chọn; thay `styles/werewolf.css` bằng file đó. Chỉ cần theme mặc định thì [tải tokens.css](/tokens.css). Stylesheet bạn tự thay được tính là chỉnh sửa của bạn, nên lần chạy `theme` sau sẽ cần `--overwrite`.",
  },
}

const copy: Translated<typeof en> = { en, vi }

export function themingDoc(lang: Lang): Doc {
  const c = copy[lang]
  return {
    path: "/docs/theming",
    title: c.title,
    description: c.description,
    intro: c.intro,
    sections: [
      { id: "seed", title: c.seed.title, blocks: [
        { type: "p", text: c.seed.text },
        { type: "table", head: c.seed.head, rows: c.seed.rows },
        { type: "code", lang: "json", code: SEED_EXAMPLE },
      ] },
      { id: "preview", title: c.preview.title, blocks: [{ type: "p", text: c.preview.text }] },
      { id: "apply", title: c.apply.title, blocks: [
        { type: "p", text: c.apply.text },
        { type: "code", lang: "bash", code: THEME_COMMANDS },
        { type: "p", text: c.apply.edited },
      ] },
      { id: "accent", title: c.accent.title, blocks: [{ type: "p", text: c.accent.text }] },
      { id: "radius", title: c.radius.title, blocks: [
        { type: "p", text: c.radius.text },
        { type: "table", head: c.radius.head, rows: radiusRows() },
        { type: "p", text: c.radius.native },
        { type: "code", lang: "text", code: NATIVE_RADIUS_SWIFT },
        { type: "code", lang: "text", code: NATIVE_RADIUS_KOTLIN },
      ] },
      { id: "modes", title: c.modes.title, blocks: [{ type: "p", text: c.modes.text }] },
      { id: "touch", title: c.touch.title, blocks: [{ type: "p", text: c.touch.text }] },
      { id: "export", title: c.exportTokens.title, blocks: [
        { type: "p", text: c.exportTokens.text },
        { type: "code", lang: "bash", code: EXPORT_COMMANDS },
      ] },
      { id: "manual", title: c.manual.title, blocks: [{ type: "p", text: c.manual.text }] },
    ],
  }
}
