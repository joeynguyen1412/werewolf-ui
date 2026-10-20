import { describe, expect, test } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

import { localizeCode, localizeJsx } from "@/lib/dictionaries/samples";
import { parseJsx, renderJsx } from "@/lib/jsx-lite";
import { scopeComponents } from "@/lib/example-scope";

const render = (code: string) =>
  renderToStaticMarkup(
    <>{renderJsx(parseJsx(code), { components: scopeComponents })}</>,
  );

describe("Vietnamese pages translate the Required and Optional notes", () => {
  test("example code gets the translated note on the tags that show one, and English pages stay as written", () => {
    const code = `<Label htmlFor="name" required>Name</Label>`;
    expect(localizeCode(code, "en")).toBe(code);
    expect(localizeCode(code, "vi")).toContain(
      `required requiredText="Bắt buộc"`,
    );
    expect(localizeCode(`<Label optional>Company</Label>`, "vi")).toContain(
      `optionalText="Không bắt buộc"`,
    );
    expect(
      localizeCode(`<Checkbox label="Accept" required />`, "vi"),
    ).toContain(`requiredText="Bắt buộc"`);
    expect(localizeCode(`<Label htmlFor="x">Name</Label>`, "vi")).not.toContain(
      "requiredText",
    );
  });

  test("a FieldLabel in a required Field gets it; a tag with its own text keeps it", () => {
    const field = `<Field required>\n  <FieldLabel>Workspace</FieldLabel>\n</Field>`;
    expect(localizeCode(field, "vi")).toContain(
      `<FieldLabel requiredText="Bắt buộc">`,
    );
    expect(
      localizeCode(
        `<Label required requiredText="Cần có">Name</Label>`,
        "vi",
      ).match(/requiredText/g),
    ).toHaveLength(1);
  });

  test("the rendered example shows the Vietnamese note", () => {
    expect(
      render(localizeCode(`<Label htmlFor="name" required>Name</Label>`, "vi")),
    ).toContain(">Bắt buộc</span>");
    expect(
      render(localizeCode(`<Checkbox label="Accept" required />`, "vi")),
    ).toContain(">Bắt buộc</span>");
    const field = `<Field required>\n  <FieldLabel>Workspace</FieldLabel>\n  <FieldControl>\n    <Input />\n  </FieldControl>\n</Field>`;
    expect(render(localizeCode(field, "vi"))).toContain(">Bắt buộc</span>");
  });

  test("previews built as a tree get the same notes, inside a required Field too", () => {
    const [tree] = localizeJsx(
      parseJsx(
        `<Field required><FieldLabel optional>Workspace</FieldLabel></Field>`,
      ),
      "vi",
    );
    const label =
      tree.type === "element"
        ? tree.children.find((c) => c.type === "element")
        : undefined;
    expect(label?.type === "element" && label.props.requiredText).toBe(
      "Bắt buộc",
    );
    expect(label?.type === "element" && label.props.optionalText).toBe(
      "Không bắt buộc",
    );
  });
});
