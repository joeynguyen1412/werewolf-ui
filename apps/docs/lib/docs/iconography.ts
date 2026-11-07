import type { Lang } from "@/lib/i18n"
import type { Doc, Translated } from "./types"

type Copy = {
  title: string
  description: string
  intro: string
  set: { title: string; text: string }
  weights: {
    title: string
    text: string
    head: string[]
    rows: string[][]
    never: string
    demo: string
  }
  sizes: {
    title: string
    text: string
    head: string[]
    rows: string[][]
    note: string
  }
  color: { title: string; text: string }
  code: { title: string; text: string; note: string }
}

const copy: Translated<Copy> = {
  en: {
    title: "Iconography",
    description: "One icon set, one variant, three sizes.",
    intro:
      "One icon set, one variant, three sizes. Every icon is an outline at the same 1.25px stroke, so a screen never mixes weights.",
    set: {
      title: "Icon set",
      text: "The docs and registry use IconMCP outline icons (MIT), installed with the components as the `icons` item. You can use any icon set or font you like.",
    },
    weights: {
      title: "Variant",
      text: "Outline everywhere. A selected or on state comes from the element around the icon: the active nav item's background, a pressed button's fill. Two icons can also fill, because their filled shape is the state: a star and a heart.",
      head: ["Variant", "Use for"],
      rows: [
        ["outline", "Every icon, in every state."],
        ["`filled`", "Only `IconStar` and `IconHeart`: rated, favorited, liked, saved. The off state is the same icon without `filled`."],
      ],
      never: "Never pass `stroke` or `strokeWidth`, never fill any other icon, and never draw an icon by hand; add it to the manifest instead.",
      demo: "An active nav item and an inactive one use the same outline icon; only the item's background and the icon color change. A liked heart beside an unliked one.",
    },
    sizes: {
      title: "Sizes",
      text: "12px next to badge text, 16px in inputs, menus and `sm`, `md` and `lg` controls, 20px in `xl` controls and navigation.",
      head: ["Size", "Where"],
      rows: [
        ["12px", "Badges, next to `font-size-xs` text."],
        ["16px", "Inputs, selects, menu items, and `sm`, `md` and `lg` controls."],
        ["20px", "`xl` controls, and navigation such as the sidebar and the tab bar."],
      ],
      note: "Icon size follows the control's `size`, not the pointer type or the screen width. Any other size, such as an empty state, needs a design decision and must be a multiple of 4px.",
    },
    color: {
      title: "Color",
      text: "Icons take the icon color tokens, or the on-color tokens on a solid fill. Never a hardcoded fill.",
    },
    code: {
      title: "In code",
      text: "Always pass `size`. Import the `Icon`-prefixed names from `@/lib/icons`; they work in both Server and client components.",
      note: "The stroke is 1.25px at every size; the component sets it from `size`. This is the set the docs and registry use, but any icon set or icon font works: the components take any SVG-capable React node.",
    }
  },
  vi: {
    title: "Icon",
    description: "Một bộ icon, một biến thể, ba cỡ.",
    intro:
      "Một bộ icon, một biến thể, ba cỡ. Mọi icon đều là outline với cùng nét 1.25px, nên một màn hình không trộn nhiều độ đậm.",
    set: {
      title: "Bộ icon",
      text: "Docs và registry dùng icon outline của IconMCP (MIT), cài cùng component qua mục `icons`. Bạn có thể dùng bất kỳ bộ icon hay font nào bạn muốn.",
    },
    weights: {
      title: "Biến thể",
      text: "Dùng outline ở mọi nơi. Trạng thái đang chọn hoặc đang bật nằm ở phần tử bao quanh icon: nền của mục nav đang mở, nền của nút đang bấm. Hai icon còn có thể tô đặc, vì hình đã tô chính là trạng thái: ngôi sao và trái tim.",
      head: ["Biến thể", "Dùng cho"],
      rows: [
        ["outline", "Mọi icon, ở mọi trạng thái."],
        ["`filled`", "Chỉ `IconStar` và `IconHeart`: đã đánh giá, đã yêu thích, đã thích, đã lưu. Trạng thái tắt là cùng icon đó không có `filled`."],
      ],
      never: "Không truyền `stroke` hay `strokeWidth`, không tô icon nào khác, và không tự vẽ icon; hãy thêm nó vào manifest.",
      demo: "Mục nav đang mở và mục chưa mở dùng cùng icon outline; chỉ nền của mục và màu icon đổi. Một trái tim đã thích đứng cạnh một trái tim chưa thích.",
    },
    sizes: {
      title: "Kích thước",
      text: "12px cạnh chữ trong badge, 16px trong input, menu và control cỡ `sm`, `md` hoặc `lg`, 20px trong control cỡ `xl` và điều hướng.",
      head: ["Cỡ", "Ở đâu"],
      rows: [
        ["12px", "Badge, cạnh chữ `font-size-xs`."],
        ["16px", "Input, select, mục menu, và control `sm`, `md` và `lg`."],
        ["20px", "Control `xl`, và điều hướng như sidebar và tab bar."],
      ],
      note: "Cỡ icon đi theo `size` của control, không theo loại con trỏ hay độ rộng màn hình. Cỡ khác, ví dụ trong trạng thái trống, cần được designer quyết định và phải là bội của 4px.",
    },
    color: {
      title: "Màu",
      text: "Icon lấy màu từ các token icon, hoặc token on-color khi nằm trên nền đặc. Không viết cứng màu fill.",
    },
    code: {
      title: "Trong code",
      text: "Luôn truyền `size`. Import tên có tiền tố `Icon` từ `@/lib/icons`; chúng dùng được trong cả Server và client components.",
      note: "Nét là 1.25px ở mọi cỡ; component tự đặt nét từ `size`. Đây là bộ mà docs và registry dùng, nhưng bất kỳ bộ icon hay icon font nào cũng dùng được: component nhận bất kỳ node React nào vẽ được SVG.",
    }
  },
}

export const ICON_SIZES = [12, 16, 20]

export function iconographyDoc(lang: Lang): Doc {
  const c = copy[lang]
  return {
    path: "/docs/iconography",
    title: c.title,
    description: c.description,
    intro: c.intro,
    sections: [
      {
        id: "icon-set",
        title: c.set.title,
        blocks: [{ type: "p", text: c.set.text }],
      },
      {
        id: "weights",
        title: c.weights.title,
        blocks: [
          { type: "p", text: c.weights.text },
          { type: "table", head: c.weights.head, rows: c.weights.rows },
          { type: "demo", id: "icon-weights", text: c.weights.demo },
          { type: "p", text: c.weights.never },
        ],
      },
      {
        id: "sizes",
        title: c.sizes.title,
        blocks: [
          { type: "p", text: c.sizes.text },
          { type: "table", head: c.sizes.head, rows: c.sizes.rows },
          { type: "demo", id: "icon-sizes", text: "" },
          { type: "p", text: c.sizes.note },
        ],
      },
      {
        id: "color",
        title: c.color.title,
        blocks: [{ type: "p", text: c.color.text }],
      },
      {
        id: "in-code",
        title: c.code.title,
        blocks: [
          { type: "p", text: c.code.text },
          {
            type: "code",
            lang: "tsx",
            code: [
              'import { IconHome } from "@/lib/icons"',
              "",
              '<IconHome size={20} aria-hidden />',
            ].join("\n"),
          },
          { type: "p", text: c.code.note },
        ],
      },
    ],
  }
}
