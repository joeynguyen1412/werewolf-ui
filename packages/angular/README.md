# @werewolf-ui/angular

Private workspace that type checks and tests the Angular components in `registry/werewolf/angular/`. It is not published: like the React components, the Angular ones are copied into an app.

The components run on Angular 21 and 22: standalone, with signals (`input`, `model`, `computed`), `OnPush`, and no need for zone.js. This workspace compiles them with Angular 21, the older of the two.

## What they are built on, and why

- **Overlays, focus and positioning are written here**, in `angular/lib/` (`overlay.ts`, `presence.ts`, `roving-focus.ts`), on one package: `@floating-ui/dom`, the positioning engine under the React, Vue and Svelte primitives too.
  - Angular's own component toolkit is versioned with Angular itself, so no single version range in our registry could serve apps on 21 and on 22. It also draws overlays in a container with its own stacking, beside our z-index tokens.
  - The headless Angular libraries need `@angular/forms`, two date and number packages and the toolkit above as peers, for an app that may only want a Button.
- **Icons** come from `@tabler/icons-angular`, the official package. Its own component wraps every icon in an extra element, so the components here draw the icon data into a plain `<svg [wwIcon]="IconPlus" size="16">` (`angular/lib/icon.ts`). In an app, any icon set works.
- **No `@angular/forms`**: a control has a `value` or `checked` model and the inputs a form sets (`disabled`, `required`, `invalid`, `touched`), so it works with `[(value)]`, with a signal form's `[formField]`, and from Angular 22 with `formControl` and `ngModel`.

## How an Angular component is laid out

One file per component, `registry/werewolf/angular/ui/<name>.ts`, named like the React file. It holds the class recipes (`buttonVariants`, `cardHeaderClassName`), copied from the React component with their comments, and every part. `cn` and the field classes come from `registry/werewolf/lib/`, which imports no framework.

`scripts/registry.mjs` writes `angular/registry.json` (what the CLI installs) and `angular/parts.json` (each part and its selector, for the docs) from the source. Run `npm run registry -w @werewolf-ui/angular` after adding a file or an import; `npm test` fails while they are out of date.

## The Angular API follows the React one

- **A part that is one element around your content is an attribute** on the native tag: `<button wwButton variant="secondary">`, `<a wwButton href="/docs">`, `<div wwCard>`, `<h3 wwCardTitle>`. You pick the tag, so React's `asChild` is two attributes on one tag.
- **A component that draws its own insides is an element**: `<ww-switch />`, `<ww-input />`, `<ww-alert title="Saved">`. Its tag has `display: contents`, so it takes no part in the layout. `class` and any plain attribute written on it (`id`, `data-testid`, `autocomplete`) go to the element inside, once.
- **A root that draws nothing is an `<ng-container>`**: `<ng-container wwTooltipGroup>`.
- **An overlay is a root, a trigger on your own button, and a content element with `*wwPortal`**: `<ng-container wwDialog [(open)]="open"><button wwButton wwDialogTrigger>Edit</button><ww-dialog-content *wwPortal>…</ww-dialog-content></ng-container>`. Import `Portal` from the overlay's file. What is inside is made when it opens and gone once it has closed.
- **Your own `data-slot` wins**, as in React.
- **Your own `(click)` or `(keydown)` runs before the part's**, and `$event.preventDefault()` in it keeps the part from acting. Angular runs a directive's host listeners first, so parts that share an element with the app listen through `listenAfterApp` (`angular/lib/part.ts`).
- Props keep the React names and values. `className` is `class`; it merges through `cn`, so a class passed in replaces the conflicting default instead of stacking.
- A React prop that takes a node (`leadingIcon`, `action`) is a template of that name inside the component: `<ng-template #leadingIcon><svg [wwIcon]="IconPlus" size="16"></svg></ng-template>`. Where React also takes plain text (`title`, `label`, `description`), the input takes a string, and the template richer content.
- State is a two-way binding with the React name: `[(checked)]`, `[(pressed)]`, `[(value)]`, `[(open)]`. There are no `default<Prop>` inputs: a plain `[checked]="true"` is where the control starts. Checkbox splits React's `"indeterminate"` into its own `[(indeterminate)]`.
- A callback prop is an output without the `on`: `(dismiss)`, `(clear)`, `(checkedChange)`.
- **Field finds its control by an attribute**: `<div wwField><ww-label wwFieldLabel>Email</ww-label><ww-input wwFieldControl /><ww-field-error>{{ error }}</ww-field-error></div>`. The control takes its id, `aria-describedby`, `required`, `disabled` and invalid state from the Field; on a native input, `wwFieldControl` sets them itself.
- An icon in an item's data (`steps`, `items`) is the icon itself: `{ id: "ship", label: "Shipping", icon: IconTruck }`.
- **A button that only makes sense with a handler shows only with one**: `(remove)` on AttachmentPreview, `(sort)` on TableHead, `(stepSelect)` on Stepper, each control of MessageActions.
- An output named like a DOM event that bubbles also hears that event from inside the component, so a component with one stops it (Composer and `(submit)`) or picks another name (`(copied)` on CodeBlock and CopyButton).
- **A model keeps what the person did.** With `[value]="count()" (valueChange)="ask($event)"`, an app that refuses the change has to write its own value back: Angular passes an input on only when the bound value itself changed. To cap a number, use `min` and `max`.
- An item of a list that the list draws in its own place (`<ww-combobox-item>`, `<ww-command-item>`, `<ww-sortable-list-item>`) draws nothing where it is written. A SortableListItem takes richer content in an `<ng-template>`, and so do `<ww-command-dialog>`, `<ww-sidebar>` and `<ww-navbar-links>`, which draw their content more than once or anew each time.
- A form reset takes every control back to what it started with, as a native one goes back to its default.
- A Tooltip is attributes on the element it describes: `<button wwButton wwTooltip="Copy link" tooltipSide="right">`.

A recipe with a child selector (`[&>svg]`, `first:`) cannot be copied blindly: the tag of a `<ww-…>` component stands between parent and child. Such a recipe uses a descendant selector here, or the component works out what is first in code.

### Links and the Angular router

A part you put on your own tag takes `routerLink` like any tag: `<a wwLink routerLink="/docs">`. A component that draws its link itself (`<ww-navbar-link>`, `<ww-sidebar-item>`, `<ww-bottom-nav-item>`) takes an `href`, so it works with no router and before the page is live, and a click loads the page. For the router to take those clicks, add this directive to the app and put it on the element around the app: `<div wwRouterLinks>`.

```ts
import { Location } from "@angular/common"
import { Directive, inject } from "@angular/core"
import { Router } from "@angular/router"

/** Hands plain clicks on the app's own links to the Angular router, also in a menu or a Sheet. */
@Directive({ selector: "[wwRouterLinks]", host: { "(document:click)": "follow($event)" } })
export class RouterLinks {
  private readonly router = inject(Router)
  private readonly location = inject(Location)

  protected follow(event: MouseEvent) {
    const link = (event.target as Element).closest("a")
    if (!link || event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
    if ((link.target && link.target !== "_self") || link.hasAttribute("download") || link.origin !== location.origin) return
    event.preventDefault()
    void this.router.navigateByUrl(this.location.normalize(link.pathname) + link.search + link.hash)
  }
}
```

A link with `routerLink` has already called `preventDefault()`, so it navigates once.

## AgentBridge

`angular/lib/agent-bridge.ts` is the Angular `AgentBridge`, put around the app: `<ng-container wwAgentBridge [allow]="allow" (request)="log($event)"><router-outlet /></ng-container>`. `allow` and `expose` are the React props, and `(request)` is `onRequest` with `{ request, result }`; `useAgentBridge()` and `currentAgentRequest()` come from the same file. The 30 components that register in React register in Angular through `angular/lib/agent-control.ts`. What they register comes from `lib/agent-core.ts`, which imports no framework, so both list the same name, kind, state and actions, and the bridge itself (the page scan, `snapshot()` and `invoke()`) is the same code. `test/agent-bridge.test.tsx` mounts each component in both bridges and compares the snapshots, then runs the actions through the components' own outputs.

## Tests

`npm test -w @werewolf-ui/angular` checks the generated files, compiles the registry with the Angular compiler under the strict flags of a new Angular app, strict templates included, and runs Vitest on what the compiler wrote.

A parity test is written once, in React: `await sameAsReact(<Button variant="secondary">Save</Button>)`. `test/helpers/from-react.ts` prints the Angular code for that element with the docs' printer (`apps/docs/lib/angular-code.ts`), mounts it in jsdom and compares every element that has a `data-slot`: its tag, its classes, its ARIA and data attributes, and the text. So it tests the component and the code the docs show for it. Ids differ by design, so `aria-labelledby` and `aria-describedby` are compared by the part they point at. What a press or a key does is tested in Angular, with `show(imports, template, fields)`.

`apps/docs/test/registry-classes.test.ts` checks the Angular files like the React ones: every class resolves against the Werewolf Tailwind theme, and spacing, opacity and z-index come only from their tokens.
