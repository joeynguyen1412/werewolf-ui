import type { Lang } from "@/lib/i18n"

// One sample CRM screen, drawn twice on the homepage: "before" (what an AI ships by default) and "after" (the same
// prompt with Werewolf). Both sides read this file, so they always show the same app, the same rows and the same size.

/** The design canvas both screens are drawn on. CrmFrame scales it down to the column width. */
export const CRM_CANVAS = { width: 1280, height: 800 } as const

export type LeadType = "customer" | "investor" | "lead" | "analyst"
export type LeadStatus = "contacted" | "qualified" | "proposal" | "lead" | "demo"

export type CrmContact = {
  name: string
  /** null shows the "No domain" label. */
  domain: string | null
  type: LeadType
  status: LeadStatus
  /** null is unassigned. */
  owner: string | null
  important: boolean
}

/** The ten rows on screen, in order. The heading count says 30: the rest are on later pages. */
export const CRM_CONTACTS: CrmContact[] = [
  { name: "Kestrel", domain: "kestrel.app", type: "customer", status: "contacted", owner: "Miguel Torres", important: true },
  { name: "Herics and Co", domain: null, type: "customer", status: "qualified", owner: null, important: false },
  { name: "Rnr Motorsports Inc", domain: null, type: "customer", status: "contacted", owner: null, important: false },
  { name: "Hiks Solutions", domain: null, type: "investor", status: "proposal", owner: null, important: true },
  { name: "Northwind Labs", domain: "northwind.io", type: "investor", status: "proposal", owner: "Miguel Torres", important: false },
  { name: "Brightline Studio", domain: null, type: "lead", status: "lead", owner: null, important: false },
  { name: "Capitol Financial Services", domain: null, type: "investor", status: "proposal", owner: null, important: false },
  { name: "Sigma Digital", domain: null, type: "customer", status: "demo", owner: "Miguel Torres", important: false },
  { name: "Postweb Digital", domain: null, type: "analyst", status: "contacted", owner: null, important: false },
  { name: "Wytech Ltd", domain: null, type: "analyst", status: "contacted", owner: null, important: false },
]

export const CRM_TOTAL = 30

/** The signed-in user. */
export const CRM_USER = "Miguel Torres"

export type CrmNavKey = "today" | "contacts" | "workflows" | "messages" | "activities" | "deals" | "reports" | "settings"
export type CrmListKey =
  | "all"
  | "people"
  | "companies"
  | "important"
  | "recentlyViewed"
  | "recentlyAdded"
  | "recentlyContacted"
  | "stayInTouch"
  | "removed"

export type CrmCopy = {
  app: string
  nav: Record<CrmNavKey, string>
  listsTitle: string
  lists: Record<CrmListKey, string>
  /** The list on screen. */
  current: CrmListKey
  workflowsTitle: string
  workflows: string[]
  segmentsTitle: string
  segments: string[]
  addSegment: string
  tagsTitle: string
  tags: string[]
  breadcrumb: string
  search: string
  notifications: string
  support: string
  addPerson: string
  addCompany: string
  import: string
  segmentSearch: string
  configureTable: string
  selectAll: string
  selectRow: (name: string) => string
  columns: { name: string; type: string; status: string; owner: string; privacy: string }
  types: Record<LeadType, string>
  statuses: Record<LeadStatus, string>
  noDomain: string
  unassigned: string
  sharedWithEveryone: string
  important: string
  showing: (shown: number, total: number) => string
  previous: string
  next: string
  /** The stat cards over the table. */
  stats: { total: string; customers: string; proposal: string; unassigned: string }
  statsComparison: string
  /** Read before each change by screen readers. */
  trendLabels: { up: string; down: string; flat: string }
}

const en: CrmCopy = {
  app: "Kestrel CRM",
  nav: {
    today: "Today",
    contacts: "Contacts",
    workflows: "Workflows",
    messages: "Messages",
    activities: "Activities",
    deals: "Deals",
    reports: "Reports",
    settings: "Settings",
  },
  listsTitle: "Contact list",
  lists: {
    all: "All contacts",
    people: "People",
    companies: "Companies",
    important: "Marked important",
    recentlyViewed: "Recently viewed",
    recentlyAdded: "Recently added",
    recentlyContacted: "Recently contacted",
    stayInTouch: "Stay in touch",
    removed: "Removed contacts",
  },
  current: "recentlyViewed",
  workflowsTitle: "In workflows",
  workflows: ["In any workflow", "New leads pipeline"],
  segmentsTitle: "My segments",
  segments: ["CEOs"],
  addSegment: "Add segment",
  tagsTitle: "Tags",
  tags: ["CEO", "Partner", "Q4"],
  breadcrumb: "Contacts",
  search: "Search contacts",
  notifications: "Notifications",
  support: "Support",
  addPerson: "Add person",
  addCompany: "Add company",
  import: "Import",
  segmentSearch: "Segment",
  configureTable: "Columns",
  selectAll: "Select all contacts",
  selectRow: (name) => `Select ${name}`,
  columns: { name: "Name", type: "Lead type", status: "Lead status", owner: "Owner", privacy: "Privacy" },
  types: { customer: "Customer", investor: "Investor", lead: "Lead", analyst: "Analyst" },
  statuses: { contacted: "Contacted", qualified: "Qualified", proposal: "Proposal", lead: "Lead", demo: "Demo" },
  noDomain: "No domain",
  unassigned: "Unassigned",
  sharedWithEveryone: "Everyone",
  important: "Important",
  showing: (shown, total) => `${shown} of ${total}`,
  previous: "Previous",
  next: "Next",
  stats: { total: "Total contacts", customers: "Customers", proposal: "In proposal", unassigned: "Unassigned" },
  statsComparison: "vs last week",
  trendLabels: { up: "Increased by", down: "Decreased by", flat: "No change" },
}

const vi: CrmCopy = {
  app: "Kestrel CRM",
  nav: {
    today: "Hôm nay",
    contacts: "Liên hệ",
    workflows: "Quy trình",
    messages: "Tin nhắn",
    activities: "Hoạt động",
    deals: "Giao dịch",
    reports: "Báo cáo",
    settings: "Cài đặt",
  },
  listsTitle: "Danh sách liên hệ",
  lists: {
    all: "Tất cả liên hệ",
    people: "Cá nhân",
    companies: "Công ty",
    important: "Quan trọng",
    recentlyViewed: "Xem gần đây",
    recentlyAdded: "Thêm gần đây",
    recentlyContacted: "Liên hệ gần đây",
    stayInTouch: "Giữ liên lạc",
    removed: "Đã xoá",
  },
  current: "recentlyViewed",
  workflowsTitle: "Trong quy trình",
  workflows: ["Mọi quy trình", "Pipeline lead mới"],
  segmentsTitle: "Phân khúc của tôi",
  segments: ["CEO"],
  addSegment: "Thêm phân khúc",
  tagsTitle: "Thẻ",
  tags: ["CEO", "Đối tác", "Q4"],
  breadcrumb: "Liên hệ",
  search: "Tìm liên hệ",
  notifications: "Thông báo",
  support: "Hỗ trợ",
  addPerson: "Thêm người",
  addCompany: "Thêm công ty",
  import: "Nhập",
  segmentSearch: "Phân khúc",
  configureTable: "Cột",
  selectAll: "Chọn tất cả liên hệ",
  selectRow: (name) => `Chọn ${name}`,
  columns: { name: "Tên", type: "Loại lead", status: "Trạng thái", owner: "Phụ trách", privacy: "Quyền xem" },
  types: { customer: "Khách hàng", investor: "Nhà đầu tư", lead: "Lead", analyst: "Phân tích" },
  statuses: { contacted: "Đã liên hệ", qualified: "Đủ điều kiện", proposal: "Đề xuất", lead: "Lead", demo: "Demo" },
  noDomain: "Chưa có tên miền",
  unassigned: "Chưa giao",
  sharedWithEveryone: "Mọi người",
  important: "Quan trọng",
  showing: (shown, total) => `${shown} / ${total}`,
  previous: "Trước",
  next: "Sau",
  stats: { total: "Tổng liên hệ", customers: "Khách hàng", proposal: "Gửi đề xuất", unassigned: "Chưa giao" },
  statsComparison: "so với tuần trước",
  trendLabels: { up: "Tăng", down: "Giảm", flat: "Không đổi" },
}

export function crmCopy(lang: Lang): CrmCopy {
  return lang === "vi" ? vi : en
}

/** The numbers on the stat cards, counted from the rows so both screens agree. */
export const CRM_STATS = {
  total: CRM_TOTAL,
  customers: CRM_CONTACTS.filter((contact) => contact.type === "customer").length,
  proposal: CRM_CONTACTS.filter((contact) => contact.status === "proposal").length,
  unassigned: CRM_CONTACTS.filter((contact) => contact.owner === null).length,
}
