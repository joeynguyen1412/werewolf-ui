import { NgTemplateOutlet } from "@angular/common"
import { ChangeDetectionStrategy, Component, TemplateRef, computed, contentChild, input, numberAttribute } from "@angular/core"

import { Part, Rest } from "@/registry/werewolf/angular/lib/part"
import { Avatar, avatarVariants, type AvatarProps } from "@/registry/werewolf/angular/ui/avatar"
import { cn } from "@/registry/werewolf/lib/utils"

// Token bindings mirror components/avatar-stack.spec.json. A few people as Avatars that overlap in a row, the first on
// top, then a "+N" circle for the rest. Each avatar is cut out of the one under it by a ring in the color behind the
// stack: the same --ring-offset-color the focus ring's gap uses (the page by default; Card, Popover and other raised
// panels set their own), so no color is guessed.
// The avatars are written last to first and laid out reversed, so the first person is painted on top with no
// z-index: each one covers the one after it.
export const avatarStackRootClassName = "inline-flex flex-row-reverse items-center justify-end"

// How far each avatar slides over the next: a quarter of its width or so.
export const OVERLAP = { sm: "-me-xs", md: "-me-sm", lg: "-me-sm" } as const

export const avatarStackItemClassName =
  "relative inline-flex shrink-0 rounded-full shadow-[0_0_0_var(--spacing-2xs)_var(--ring-offset-color,var(--color-background-page))] first:me-0"

/** `<ww-avatar-stack [avatars]="[{ name: 'Linh', alt: '' }, { name: 'An', alt: '' }]" label="Linh and An" />` */
@Component({
  selector: "ww-avatar-stack",
  imports: [Avatar, NgTemplateOutlet, Rest],
  template: `
    @let now = layout();
    <div data-slot="avatar-stack" [attr.data-size]="now.size" [attr.role]="label() ? 'img' : null" [attr.aria-label]="label() || null" [attr.aria-hidden]="label() ? null : true" [class]="classes()" [wwRest]="rest">
      @if (now.rest > 0) {
        <span data-slot="avatar-stack-item" [class]="itemClasses()"><span data-slot="avatar-stack-more" [class]="moreClasses()">+{{ now.rest }}</span></span>
      }
      @for (item of now.shown; track item.index) {
        @let person = item.props;
        <span data-slot="avatar-stack-item" [class]="itemClasses()">
          @if (avatar(); as avatar) {
            <ng-container [ngTemplateOutlet]="avatar" [ngTemplateOutletContext]="{ $implicit: person, index: item.index }" />
          } @else {
            <ww-avatar
              [size]="person.size ?? now.size"
              [variant]="person.variant ?? 'soft'"
              [color]="person.color"
              [shape]="person.shape ?? 'circle'"
              [src]="person.src"
              [alt]="person.alt"
              [name]="person.name"
              [delayMs]="person.delayMs"
              [status]="person.status"
              [statusLabel]="person.statusLabel"
            />
          }
        </span>
      }
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AvatarStack extends Part {
  /** The people, first on top: the props of each Avatar. alt "" on each when label or text nearby names them. */
  readonly avatars = input.required<readonly AvatarProps[]>()
  /** How many avatars show before the rest fold into "+N". */
  readonly max = input(3, { transform: numberAttribute })
  /** The size of the avatars in it: the overlap and the "+N" circle follow it. Default: the first avatar's size, else md. */
  readonly size = input<"sm" | "md" | "lg">()
  /** Names the group for screen readers: "Linh, An and 2 others". Without it the stack is hidden from them. */
  readonly label = input<string>()
  /** Draws one avatar in place of the default Avatar, for an avatar with its own fallback: `<ng-template #avatar let-person let-index="index">`. */
  readonly avatar = contentChild("avatar", { read: TemplateRef, descendants: false })

  protected readonly layout = computed(() => {
    const avatars = this.avatars()
    const first = avatars[0]?.size
    const size = this.size() ?? (first === "sm" || first === "lg" ? first : "md")
    const shown = avatars.slice(0, Math.max(1, this.max())).map((props, index) => ({ props, index }))
    return { size, shown: shown.reverse(), rest: avatars.length - shown.length }
  })
  protected readonly classes = computed(() => cn(avatarStackRootClassName, this.class()))
  protected readonly itemClasses = computed(() => cn(avatarStackItemClassName, OVERLAP[this.layout().size]))
  protected readonly moreClasses = computed(() => cn(avatarVariants({ size: this.layout().size, color: "gray" }), "tabular-nums"))
}
