import type { Lang } from "@/lib/i18n"

// The playground supplies accessibility copy from the page language; these remain public component props.
export const pickerCopy = {
  en: {
    color: { "aria-label": "Brand color", areaLabel: "Saturation and brightness", hueLabel: "Hue", saturationLabel: "saturation", brightnessLabel: "brightness", hexLabel: "Hex", hexPlaceholder: "Enter hex", hexError: "Enter a valid hex color." },
    date: { placeholder: "Pick a date", rangePlaceholder: "Pick a date range", rangeStartLabel: "start of range", rangeEndLabel: "end of range" },
  },
  vi: {
    color: { "aria-label": "Màu thương hiệu", areaLabel: "Độ bão hòa và độ sáng", hueLabel: "Sắc độ", saturationLabel: "độ bão hòa", brightnessLabel: "độ sáng", hexLabel: "Mã hex", hexPlaceholder: "Nhập mã hex", hexError: "Nhập mã màu hex hợp lệ." },
    date: { placeholder: "Chọn ngày", rangePlaceholder: "Chọn khoảng ngày", rangeStartLabel: "bắt đầu khoảng ngày", rangeEndLabel: "kết thúc khoảng ngày" },
  },
} satisfies Record<Lang, { color: Record<string, string>; date: Record<string, string> }>
