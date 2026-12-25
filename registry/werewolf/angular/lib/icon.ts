import { ChangeDetectionStrategy, Component, input, type TemplateRef } from "@angular/core"

/** The data of one icon, as `@tabler/icons-angular` exports it: `import { IconPlus } from "@tabler/icons-angular"`. */
export type IconData = { readonly name: string; readonly type: "outline" | "filled"; readonly nodes: readonly (readonly [string, Readonly<Record<string, string | number>>])[] }

/** The icon of an item given as data (a step, a swipe action): a Tabler icon, or a template for any other drawing. */
export type ItemIcon = IconData | TemplateRef<unknown>

/**
 * Draws a Tabler icon in the `<svg>` it is on, with no element around it: `<svg [wwIcon]="IconPlus" size="16"></svg>`.
 * The components here draw their own icons with it. In your app any icon set works.
 */
@Component({
  selector: "svg[wwIcon]",
  template: `@for (node of wwIcon().nodes; track $index) {<svg:path [attr.d]="node[1]['d']" [attr.fill]="node[1]['fill']" [attr.stroke]="node[1]['stroke']" [attr.opacity]="node[1]['opacity']" />}<ng-content />`,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    xmlns: "http://www.w3.org/2000/svg",
    viewBox: "0 0 24 24",
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
    "[attr.width]": "size()",
    "[attr.height]": "size()",
    "[attr.fill]": "filled() ? 'currentColor' : 'none'",
    "[attr.stroke]": "filled() ? 'none' : 'currentColor'",
    "[attr.stroke-width]": "filled() ? null : 2",
    "[class]": "'tabler-icon tabler-icon-' + wwIcon().name",
  },
})
export class Icon {
  readonly wwIcon = input.required<IconData>()
  /** Width and height, in px. */
  readonly size = input<number | string>(24)

  protected filled() {
    return this.wwIcon().type === "filled"
  }
}
