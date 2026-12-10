import type { Lang } from "@/lib/i18n"
import type { Doc, Translated } from "./types"

const IMPORT_EXAMPLE = `import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldControl, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"

export function ProjectCard() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Project</CardTitle>
        <CardDescription>Last edited 2 hours ago.</CardDescription>
      </CardHeader>
      <CardContent>
        <Field>
          <FieldLabel>Name</FieldLabel>
          <FieldControl>
            <Input placeholder="My project" />
          </FieldControl>
        </Field>
      </CardContent>
      <CardFooter>
        <Button variant="secondary">Cancel</Button>
        <Button>Save</Button>
      </CardFooter>
    </Card>
  )
}`

const SIZE_EXAMPLE = `<div className="flex gap-sm">
  <Button size="sm" variant="ghost">Filter</Button>
  <Button size="sm" variant="ghost">Sort</Button>
</div>

<Button size="xl" fullWidth>Continue</Button>`

const CLASS_EXAMPLE = `<section className="rounded-container surface-panel p-lg">
  <h2 className="text-heading-3 text-text-primary">Billing</h2>
  <p className="mt-xs text-sm text-text-secondary">Your plan renews on May 1.</p>
</section>`

const THEME_EXAMPLE = `<html lang="en" data-theme="light">

<div data-theme="dark">Always dark, even on a light page.</div>`

const MERGE_EXAMPLE = `import { cn } from "@/lib/utils"

<Button className={cn("w-full", isPrimary && "shadow-med")}>Save</Button>`

const en = {
  title: "Using components",
  description: "Import components, pick a size per region, and style the rest with token classes.",
  intro:
    "Components are source files in your project, not a package you update. This page covers how to use them and how to style the code around them so it matches.",
  importing: {
    title: "Import a component",
    text: "After `npx werewolf-ui add card button field input`, the files sit under your UI alias, by default `@/components/ui`. Import them like any other file in your app.",
  },
  own: {
    title: "The code is yours",
    text: "Web React components are copied into your repository as source files you own and edit freely. Running `add` again skips identical files and reports a conflict for any file that differs, so your change is never lost. To take the new version, review the difference, then pass that exact path to `--overwrite`.",
    native:
      "Native SwiftUI and Compose files follow a different trade-off: they are generated from component specs and carry a header marking them not to edit by hand, because future `init` or `add` runs regenerate them when tokens or specs update. Instead of editing generated native files, customize them through `tokens/seed.json` (`npx werewolf-ui theme`), component props, the theme runtime (`WerewolfRoot` on iOS, `WerewolfTheme` on Android) and `WerewolfStrings` for localized UI and accessibility copy. When you need product-specific layout, extra state or a different composition, wrap the generated component in your own SwiftUI `View` or Compose `@Composable` function.",
  },
  sizes: {
    title: "Pick one size per region",
    text: "Controls take `size`: `sm`, `md` (the default), `lg` or `xl`. Choose the size for a region, not per control, and never put two neighboring sizes in one row. On touch screens `md`, `lg` and `xl` grow on their own, so do not change sizes at a breakpoint.",
    head: ["Size", "Mouse", "Touch", "Use for"],
    rows: [
      ["`sm`", "28px", "28px, 44px hit area", "Toolbars, tables, dense menus"],
      ["`md`", "32px", "36px", "Everywhere by default"],
      ["`lg`", "36px", "44px", "Roomy forms and settings"],
      ["`xl`", "44px", "48px", "The primary action, touch-first screens"],
    ],
  },
  classes: {
    title: "Style with token classes",
    text: "For your own layout, use the Tailwind classes that the token stylesheet adds. A color class is the utility plus the token name without `color-`: `bg-background-surface`, `text-text-secondary`, `border-border`. Spacing is `p-md`, `gap-sm`, `mt-xs`; corners are `rounded-element` and `rounded-container`; type is `text-sm` or `text-heading-3`.",
    never:
      "Tailwind's own palette, radius, shadow and font weight scales are cleared, so palette classes (a hue with a number), `rounded-lg` and `font-bold` produce no CSS. Never hardcode a color, as a hex value or a color function. If no token fits, report it instead of inventing one. The [Tokens](/docs/tokens) page lists every name.",
  },
  fills: {
    title: "Text on colored fills",
    items: [
      "On the accent fill, text and icons use only `text-text-on-accent` and `text-icon-on-accent`. With the default accent, `text-text-primary` on `bg-accent` is invisible in dark mode.",
      "Badges, tags and banners use a soft fill with its matching text: `bg-background-green text-text-green`.",
      "Hover and pressed states are overlays on the normal fill (`hover:overlay-hover active:overlay-pressed` with `transition-control`), not new colors.",
      "Make text quieter with `text-text-secondary` or `text-text-tertiary`, never with opacity.",
    ],
  },
  modes: {
    title: "Dark and light mode",
    text: "Both modes are installed, and `:root` takes your app's color mode (`colorMode` in `werewolf.json`). Set `data-theme=\"light\"` or `data-theme=\"dark\"` on `<html>` for the whole page, or on any element for one region. Tokens switch on their own, so never write `dark:` variants.",
  },
  merge: {
    title: "Add classes to a component",
    text: "Every component accepts `className`. The `utils` item that `add` installs provides `cn`, which merges classes and knows the token class names, so your class wins over the component's default.",
  },
  loading: {
    title: "Loading states",
    text: "Never blank content while the next content loads. Keep it on screen with the `pending` prop (Table, TabsContent), which dims it and marks it busy. Use a Skeleton only for a first load, shaped like the content, through `useSkeletonDelay` so it shows after about 150ms and for at least 300ms.",
  },
  icons: {
    title: "Icons",
    text: "Components and docs use Tabler Icons by default, but any icon set works, and the library your app already has comes first. Always pass a size: 16px in `sm`, `md` and `lg` controls, 20px in `xl` controls and navigation. See [Iconography](/docs/iconography).",
  },
  check: {
    title: "Check your code",
    text: "Run lint after you or your agent change UI. It flags hardcoded colors, cleared Tailwind classes, `dark:` variants, unknown tokens and arbitrary spacing, and `--fix` applies the edits it can prove.",
  },
}

const vi: typeof en = {
  title: "Dùng component",
  description: "Import component, chọn một kích thước cho mỗi vùng, và style phần còn lại bằng class token.",
  intro:
    "Component là file mã nguồn trong dự án của bạn, không phải package cần cập nhật. Trang này hướng dẫn cách dùng chúng và cách viết phần code xung quanh cho khớp.",
  importing: {
    title: "Import component",
    text: "Sau `npx werewolf-ui add card button field input`, các file nằm trong alias UI của bạn, mặc định là `@/components/ui`. Import như mọi file khác trong app.",
  },
  own: {
    title: "Code là của bạn",
    text: "Component React trên web được copy vào repository dưới dạng mã nguồn của bạn để tự do chỉnh sửa. Chạy lại `add` sẽ bỏ qua file giống hệt và báo xung đột với mọi file khác nội dung, nên chỉnh sửa của bạn không bao giờ mất. Muốn lấy bản mới, xem phần khác biệt rồi truyền đúng đường dẫn đó vào `--overwrite`.",
    native:
      "File native SwiftUI và Compose có đánh đổi khác: chúng được sinh từ spec component và có dòng chú thích đánh dấu không sửa tay, vì các lần chạy `init` hoặc `add` sau sẽ sinh lại chúng khi token hoặc spec cập nhật. Thay vì sửa trực tiếp file native đã sinh, hãy tùy biến chúng qua `tokens/seed.json` (`npx werewolf-ui theme`), prop của component, theme runtime (`WerewolfRoot` trên iOS, `WerewolfTheme` trên Android) và `WerewolfStrings` cho chữ UI và nhãn trợ năng theo ngôn ngữ. Khi cần bố cục riêng của sản phẩm, thêm trạng thái hoặc cách ghép khác, hãy bọc component đã sinh trong SwiftUI `View` hoặc hàm `@Composable` của riêng bạn.",
  },
  sizes: {
    title: "Mỗi vùng một kích thước",
    text: "Control nhận `size`: `sm`, `md` (mặc định), `lg` hoặc `xl`. Chọn kích thước cho cả vùng, không chọn riêng từng control, và không đặt hai cỡ liền kề trong cùng một hàng. Trên màn hình cảm ứng `md`, `lg` và `xl` tự to lên, nên đừng đổi kích thước theo breakpoint.",
    head: ["Kích thước", "Chuột", "Cảm ứng", "Dùng cho"],
    rows: [
      ["`sm`", "28px", "28px, vùng chạm 44px", "Thanh công cụ, bảng, menu dày"],
      ["`md`", "32px", "36px", "Mặc định ở mọi nơi"],
      ["`lg`", "36px", "44px", "Form và trang cài đặt thoáng"],
      ["`xl`", "44px", "48px", "Hành động chính, màn hình ưu tiên cảm ứng"],
    ],
  },
  classes: {
    title: "Style bằng class token",
    text: "Với layout của riêng bạn, dùng các class Tailwind mà stylesheet token thêm vào. Class màu là tên utility cộng tên token bỏ `color-`: `bg-background-surface`, `text-text-secondary`, `border-border`. Khoảng cách là `p-md`, `gap-sm`, `mt-xs`; góc bo là `rounded-element` và `rounded-container`; chữ là `text-sm` hoặc `text-heading-3`.",
    never:
      "Bảng màu, bo góc, đổ bóng và độ đậm chữ gốc của Tailwind đã bị xóa, nên class bảng màu (tên màu kèm số), `rounded-lg` và `font-bold` không sinh ra CSS. Không bao giờ viết cứng màu, dù là mã hex hay hàm màu. Nếu không có token nào hợp, hãy báo lại thay vì tự đặt tên mới. Trang [Token](/docs/tokens) liệt kê mọi tên.",
  },
  fills: {
    title: "Chữ trên nền màu",
    items: [
      "Trên nền accent, chữ và icon chỉ dùng `text-text-on-accent` và `text-icon-on-accent`. Với accent mặc định, `text-text-primary` trên `bg-accent` sẽ biến mất ở chế độ tối.",
      "Badge, tag và banner dùng nền nhạt kèm chữ cùng màu: `bg-background-green text-text-green`.",
      "Trạng thái hover và nhấn là lớp phủ trên nền thường (`hover:overlay-hover active:overlay-pressed` cùng `transition-control`), không phải màu mới.",
      "Làm chữ nhạt hơn bằng `text-text-secondary` hoặc `text-text-tertiary`, không bao giờ bằng opacity.",
    ],
  },
  modes: {
    title: "Chế độ tối và sáng",
    text: "Cả hai chế độ đều được cài, và `:root` theo chế độ màu của app (`colorMode` trong `werewolf.json`). Đặt `data-theme=\"light\"` hoặc `data-theme=\"dark\"` trên `<html>` cho cả trang, hoặc trên một phần tử cho một vùng. Token tự đổi theo, nên không bao giờ viết biến thể `dark:`.",
  },
  merge: {
    title: "Thêm class cho component",
    text: "Mọi component đều nhận `className`. Item `utils` mà `add` cài có hàm `cn`, gộp class và hiểu tên class token, nên class của bạn thắng class mặc định của component.",
  },
  loading: {
    title: "Trạng thái đang tải",
    text: "Không bao giờ để trống nội dung khi đang tải nội dung kế tiếp. Giữ nó trên màn hình bằng prop `pending` (Table, TabsContent): prop này làm mờ nội dung và đánh dấu đang bận. Chỉ dùng Skeleton cho lần tải đầu, với hình giống nội dung. Bọc nó bằng `useSkeletonDelay` để nó hiện sau khoảng 150ms và ở lại ít nhất 300ms.",
  },
  icons: {
    title: "Icon",
    text: "Component và docs mặc định dùng Tabler Icons, nhưng bộ icon nào cũng được, và thư viện app của bạn đã có được ưu tiên. Luôn truyền size: 16px trong control `sm`, `md` và `lg`, 20px trong control `xl` và điều hướng. Xem [Icon](/docs/iconography).",
  },
  check: {
    title: "Kiểm tra code",
    text: "Chạy lint sau khi bạn hoặc agent sửa UI. Lint báo màu viết cứng, class Tailwind đã bị xóa, biến thể `dark:`, token không tồn tại và khoảng cách tùy ý, còn `--fix` chỉ tự sửa những chỗ nó chắc chắn sửa đúng.",
  },
}

const copy: Translated<typeof en> = { en, vi }

export function usageDoc(lang: Lang): Doc {
  const c = copy[lang]
  return {
    path: "/docs/usage",
    title: c.title,
    description: c.description,
    intro: c.intro,
    sections: [
      { id: "import", title: c.importing.title, blocks: [
        { type: "p", text: c.importing.text },
        { type: "code", lang: "tsx", code: IMPORT_EXAMPLE },
      ] },
      { id: "own-the-code", title: c.own.title, blocks: [
        { type: "p", text: c.own.text },
        { type: "code", lang: "bash", code: "npx werewolf-ui add button --overwrite src/components/ui/button.tsx" },
        { type: "p", text: c.own.native },
      ] },
      { id: "sizes", title: c.sizes.title, blocks: [
        { type: "p", text: c.sizes.text },
        { type: "table", head: c.sizes.head, rows: c.sizes.rows },
        { type: "code", lang: "tsx", code: SIZE_EXAMPLE },
      ] },
      { id: "token-classes", title: c.classes.title, blocks: [
        { type: "p", text: c.classes.text },
        { type: "code", lang: "tsx", code: CLASS_EXAMPLE },
        { type: "p", text: c.classes.never },
      ] },
      { id: "fills", title: c.fills.title, blocks: [{ type: "list", items: c.fills.items }] },
      { id: "dark-and-light", title: c.modes.title, blocks: [
        { type: "p", text: c.modes.text },
        { type: "code", lang: "html", code: THEME_EXAMPLE },
      ] },
      { id: "class-name", title: c.merge.title, blocks: [
        { type: "p", text: c.merge.text },
        { type: "code", lang: "tsx", code: MERGE_EXAMPLE },
      ] },
      { id: "loading", title: c.loading.title, blocks: [{ type: "p", text: c.loading.text }] },
      { id: "icons", title: c.icons.title, blocks: [{ type: "p", text: c.icons.text }] },
      { id: "lint", title: c.check.title, blocks: [
        { type: "p", text: c.check.text },
        { type: "code", lang: "bash", code: "npx werewolf-ui lint src --fix" },
      ] },
    ],
  }
}
