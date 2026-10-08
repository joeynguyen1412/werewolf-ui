import type { Lang } from "@/lib/i18n"
import { format } from "@/lib/dictionaries"
import type { Doc, Translated } from "./types"

type Card = { title: string; text: string }

export type HomeCopy = {
  h1: string
  subhead: string
  secondary: string
  demo: string
  demoUi: {
    card: {
      title: string
      description: string
      name: string
      namePlaceholder: string
      notifications: string
      cancel: string
      save: string
    }
    table: {
      invoice: string
      status: string
      amount: string
      paid: string
      due: string
    }
    dialog: {
      trigger: string
      title: string
      description: string
      cancel: string
      confirm: string
    }
  }
  inside: { title: string; cards: Card[] }
  agents: { title: string; text: string; link: string; coming: string }
  maker: { title: string; text: string; quote: string }
  cta: string
}

const copy: Translated<HomeCopy> = {
  en: {
    h1: "Your agent writes the UI. Werewolf makes it look designed.",
    subhead:
      "Vibe coding a product? Plug Werewolf in once and your agent builds every screen from the same tokens, theme and components, with docs written for it to read. It looks right from the first screen, not after a redesign.",
    secondary: "Browse components",
    demo: "Change the accent in the header. This screen, and the whole site, re-themes in light and dark.",
    demoUi: {
      card: {
        title: "Workspace",
        description: "Settings for your team.",
        name: "Name",
        namePlaceholder: "Acme",
        notifications: "Email notifications",
        cancel: "Cancel",
        save: "Save",
      },
      table: {
        invoice: "Invoice",
        status: "Status",
        amount: "Amount",
        paid: "Paid",
        due: "Due",
      },
      dialog: {
        trigger: "Delete workspace",
        title: "Delete this workspace?",
        description: "This can't be undone.",
        cancel: "Cancel",
        confirm: "Delete",
      },
    },
    inside: {
      title: "What's inside",
      cards: [
        {
          title: "Tokens named for their job",
          text: "Names like `text-secondary` or `background-raised` tell your agent where a color goes, so it doesn't guess.",
        },
        {
          title: "One accent, a full theme",
          text: "Pick one color and get every token for light and dark mode. Text and borders are checked for contrast before the theme builds.",
        },
        {
          title: "{count} React components",
          text: "Forms, overlays, navigation, tables and more. They only use the tokens, and a test blocks hardcoded colors and spacing.",
        },
        {
          title: "Every platform",
          text: "CSS variables, a Tailwind theme, JSON, SwiftUI and Jetpack Compose from the same tokens.",
        },
      ],
    },
    agents: {
      title: "Built for coding agents",
      text: "Werewolf ships a design skill: a rules file your agent reads before it writes UI. Type, spacing, surfaces and motion, each rule with one thing to write and one to avoid.",
      link: "Read the design skill",
      coming:
        "Coming: a CLI to set up tokens and add components, and an MCP server so agents can look up tokens in the chat.",
    },
    maker: {
      title: "Who makes it",
      text: "Made by Joey Nguyen, a product designer with 6 years in UX/UI.",
      quote:
        "I made Werewolf for people who build with AI agents. You bring the idea, and Werewolf gives your agent a system to follow, so it looks designed from the first screen.",
    },
    cta: "Plug it in once. Every screen your agent writes after that looks like part of the same product.",
  },
  vi: {
    h1: "Agent viết UI. Werewolf giúp nó trông như có designer làm.",
    subhead:
      "Bạn đang vibe code một sản phẩm? Cắm Werewolf vào một lần, agent sẽ dựng mọi màn hình từ cùng một bộ token, theme và component, kèm tài liệu viết sẵn cho nó đọc. Sản phẩm trông chuẩn ngay từ màn hình đầu tiên, không phải đợi làm lại.",
    secondary: "Xem các component",
    demo: "Đổi màu accent trên header. Màn hình này, và cả trang, đổi theme theo, ở cả chế độ sáng lẫn tối.",
    demoUi: {
      card: {
        title: "Workspace",
        description: "Cài đặt cho team của bạn.",
        name: "Tên",
        namePlaceholder: "Acme",
        notifications: "Thông báo qua email",
        cancel: "Hủy",
        save: "Lưu",
      },
      table: {
        invoice: "Hóa đơn",
        status: "Trạng thái",
        amount: "Số tiền",
        paid: "Đã trả",
        due: "Đến hạn",
      },
      dialog: {
        trigger: "Xóa workspace",
        title: "Xóa workspace này?",
        description: "Không thể hoàn tác.",
        cancel: "Hủy",
        confirm: "Xóa",
      },
    },
    inside: {
      title: "Có gì bên trong",
      cards: [
        {
          title: "Token đặt tên theo việc nó làm",
          text: "Tên như `text-secondary` hay `background-raised` cho agent biết màu đó đặt ở đâu, nên nó không phải đoán.",
        },
        {
          title: "Một màu accent, đủ cả theme",
          text: "Chọn một màu là có đủ token cho chế độ sáng và tối. Chữ và viền được kiểm tra độ tương phản trước khi theme được build.",
        },
        {
          title: "{count} component React",
          text: "Form, overlay, điều hướng, bảng và nhiều thứ khác. Component chỉ dùng token, và có test chặn màu hay khoảng cách viết cứng.",
        },
        {
          title: "Dùng được trên mọi nền tảng",
          text: "CSS variables, theme Tailwind, JSON, SwiftUI và Jetpack Compose, tất cả từ cùng một bộ token.",
        },
      ],
    },
    agents: {
      title: "Làm cho người code bằng agent",
      text: "Werewolf có sẵn một design skill: file luật để agent đọc trước khi viết UI. Gồm chữ, khoảng cách, bề mặt và chuyển động, mỗi luật có một cách nên viết và một cách nên tránh.",
      link: "Đọc design skill",
      coming: "Sắp có: CLI để cài token và thêm component, và MCP server để agent tra token ngay trong chat.",
    },
    maker: {
      title: "Ai làm ra",
      text: "Joey Nguyen làm ra Werewolf. Joey là product designer, đã làm UX/UI 6 năm.",
      quote:
        "Mình làm Werewolf cho những ai build sản phẩm bằng AI agent. Bạn lo ý tưởng, còn Werewolf cho agent một hệ thống để làm theo, nên sản phẩm trông chuẩn ngay từ màn hình đầu.",
    },
    cta: "Cắm vào một lần. Từ đó, màn hình nào agent viết ra cũng trông như cùng một sản phẩm.",
  },
}

export const homeCopy = (lang: Lang): HomeCopy => copy[lang]

/** The home page as a Doc, for its Markdown version. The count comes from registry.json. */
export function homeDoc(lang: Lang, componentCount: number, labels: { getStarted: string }): Doc {
  const c = copy[lang]
  return {
    path: "/",
    title: c.h1,
    description: "",
    intro: c.subhead,
    sections: [
      {
        id: "inside",
        title: c.inside.title,
        blocks: [
          {
            type: "list",
            items: c.inside.cards.map((card) => `**${format(card.title, { count: componentCount })}.** ${card.text}`),
          },
        ],
      },
      {
        id: "agents",
        title: c.agents.title,
        blocks: [
          { type: "p", text: c.agents.text },
          { type: "p", text: `[${c.agents.link}](/docs/design-skill)` },
          { type: "p", text: c.agents.coming },
        ],
      },
      {
        id: "maker",
        title: c.maker.title,
        blocks: [
          { type: "p", text: c.maker.text },
          { type: "p", text: c.maker.quote },
        ],
      },
      {
        id: "get-started",
        title: labels.getStarted,
        blocks: [
          { type: "p", text: c.cta },
          { type: "p", text: `[${labels.getStarted}](/docs/installation)` },
        ],
      },
    ],
  }
}
