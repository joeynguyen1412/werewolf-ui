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
  own: { title: string; priority: string; props: string; inside: string; cleanup: string; rules: string }
}

const copy: Translated<Copy> = {
  en: {
    title: "Iconography",
    description:
      "How icons work in Werewolf: outline by default, filled only for a selected or on state, three sizes matched to the control, color from icon tokens.",
    intro:
      "One icon set, two variants, three sizes. Mixing variants is the fastest way to make a screen look unfinished, so only outline and filled are allowed.",
    set: {
      title: "Icon set",
      text: "The docs and registry use Tabler Icons (MIT). If your app already has an icon library, use it first; you can use any icon set or icon font you like.",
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
    },
    own: {
      title: "Use your own icons",
      priority:
        "If your app already has an icon library, use it. Tabler is only what the registry ships, and nothing else in Werewolf depends on it.",
      props:
        "Props that take an icon, such as `icon`, `leadingIcon` and `trailingIcon`, accept any React node, so pass your library's icon there.",
      inside:
        "A few glyphs are drawn inside the component, such as a close button or a chevron. `add` copies the component into your project, so the file is yours: change its `@tabler/icons-react` import to your library and keep the `size` prop.",
      cleanup:
        "`add` installs `@tabler/icons-react` for components that import it. After you switch every import you can remove the package. Adding another component later brings its Tabler imports back, so swap those too.",
      rules:
        "The variants, sizes and color rules above apply to any set. If your set has no filled variant, use a different icon for the on state.",
    },
  },
  vi: {
    title: "Icon",
    description:
      "Cách dùng icon trong Werewolf: mặc định là outline, chỉ dùng bản filled cho trạng thái đang chọn hoặc đang bật, ba cỡ theo control, màu lấy từ icon token.",
    intro:
      "Một bộ icon, hai biến thể, ba cỡ. Trộn nhiều biến thể là cách nhanh nhất khiến màn hình trông như làm dở, nên chỉ dùng outline và filled.",
    set: {
      title: "Bộ icon",
      text: "Docs và registry dùng Tabler Icons (MIT). Nếu app của bạn đã có thư viện icon, hãy ưu tiên dùng nó; bạn có thể dùng bất kỳ bộ icon hay icon font nào.",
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
    },
    own: {
      title: "Dùng icon của bạn",
      priority:
        "Nếu app của bạn đã có thư viện icon, hãy dùng nó. Tabler chỉ là bộ mà registry mang theo, và không phần nào khác của Werewolf phụ thuộc vào nó.",
      props:
        "Các prop nhận icon, như `icon`, `leadingIcon` và `trailingIcon`, nhận bất kỳ node React nào, nên hãy truyền icon của thư viện bạn vào đó.",
      inside:
        "Một vài glyph được vẽ bên trong component, như nút đóng hay mũi tên. `add` chép component vào dự án của bạn nên file đó là của bạn: đổi import `@tabler/icons-react` sang thư viện của bạn và giữ prop `size`.",
      cleanup:
        "`add` cài `@tabler/icons-react` cho component có import nó. Sau khi đổi hết import, bạn có thể gỡ package. Thêm component khác về sau sẽ kéo import Tabler trở lại, nên cũng đổi chúng.",
      rules:
        "Biến thể, kích thước và quy tắc màu ở trên áp dụng cho mọi bộ icon. Nếu bộ của bạn không có biến thể filled, dùng một icon khác cho trạng thái bật.",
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
              'import { IconHome } from "@tabler/icons-react"',
              "",
              '<IconHome size={20} aria-hidden />',
            ].join("\n"),
          },
          { type: "p", text: c.code.note },
        ],
      },
      {
        id: "own-icons",
        title: c.own.title,
        blocks: [
          { type: "p", text: c.own.priority },
          { type: "p", text: c.own.props },
          {
            type: "code",
            lang: "tsx",
            code: ['import { SearchIcon } from "your-icon-library"', "", "<Button leadingIcon={<SearchIcon size={16} aria-hidden />}>Search</Button>"].join("\n"),
          },
          { type: "p", text: c.own.inside },
          {
            type: "code",
            lang: "diff",
            code: ['- import { IconX } from "@tabler/icons-react"', '+ import { CloseIcon } from "your-icon-library"', "", '- <IconX size={16} aria-hidden="true" />', '+ <CloseIcon size={16} aria-hidden="true" />'].join("\n"),
          },
          { type: "p", text: c.own.cleanup },
          { type: "p", text: c.own.rules },
        ],
      },
    ],
  }
}
