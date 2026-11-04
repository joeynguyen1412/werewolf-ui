import type { Lang } from "@/lib/i18n"
import type { Doc, Translated } from "./types"

// The screen rules of DESIGN.md 9.4 to 9.9 and design skill rules 22 and 27 to 31, with a rendered pair for each.
// Edit them together: DESIGN.md and skills/werewolf-design/SKILL.md are the source, this page shows them.

type Pair = { do: string; avoid: string }

type Copy = {
  title: string
  description: string
  intro: string
  frames: { title: string; text: string; head: string[]; rows: string[][]; layouts: string; never: string }
  shell: { title: string; text: string; head: string[]; rows: string[][]; pair: Pair; record: string }
  topbar: { title: string; text: string; items: string[]; pair: Pair }
  dialog: { title: string; text: string; items: string[]; pair: Pair }
  small: {
    title: string
    text: string
    tables: { title: string; text: string; pair: Pair }
    metrics: { title: string; text: string; pair: Pair }
    overlays: { title: string; text: string; head: string[]; rows: string[][]; pair: Pair }
  }
  permissions: { title: string; items: string[]; pair: Pair }
  text: { title: string; items: string[]; pair: Pair }
  states: { title: string; text: string; head: string[]; rows: string[][] }
  outro: string
}

const copy: Translated<Copy> = {
  en: {
    title: "Screen patterns",
    description: "Which frame a screen starts from, and what each part does on a desktop and on a phone.",
    intro:
      "Every screen starts from one of five page frames and follows the same few patterns: one layer order, one way to group a dialog, one answer for each part on a phone. These are the patterns Werewolf suggests: agents follow them by default, and you are free to use them as they are, change them or create your own. These patterns are pending review.",
    frames: {
      title: "Pick the frame first",
      text: "Map the request to the closest screen, then to its frame. Each frame has a layout table in DESIGN.md 9.",
      head: ["Frame", "Use when"],
      rows: [
        ["`sidebar`", "An app with several sections: dashboards, settings, data tables, admin."],
        ["`topbar`", "An app whose navigation is one flat row, with no groups or nested items."],
        ["`focus`", "One task with no navigation: sign in, sign up, verify a code, accept an invite."],
        ["`steps`", "A linear flow of several screens: onboarding, import, checkout."],
        ["`marketing`", "A public page: landing, pricing, changelog."],
      ],
      layouts:
        "Inside a frame, two arrangements: **split** puts a list beside the item it opens (below md the item replaces the list), **state** puts one EmptyState in the middle of the content: empty, not found, error, no access.",
      never: "An agent never invents a new page frame on its own. When your product needs one, ask for it: your own patterns always come first.",
    },
    shell: {
      title: "App shell",
      text: "The Sidebar sits on the sunken canvas. The page content sits in one panel filled with the page color, 8px from the canvas, with the page radius, a border and no shadow. Cards on it keep their surface fill and border.",
      head: ["Layer", "Fill", "Edge"],
      rows: [
        ["Canvas and `<Sidebar inset>`", "`color-background-sunken`", "None"],
        ["`<SidebarInset>`, the panel", "`color-background-page`", "`color-border`, `radius-page`"],
        ["Card on the panel", "`color-background-surface`", "`color-border`, no shadow"],
      ],
      pair: {
        do: "Do: the navigation on the sunken canvas, the page in one panel, metrics in one frame, a card on the panel.",
        avoid: "Avoid: the navigation and the page on one fill, the whole page in a card with a shadow.",
      },
      record:
        "Open a record in a right Sheet when people check it and go back to the list. Give it its own page when it has Tabs or history, needs a link to share, or people stay on it.",
    },
    topbar: {
      title: "Topbar",
      text: "For navigation that is one flat row. There is no limit on the number of links on desktop; navigation that needs groups or levels uses the Sidebar.",
      items: [
        "A sticky header, 56px tall, with a `border-b`: the brand, the links, search and the account. The current link sets `aria-current` and has a 2px underline.",
        "The content sits straight on the page in one column (`max-w-6xl`, `py-2xl`), sections `gap-2xl`. There is no inset panel.",
        "Below md the links move to a BottomNav, 3 to 5 destinations, the rest behind a More item.",
      ],
      pair: {
        do: "Do: a header with a border, the content straight on the page.",
        avoid: "Avoid: a header with a shadow and the content boxed in a panel.",
      },
    },
    dialog: {
      title: "Dialogs with several regions",
      text: "A dialog holds as much as its task needs. When it shows two or more separate regions, each one sits in a sunken well.",
      items: [
        "A well is `color-background-sunken` with a border and no shadow, 4px or 8px in from the dialog edge.",
        "Its radius is the dialog radius minus that gap, so the corners stay concentric.",
        "Header and footer text lines up with the text inside the wells.",
        "Never put a raised or surface card inside a dialog: no layer is lighter than raised, so a lifted card has nowhere to go in dark mode. A dialog with one region and AlertDialog stay flat.",
      ],
      pair: {
        do: "Do: a raised dialog with each region in a sunken well, corners concentric.",
        avoid: "Avoid: light cards lifted off a gray dialog.",
      },
    },
    small: {
      title: "Small screens",
      text: "Below md the frame changes, never a component's size. Size follows the pointer, not the screen width.",
      tables: {
        title: "Tables",
        text: "A table people compare across columns keeps its columns, scrolls sideways and pins its first column. A list of records people open turns each row into two lines, at least 44px tall, and the other columns move to the record's page. Never shrink the text to make columns fit.",
        pair: {
          do: "Do: each record on two lines, the main figure in mono, the status as a Badge.",
          avoid: "Avoid: every column squeezed onto a phone, cut and too small to read.",
        },
      },
      metrics: {
        title: "Metrics",
        text: "Four metrics become a 2 by 2 grid in the same frame (`grid-cols-2 md:grid-cols-4`). Three or five stack in one column divided by `border-t`. Charts go full width with the legend under them; the period toggle stays and the other filters go behind a Filters button.",
        pair: {
          do: "Do: one frame, four cells, dividers between them.",
          avoid: "Avoid: four separate cards stacked down the screen.",
        },
      },
      overlays: {
        title: "Dialogs and forms",
        text: "A dialog has no limit on what it holds. On a phone its frame follows its content.",
        head: ["On desktop", "Below md"],
        rows: [
          ["AlertDialog", "Stays a centered dialog."],
          ["A dialog that fits the screen", "Stays a dialog, full width minus 16px on each side."],
          ["A dialog that has to scroll", "A bottom Sheet that grows with its content, `lg` or `full`."],
          ["A short choice", "A bottom Sheet `sm`."],
          ["A form in a right Sheet", "A bottom Sheet with a full-width primary Button."],
          ["A form that needs its own link", "A page with a sticky action bar, `border-t` plus the safe area."],
        ],
        pair: {
          do: "Do: a bottom Sheet that grows with its content, the main action full width.",
          avoid: "Avoid: a wide dialog squeezed onto a phone, its content cut off.",
        },
      },
    },
    permissions: {
      title: "Permissions",
      items: [
        "Hide what the person's role can never use, its navigation item too.",
        "Keep visible and disabled what they could get (ask an admin, change the plan), and say why: in helper text, or in a Tooltip on a focusable wrapper.",
        "A value they can read but not change is text, not a disabled field. A page they can't open is an EmptyState that says who can grant access.",
      ],
      pair: {
        do: "Do: the read-only value as text, the disabled action with its reason.",
        avoid: "Avoid: a disabled field that is only there to be read, a disabled action with no reason.",
      },
    },
    text: {
      title: "Long text",
      items: [
        "Truncate to one line only in slots with a fixed width: table cells, list rows, Sidebar items, tabs. Leave a way to read it all.",
        "Headings, body text, errors and toasts wrap; they are never cut. Button labels and Badges stay on one line: write a shorter label.",
        "Numbers and dates follow the page language through `Intl`, in mono with `tabular-nums`. Check screens with long Vietnamese strings at heading sizes.",
      ],
      pair: {
        do: "Do: the heading wraps, the name in the row is cut and stays readable on its page.",
        avoid: "Avoid: a heading cut short, a row name that wraps and pushes the figure down.",
      },
    },
    states: {
      title: "States every screen ships",
      text: "A screen is not done with only its full state.",
      head: ["State", "What it shows"],
      rows: [
        ["Ready", "The content."],
        ["Pending", "The first load: a Skeleton after about 150ms, for at least 300ms. Later loads keep the content and dim it with `opacity-pending`."],
        ["Empty", "An EmptyState that says what the empty thing is for, with one action."],
        ["No results", "One line and a way to clear the filters, inside the list, so the header and filters stay put."],
        ["Error", "What failed, that nothing was lost, and Try again. A failure that keeps the content is an Alert above it."],
      ],
    },
    outro:
      "Pending review. The rules behind these patterns are DESIGN.md 9.4 to 9.9, and rules 22 and 27 to 31 of the [Design skill](/docs/design-skill).",
  },
  vi: {
    title: "Mẫu màn hình",
    description: "Một màn bắt đầu từ khung nào, và từng phần làm gì trên desktop và trên phone.",
    intro:
      "Mọi màn bắt đầu từ một trong năm khung trang và theo cùng vài mẫu: một thứ tự lớp, một cách chia vùng trong dialog, một cách xử lý cho từng phần trên phone. Đây là những mẫu Werewolf gợi ý: agent mặc định làm theo, còn bạn hoàn toàn có thể dùng nguyên, chỉnh lại hoặc tự tạo mẫu mới theo ý mình. Các mẫu này đang chờ duyệt.",
    frames: {
      title: "Chọn khung trước",
      text: "Đối chiếu yêu cầu với màn gần nhất, rồi với khung của màn đó. Mỗi khung có bảng layout trong DESIGN.md 9.",
      head: ["Khung", "Dùng khi"],
      rows: [
        ["`sidebar`", "App có nhiều mục: dashboard, settings, bảng dữ liệu, admin."],
        ["`topbar`", "App có điều hướng là một hàng phẳng, không có nhóm hay mục con."],
        ["`focus`", "Một việc, không điều hướng: đăng nhập, đăng ký, nhập mã xác minh, nhận lời mời."],
        ["`steps`", "Luồng tuyến tính nhiều màn: onboarding, import, checkout."],
        ["`marketing`", "Trang công khai: landing, pricing, changelog."],
      ],
      layouts:
        "Trong một khung có hai cách sắp: **split** đặt danh sách cạnh item nó mở (dưới md, item thay chỗ danh sách), **state** đặt một EmptyState giữa vùng nội dung: rỗng, không tìm thấy, lỗi, không có quyền.",
      never: "Agent không tự nghĩ ra khung trang mới. Khi sản phẩm của bạn cần một khung khác, cứ yêu cầu: mẫu của riêng bạn luôn được ưu tiên.",
    },
    shell: {
      title: "App shell",
      text: "Sidebar nằm trên canvas sunken. Nội dung trang nằm trong một panel nền page, cách canvas 8px, bán kính page, có viền và không có bóng. Card trên panel giữ nền surface và viền.",
      head: ["Lớp", "Nền", "Cạnh"],
      rows: [
        ["Canvas và `<Sidebar inset>`", "`color-background-sunken`", "Không có"],
        ["`<SidebarInset>`, panel", "`color-background-page`", "`color-border`, `radius-page`"],
        ["Card trên panel", "`color-background-surface`", "`color-border`, không bóng"],
      ],
      pair: {
        do: "Nên: điều hướng trên canvas sunken, trang trong một panel, chỉ số chung một khung, card trên panel.",
        avoid: "Tránh: điều hướng và trang cùng một nền, cả trang bọc trong một card có bóng.",
      },
      record:
        "Mở một record trong Sheet bên phải khi người dùng xem nhanh rồi quay lại danh sách. Cho nó trang riêng khi có Tabs hoặc lịch sử, cần link để chia sẻ, hoặc người dùng ở lại lâu.",
    },
    topbar: {
      title: "Topbar",
      text: "Cho điều hướng là một hàng phẳng. Trên desktop không giới hạn số link; điều hướng cần nhóm hoặc nhiều cấp thì dùng Sidebar.",
      items: [
        "Header dính, cao 56px, có `border-b`: brand, các link, tìm kiếm và tài khoản. Link đang ở đặt `aria-current` và có gạch dưới 2px.",
        "Nội dung nằm thẳng trên trang trong một cột (`max-w-6xl`, `py-2xl`), các section cách `gap-2xl`. Không có panel inset.",
        "Dưới md, các link chuyển sang BottomNav, 3 đến 5 điểm đến, phần còn lại vào mục Thêm.",
      ],
      pair: {
        do: "Nên: header có viền, nội dung nằm thẳng trên trang.",
        avoid: "Tránh: header có bóng và nội dung bị đóng khung trong một panel.",
      },
    },
    dialog: {
      title: "Dialog có nhiều vùng",
      text: "Dialog chứa bao nhiêu cũng được, tuỳ việc nó phục vụ. Khi nó có từ hai vùng tách biệt trở lên, mỗi vùng nằm trong một giếng sunken.",
      items: [
        "Giếng là `color-background-sunken` có viền và không có bóng, cách mép dialog 4px hoặc 8px.",
        "Bán kính của giếng bằng bán kính dialog trừ khoảng hở đó, để các góc đồng tâm.",
        "Chữ ở header và footer thẳng mép với chữ trong các giếng.",
        "Đừng đặt card raised hay surface trong dialog: không có lớp nào sáng hơn raised, nên ở dark mode một card nổi lên không có chỗ để đi. Dialog chỉ có một vùng và AlertDialog giữ phẳng.",
      ],
      pair: {
        do: "Nên: dialog raised, mỗi vùng trong một giếng sunken, góc đồng tâm.",
        avoid: "Tránh: card sáng nổi lên trên một dialog xám.",
      },
    },
    small: {
      title: "Màn nhỏ",
      text: "Dưới md, khung đổi chứ kích thước component không đổi. Kích thước đi theo cách nhập, không theo độ rộng màn.",
      tables: {
        title: "Bảng",
        text: "Bảng để so sánh giữa các cột giữ nguyên cột, cuộn ngang và ghim cột đầu. Danh sách record người dùng mở ra biến mỗi hàng thành hai dòng, cao ít nhất 44px, các cột còn lại chuyển sang trang của record. Đừng thu nhỏ chữ để nhét vừa các cột.",
        pair: {
          do: "Nên: mỗi record hai dòng, con số chính ở mono, trạng thái là Badge.",
          avoid: "Tránh: mọi cột bị nhét vào phone, bị cắt và quá nhỏ để đọc.",
        },
      },
      metrics: {
        title: "Chỉ số",
        text: "Bốn chỉ số thành lưới 2 x 2 trong cùng khung (`grid-cols-2 md:grid-cols-4`). Ba hoặc năm chỉ số xếp một cột, chia bằng `border-t`. Biểu đồ rộng hết, chú thích nằm dưới; nút chọn kỳ giữ lại, các bộ lọc khác vào sau nút Lọc.",
        pair: {
          do: "Nên: một khung, bốn ô, có đường chia giữa các ô.",
          avoid: "Tránh: bốn card riêng xếp dọc màn hình.",
        },
      },
      overlays: {
        title: "Dialog và form",
        text: "Dialog không giới hạn thứ nó chứa. Trên phone, khung của nó đi theo nội dung.",
        head: ["Trên desktop", "Dưới md"],
        rows: [
          ["AlertDialog", "Giữ là dialog ở giữa."],
          ["Dialog vừa màn", "Giữ là dialog, rộng hết màn trừ 16px mỗi bên."],
          ["Dialog phải cuộn", "Sheet dưới cao theo nội dung, `lg` hoặc `full`."],
          ["Lựa chọn ngắn", "Sheet dưới `sm`."],
          ["Form trong Sheet bên phải", "Sheet dưới, Button chính rộng hết."],
          ["Form cần link riêng", "Một trang có thanh hành động dính, `border-t` cộng safe area."],
        ],
        pair: {
          do: "Nên: Sheet dưới cao theo nội dung, hành động chính rộng hết.",
          avoid: "Tránh: dialog rộng bị nhét vào phone, nội dung bị cắt.",
        },
      },
    },
    permissions: {
      title: "Quyền",
      items: [
        "Ẩn thứ vai trò của người dùng không bao giờ dùng được, cả mục điều hướng của nó.",
        "Giữ hiện và disabled thứ họ có thể có (xin admin, đổi gói), và nói lý do: bằng chữ phụ, hoặc bằng Tooltip trên một wrapper nhận được focus.",
        "Giá trị đọc được nhưng không sửa được là chữ, không phải ô nhập disabled. Trang họ không mở được là một EmptyState nói ai có thể cấp quyền.",
      ],
      pair: {
        do: "Nên: giá trị chỉ đọc hiện như chữ, hành động disabled kèm lý do.",
        avoid: "Tránh: ô nhập disabled chỉ để đọc, hành động disabled không có lý do.",
      },
    },
    text: {
      title: "Chữ dài",
      items: [
        "Chỉ cắt chữ về một dòng ở chỗ có bề ngang cố định: ô bảng, hàng danh sách, item Sidebar, tab. Để lại cách đọc đủ chữ.",
        "Heading, nội dung, lỗi và toast xuống dòng, không bao giờ bị cắt. Nhãn Button và Badge giữ một dòng: viết nhãn ngắn hơn.",
        "Số và ngày theo ngôn ngữ của trang qua `Intl`, ở mono với `tabular-nums`. Kiểm tra màn với chuỗi tiếng Việt dài ở cỡ heading.",
      ],
      pair: {
        do: "Nên: heading xuống dòng, tên trong hàng bị cắt và vẫn đọc đủ ở trang của nó.",
        avoid: "Tránh: heading bị cắt, tên trong hàng xuống dòng và đẩy con số xuống.",
      },
    },
    states: {
      title: "Trạng thái mỗi màn phải có",
      text: "Một màn chưa xong nếu chỉ có trạng thái đầy đủ.",
      head: ["Trạng thái", "Hiện gì"],
      rows: [
        ["Sẵn sàng", "Nội dung."],
        ["Đang tải", "Lần tải đầu: Skeleton sau khoảng 150ms, giữ ít nhất 300ms. Các lần sau giữ nội dung và làm mờ bằng `opacity-pending`."],
        ["Rỗng", "Một EmptyState nói thứ đang rỗng dùng để làm gì, với một hành động."],
        ["Không có kết quả", "Một dòng và cách xoá bộ lọc, ngay trong danh sách, để header và bộ lọc đứng yên."],
        ["Lỗi", "Cái gì hỏng, không mất gì, và Thử lại. Lỗi mà nội dung vẫn còn là một Alert phía trên."],
      ],
    },
    outro:
      "Đang chờ duyệt. Quy tắc gốc của các mẫu này là DESIGN.md 9.4 đến 9.9, và các luật 22, 27 đến 31 của [Design skill](/docs/design-skill).",
  },
}

const pair = (p: Pair) => `${p.do}\n${p.avoid}`

export function screenPatternsDoc(lang: Lang): Doc {
  const c = copy[lang]
  return {
    path: "/docs/screen-patterns",
    title: c.title,
    description: c.description,
    intro: c.intro,
    sections: [
      {
        id: "frames",
        title: c.frames.title,
        blocks: [
          { type: "p", text: c.frames.text },
          { type: "table", head: c.frames.head, rows: c.frames.rows },
          { type: "p", text: c.frames.layouts },
          { type: "p", text: c.frames.never },
        ],
      },
      {
        id: "app-shell",
        title: c.shell.title,
        blocks: [
          { type: "p", text: c.shell.text },
          { type: "table", head: c.shell.head, rows: c.shell.rows },
          { type: "demo", id: "screen-shell", text: pair(c.shell.pair) },
          { type: "p", text: c.shell.record },
        ],
      },
      {
        id: "topbar",
        title: c.topbar.title,
        blocks: [
          { type: "p", text: c.topbar.text },
          { type: "list", items: c.topbar.items },
          { type: "demo", id: "screen-topbar", text: pair(c.topbar.pair) },
        ],
      },
      {
        id: "dialogs",
        title: c.dialog.title,
        blocks: [
          { type: "p", text: c.dialog.text },
          { type: "list", items: c.dialog.items },
          { type: "demo", id: "screen-dialog", text: pair(c.dialog.pair) },
        ],
      },
      {
        id: "small-screens",
        title: c.small.title,
        blocks: [{ type: "p", text: c.small.text }],
        sections: [
          {
            id: "small-tables",
            title: c.small.tables.title,
            blocks: [
              { type: "p", text: c.small.tables.text },
              { type: "demo", id: "screen-table-phone", text: pair(c.small.tables.pair) },
            ],
          },
          {
            id: "small-metrics",
            title: c.small.metrics.title,
            blocks: [
              { type: "p", text: c.small.metrics.text },
              { type: "demo", id: "screen-metrics-phone", text: pair(c.small.metrics.pair) },
            ],
          },
          {
            id: "small-overlays",
            title: c.small.overlays.title,
            blocks: [
              { type: "p", text: c.small.overlays.text },
              { type: "table", head: c.small.overlays.head, rows: c.small.overlays.rows },
              { type: "demo", id: "screen-overlay-phone", text: pair(c.small.overlays.pair) },
            ],
          },
        ],
      },
      {
        id: "permissions",
        title: c.permissions.title,
        blocks: [
          { type: "list", items: c.permissions.items },
          { type: "demo", id: "screen-permissions", text: pair(c.permissions.pair) },
        ],
      },
      {
        id: "long-text",
        title: c.text.title,
        blocks: [
          { type: "list", items: c.text.items },
          { type: "demo", id: "screen-text", text: pair(c.text.pair) },
        ],
      },
      {
        id: "states",
        title: c.states.title,
        blocks: [
          { type: "p", text: c.states.text },
          { type: "table", head: c.states.head, rows: c.states.rows },
        ],
      },
    ],
    outro: c.outro,
  }
}
