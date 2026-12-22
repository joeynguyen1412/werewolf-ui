import type { Lang } from "@/lib/i18n"
import { MOTION_PAIRS } from "@/lib/motion-pairs"
import type { Doc, Translated } from "./types"

type Copy = {
  title: string
  description: string
  intro: string
  tokens: {
    title: string
    text: string
    head: string[]
    uses: Record<string, string>
    demo: string
    pairs: string
  }
  jobs: { title: string; text: string; head: string[]; rows: string[][] }
  arrives: { title: string; text: string; how: string }
  reduced: { title: string; text: string; leak: string }
  recipes: {
    title: string
    text: string
    icon: string
    iconText: string
    row: string
    rowText: string
    seat: string
    seatText: string
  }
  still: { title: string; items: string[] }
  checks: { title: string; items: string[] }
}

const copy: Translated<Copy> = {
  en: {
    title: "Motion",
    description: "Which duration and easing to use for each kind of change, what stays under reduced motion, and three patterns to copy.",
    intro:
      "Motion shows what changed and where it went. It is short, it follows an action, and it stops when the user asks for less of it.",
    tokens: {
      title: "Durations and easings",
      text: "Pick the row by what the element does. Values come from the token build.",
      head: ["Duration", "Value", "Easing", "Use for"],
      uses: {
        fast: "Hover, press, small state changes, tooltips, icons that swap.",
        medium: "Menus, popovers and rows that open.",
        slow: "Dialogs and side sheets.",
        tactile: "A part that latches: the Switch thumb, the RadioGroup dot.",
        seat: "A mark that slides: the selected tab, a Progress fill.",
        spring: "A bottom Sheet. Web only.",
      },
      demo: "Six dots cross a track, one for each duration and its easing. Play runs them, at full or quarter speed, and a switch shows what is left under reduced motion.",
      pairs:
        "`ease-tactile`, `ease-seat` and `ease-spring` belong to the duration of the same name. Things that leave use `ease-exit`, one step faster than they arrived.",
    },
    jobs: {
      title: "Which motion for which change",
      text: "Six kinds of change cover the interface.",
      head: ["Change", "Motion", "Classes"],
      rows: [
        [
          "Hover, press",
          "Colors and the overlay fade; a press shrinks a little",
          "`transition-control duration-fast ease-standard motion-safe:active:scale-pressed`",
        ],
        [
          "Something arrives",
          "Fades in and moves a short way",
          "`transition-[opacity,scale] duration-medium ease-enter starting:opacity-0 motion-safe:starting:scale-95`",
        ],
        ["Something leaves", "Fades and shrinks, slides or folds", "`data-[state=closed]:animate-exit-scale`"],
        ["A row or a bar opens", "Opens its own space, so what sits below moves with it", "`Reveal`"],
        ["An icon or a label changes", "The old and the new cross-fade in one place", "`MarkSwap`"],
        ["A selection moves", "One mark slides to the new item", "`useIndicatorBox`"],
      ],
    },
    arrives: {
      title: "Only what arrives moves",
      text: "A `starting:` style also runs when the page first draws. Without care, a conversation fades in every old message and a panel that is open by default pushes the page down.",
      how: "Components mark what was there at the first render with `data-initial` and write the entrance as `not-data-initial:starting:*`. In your own code, `useInitial` gives you the value for that attribute.",
    },
    reduced: {
      title: "Reduced motion",
      text: "When the user asks for reduced motion, movement goes and fades stay: no slides, no press scale, no loops. Put movement behind `motion-safe:` and leave opacity and color outside it.",
      leak: "Watch the duration. If the transition is behind `motion-safe:` and the duration is not, reduced motion keeps the duration alone, and CSS then animates every property. Start from `transition-none`.",
    },
    recipes: {
      title: "Three patterns to copy",
      text: "The helpers come with every component, in the `utils` item, for React and Vue. They are on the registry now and arrive in the CLI with the next version.",
      icon: "Swap an icon",
      iconText:
        "Name the state in `mark`. Marks shown so far stay mounted in one cell, so nothing around the icon shifts. Say the state in words outside it.",
      row: "Open a row",
      rowText:
        "Keep `Reveal` mounted and change `open`. In a parent with a gap, take the gap back with a negative margin and pad the content, so nothing jumps at the end.",
      seat: "Slide a selection",
      seatText:
        "The hook measures the selected item. The mark slides only when the selection moves to another item, never on the first render or a resize.",
    },
    still: {
      title: "What stays still",
      items: [
        "Anything the keyboard does many times a day: a command palette opens at once.",
        "Numbers and charts: values show, they do not count up.",
        "Cards and rows on hover: the surface changes, the size does not.",
        "Page backgrounds and decoration in an app screen.",
      ],
    },
    checks: {
      title: "Check it",
      items: [
        "`npx werewolf-ui lint` warns with `WW_MOTION` about raw durations, bouncing loops, a hover that scales and movement without `motion-safe:`.",
        "`npx werewolf-ui check <url>` loads the page once more with reduced motion on and reports `reduced-motion` for anything that still moves.",
        "Both arrive with the next CLI version.",
      ],
    },
  },
  vi: {
    title: "Chuyển động",
    description: "Dùng duration và easing nào cho từng kiểu thay đổi, phần nào còn lại khi giảm chuyển động, và ba mẫu để chép.",
    intro: "Chuyển động cho thấy cái gì vừa đổi và nó đi đâu. Nó ngắn, đi sau một thao tác, và dừng khi người dùng muốn ít hơn.",
    tokens: {
      title: "Duration và easing",
      text: "Chọn dòng theo việc phần tử đang làm. Giá trị lấy từ bản build token.",
      head: ["Duration", "Giá trị", "Easing", "Dùng cho"],
      uses: {
        fast: "Hover, nhấn, đổi trạng thái nhỏ, tooltip, icon đổi chỗ cho nhau.",
        medium: "Menu, popover và hàng mở ra.",
        slow: "Dialog và sheet bên cạnh.",
        tactile: "Phần chốt lại: nút Switch, chấm RadioGroup.",
        seat: "Dấu trượt: tab đang chọn, phần đã chạy của Progress.",
        spring: "Sheet ở cạnh dưới. Chỉ có trên web.",
      },
      demo: "Sáu chấm chạy ngang một rãnh, mỗi chấm một duration với easing của nó. Nút Chạy cho chúng chạy ở tốc độ thường hoặc một phần tư, và một công tắc cho thấy phần còn lại khi giảm chuyển động.",
      pairs:
        "`ease-tactile`, `ease-seat` và `ease-spring` đi với duration cùng tên. Thứ rời đi dùng `ease-exit`, nhanh hơn một bậc so với lúc đến.",
    },
    jobs: {
      title: "Thay đổi nào, chuyển động nào",
      text: "Sáu kiểu thay đổi là đủ cho cả giao diện.",
      head: ["Thay đổi", "Chuyển động", "Class"],
      rows: [
        [
          "Hover, nhấn",
          "Màu và lớp phủ mờ dần; khi nhấn thì thu lại một chút",
          "`transition-control duration-fast ease-standard motion-safe:active:scale-pressed`",
        ],
        [
          "Có thứ xuất hiện",
          "Hiện dần và dịch một đoạn ngắn",
          "`transition-[opacity,scale] duration-medium ease-enter starting:opacity-0 motion-safe:starting:scale-95`",
        ],
        ["Có thứ rời đi", "Mờ dần rồi thu nhỏ, trượt hoặc gấp lại", "`data-[state=closed]:animate-exit-scale`"],
        ["Một hàng hay một thanh mở ra", "Tự mở chỗ của nó, nên phần bên dưới trượt theo", "`Reveal`"],
        ["Icon hoặc nhãn đổi", "Cái cũ và cái mới mờ chéo tại một chỗ", "`MarkSwap`"],
        ["Lựa chọn chuyển sang mục khác", "Một dấu trượt tới mục mới", "`useIndicatorBox`"],
      ],
    },
    arrives: {
      title: "Chỉ thứ mới đến mới chuyển động",
      text: "Style `starting:` cũng chạy khi trang vẽ lần đầu. Nếu không để ý, mở một hội thoại sẽ làm mọi tin cũ hiện dần, và một panel mở sẵn sẽ đẩy trang xuống.",
      how: "Component đánh dấu những gì có từ lần render đầu bằng `data-initial` và viết hiệu ứng xuất hiện là `not-data-initial:starting:*`. Trong code của bạn, `useInitial` cho giá trị của thuộc tính đó.",
    },
    reduced: {
      title: "Giảm chuyển động",
      text: "Khi người dùng muốn giảm chuyển động, phần dịch chuyển mất đi, phần mờ dần ở lại: không trượt, không thu khi nhấn, không lặp. Đặt phần dịch chuyển sau `motion-safe:`, để opacity và màu bên ngoài.",
      leak: "Để ý duration. Nếu transition nằm sau `motion-safe:` mà duration thì không, chế độ giảm chuyển động chỉ giữ lại duration, và CSS khi đó chạy mọi thuộc tính. Hãy bắt đầu từ `transition-none`.",
    },
    recipes: {
      title: "Ba mẫu để chép",
      text: "Các hàm hỗ trợ đi kèm mọi component, trong mục `utils`, cho React và Vue. Registry đã có, còn CLI sẽ có ở phiên bản tới.",
      icon: "Đổi icon",
      iconText:
        "Đặt tên trạng thái trong `mark`. Những icon đã hiện vẫn nằm trong cùng một ô, nên xung quanh không xê dịch. Nói trạng thái bằng chữ ở bên ngoài.",
      row: "Mở một hàng",
      rowText:
        "Giữ `Reveal` luôn được render và đổi `open`. Nếu phần tử cha có gap, lấy lại gap bằng margin âm và thêm padding cho nội dung, để cuối chuyển động không bị giật.",
      seat: "Trượt lựa chọn",
      seatText:
        "Hook này đo mục đang chọn. Dấu chỉ trượt khi lựa chọn chuyển sang mục khác, không trượt ở lần render đầu hay khi đổi kích thước.",
    },
    still: {
      title: "Những gì đứng yên",
      items: [
        "Việc bàn phím làm nhiều lần mỗi ngày: command palette mở ngay.",
        "Con số và biểu đồ: giá trị hiện ra, không đếm lên.",
        "Card và hàng khi hover: bề mặt đổi, kích thước thì không.",
        "Nền trang và chi tiết trang trí trong màn hình ứng dụng.",
      ],
    },
    checks: {
      title: "Kiểm tra",
      items: [
        "`npx werewolf-ui lint` cảnh báo `WW_MOTION` khi gặp duration viết tay, vòng lặp nảy, hover phóng to và dịch chuyển thiếu `motion-safe:`.",
        "`npx werewolf-ui check <url>` tải trang thêm một lần ở chế độ giảm chuyển động và báo `reduced-motion` nếu còn thứ di chuyển.",
        "Cả hai có trong phiên bản CLI tới.",
      ],
    },
  },
}

const REDUCED = [
  "// The fade stays, the slide goes",
  '<div className="transition-opacity duration-medium ease-enter motion-safe:transition-[opacity,translate]">...</div>',
  "",
  "// Only movement: nothing is left to animate",
  '<IconChevronDown size={16} className="transition-none motion-safe:transition-transform duration-medium ease-standard" />',
].join("\n")

const SWAP = [
  'import { MarkSwap } from "@/lib/mark-swap"',
  "",
  '<MarkSwap mark={saved ? "saved" : "draft"}>',
  "  {saved ? <IconCheck size={16} aria-hidden /> : <IconPencil size={16} aria-hidden />}",
  "</MarkSwap>",
  '<span className="sr-only">{saved ? "Saved" : "Draft"}</span>',
].join("\n")

const ROW = [
  'import { Reveal } from "@/lib/reveal"',
  "",
  '<div className="flex flex-col gap-sm">',
  "  <Filters />",
  '  <Reveal open={selected.length > 0} className="-mt-sm *:pt-sm">',
  "    <SelectionBar rows={selected} />",
  "  </Reveal>",
  "</div>",
].join("\n")

const SEAT = [
  'import { indicatorStyle, useIndicatorBox } from "@/lib/indicator"',
  "",
  "const list = useRef<HTMLDivElement>(null)",
  'const { box, slide } = useIndicatorBox(list, { selected: \'[aria-pressed="true"]\', items: "button" })',
  "",
  '<div ref={list} className="relative flex">',
  "  {box && (",
  "    <span",
  '      aria-hidden="true"',
  "      style={indicatorStyle(box, slide)}",
  '      className="absolute inset-y-0 left-0 rounded-element bg-accent-muted transition-none motion-safe:transition-[translate,width] duration-seat ease-seat"',
  "    />",
  "  )}",
  "  {views.map((view) => <ViewButton key={view.id} view={view} />)}",
  "</div>",
].join("\n")

export function motionDoc(lang: Lang, tokens: Record<string, string>): Doc {
  const c = copy[lang]
  const get = (name: string) => {
    if (!(name in tokens)) throw new Error(`token ${name} is missing from the build`)
    return String(tokens[name])
  }
  return {
    path: "/docs/motion",
    title: c.title,
    description: c.description,
    intro: c.intro,
    sections: [
      {
        id: "tokens",
        title: c.tokens.title,
        blocks: [
          { type: "p", text: c.tokens.text },
          { type: "demo", id: "motion-timing", text: c.tokens.demo },
          {
            type: "table",
            head: c.tokens.head,
            rows: MOTION_PAIRS.map(([duration, ease]) => [
              `\`duration-${duration}\``,
              get(`duration-${duration}`),
              `\`ease-${ease}\``,
              c.tokens.uses[duration],
            ]),
          },
          { type: "p", text: c.tokens.pairs },
        ],
      },
      {
        id: "changes",
        title: c.jobs.title,
        blocks: [
          { type: "p", text: c.jobs.text },
          { type: "table", head: c.jobs.head, rows: c.jobs.rows },
        ],
      },
      {
        id: "arrivals",
        title: c.arrives.title,
        blocks: [
          { type: "p", text: c.arrives.text },
          { type: "p", text: c.arrives.how },
        ],
      },
      {
        id: "reduced-motion",
        title: c.reduced.title,
        blocks: [
          { type: "p", text: c.reduced.text },
          { type: "p", text: c.reduced.leak },
          { type: "code", lang: "tsx", code: REDUCED },
        ],
      },
      {
        id: "patterns",
        title: c.recipes.title,
        blocks: [{ type: "p", text: c.recipes.text }],
        sections: [
          {
            id: "swap-icon",
            title: c.recipes.icon,
            blocks: [
              { type: "p", text: c.recipes.iconText },
              { type: "code", lang: "tsx", code: SWAP },
            ],
          },
          {
            id: "open-row",
            title: c.recipes.row,
            blocks: [
              { type: "p", text: c.recipes.rowText },
              { type: "code", lang: "tsx", code: ROW },
            ],
          },
          {
            id: "slide-selection",
            title: c.recipes.seat,
            blocks: [
              { type: "p", text: c.recipes.seatText },
              { type: "code", lang: "tsx", code: SEAT },
            ],
          },
        ],
      },
      {
        id: "still",
        title: c.still.title,
        blocks: [{ type: "list", items: c.still.items }],
      },
      {
        id: "checks",
        title: c.checks.title,
        blocks: [{ type: "list", items: c.checks.items }],
      },
    ],
  }
}
