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
    description: "One icon set, two variants, three sizes.",
    intro:
      "One icon set, two variants, three sizes. Mixing variants is the fastest way to make a screen look unfinished, so only outline and filled are allowed.",
    set: {
      title: "Icon set",
      text: "The docs and registry use Tabler Icons (MIT), but you can use any icon set or font you like.",
    },
    weights: {
      title: "Variants",
      text: "Outline everywhere. The `filled` prop only for a selected or on state, with the off state in outline of the same icon.",
      head: ["Variant", "Use for"],
      rows: [
        ["outline", "The default for every icon."],
        ["`filled`", "A selected or on state: the active nav item, a toggled icon button, a filled star."],
      ],
      never: "Never change the `stroke` width; pick a different icon instead.",
      demo: "An active nav item uses the filled icon and an inactive one uses the outline icon of the same shape.",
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
      text: "Always pass `size`. Import the `Icon`-prefixed names from `@tabler/icons-react`; it works in both Server and client components.",
      note: "Don't rely on the 1.5em default width and height. This is the set the docs and registry use, but any icon set or icon font works: the components take any SVG-capable React node.",
    }
  },
  vi: {
    title: "Icon",
    description: "Một bộ icon, hai biến thể, ba cỡ.",
    intro:
      "Một bộ icon, hai biến thể, ba cỡ. Trộn nhiều biến thể là cách nhanh nhất khiến màn hình trông như làm dở, nên chỉ dùng outline và filled.",
    set: {
      title: "Bộ icon",
      text: "Docs và registry dùng Tabler Icons (MIT), nhưng bạn có thể dùng bất kỳ bộ icon hay font nào bạn muốn.",
    },
    weights: {
      title: "Biến thể",
      text: "Dùng outline ở mọi nơi. Chỉ dùng prop `filled` cho trạng thái đang chọn hoặc đang bật, còn trạng thái tắt dùng outline của cùng icon đó.",
      head: ["Biến thể", "Dùng cho"],
      rows: [
        ["outline", "Mặc định cho mọi icon."],
        ["`filled`", "Trạng thái đang chọn hoặc đang bật: mục nav đang mở, nút icon đang bật, ngôi sao đã tô."],
      ],
      never: "Không đổi độ rộng `stroke`; hãy chọn một icon khác.",
      demo: "Mục nav đang mở dùng icon filled, mục chưa mở dùng icon outline cùng hình.",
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
      text: "Luôn truyền `size`. Import tên có tiền tố `Icon` từ `@tabler/icons-react`; gói này dùng được trong cả Server và client components.",
      note: "Đừng dựa vào mặc định 1.5em cho width và height. Đây là bộ mà docs và registry dùng, nhưng bất kỳ bộ icon hay icon font nào cũng dùng được: component nhận bất kỳ node React nào vẽ được SVG.",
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
              'import { IconHome } from "@tabler/icons-react"',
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
