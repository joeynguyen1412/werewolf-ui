# Docs site rebuild: Vietnamese copy

Vietnamese version of the copy in [2026-10-08-docs-site-rebuild.md](2026-10-08-docs-site-rebuild.md). Section numbers match that file. The hero and closing CTA are Marketer's.

How this copy is written:
- Plain Vietnamese the way developers here talk. Words devs already use in English stay English: component, token, prop, theme, accent, hex, dark mode, CSS, agent.
- Address the reader as "bạn". No "quý khách", no exclamation marks.
- No stock phrases like "Bắt đầu ngay", "Khám phá", "Trải nghiệm", "Giải pháp toàn diện".
- Component, prop and token names and code are never translated.
- No em dash character.

## 2. Header

| English | Tiếng Việt |
| --- | --- |
| Docs | Tài liệu |
| Components | Component |
| Features | Tính năng |
| Pricing | Bảng giá |
| Soon (badge) | Sắp có |
| Get started | Cài vào dự án |
| Open navigation | Mở menu |
| Close navigation | Đóng menu |
| Skip to content | Chuyển tới nội dung |

### 2.1 Accent color picker

| English | Tiếng Việt |
| --- | --- |
| Accent color (trigger name) | Màu accent |
| Accent (panel title) | Accent |
| Hex | Hex |
| Pick any color. Every page re-themes from it. | Chọn màu nào cũng được. Cả trang đổi theme theo màu đó. |
| Picked / Used | Đã chọn / Đang dùng |
| Adjusted for contrast. Same hue, different lightness. | Đã chỉnh cho đủ tương phản. Giữ hue, chỉ đổi độ sáng. |
| Flipped for dark mode so it stays visible. | Đã đảo màu ở dark mode để vẫn nhìn rõ. |
| Use a 6-digit hex, like #7c5cff. | Nhập mã hex 6 ký tự, ví dụ #7c5cff. |
| Reset to default | Về màu mặc định |
| Saved in this browser. | Lưu trên trình duyệt này. |
| Density | Mật độ |
| Copy CSS | Copy CSS |
| Download werewolf.css | Tải werewolf.css |
| Copied | Đã copy |
| Same file the install gives you, built from your color. Replace styles/werewolf.css with it. | Đây đúng là file bạn nhận khi cài, chỉ khác là sinh từ màu bạn chọn. Thay file styles/werewolf.css bằng file này. |

### 2.2 Mode switch and language switch

| English | Tiếng Việt |
| --- | --- |
| Theme (group name) | Chế độ màu |
| System | Theo máy |
| Light | Sáng |
| Dark | Tối |
| Language (group name) | Ngôn ngữ |

The language options stay `EN` and `VI` on screen, with names `English` and `Tiếng Việt` in both versions.

### 2.3 Theme panel radius levels (Joey, 2026-10-15)

| English | Tiếng Việt |
| --- | --- |
| Radius (group name) | Bo góc |
| Sharp | Vuông |
| Default | Mặc định |
| Round | Mạnh |
| Pill | Tròn |

The values stay `sharp`, `default`, `round`, `pill` in commands and code.

## 3. Home page

1. Hero:
   - H1: `Agent viết UI. Werewolf giúp nó trông như có designer làm.`
   - Subhead: `Bạn đang vibe code một sản phẩm? Cắm Werewolf vào một lần, agent sẽ dựng mọi màn hình từ cùng một bộ token, theme và component, kèm tài liệu viết sẵn cho nó đọc. Sản phẩm trông chuẩn ngay từ màn hình đầu tiên, không phải đợi làm lại.`
   - Buttons: **Cài vào dự án** (same label as the header button) and **Xem các component**.
   - Backup H1s, same order as the English ones: `Vibe code mà sản phẩm vẫn chuẩn từ ngày đầu.` and `Đừng ship UI trông như máy làm nữa.`
2. Live theme demo: `Đổi màu accent trên header. Màn hình này, và cả trang, đổi theme theo, ở cả chế độ sáng lẫn tối.`
3. What's inside:
   - **Token đặt tên theo việc nó làm.** `Tên như text-secondary hay background-raised cho agent biết màu đó đặt ở đâu, nên nó không phải đoán.`
   - **Một màu accent, đủ cả theme.** `Chọn một màu là có đủ token cho chế độ sáng và tối. Chữ và viền được kiểm tra độ tương phản trước khi theme được build.`
   - **[count] component React.** `Form, overlay, điều hướng, bảng và nhiều thứ khác. Component chỉ dùng token, và có test chặn màu hay khoảng cách viết cứng.`
   - **Dùng được trên mọi nền tảng.** `CSS variables, theme Tailwind, JSON, SwiftUI và Jetpack Compose, tất cả từ cùng một bộ token.`
4. Built for coding agents: **Làm cho người code bằng agent.** `Werewolf có sẵn một design skill: file luật để agent đọc trước khi viết UI. Gồm chữ, khoảng cách, bề mặt và chuyển động, mỗi luật có một cách nên viết và một cách nên tránh.` Link: **Đọc design skill**. Coming: `Sắp có: CLI để cài token và thêm component, và MCP server để agent tra token ngay trong chat.`
5. Who makes it: `Joey Nguyen làm ra Werewolf. Joey là product designer, đã làm UX/UI 6 năm.` Plus Joey's line, drafted by Marketer, **approved by Joey 2026-10-08**: `Mình làm Werewolf cho những ai build sản phẩm bằng AI agent. Bạn lo ý tưởng, còn Werewolf cho agent một hệ thống để làm theo, nên sản phẩm trông chuẩn ngay từ màn hình đầu.`
6. Closing CTA:
   - Line: `Cắm vào một lần. Từ đó, màn hình nào agent viết ra cũng trông như cùng một sản phẩm.`
   - Button: **Cài vào dự án**.
   - Backup if the install stops being one step: `Đưa cho agent một design system trước khi nó viết màn hình tiếp theo.`

## 4. Docs

Sidebar:

| English | Tiếng Việt |
| --- | --- |
| Get started (group) | Bắt đầu |
| Installation | Cài đặt |
| Design skill | Design skill |
| Foundations (group) | Nền tảng |
| Colors | Màu sắc |
| Typography | Kiểu chữ |
| Iconography | Icon |
| Tokens | Token |
| On this page | Trong trang này |
| Copy page | Copy trang |
| Copied | Đã copy |

### 4.1 Installation

Intro: `Werewolf gồm token và component React. Project của bạn cần cả hai: token quyết định mọi giá trị, còn component chỉ dùng token.`

1. **Yêu cầu.** React 19 và Tailwind CSS v4.
2. **Thêm một component.** `Lệnh này thêm luôn styles/werewolf.css, bộ token mà mọi component dùng, cùng các component khác mà nó cần.`
3. **Import token một lần.** `Trong file CSS gốc, ngay sau @import "tailwindcss", import styles/werewolf.css bằng đường dẫn tính từ file CSS đó. Với app Next.js, file CSS gốc thường là app/globals.css, nên dòng cần thêm là @import "../styles/werewolf.css";. Chỉ cần làm một lần, các component cài sau sẽ tự có style.`
4. **Đưa luật cho agent.** `Cho agent đọc design skill trước khi viết UI.` Link: **Design skill**.
5. **Chọn màu accent riêng.** `Dùng ô chọn màu trên header, rồi copy hoặc tải file về và thay styles/werewolf.css.`
6. **Sắp có.** `npx werewolf-ui init sẽ cài token và design skill trong một bước, và npx werewolf-ui add <name> sẽ thay cho bước 2.`

Under the steps: `Muốn tự cài tay? Tải tokens.css.`

### 4.2 Design skill

Intro: `Design skill là file luật cho agent code. Token quyết định giá trị, còn skill quyết định cách ghép chúng lại: cỡ chữ, khoảng cách, góc bo, chuyển động. Agent đọc file này trước khi viết một màn hình.`

1. **Trong file có gì.** Rule titles render from the skill file and stay English in the first release, like other generated text.
2. **Dùng ngay bây giờ.** `Copy file skills/werewolf-design/SKILL.md vào thư mục mà agent của bạn đọc luật.`
3. **Sắp có.** `npx werewolf-ui init sẽ cài file này giúp bạn.`

### 4.3 Typography

Intro: `Hai font: Geist cho chữ trên giao diện, JetBrains Mono cho code, ID, phím tắt và số trong bảng. Chữ nội dung cỡ 14px, và cả thang chữ được chỉnh quanh cỡ này.`

Section titles: `Font`, `Vai trò chữ`, `Cỡ chữ trên giao diện`, `Quy tắc`.

### 4.4 Iconography

Intro: `Một bộ icon, hai độ đậm, ba cỡ. Trộn nhiều độ đậm là cách nhanh nhất khiến màn hình trông như làm dở, nên chỉ dùng regular và fill.`

Section titles: `Bộ icon`, `Độ đậm`, `Kích thước`, `Màu`, `Trong code`.

## 5. Components

Index intro: `[count] component, cùng dựng trên một bộ token. Mở từng cái để xem ở chế độ sáng và tối, các prop và cách cài.`

| Group | Nhóm |
| --- | --- |
| Actions | Hành động |
| Forms | Form |
| Overlays | Overlay |
| Navigation | Điều hướng |
| Layout | Bố cục |
| Data display | Hiển thị dữ liệu |
| Feedback | Trạng thái |

## 9. Features (coming soon)

- Badge: `Sắp có`
- H1: `Tính năng`
- Intro: `Trang này sẽ có:`
- List:
  - `Block dựng sẵn cho các trường hợp dùng phổ biến, ghép từ chính các component và token của Werewolf.`
  - `Chart dùng chung bộ token.`
  - `Component cho màn hình mobile.`
- Closing line: `Sau các mục này sẽ còn thêm.`
- Link: **Xem các component**

## 10. Pricing (coming soon)

- Badge: `Sắp có`
- H1: `Bảng giá`
- Body: `Bảng giá chưa có.`
- Link: **Cài vào dự án**

## 11. Page titles

`<Trang> · Tài liệu Werewolf` for docs pages. `Tính năng · Werewolf`, `Bảng giá · Werewolf`. Home title: `Werewolf: design token và component cho AI coding agent`. Home meta description: `Design token, theme và component React mà AI coding agent đọc được, để sản phẩm bạn vibe code trông chuẩn ngay từ màn hình đầu.` Home Open Graph title: same as the H1.

The button label is `Cài vào dự án`, not `Cài đặt`: on a Vietnamese UI `Cài đặt` reads as Settings (Researcher). The Installation page itself keeps the name `Cài đặt` in the sidebar, where it sits next to other page names and reads correctly.

## 13. Preview labels (`PREVIEW_LABELS` in `apps/docs/lib/previews.ts`, from #86)

For the site shell PR to load as translation keys `previews.<component>.<prop>.<value>`. Code under the preview always prints the real value and stays English.

| Key | English | Tiếng Việt |
|---|---|---|
| `calendar` / `date-picker` `.weekStartsOn.0` | Sunday | Chủ nhật |
| `calendar` / `date-picker` `.weekStartsOn.1` | Monday | Thứ hai |
| `checkbox.checked.false` | Off | Tắt |
| `checkbox.checked.true` | On | Bật |
| `checkbox.checked.indeterminate` | Mixed | Hỗn hợp |
| `select.dir.ltr` | Left to right | Trái sang phải |
| `select.dir.rtl` | Right to left | Phải sang trái |
| `*.none` (Combobox, Select, Token) | None | Không có |
| `token.swatch` hues | Gray, Red, Orange, Yellow, Green, Teal, Blue, Purple, Pink | Xám, Đỏ, Cam, Vàng, Xanh lá, Xanh ngọc, Xanh dương, Tím, Hồng |

Keep as is in both languages:
- Units: `4 px`, `8 px`, `12 px`, `4 s`, `8 s`, `0 ms`, `200 ms`, `700 ms`.
- Combobox and Select `defaultValue` options (Apricot, Banana..., Viewer, Editor...). They name items the preview renders, so they follow the preview's sample content, which stays English until the samples themselves are translated.
