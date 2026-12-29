// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { expectRovingFocus, pressKey } from "./helpers/keyboard";
import spec from "../../../components/time-picker.spec.json";
import { bindingsFor, type ComponentSpec } from "@/lib/spec";
import {
  TimePicker,
  timePickerTriggerClassNames,
} from "@/registry/werewolf/ui/time-picker";
import { Field, FieldControl, FieldLabel } from "@/registry/werewolf/ui/field";

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

const timePickerSpec = spec as ComponentSpec;

describe("TimePicker", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    container = document.createElement("div");
    document.body.append(container);
    root = createRoot(container);
  });

  afterEach(async () => {
    await act(async () => root.unmount());
    container.remove();
  });

  const trigger = () =>
    container.querySelector(
      '[data-slot="time-picker-trigger"]',
    ) as HTMLButtonElement;
  const options = (slot: string) => [
    ...document.querySelectorAll<HTMLButtonElement>(
      `[data-slot="${slot}"] [role="option"]`,
    ),
  ];

  test("shows the placeholder until a time is picked", () => {
    const out = renderToStaticMarkup(<TimePicker />);
    expect(out).toContain("Pick a time");
    expect(out).toContain("tabler-icon-clock");
  });

  test("shows a default time and submits it", async () => {
    await act(async () =>
      root.render(<TimePicker name="arrival" defaultValue="15:00" />),
    );
    expect(trigger().textContent).toBe("15:00");
    const hidden = container.querySelector(
      'input[type="hidden"]',
    ) as HTMLInputElement;
    expect(hidden.name).toBe("arrival");
    expect(hidden.value).toBe("15:00");
  });

  test("a label points at the trigger", async () => {
    await act(async () =>
      root.render(
        <Field>
          <FieldLabel>Check-in time</FieldLabel>
          <FieldControl>
            <TimePicker />
          </FieldControl>
        </Field>,
      ),
    );
    const label = container.querySelector("label")!;
    expect(label.getAttribute("for")).toBe(trigger().id);
  });

  test("shared keyboard behaviors: arrows, Home and End move focus through each column with a roving tab stop (accessibility.keyboard, time-picker.step)", async () => {
    await act(async () => root.render(<TimePicker defaultValue="14:30" minuteStep={15} />));
    await act(async () => trigger().click());
    expect(options("hour").filter((button) => button.tabIndex === 0).map((button) => button.textContent)).toEqual(["14"]);
    expect(options("minute").filter((button) => button.tabIndex === 0).map((button) => button.textContent)).toEqual(["30"]);
    await act(async () => {
      options("hour")[14].dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true, cancelable: true }));
    });
    expect(document.activeElement).toBe(options("minute")[2]);
    await act(async () => {
      options("minute")[2].dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true, cancelable: true }));
    });
    expect(document.activeElement).toBe(options("hour")[14]);
    await expectRovingFocus(options("hour"), {
      orientation: "vertical",
      loop: false,
    });
    await expectRovingFocus(options("minute"), {
      orientation: "vertical",
      loop: false,
    });
  });

  test("time-picker.wrap: ArrowUp at 00 and ArrowDown at 23 or 55 clamp without wrapping or carrying", async () => {
    await act(async () => root.render(<TimePicker />));
    await act(async () => trigger().click());
    const hours = options("hour");
    const minutes = options("minute");
    expect(hours).toHaveLength(24);
    expect(hours[0].textContent).toBe("00");
    expect(hours[23].textContent).toBe("23");
    expect(minutes).toHaveLength(12);
    expect(minutes[0].textContent).toBe("00");
    expect(minutes[11].textContent).toBe("55");

    act(() => hours[0].focus());
    await pressKey(hours[0], "ArrowUp");
    expect(document.activeElement).toBe(hours[0]);
    await pressKey(hours[0], "End");
    expect(document.activeElement).toBe(hours[23]);
    await pressKey(hours[23], "ArrowDown");
    expect(document.activeElement).toBe(hours[23]);

    act(() => minutes[0].focus());
    await pressKey(minutes[0], "ArrowUp");
    expect(document.activeElement).toBe(minutes[0]);
    await pressKey(minutes[0], "End");
    expect(document.activeElement).toBe(minutes[11]);
    await pressKey(minutes[11], "ArrowDown");
    expect(document.activeElement).toBe(minutes[11]);
  });

  test("picking an hour then a minute sends HH:mm and closes", async () => {
    const onValueChange = vi.fn();
    await act(async () =>
      root.render(<TimePicker onValueChange={onValueChange} />),
    );
    await act(async () => trigger().click());
    const hour = options("hour").find((button) => button.textContent === "15")!;
    await act(async () => hour.click());
    expect(onValueChange).not.toHaveBeenCalled();
    const minute = options("minute").find(
      (button) => button.textContent === "00",
    )!;
    await act(async () => minute.click());
    expect(onValueChange).toHaveBeenCalledWith("15:00");
    expect(trigger().textContent).toBe("15:00");
    expect(document.querySelector('[data-slot="popover-content"]')).toBeNull();
  });

  test("rejects a minute step that is not 1, 5, 15 or 30", () => {
    expect(() =>
      renderToStaticMarkup(<TimePicker minuteStep={10 as 5} />),
    ).toThrow(/minuteStep/);
  });
});

describe("TimePicker matches components/time-picker.spec.json", () => {
  const sizes = timePickerSpec.props.size.values as (keyof typeof timePickerTriggerClassNames)[];

  test.each(sizes)("size=%s: every bound token is a class on its part", (size) => {
    const trigger = new Set(timePickerTriggerClassNames[size].split(" "));
    const byPart: Record<string, Set<string>> = {
      root: trigger,
      icon: trigger,
      hitArea: trigger,
    };
    const missing = bindingsFor(timePickerSpec, { size })
      .filter((binding) => !byPart[binding.part]?.has(binding.className))
      .map(
        (binding) =>
          `${binding.scope} ${binding.part}.${binding.property} = ${binding.token} (expected class ${binding.className})`,
      );
    expect(missing).toEqual([]);
  });

  test("each size renders its height class and the icon steps up in xl", () => {
    expect(sizes).toEqual(["sm", "md", "lg", "xl"]);
    for (const size of sizes) {
      const out = renderToStaticMarkup(<TimePicker size={size} />);
      expect(out).toContain(`h-element-${size}`);
      expect(out).toMatch(new RegExp(`<svg[^>]*width="${size === "xl" ? 20 : 16}"`));
    }
    expect(renderToStaticMarkup(<TimePicker />)).toContain("h-element-md");
  });
});
