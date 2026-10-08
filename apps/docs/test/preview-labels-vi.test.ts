import { describe, expect, test } from "vitest";

import { previewLabels } from "@/lib/dictionaries/preview-labels";
import { PREVIEW_LABELS } from "@/lib/previews";

const vi = previewLabels.vi;
const UNIT = /^\d+ (px|s|ms)$/;
// Item names the preview renders (fruits, roles) follow its English sample content (copy file, section 13).
const isSampleItem = (component: string, prop: string, value: string) =>
  prop === "defaultValue" &&
  (component === "combobox" || component === "select") &&
  value !== "none";

describe("Vietnamese preview labels", () => {
  test("every label in PREVIEW_LABELS has a Vietnamese version, except units and sample item names", () => {
    const missing: string[] = [];
    for (const [component, props] of Object.entries(PREVIEW_LABELS))
      for (const [prop, labels] of Object.entries(props))
        for (const [value, label] of Object.entries(labels)) {
          if (UNIT.test(label) || isSampleItem(component, prop, value))
            continue;
          if (!vi[component]?.[prop]?.[value])
            missing.push(`previews.${component}.${prop}.${value}`);
        }
    expect(missing).toEqual([]);
  });

  test("no Vietnamese label points at a value PREVIEW_LABELS does not have", () => {
    const stale: string[] = [];
    for (const [component, props] of Object.entries(vi))
      for (const [prop, labels] of Object.entries(props))
        for (const value of Object.keys(labels))
          if (PREVIEW_LABELS[component]?.[prop]?.[value] === undefined)
            stale.push(`previews.${component}.${prop}.${value}`);
    expect(stale).toEqual([]);
  });

  test("labels match the copy file", () => {
    expect(vi.calendar.weekStartsOn).toEqual({
      "0": "Chủ nhật",
      "1": "Thứ hai",
    });
    expect(vi.checkbox.checked).toEqual({
      false: "Tắt",
      true: "Bật",
      indeterminate: "Hỗn hợp",
    });
    expect(vi.select.dir).toEqual({
      ltr: "Trái sang phải",
      rtl: "Phải sang trái",
    });
    expect(vi.token.swatch["var(--color-teal)"]).toBe("Xanh ngọc");
    expect(vi.token.swatch.none).toBe("Không có");
  });

  test("English keeps reading PREVIEW_LABELS", () => {
    expect(previewLabels.en).toEqual({});
  });
});
