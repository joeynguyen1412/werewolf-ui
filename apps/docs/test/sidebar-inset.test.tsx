import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test } from "vitest";

import {
  Sidebar,
  SidebarContent,
  SidebarInset,
  SidebarItem,
  SidebarProvider,
  SidebarSection,
  sidebarInsetClassName,
  sidebarInsetContentClassName,
} from "@/registry/werewolf/ui/sidebar";

function App({ inset }: { inset?: boolean }) {
  return renderToStaticMarkup(
    <SidebarProvider>
      <Sidebar inset={inset}>
        <SidebarContent>
          <SidebarSection label="Workspace">
            <SidebarItem href="/overview">Overview</SidebarItem>
          </SidebarSection>
        </SidebarContent>
      </Sidebar>
      <SidebarInset>
        <h1>Overview</h1>
      </SidebarInset>
    </SidebarProvider>,
  );
}

function asideClasses(html: string) {
  return html.match(/<aside[^>]*class="([^"]*)"/)![1].split(" ");
}

describe("Sidebar inset", () => {
  test("an inset Sidebar sits on the sunken canvas with a transparent edge", () => {
    const html = App({ inset: true });
    const classes = asideClasses(html);
    expect(classes).toContain("bg-background-sunken");
    expect(classes).toContain("border-transparent");
    expect(classes).toContain(
      "[--ring-offset-color:var(--color-background-sunken)]",
    );
    expect(classes).not.toContain("bg-background-surface");
    expect(classes).not.toContain("border-border");
    expect(html).toContain('data-inset="true"');
  });

  test("the default Sidebar keeps the surface fill and its border", () => {
    const html = App({});
    const classes = asideClasses(html);
    expect(classes).toContain("bg-background-surface");
    expect(classes).toContain("border-border");
    expect(html).not.toContain("data-inset");
  });

  test("SidebarInset is the main landmark holding the page content", () => {
    expect(App({ inset: true })).toMatch(
      /<main data-slot="sidebar-inset" class="[^"]*"><h1>Overview<\/h1><\/main>/,
    );
  });

  test("from md up SidebarInset is one bordered surface with the page radius and 32px padding", () => {
    const classes = sidebarInsetContentClassName.split(" ");
    for (const c of [
      "md:m-sm",
      "md:rounded-page",
      "md:border",
      "md:border-border",
      "md:p-2xl",
    ])
      expect(classes).toContain(c);
  });

  test("below md SidebarInset runs full bleed with spacing-lg and the bottom safe area", () => {
    const classes = sidebarInsetContentClassName.split(" ");
    expect(classes).toContain("p-lg");
    expect(classes).toContain(
      "pb-[calc(var(--spacing-lg)+var(--spacing-safe-bottom))]",
    );
    expect(classes.filter((c) => /^(m|rounded|border)(-|$)/.test(c))).toEqual(
      [],
    );
  });

  test("SidebarInset scrolls on its own and never forces the row wider", () => {
    const classes = sidebarInsetContentClassName.split(" ");
    for (const c of ["min-h-0", "min-w-0", "flex-1", "overflow-y-auto"])
      expect(classes).toContain(c);
  });

  test("the inset chrome adds no fill besides the sunken canvas", () => {
    expect(
      sidebarInsetClassName.split(" ").filter((c) => c.startsWith("bg-")),
    ).toEqual(["bg-background-sunken"]);
  });

  test("SidebarInset is a page-filled panel, so cards inside keep their surface fill", () => {
    const classes = sidebarInsetContentClassName.split(" ");
    expect(classes).toContain("bg-background-page");
    expect(classes).toContain("[--ring-offset-color:var(--color-background-page)]");
    expect(classes).not.toContain("bg-background-surface");
  });
});
