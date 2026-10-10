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
    description: "One icon set, two weights, three sizes.",
    intro:
      "One icon set, two weights, three sizes. Mixing weights is the fastest way to make a screen look unfinished, so only regular and fill are allowed.",
    set: {
      title: "Icon set",
      text: "Phosphor Icons only. The set is MIT licensed.",
    },
    weights: {
      title: "Weights",
      text: "`regular` everywhere. `fill` only for a selected or on state, with the off state in `regular` of the same icon.",
      head: ["Weight", "Use for"],
      rows: [
        ["`regular`", "The default for every icon."],
        ["`fill`", "A selected or on state: the active nav item, a toggled icon button, a filled star."],
      ],
      never: "Never use `thin`, `light`, `bold` or `duotone`.",
      demo: "An active nav item uses the filled icon and an inactive one uses the regular icon of the same shape.",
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
      text: "Always pass `size` and `weight`. Import the `Icon`-suffixed names, from the `ssr` entry in Server Components.",
      note: "Don't rely on the 1em default, and don't use `IconContext`: icons from the `ssr` entry can't read it, so a default set there is silently ignored.",
    },
  },
  vi: {
    title: "Icon",
    description: "Một bộ icon, hai độ đậm, ba cỡ.",
    intro:
      "Một bộ icon, hai độ đậm, ba cỡ. Trộn nhiều độ đậm là cách nhanh nhất khiến màn hình trông như làm dở, nên chỉ dùng regular và fill.",
    set: {
      title: "Bộ icon",
      text: "Chỉ dùng Phosphor Icons. Bộ icon này dùng giấy phép MIT.",
    },
    weights: {
      title: "Độ đậm",
      text: "Dùng `regular` ở mọi nơi. Chỉ dùng `fill` cho trạng thái đang chọn hoặc đang bật, còn trạng thái tắt dùng `regular` của cùng icon đó.",
      head: ["Độ đậm", "Dùng cho"],
      rows: [
        ["`regular`", "Mặc định cho mọi icon."],
        ["`fill`", "Trạng thái đang chọn hoặc đang bật: mục nav đang mở, nút icon đang bật, ngôi sao đã tô."],
      ],
      never: "Không dùng `thin`, `light`, `bold` hay `duotone`.",
      demo: "Mục nav đang mở dùng icon fill, mục chưa mở dùng icon regular cùng hình.",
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
      text: "Luôn truyền `size` và `weight`. Import tên có hậu tố `Icon`, và dùng entry `ssr` trong Server Components.",
      note: "Đừng dựa vào mặc định 1em, và đừng dùng `IconContext`: icon từ entry `ssr` không đọc được nó, nên giá trị mặc định đặt ở đó bị bỏ qua mà không báo gì.",
    },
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
              'import { HouseIcon } from "@phosphor-icons/react" // Server Components: "@phosphor-icons/react/ssr"',
              "",
              '<HouseIcon size={20} weight="regular" aria-hidden />',
            ].join("\n"),
          },
          { type: "p", text: c.code.note },
        ],
      },
    ],
  }
}
