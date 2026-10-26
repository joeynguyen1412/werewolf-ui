import { COLOR_NOTES, type ColorGroup } from "@/lib/color-groups"
import type { Lang } from "@/lib/i18n"
import { TOKEN_SECTIONS, type TokenSection } from "@/lib/token-groups"

const GROUPS: Record<ColorGroup, string> = {
  Background: "Background",
  Text: "Text",
  Icon: "Icon",
  Border: "Border",
  Overlay: "Overlay",
  Accent: "Accent",
  Charts: "Charts",
  Hues: "Hues",
  Status: "Status",
}

const VI_NOTES: Record<ColorGroup, string> = {
  Background:
    "Nền trang, card, popover và menu, input và vùng lõm, khối đảo màu. Disabled và material đang chờ duyệt: control bị tắt, và nền trong của các mức material, chỉ dùng qua tiện ích material-*.",
  Text: "Đoạn văn và tiêu đề, chữ phụ, gợi ý, nhãn bị tắt, chữ trên nền đảo.",
  Icon: "Icon cạnh chữ chính hoặc chữ phụ, icon trong control bị tắt.",
  Border: "Đường chia và viền, viền nhấn, cạnh control form (3:1), viền sáng của material, focus bàn phím.",
  Overlay:
    "Trạng thái hover và pressed trên nền trung tính, lớp làm mờ phía sau dialog. Các lớp on-solid đang chờ duyệt: hover và pressed trên accent, danger, success, warning và info, cùng viền sáng trên của material.",
  Accent: "Hành động chính, trạng thái được chọn, liên kết.",
  Charts:
    "Tám alias vai trò cho chuỗi chart. Mỗi cái theo hue ở cùng vị trí trong chartPalette. Chuỗi 1 đạt 3:1 trên page và surface ở cả hai chế độ. Gray dành cho Other và No data.",
  Hues:
    "Chín hue, mỗi hue năm token: màu đặc cho chấm trạng thái và avatar, nền mềm và viền cho badge, banner và tag, chữ trên nền mềm, và chữ trên màu đặc.",
  Status:
    "Danger, success, warning và info lấy từ red, green, yellow và blue. Success và warning là alias của hue đó. Màu đặc của danger và info là hue được làm tối vừa đủ để chữ trắng đọc được. Nền mềm, chữ và viền của chúng là alias của hue. Đây là các màu đặc duy nhất nhận chữ và icon, và chỉ với token on-* của chính chúng.",
}

export const colorCopy = {
  en: {
    intro:
      "Each token is named for its job, like `background-surface` or `text-secondary`. It has one value for light mode and one for dark, so a component that uses it follows the theme on its own.",
    description: "Color tokens named for their job, with a value for light and dark mode.",
    groupsLabel: "Color groups",
    token: "Token",
    modes: "Light / Dark",
    light: "Light",
    dark: "Dark",
    hue: "Hue",
    status: "Status",
    notes: COLOR_NOTES,
    groups: GROUPS,
  },
  vi: {
    intro:
      "Mỗi token đặt tên theo việc nó làm, như `background-surface` hay `text-secondary`. Mỗi token có một giá trị cho chế độ sáng và một cho chế độ tối, nên component dùng nó sẽ tự theo theme.",
    description: "Token màu đặt tên theo việc nó làm, mỗi token một giá trị cho chế độ sáng và tối.",
    groupsLabel: "Nhóm màu",
    token: "Token",
    modes: "Sáng / Tối",
    light: "Sáng",
    dark: "Tối",
    hue: "Sắc",
    status: "Trạng thái",
    notes: VI_NOTES,
    groups: {
      Background: "Nền",
      Text: "Chữ",
      Icon: "Icon",
      Border: "Viền",
      Overlay: "Overlay",
      Accent: "Accent",
      Charts: "Chart",
      Hues: "Sắc màu",
      Status: "Trạng thái",
    },
  },
} as const satisfies Record<Lang, {
  intro: string
  description: string
  groupsLabel: string
  token: string
  modes: string
  light: string
  dark: string
  hue: string
  status: string
  notes: Record<ColorGroup, string>
  groups: Record<ColorGroup, string>
}>

const tokenLabelsVi: Record<TokenSection, string> = {
  Spacing: "Khoảng cách",
  Size: "Kích thước",
  Radius: "Bo góc",
  "Border and focus ring": "Viền và vòng focus",
  Typography: "Kiểu chữ",
  Motion: "Chuyển động",
  Shadow: "Bóng đổ",
  "Blur and material": "Độ mờ và chất liệu",
  Opacity: "Độ đục",
  "Z-index": "Z-index",
  "Hover, pressed and disabled": "Hover, pressed và disabled",
}

export const tokenSectionLabel: Record<Lang, Record<TokenSection, string>> = {
  en: Object.fromEntries(TOKEN_SECTIONS.map((section) => [section, section])) as Record<TokenSection, string>,
  vi: tokenLabelsVi,
}

export const tokenCopy = {
  en: {
    intro:
      "Every token except colors, grouped by what it sets. Colors have their own page, [Colors](/docs/foundations/colors). A value shows for light mode only where it differs from dark.",
    pageIntro:
      "Every token except colors, grouped by what it sets. Values follow the theme and accent settings at the top of the page. Colors have their own page,",
    pageIntroTail: "; the state and material colors also show here next to their demos. A table shows dark and light only where they differ.",
    colorsLink: "Colors",
    description: "Spacing, size, radius, type, motion, shadow, blur, material and opacity tokens with their values.",
    columnToken: "token",
    columnValue: "value",
    columnDark: "dark",
    columnLight: "light",
    modeDark: "dark",
    modeLight: "light",
    sampleLine: "Invite people to your workspace",
    bar: "Bar",
    glassReadable: "Secondary text stays readable over anything behind it.",
    glassClear: "See-through glass that bends the colors at its edge. Primary text only, over Werewolf colors.",
    revenue: "Revenue is up this month.",
    updated: "Updated a moment ago",
    stateDefault: "Default",
    stateHover: "Hover",
    statePressed: "Pressed",
    stateDisabled: "Disabled",
    dangerSoft: "danger soft",
    headers: ["fill", "default", "hover", "pressed"] as const,
    play: "Play",
    motionCaption: "Each dot travels the same distance with one duration and one easing.",
    pressMe: "Press me",
    pressLead: "Press feedback:",
    pressWith: "with",
    pressAnd: "and",
    pressTail: ", plus the pressed overlay. No movement under reduced motion.",
  },
  vi: {
    intro:
      "Mọi token trừ màu, nhóm theo việc nó đặt. Màu có trang riêng, [Màu sắc](/docs/foundations/colors). Giá trị chế độ sáng chỉ hiện khi khác chế độ tối.",
    pageIntro:
      "Mọi token trừ màu, nhóm theo việc nó đặt. Giá trị theo theme và màu accent ở đầu trang. Màu có trang riêng,",
    pageIntroTail: ". Màu của trạng thái và material cũng hiện ở đây, cạnh phần minh họa. Bảng chỉ hiện sáng và tối khi hai giá trị khác nhau.",
    colorsLink: "Màu sắc",
    description: "Token khoảng cách, kích thước, bo góc, chữ, chuyển động, bóng, độ mờ, material và độ đục, cùng giá trị của chúng.",
    columnToken: "token",
    columnValue: "giá trị",
    columnDark: "tối",
    columnLight: "sáng",
    modeDark: "tối",
    modeLight: "sáng",
    sampleLine: "Mời mọi người vào workspace",
    bar: "Thanh",
    glassReadable: "Chữ phụ vẫn đọc được trên bất kỳ thứ gì phía sau.",
    glassClear: "Kính trong suốt, bẻ cong màu ở mép kính. Chỉ dùng chữ chính, trên nền màu của Werewolf.",
    revenue: "Doanh thu tăng trong tháng này.",
    updated: "Vừa cập nhật",
    stateDefault: "Mặc định",
    stateHover: "Hover",
    statePressed: "Nhấn",
    stateDisabled: "Tắt",
    dangerSoft: "danger mềm",
    headers: ["nền", "mặc định", "hover", "pressed"] as const,
    play: "Chạy",
    motionCaption: "Mỗi chấm đi cùng một quãng, với một duration và một easing.",
    pressMe: "Nhấn thử",
    pressLead: "Phản hồi khi nhấn:",
    pressWith: "với",
    pressAnd: "và",
    pressTail: ", cùng overlay pressed. Không dịch chuyển khi reduced motion.",
  },
} as const satisfies Record<Lang, {
  intro: string
  pageIntro: string
  pageIntroTail: string
  colorsLink: string
  description: string
  columnToken: string
  columnValue: string
  columnDark: string
  columnLight: string
  modeDark: string
  modeLight: string
  sampleLine: string
  bar: string
  glassReadable: string
  glassClear: string
  revenue: string
  updated: string
  stateDefault: string
  stateHover: string
  statePressed: string
  stateDisabled: string
  dangerSoft: string
  headers: readonly [string, string, string, string]
  play: string
  motionCaption: string
  pressMe: string
  pressLead: string
  pressWith: string
  pressAnd: string
  pressTail: string
}>
