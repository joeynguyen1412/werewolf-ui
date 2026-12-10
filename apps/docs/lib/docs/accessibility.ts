import type { Lang } from "@/lib/i18n"
import type { Doc, Translated } from "./types"

const FOCUS_EXAMPLE = `<a href="/settings" className="rounded-element transition-control duration-fast ease-standard focus-visible:focus-ring">
  Settings
</a>`

const ICON_BUTTON_EXAMPLE = `<Button iconOnly aria-label="Close" variant="ghost">
  <IconX size={16} aria-hidden />
</Button>`

const MOTION_EXAMPLE = `<button className="transition-control duration-fast ease-standard motion-safe:active:scale-pressed">`

const SWIFT_STRINGS_EXAMPLE = `WerewolfRoot(
    strings: WerewolfStrings(
        busy: "Đang xử lý",
        loading: "Đang tải",
        close: "Đóng",
        dismiss: "Bỏ qua"
    )
) {
    ContentView()
}

// Or override a subtree through the environment:
SectionView()
    .werewolfStrings(WerewolfStrings(busy: "Đang xử lý", close: "Đóng"))`

const KOTLIN_STRINGS_EXAMPLE = `WerewolfTheme(
    strings = WerewolfStrings(
        busy = "Đang xử lý",
        loading = "Đang tải",
        close = "Đóng",
        dismiss = "Bỏ qua",
    ),
) {
    AppContent()
}

// Or override a subtree through CompositionLocalProvider:
CompositionLocalProvider(
    LocalWerewolfStrings provides WerewolfStrings(busy = "Đang xử lý", close = "Đóng"),
) {
    SectionContent()
}`

const en = {
  title: "Accessibility",
  description: "What the tokens and components guarantee, and what is left for you to do.",
  intro:
    "Contrast, focus, touch targets and reduced motion are built into the tokens and components, so they hold for every theme. Labels, alt text and the meaning of your screens are still yours.",
  contrast: {
    title: "Contrast is checked for every theme",
    text: "The theme generator checks every text and boundary pair in both modes, with WCAG 2 ratios and APCA, and refuses to build a theme that fails. Some of the minimums:",
    head: ["Foreground", "On", "Minimum"],
    rows: [
      ["`color-text-primary`", "`color-background-surface`", "7:1"],
      ["`color-text-secondary`", "`color-background-surface`", "4.5:1"],
      ["`color-text-tertiary`", "`color-background-surface`", "3:1"],
      ["`color-text-on-accent`", "`color-accent`", "4.5:1"],
      ["`color-accent`, `color-focus-ring`", "`color-background-page`", "3:1"],
      ["`color-border-control`", "Page, surface, raised and sunken", "3:1"],
    ],
    tertiary: "`color-text-tertiary` meets AA only for large text. Use it for placeholders and timestamps, never for information someone needs to finish a task. The full list is on [Colors](/docs/foundations/colors).",
  },
  focus: {
    title: "Visible focus",
    text: "Every interactive component shows a 2px ring in `color-focus-ring`, 2px away from its edge, on keyboard focus only. Fields (Input, Textarea, Select, pickers) instead turn their edge `color-focus-ring` and add a `ring-4 ring-border` halo with `glow-accent`. For your own focusable elements use `focus-visible:focus-ring`, and never `transition-colors` or `transition-all`, which fade the ring in.",
  },
  targets: {
    title: "Touch targets",
    text: "On touch screens controls reach a 44px target: `md`, `lg` and `xl` grow, and `sm` controls, checkboxes and icon buttons keep their look but extend their hit area. Text inputs cannot extend theirs, so use Input `lg` or `xl` on touch-first screens. Input text is 16px on touch so iOS Safari does not zoom the page.",
  },
  color: {
    title: "Never color alone",
    items: [
      "A status needs a word or an icon, not just a red or green fill.",
      "Links are always underlined, because the accent can match the text color.",
      "Charts with more than four series need direct labels or patterns.",
      "Disabled controls are also non-interactive (`disabled` or `aria-disabled`), not only gray.",
    ],
  },
  motion: {
    title: "Reduced motion",
    text: "Movement sits behind `motion-safe:`. When someone asks for reduced motion, slides and press scaling stop and only fades and color changes remain. Loops such as the Skeleton pulse do not run at all.",
  },
  keyboard: {
    title: "Keyboard and screen readers",
    text: "Overlays, menus, selects, tabs and the other interactive components follow the expected keyboard patterns. Dialogs and sheets move focus inside when they open and return it when they close. Each component spec lists its role and accessibility notes on the component page.",
  },
  native: {
    title: "Dynamic Type, font scaling and localization on native",
    scaling:
      "On iOS (Dynamic Type up to accessibility sizes) and Android (system `fontScale` up to `2.0f`), generated text-bearing controls use minimum heights (`minHeight` in SwiftUI, `heightIn(min = ...)` in Compose) with vertical padding so labels scale and wrap without clipping while keeping at least the touch target size. Pure geometric shapes (separators, switch tracks, checkboxes, radio indicators, spinners and avatars) keep their fixed geometry.",
    localization:
      "Built-in UI labels and screen-reader announcements (`busy`, `loading`, `close`, `dismiss`, formatted templates such as `removeItem` and `removeAttachment`, and chart or chat summaries) come from `WerewolfStrings`, with an identical key set and English defaults on both platforms. Override strings at the root (`WerewolfRoot(strings:)` in SwiftUI, `WerewolfTheme(strings =)` in Compose) or for any subtree (`.werewolfStrings(...)` backed by `@Environment(\\.werewolfStrings)`, or `LocalWerewolfStrings` via `CompositionLocalProvider`) without editing generated files.",
  },
  yours: {
    title: "Your part",
    items: [
      "Give every field a visible label, with Field and FieldLabel or Label.",
      "Give every icon-only button an `aria-label` (the Button type requires it) and mark decorative icons `aria-hidden`.",
      "Write alt text for meaningful images and an empty `alt` for decorative ones.",
      "Never make text lighter with opacity; use the secondary or tertiary text tokens.",
      "Keep one `h1` per page and headings in order.",
    ],
  },
}

const vi: typeof en = {
  title: "Khả năng tiếp cận",
  description: "Token và component đảm bảo những gì, và phần nào còn lại là của bạn.",
  intro:
    "Tương phản, focus, vùng chạm và giảm chuyển động đã có sẵn trong token và component, nên đúng với mọi theme. Nhãn, alt text và ý nghĩa của màn hình vẫn do bạn lo.",
  contrast: {
    title: "Tương phản được kiểm tra cho mọi theme",
    text: "Bộ tạo theme kiểm tra mọi cặp chữ và đường viền ở cả hai chế độ, bằng tỷ lệ WCAG 2 và APCA, và từ chối build theme không đạt. Một số mức tối thiểu:",
    head: ["Tiền cảnh", "Trên", "Tối thiểu"],
    rows: [
      ["`color-text-primary`", "`color-background-surface`", "7:1"],
      ["`color-text-secondary`", "`color-background-surface`", "4.5:1"],
      ["`color-text-tertiary`", "`color-background-surface`", "3:1"],
      ["`color-text-on-accent`", "`color-accent`", "4.5:1"],
      ["`color-accent`, `color-focus-ring`", "`color-background-page`", "3:1"],
      ["`color-border-control`", "Nền page, surface, raised và sunken", "3:1"],
    ],
    tertiary: "`color-text-tertiary` chỉ đạt AA với chữ lớn. Dùng nó cho placeholder và mốc thời gian, không bao giờ cho thông tin người dùng cần để hoàn thành việc. Danh sách đầy đủ ở trang [Màu sắc](/docs/foundations/colors).",
  },
  focus: {
    title: "Focus luôn nhìn thấy",
    text: "Mọi component tương tác hiện vòng 2px màu `color-focus-ring`, cách mép 2px, chỉ khi focus bằng bàn phím. Field (Input, Textarea, Select, các picker) thì đổi cạnh sang `color-focus-ring` và thêm quầng `ring-4 ring-border` cùng `glow-accent`. Với phần tử focus được của riêng bạn, dùng `focus-visible:focus-ring`, và không dùng `transition-colors` hay `transition-all` vì chúng làm vòng focus hiện dần.",
  },
  targets: {
    title: "Vùng chạm",
    text: "Trên màn hình cảm ứng, control đạt vùng chạm 44px: `md`, `lg` và `xl` to lên, còn control `sm`, checkbox và nút icon giữ nguyên hình nhưng mở rộng vùng chạm. Ô nhập chữ không mở rộng được, nên hãy dùng Input `lg` hoặc `xl` trên màn hình ưu tiên cảm ứng. Chữ trong input là 16px trên cảm ứng để iOS Safari không phóng to trang.",
  },
  color: {
    title: "Không bao giờ chỉ dùng màu",
    items: [
      "Trạng thái cần chữ hoặc icon, không chỉ nền đỏ hay xanh.",
      "Link luôn có gạch chân, vì accent có thể trùng màu chữ.",
      "Biểu đồ có hơn bốn chuỗi dữ liệu cần nhãn trực tiếp hoặc hoa văn.",
      "Control bị vô hiệu hóa cũng phải không tương tác được (`disabled` hoặc `aria-disabled`), không chỉ có màu xám.",
    ],
  },
  motion: {
    title: "Giảm chuyển động",
    text: "Chuyển động nằm sau `motion-safe:`. Khi người dùng yêu cầu giảm chuyển động, hiệu ứng trượt và thu nhỏ khi nhấn dừng lại, chỉ còn mờ dần và đổi màu. Vòng lặp như nhịp của Skeleton không chạy.",
  },
  keyboard: {
    title: "Bàn phím và trình đọc màn hình",
    text: "Lớp phủ, menu, select, tab và các component tương tác khác theo đúng cách dùng bàn phím quen thuộc. Dialog và sheet đưa focus vào trong khi mở và trả lại khi đóng. Spec của mỗi component ghi vai trò và lưu ý tiếp cận trên trang component.",
  },
  native: {
    title: "Dynamic Type, cỡ chữ và bản địa hóa trên native",
    scaling:
      "Trên iOS (Dynamic Type đến các cỡ trợ năng lớn nhất) và Android (`fontScale` hệ thống đến `2.0f`), các control chứa chữ đã sinh dùng chiều cao tối thiểu (`minHeight` trong SwiftUI, `heightIn(min = ...)` trong Compose) kèm padding dọc để nhãn chữ tự giãn và xuống dòng không bị cắt trong khi vẫn giữ ít nhất kích thước vùng chạm. Các hình thuần hình học (đường ngăn cách, rãnh công tắc, ô chọn, dấu chọn radio, spinner và avatar) giữ nguyên kích thước cố định.",
    localization:
      "Nhãn UI dựng sẵn và thông báo cho trình đọc màn hình (`busy`, `loading`, `close`, `dismiss`, các mẫu chuỗi như `removeItem` và `removeAttachment`, cùng tóm tắt biểu đồ và chat) đến từ `WerewolfStrings`, với bộ khóa và giá trị mặc định tiếng Anh giống hệt nhau trên cả hai nền tảng. Ghi đè chuỗi ở gốc app (`WerewolfRoot(strings:)` trong SwiftUI, `WerewolfTheme(strings =)` trong Compose) hoặc cho một nhánh giao diện (`.werewolfStrings(...)` dùng `@Environment(\\.werewolfStrings)`, hoặc `LocalWerewolfStrings` qua `CompositionLocalProvider`) mà không cần sửa file đã sinh.",
  },
  yours: {
    title: "Phần của bạn",
    items: [
      "Mỗi ô nhập có nhãn nhìn thấy được, dùng Field với FieldLabel hoặc Label.",
      "Mỗi nút chỉ có icon cần `aria-label` (kiểu của Button bắt buộc) và icon trang trí đánh dấu `aria-hidden`.",
      "Viết alt text cho ảnh có nghĩa và để `alt` rỗng cho ảnh trang trí.",
      "Không bao giờ làm chữ nhạt bằng opacity; dùng token chữ secondary hoặc tertiary.",
      "Mỗi trang một `h1` và tiêu đề theo đúng thứ tự.",
    ],
  },
}

const copy: Translated<typeof en> = { en, vi }

export function accessibilityDoc(lang: Lang): Doc {
  const c = copy[lang]
  return {
    path: "/docs/accessibility",
    title: c.title,
    description: c.description,
    intro: c.intro,
    sections: [
      { id: "contrast", title: c.contrast.title, blocks: [
        { type: "p", text: c.contrast.text },
        { type: "table", head: c.contrast.head, rows: c.contrast.rows },
        { type: "p", text: c.contrast.tertiary },
      ] },
      { id: "focus", title: c.focus.title, blocks: [
        { type: "p", text: c.focus.text },
        { type: "code", lang: "tsx", code: FOCUS_EXAMPLE },
      ] },
      { id: "touch-targets", title: c.targets.title, blocks: [{ type: "p", text: c.targets.text }] },
      { id: "color-alone", title: c.color.title, blocks: [{ type: "list", items: c.color.items }] },
      { id: "reduced-motion", title: c.motion.title, blocks: [
        { type: "p", text: c.motion.text },
        { type: "code", lang: "tsx", code: MOTION_EXAMPLE },
      ] },
      { id: "keyboard", title: c.keyboard.title, blocks: [{ type: "p", text: c.keyboard.text }] },
      { id: "native-accessibility", title: c.native.title, blocks: [
        { type: "p", text: c.native.scaling },
        { type: "p", text: c.native.localization },
        { type: "code", lang: "text", code: SWIFT_STRINGS_EXAMPLE },
        { type: "code", lang: "text", code: KOTLIN_STRINGS_EXAMPLE },
      ] },
      { id: "your-part", title: c.yours.title, blocks: [
        { type: "list", items: c.yours.items },
        { type: "code", lang: "tsx", code: ICON_BUTTON_EXAMPLE },
      ] },
    ],
  }
}
