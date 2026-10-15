# Memo quyết định token, Wave 1

Repo: joeynguyen1412/werewolf-ui, đọc tại `origin/main` commit `e527b40`.
Căn cứ: `docs/component-backlog.md:600` ghi Wave 1 gồm "safe area as spacing tokens; tokens for chart colors (separate from UI colors), z-index scale and panel widths, decided before wave 2".
Trạng thái: **Approved** (Joey, 2026-10-15). Quyết định ở mục "Quyết định đã duyệt" ngay dưới; các mục 1 đến 4 giữ lại phần phân tích và danh sách file làm căn cứ cho PR token.

Quy tắc chung đang áp dụng (ràng buộc mọi phương án):
- Tên token luôn bắt đầu bằng thuộc tính nó đặt (`DESIGN.md:603`): `color-`, `spacing-`, `size-`...
- Token spacing không dùng cho chiều rộng; `max-w-md` vẫn là chiều rộng container (`DESIGN.md:529`, `AGENTS.md:151`).
- Không có kích thước theo breakpoint (`AGENTS.md:129`).
- Token sinh ra từ `tokens/alias.json` + `tokens/seed.json` qua `packages/tokens/src/write.mjs` (CSS `web/<mode>.css`, `web/werewolf.css`, JSON, Swift, Kotlin) và `packages/tokens/src/tailwind.mjs` (ánh xạ sang lớp tiện ích; `size-*` được ánh xạ thêm thành `--height-*`, `--width-*` ở `tailwind.mjs:75`).
- Nhóm gốc hiện có trong `alias.json`: color, border-width, outline-width, outline-offset, radius, size, spacing, duration, ease, scale, opacity, shadow, blur, saturate, font, heading-*, body, line-height. Chưa có nhóm nào cho safe area, chart, z-index hay panel width.

---

## Quyết định đã duyệt (Approved, Joey, 2026-10-15)

1. **Chart (mục 2, phương án B có kiểm tra bổ sung).** Dùng hue có sẵn, không sinh màu mới. Token công khai `color-chart-1` đến `color-chart-8` là alias `{color.<hue>}` theo thứ tự trong `tokens/chart-palette.json`. Thêm kiểm tra 3:1 so với `color-background-surface` (bên cạnh `page`). Đề xuất đổi thứ tự để series 1 không phải red (tránh đọc như danger): **chờ Joey đồng ý**, chưa áp dụng. File: như danh sách mục 2, trừ solver mới trong `theme.mjs` (chỉ cần thêm kiểm tra surface và alias).
2. **z-index (mục 3, phương án B, 6 bậc).** `z-index-base` 0, `z-index-sticky` 10, `z-index-overlay` 20 (scrim, Dialog, Sheet), `z-index-popover` 30 (Popover, DropdownMenu, Select, HoverCard, ContextMenu), `z-index-toast` 40, `z-index-tooltip` 50 (skip link dùng chung bậc này). Không có `raised`, `dropdown`, `modal`, `skip-link`. Tabs `-z-1` là ngoại lệ cục bộ. File: như danh sách mục 3.
3. **Safe area (mục 1, phương án A).** 4 token `spacing-safe-top`, `spacing-safe-right`, `spacing-safe-bottom`, `spacing-safe-left` = `env(safe-area-inset-*, 0px)`. Cộng vào padding của component (không dùng `max()`). Thêm `viewport-fit=cover` vào layout docs (`apps/docs/app/[lang]/layout.tsx`, `export const viewport`). File: như danh sách mục 1.
4. **Panel width (mục 4, phương án A, theo vai trò).** `size-panel-sidebar` 256, `size-panel-popover` 288, `size-panel-sm` 320, `size-panel-md` 384, `size-panel-lg` 448. Dialog giữ `max-w-*` container. File: như danh sách mục 4.
5. **Native.** Token chỉ dành cho web (safe area, z-index) bị lọc khỏi Swift và Kotlin (`packages/tokens/src/write.mjs`).
6. **Tiền tố và DESIGN.md.** Cho phép tiền tố `z-index-` (DESIGN.md:603). Sửa câu ở DESIGN.md:529 thành: spacing không dùng cho chiều rộng; chiều rộng panel dùng `size-panel-*`.

**Ràng buộc cho 7 spec Wave 1 khi PR token vào:** BottomNav `padding-bottom` cộng `spacing-safe-bottom`, `z-index-sticky`; HoverCard rộng 320px theo `size-panel-*` (đề xuất `size-panel-sm`) và `z-index-popover`; ContextMenu `z-index-popover`. Các spec còn lại không có z, chiều rộng cố định hay padding đáy.

---

## 1. Spacing cho vùng an toàn (safe area)

**Mục đích.** BottomNav và Sheet `side="bottom"` nằm sát mép dưới màn hình. Trên thiết bị có thanh home ảo hoặc tai thỏ, nội dung phải lùi vào trong vùng an toàn để không bị che và không chạm vào vùng cử chỉ hệ thống.

**Dùng ở đâu.**
- BottomNav: chưa tồn tại, là component mới của Wave 1 (`docs/component-backlog.md:600`).
- Sheet bottom: `registry/werewolf/ui/sheet.tsx:36` `bottom: "inset-x-0 bottom-0 border-t ..."`, padding chung `p-xl` ở `sheet.tsx:24`. Các size bottom ở `sheet.tsx:50-53` (`max-h-1/3`, `max-h-1/2`, `max-h-3/4`, `h-dvh`).
- Liên quan: Toast viewport cũng neo đáy `registry/werewolf/ui/toast.tsx:14` (`fixed end-0 bottom-0 ... p-lg`), Sheet `side="top"` neo đỉnh, Sheet trái/phải với `inset-y-0`.

**Hiện trạng.**
- Không có `safe-area`, `env(` hay `viewport-fit` ở bất kỳ đâu trong `registry/werewolf/ui` và `apps/docs` (đã tìm bằng rg).
- App docs KHÔNG đặt `viewport-fit=cover`: `apps/docs/app/[lang]/layout.tsx:22-26` chỉ export `metadata` (metadataBase, title, description), không export `viewport`; `<head>` (`layout.tsx:40-42`) chỉ có script tùy chọn. Vì vậy trên docs mọi `env(safe-area-inset-*)` sẽ bằng 0, demo không thể hiện được hiệu ứng.
- Lưu ý kỹ thuật: `env(safe-area-inset-*)` chỉ khác 0 khi trang có `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">`. Luôn viết kèm giá trị dự phòng `0px`: `env(safe-area-inset-bottom, 0px)`.

**Phương án tên và giá trị.**
- A (khuyến nghị): bốn token spacing, đi qua cùng đường sinh như `spacing-*`:
  `spacing-safe-top: env(safe-area-inset-top, 0px)`, `spacing-safe-right`, `spacing-safe-bottom`, `spacing-safe-left`. Lớp tiện ích `pb-safe-bottom`, `pt-safe-top`... Component cộng với padding của mình: `pb-[calc(var(--spacing-xl)+var(--spacing-safe-bottom))]` cho Sheet bottom.
- B: chỉ một token `spacing-safe-bottom` (Wave 1 chỉ cần đáy), thêm top/left/right khi cần. Ít bề mặt hơn nhưng Sheet top và header `collapsible` (cùng Wave 1) sẽ cần top sớm.
- C: không tạo token, dùng giá trị `env()` trực tiếp trong component. Trái với ghi chú backlog "safe area as spacing tokens".
- Câu hỏi phụ: dùng `max(padding, inset)` hay `padding + inset`? `max()` gọn hơn cho BottomNav (đã có padding đáy), cộng dồn an toàn hơn cho nội dung chữ. Đề xuất: cộng dồn mặc định.
- Native: Swift và Compose tự có safe area của hệ thống. Đề xuất token chỉ xuất ra web (lọc khỏi Swift/Kotlin), hoặc xuất 0. Cần Joey chọn.
- Kiểm tra kỹ thuật: `env()` không phải đơn vị số, các test tokens hiện kiểm tra giá trị spacing có thể giả định px; cần xem `packages/tokens/test/foundations.test.mjs` và `apps/docs/test/responsive-examples.test.tsx:13` (đọc `var(--...)` thành số).

**File sẽ đổi trong PR.**
- `tokens/alias.json` (nhóm `spacing.safe-*`), có thể `packages/tokens/src/write.mjs` (lọc native) và `tailwind.mjs`.
- `DESIGN.md` mục spacing (quanh dòng 529) và mục Sheet/mobile.
- `docs/DECISIONS.md` (mục mới ngày duyệt).
- `apps/docs/app/[lang]/layout.tsx`: thêm `export const viewport` với `viewportFit: "cover"` (để demo có tác dụng).
- `registry/werewolf/ui/sheet.tsx` (bottom và top), BottomNav mới, cân nhắc `toast.tsx`.
- Docs EN + /vi: trang Tokens (`apps/docs/app/[lang]/(docs)/docs/tokens/page.tsx`), `apps/docs/lib/dictionaries/en.ts`, `vi.ts`, trang component Sheet/BottomNav.
- Test: `packages/tokens/test/tokens.test.mjs`, `foundations.test.mjs`, `tailwind.test.mjs`, `apps/docs/test/sheet.test.tsx`, test BottomNav mới, test layout có viewport-fit.

---

## 2. Màu biểu đồ tách khỏi màu UI

**Mục đích.** Chart (Wave 2, `component-backlog.md:601`) cần bảng màu phân loại độc lập với accent và màu trạng thái, đủ cả light/dark, mỗi màu đạt tương phản >= 3:1 so với nền surface (WCAG 1.4.11, đối tượng đồ họa), và phân biệt được với nhau, kể cả với người mù màu.

**`tokens/chart-palette.json` hiện cung cấp gì (chính xác).**
- Chỉ là THỨ TỰ tên hue, không có giá trị màu: `order: [red, blue, yellow, teal, green, orange, purple, pink]` (`chart-palette.json:3-12`).
- Mỗi tên trỏ tới `color-<hue>` dùng chung với UI: generator xuất `chartPalette: order.map(h => {color.<h>})` (`packages/tokens/src/theme.mjs:545`). Mô tả trong `alias.json:493-533` ghi rõ `color-<hue>` là "Solid fill for chart series, status dots, avatars".
- Gray bị loại (dành cho "other / no data"), pink nối vào cuối thành series 8 (`theme.mjs:232-235`).
- Phân biệt: thứ tự greedy max-min CIEDE2000 dưới thị giác thường, protan, deutan, tritan, cả hai mode; 4 series đầu đạt dE00 11.42 (11.54 trên hex), test yêu cầu >= 10; series 5 đến 8 tụt còn 5.25 / 2.24 / 1.45 / 4.42 (`chart-palette.json:2`, `DESIGN.md:309-315`).
- Tương phản: `solveSolid` chỉ bảo đảm 3:1 so với `page` và on-color 4.5:1 (`theme.mjs:87-88`, ghi chú ở `theme.mjs:363`). KHÔNG kiểm tra so với `background-surface` hay `raised`, nơi biểu đồ thường nằm (Card).
- Quyết định cũ: "No separate data-viz tokens. Charts use `color-<hue>`" (`docs/DECISIONS.md:16`). Yêu cầu Wave 1 đảo ngược quyết định này.

**Khác với yêu cầu ở đâu.**
1. Không độc lập: series dùng đúng `color-red`, `color-green`, `color-yellow`, `color-blue`, cũng là nguồn của `danger`, `success`, `warning`, `info` (`theme.mjs:236` `STATUS`; `DESIGN.md:167`). `color-success`/`color-warning` là alias của green/yellow. Một biểu đồ dùng series 1 (red) bên cạnh badge danger sẽ đọc như "lỗi". Accent do người dùng chọn (`tokens/seed.json`, mặc định `#111111`) có thể trùng hue với một series.
2. Đổi một hue vì UI sẽ đổi luôn biểu đồ (DECISIONS:369 đã phải tạo `color-danger` riêng để không làm đổi red của chart).
3. Tương phản chỉ so với page, chưa so surface/raised.
4. Phân biệt chỉ tốt cho 4 series đầu.
5. Không có token công khai trên web: CSS (`web/<mode>.css`, định dạng `css/variables`, `write.mjs:149-154`) không chứa biến chart nào. `chartPalette` chỉ có trong `json/<mode>.json` (`write.mjs:183`), Swift (`write.mjs:113`) và Kotlin (`write.mjs:130`). Trang Tokens docs không có nhóm chart (`apps/docs/lib/token-groups.ts` không khớp "chart").

**Phương án.**
- A (khuyến nghị): token mới `color-chart-1` đến `color-chart-8` (thêm `color-chart-other` cho gray/no data), giá trị sinh riêng trong `theme.mjs` cho từng mode: L/C tự chọn để đạt >= 3:1 với `background-surface` VÀ `background-page` (và `raised` nếu Chart được đặt trong popover), giữ phép kiểm CVD hiện có. Có thể khởi đầu từ hue hiện tại rồi dịch hue để không trùng hue status. Xuất ra CSS (`--color-chart-1`...), lớp tiện ích, JSON, Swift, Kotlin; `chartPalette` trỏ sang các token này.
- B: giữ `color-<hue>` nhưng thêm alias `color-chart-N -> {color.<hue>}` và bổ sung kiểm tra 3:1 với surface. Rẻ, có tên công khai, nhưng KHÔNG đạt yêu cầu "độc lập với UI".
- C: bảng cố định (hex viết tay, không theo seed) cho light/dark. Đơn giản nhưng trái nguyên tắc "đừng chọn màu chart bằng tay" (`DESIGN.md:315`).
- Câu hỏi: số series được đảm bảo phân biệt (4 hay 6)? Có giữ quy tắc "trên 4 series phải có nhãn hoặc pattern"? Có cần màu chart tuần tự/phân kỳ (sequential, diverging) ngay bây giờ không (đề xuất: chưa, chỉ categorical)? Ngưỡng dE00 giữ >= 10?

**File sẽ đổi trong PR.**
- `tokens/alias.json` (`color.chart.*`), `tokens/chart-palette.json` (trỏ hoặc bỏ), `packages/tokens/src/theme.mjs` (`chartAnalysis`, solver mới), `write.mjs` (`validateChart` ở dòng 45 hiện chỉ nhận tên hue).
- `DESIGN.md` mục 5.7 (dòng 307-315) và dòng 167, 629; `AGENTS.md` dòng 27, 85-87, 125, 207.
- `docs/DECISIONS.md`: mục mới thay thế dòng 16-17 và 27.
- Docs EN + /vi: trang Colors (`apps/docs/app/[lang]/(docs)/docs/foundations/colors/page.tsx`, `apps/docs/lib/color-groups.ts`), trang Tokens, `lib/dictionaries/en.ts`, `vi.ts`.
- Test: `packages/tokens/test/theme.test.mjs`, `tokens.test.mjs`, `portable-build.test.mjs` (dòng 14, 77), `apps/docs/test/colors-page.test.tsx`.

---

## 3. Thang z-index

**Mục đích.** Quy định lớp nào đè lớp nào (menu trên dialog, toast trên dialog, tooltip trên tất cả) thay vì để mọi lớp nổi cùng `z-50` và phụ thuộc thứ tự DOM.

**Mọi chỗ dùng z hiện tại.**
Registry (`registry/werewolf/ui`):
- `dialog.tsx:15` overlay `z-50`; `dialog.tsx:19` content `z-50` (AlertDialog kế thừa, `alert-dialog.tsx:20`).
- `sheet.tsx:23` `z-50`.
- `popover.tsx:12` `z-50`.
- `dropdown-menu.tsx:15` `z-50`.
- `select.tsx:41` `relative z-50`.
- `tooltip.tsx:13` `z-50`.
- `toast.tsx:14` viewport `z-50`.
- `tabs.tsx:74` `after:-z-1` (chỉ báo chọn nằm dưới nhãn, cục bộ trong tab).
Docs (`apps/docs`):
- `components/site-header-frame.tsx:21` header sticky `z-40`.
- `components/docs-sidebar.tsx:72` thanh sidebar mobile sticky `z-30`.
- `app/[lang]/layout.tsx:46` skip link khi focus `z-50`.
Không có `zIndex` inline hay biến z nào. Không có token z trong `alias.json`.

**Vấn đề hiện tại.** Tám lớp nổi khác nhau cùng `z-50`; thứ tự quyết định bởi lúc portal được gắn. Ví dụ toast có thể nằm dưới scrim của dialog mở sau; tooltip trong dialog đúng chỉ vì portal mới hơn. Skip link (`z-50`) có thể bị header hay dialog che.

**Phương án.**
- A (khuyến nghị, 9 bậc, cách nhau 10 để chèn được):
  | Token | Giá trị | Dùng cho |
  |---|---|---|
  | `z-index-base` | 0 | Nội dung thường |
  | `z-index-raised` | 10 | Phần tử nổi cục bộ (card kéo, ô dính trong bảng) |
  | `z-index-sticky` | 20 | Header, sidebar bar, BottomNav, header `collapsible` |
  | `z-index-dropdown` | 30 | Menu và Select gắn vào trang (không modal) |
  | `z-index-overlay` | 40 | Scrim của Dialog và Sheet |
  | `z-index-modal` | 50 | Nội dung Dialog, AlertDialog, Sheet |
  | `z-index-popover` | 60 | Popover, DropdownMenu, Select, HoverCard, ContextMenu (mở được từ trong modal nên phải trên modal) |
  | `z-index-toast` | 70 | Toast viewport (thông báo không bị modal che) |
  | `z-index-tooltip` | 80 | Tooltip (luôn trên cùng, ngắn hạn, không tương tác) |
  Skip link: dùng `z-index-tooltip` hoặc một bậc `z-index-skip-link` 90.
  Lý do: lớp nào có thể sinh ra từ bên trong lớp khác thì phải cao hơn (popover trong dialog, tooltip trong popover); lớp sticky phải thấp hơn mọi lớp nổi; toast phải nhìn thấy kể cả khi có modal.
  Ghi chú: thứ tự dropdown dưới overlay ở bảng trên chỉ đúng nếu menu luôn portal; vì menu mở trong dialog rất phổ biến, phương án A gộp menu vào `popover` (60) và để `dropdown` (30) cho menu không portal. Joey có thể bỏ `dropdown` cho gọn.
- B (gọn, 6 bậc): `base 0`, `sticky 10`, `overlay 20` (scrim + modal + sheet), `popover 30` (popover, menu, select, hover card), `toast 40`, `tooltip 50`. Dễ nhớ, đủ cho Wave 1 và 2.
- C (giữ số lớp tiện ích sẵn có): không token, chỉ quy ước trong DESIGN.md (`z-20` sticky, `z-40` overlay, `z-50` modal...). Không xuất native, dễ trôi.
- Native: Swift/Compose không dùng z-index kiểu này cho overlay hệ thống; đề xuất token chỉ cho web.
- Tabs `-z-1` là xếp chồng cục bộ (trong một stacking context), không thuộc thang; ghi rõ ngoại lệ.

**File sẽ đổi trong PR.**
- `tokens/alias.json` (nhóm mới `z-index`, cần thêm tiền tố `z-index-` vào danh sách ở `DESIGN.md:603`), `packages/tokens/src/tailwind.mjs` (ánh xạ lớp tiện ích), có thể `write.mjs` (lọc native).
- Registry: `dialog.tsx`, `sheet.tsx`, `popover.tsx`, `dropdown-menu.tsx`, `select.tsx`, `tooltip.tsx`, `toast.tsx`.
- Docs app: `site-header-frame.tsx`, `docs-sidebar.tsx`, `app/[lang]/layout.tsx`.
- `DESIGN.md` (mục mới về lớp xếp chồng, cạnh dòng 114 "Stack backgrounds in order"), `AGENTS.md` (dòng 140 danh sách scale), `docs/DECISIONS.md`.
- Docs EN + /vi: trang Tokens, `lib/dictionaries/en.ts`, `vi.ts`, `lib/token-groups.ts`.
- Test: `packages/tokens/test/tokens.test.mjs`, `tailwind.test.mjs`; `apps/docs/test/registry-classes.test.ts` (thêm luật cấm `z-<số>` trong registry), test từng component.

---

## 4. Chiều rộng panel

**Mục đích.** Thống nhất chiều rộng các panel cố định (sidebar, sheet trái/phải, popover, toast, panel cài đặt) thay vì dùng lẫn số lớp tiện ích và kích thước container.

**Mọi chỗ dùng hiện tại.**
Registry:
- `sidebar.tsx:23` Sidebar `w-64` (256px); `sidebar.tsx:28` con tối thiểu `--spacing(64)` trừ viền; `sidebar.tsx:32` rail tính từ `size-element-md + 2*spacing-sm + border-width`; `sidebar.tsx:247` sidebar dạng sheet mobile `w-72` (288px).
- `popover.tsx:12` `w-72` (288px) và `max-w-[calc(100vw-2*var(--spacing-sm))]` (DECISIONS:132 "288px wide").
- `toast.tsx:14` viewport `w-full max-w-sm` (384px, DECISIONS:148).
- `tooltip.tsx:13` `max-w-xs` (320px).
- `dropdown-menu.tsx:15` `min-w-48` (192px).
- `sheet.tsx:47-49` trái/phải `max-w-xs` / `max-w-md` / `max-w-2xl` (320 / 448 / 672px).
- `dialog.tsx:33-38` `max-w-md` / `lg` / `2xl` / `4xl` / `none` (448 / 512 / 672 / 896px); `alert-dialog.tsx:20` `max-w-md`.
- `empty-state.tsx:30` mô tả `max-w-sm`.
Docs:
- `components/theme-panel.tsx:205` panel Theme `w-80` (320px).
- `app/[lang]/(docs)/components/component-doc.tsx:219` toast viewport trong ô demo `w-96` (384px) (DECISIONS:151).
- `app/[lang]/(docs)/components/component-cards.tsx:45` toast trong card `max-w-sm`.
- `app/[lang]/(docs)/docs/tokens/page.tsx:203` panel demo material `w-64`.
- `lib/previews.ts:166` `w-80`; `previews.ts:223,258,369,430,456,489` `max-w-md`/`max-w-sm`.
- Bố cục trang (không phải panel): `layout.tsx:50` `max-w-[1536px]`, `max-w-5xl`/`6xl`/`[720px]`/`prose`.
Test đang khóa giá trị: `apps/docs/test/dialog.test.tsx:69`, `sheet.test.tsx:68`, `toast.test.tsx:125`, `alert-dialog.test.tsx:186-188`, `sidebar-comp.test.tsx:527`.

**Nhận xét.** Cùng 384px được viết `max-w-sm` (registry) và `w-96` (docs); 320px là `w-80`, `max-w-xs`; 288px là `w-72` ở hai nơi. Tên `size-*` đã bị chiếm bởi kích thước element (`tailwind.mjs:75` sinh `--width-*` từ `size-*`), và `test/element-sizes.test.ts:13-14` cấm `w-<cỡ áo>` trần, nên tên mới không được va chạm.

**Phương án.**
- A (khuyến nghị, theo vai trò): `size-panel-sidebar` 256px, `size-panel-popover` 288px, `size-panel-sm` 320px (tooltip tối đa, theme panel, sheet sm), `size-panel-md` 384px (toast, sheet md nếu đổi), `size-panel-lg` 448px. Lớp tiện ích `w-panel-sidebar`, `max-w-panel-md`... Ưu: đọc ra mục đích; nhược: nhiều tên.
- B (thang thuần): `size-panel-xs` 256, `size-panel-sm` 288, `size-panel-md` 320, `size-panel-lg` 384, `size-panel-xl` 448. Component chọn bậc. Gọn, khớp thói quen thang hiện có.
- C (chỉ 3 token nơi thật sự là "panel neo cạnh"): `size-sidebar` 256, `size-sheet` (sm/md/lg = 320/448/672), `size-toast` 384; Dialog, Popover, Tooltip giữ kích thước container như hôm nay.
- Câu hỏi: Dialog có thuộc phạm vi không (đề xuất: không, giữ `max-w-*` container vì DECISIONS:87 đã định)? Sidebar mobile 288 hay bằng desktop 256? Native có cần không (đề xuất: xuất dp/pt cho sidebar và sheet)?

**File sẽ đổi trong PR.**
- `tokens/alias.json` (`size.panel.*`), `packages/tokens/src/tailwind.mjs`, `DESIGN.md` (dòng 529 "tokens do not feed widths" cần sửa ngoại lệ), `AGENTS.md:151`, `docs/DECISIONS.md`.
- Registry: `sidebar.tsx`, `popover.tsx`, `toast.tsx`, `tooltip.tsx`, `sheet.tsx` (và `dialog.tsx` nếu chọn đưa vào).
- Docs: `theme-panel.tsx`, `component-doc.tsx`, `component-cards.tsx`, `tokens/page.tsx`, `lib/previews.ts`.
- Docs EN + /vi: trang Tokens, `lib/dictionaries/en.ts`, `vi.ts`, trang Sidebar/Sheet/Popover/Toast.
- Test: `element-sizes.test.ts`, `dialog.test.tsx`, `sheet.test.tsx`, `toast.test.tsx`, `alert-dialog.test.tsx`, `sidebar-comp.test.tsx`, `packages/tokens/test/tailwind.test.mjs`, `tokens.test.mjs`.

---

## Câu hỏi chặn cho Joey (đã trả lời 2026-10-15, xem "Quyết định đã duyệt"; còn mở: thứ tự series chart)

1. Chart: đồng ý đảo ngược DECISIONS:16 ("No separate data-viz tokens") và tạo `color-chart-N` sinh riêng (phương án A), hay chỉ alias (B)? Bao nhiêu series cần bảo đảm phân biệt, và kiểm 3:1 với những nền nào (page, surface, raised)?
2. z-index: chọn thang 9 bậc (A) hay 6 bậc (B)? Popover/menu có đặt trên modal không? Toast trên modal không?
3. Safe area: 4 token (A) hay chỉ bottom (B)? Cộng dồn hay `max()`? Cho phép sửa `apps/docs/app/[lang]/layout.tsx` để thêm `viewport-fit=cover`?
4. Panel width: theo vai trò (A), thang (B) hay chỉ panel neo cạnh (C)? Dialog có thuộc phạm vi không?
5. Native: các token web-only (safe area, z-index) có bị lọc khỏi Swift/Kotlin không?
6. Ngoại lệ tiền tố: thêm `z-index-` vào danh sách tiền tố hợp lệ ở DESIGN.md:603, và sửa câu "tokens do not feed widths" ở DESIGN.md:529?
