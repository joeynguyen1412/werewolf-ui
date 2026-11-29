import type { Lang } from "@/lib/i18n";

/**
 * Translations of PREVIEW_LABELS (apps/docs/lib/previews.ts), keyed component, prop, value, from section 13 of
 * docs/plans/2026-10-08-docs-site-copy-vi.md. English reads PREVIEW_LABELS itself. Units (8 px, 200 ms) and the
 * preview's sample item names (Apricot, Editor) stay as they are in both languages.
 */
export type PreviewLabels = Record<
  string,
  Record<string, Record<string, string>>
>;

const WEEK_START = { "0": "Chủ nhật", "1": "Thứ hai" };
const NONE = "Không có";
const HUES: Record<string, string> = {
  gray: "Xám",
  red: "Đỏ",
  orange: "Cam",
  yellow: "Vàng",
  green: "Xanh lá",
  teal: "Xanh ngọc",
  blue: "Xanh dương",
  purple: "Tím",
  pink: "Hồng",
};

const vi: PreviewLabels = {
  chart: { dataset: { standard: "Tiêu chuẩn", missing: "Thiếu giá trị", signed: "Giá trị âm và dương", eight: "Tám chuỗi" }, weekStartsOn: { "0": "Chủ nhật", "1": "Thứ hai" } },
  "context-menu": { items: { actions: "Thao tác", checkbox: "Mục chọn nhiều", radio: "Mục chọn một" } },
  "bottom-nav": { destinations: { "3": "3 điểm đến", "4": "4 điểm đến", "5": "5 điểm đến" } },
  rating: { display: { false: "Nhập điểm", true: "Chỉ xem" } },
  sidebar: { variant: { default: "Mặc định", panel: "Panel có logo" } },
  "toggle-group": {
    type: { single: "Một lựa chọn", multiple: "Nhiều lựa chọn" },
    dir: { ltr: "Trái sang phải", rtl: "Phải sang trái" },
  },
  toolbar: { dir: { ltr: "Trái sang phải", rtl: "Phải sang trái" } },
  tree: { selectionMode: { none: "Không chọn", single: "Một mục", multiple: "Nhiều mục" } },
  calendar: {
    weekStartsOn: WEEK_START,
    captionLayout: { label: "Chỉ tên", dropdown: "Tháng và năm", "dropdown-months": "Tháng", "dropdown-years": "Năm" },
  },
  "date-picker": { weekStartsOn: WEEK_START },
  field: { control: { text: "Chữ", date: "Ngày", time: "Giờ" } },
  checkbox: {
    checked: { false: "Tắt", true: "Bật", indeterminate: "Hỗn hợp" },
  },
  combobox: { defaultValue: { none: NONE } },
  "phone-input": {
    defaultCountry: { US: "Hoa Kỳ (+1)", VN: "Việt Nam (+84)", GB: "Vương quốc Anh (+44)", JP: "Nhật Bản (+81)" },
  },
  select: {
    dir: { ltr: "Trái sang phải", rtl: "Phải sang trái" },
    defaultValue: { none: NONE },
  },
  token: {
    swatch: {
      none: NONE,
      ...Object.fromEntries(
        Object.entries(HUES).map(([hue, label]) => [
          `var(--color-${hue})`,
          label,
        ]),
      ),
    },
  },
};

export const previewLabels: Record<Lang, PreviewLabels> = { en: {}, vi };
