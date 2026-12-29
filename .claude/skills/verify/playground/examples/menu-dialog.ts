import { NgTemplateOutlet } from "@angular/common"
import { ChangeDetectionStrategy, Component, signal } from "@angular/core"
import { AlertDialog, AlertDialogContent, AlertDialogTitle } from "@/registry/werewolf/angular/ui/alert-dialog"
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuSub, ContextMenuSubContent, ContextMenuSubTrigger, ContextMenuTrigger } from "@/registry/werewolf/angular/ui/context-menu"
import { Dialog, DialogContent, DialogTitle, Portal } from "@/registry/werewolf/angular/ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger, DropdownMenuTrigger } from "@/registry/werewolf/angular/ui/dropdown-menu"
import { Sheet, SheetContent, SheetTitle } from "@/registry/werewolf/angular/ui/sheet"

type LayerKind = "Dialog" | "Sheet" | "AlertDialog" | "page"
type Props = { layer?: LayerKind; nonModal?: boolean }

@Component({
  selector: "ww-scene",
  imports: [
    NgTemplateOutlet,
    Portal,
    AlertDialog,
    AlertDialogContent,
    AlertDialogTitle,
    ContextMenu,
    ContextMenuContent,
    ContextMenuItem,
    ContextMenuSub,
    ContextMenuSubContent,
    ContextMenuSubTrigger,
    ContextMenuTrigger,
    Dialog,
    DialogContent,
    DialogTitle,
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSub,
    DropdownMenuSubContent,
    DropdownMenuSubTrigger,
    DropdownMenuTrigger,
    Sheet,
    SheetContent,
    SheetTitle,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-template #menusTpl>
      @if (menusShown()) {
        <div class="flex gap-md">
          <button type="button" (click)="clicks.set(clicks() + 1)">Inside</button>
          <ng-container wwDropdownMenu [modal]="!nonModal" (openChange)="change($event)">
            <button type="button" wwDropdownMenuTrigger>Menu</button>
            <ww-dropdown-menu-content *wwPortal (interactOutside)="outside()">
              <div wwDropdownMenuItem>One</div>
              <ng-container wwDropdownMenuSub>
                <div wwDropdownMenuSubTrigger>More</div>
                <ww-dropdown-menu-sub-content *wwPortal>
                  <div wwDropdownMenuItem>Deep</div>
                </ww-dropdown-menu-sub-content>
              </ng-container>
              <div wwDropdownMenuItem (select)="second.set(true)">Open second</div>
              <div wwDropdownMenuItem (select)="open.set(false)">Close layer</div>
            </ww-dropdown-menu-content>
          </ng-container>
          <ng-container wwContextMenu [modal]="!nonModal" (openChange)="change($event)">
            <div wwContextMenuTrigger aria-label="Area">Area</div>
            <ww-context-menu-content *wwPortal (interactOutside)="outside()">
              <div wwContextMenuItem>One</div>
              <ng-container wwContextMenuSub>
                <div wwContextMenuSubTrigger>More</div>
                <ww-context-menu-sub-content *wwPortal>
                  <div wwContextMenuItem>Deep</div>
                </ww-context-menu-sub-content>
              </ng-container>
              <div wwContextMenuItem (select)="second.set(true)">Open second</div>
              <div wwContextMenuItem (select)="open.set(false)">Close layer</div>
            </ww-context-menu-content>
          </ng-container>
        </div>
      }
    </ng-template>

    <div class="h-[200vh] p-md">
      <button type="button" data-testid="page" (click)="clicks.set(clicks() + 1)">Page button</button>
      <button type="button" (click)="open.set(true)">Open layer</button>
      <output data-testid="clicks">{{ clicks() }}</output>
      @if (mounted()) {
        @if (layer === 'page') {
          <ng-container [ngTemplateOutlet]="menusTpl" />
        } @else if (layer === 'Sheet') {
          <ng-container wwSheet [(open)]="open">
            <ww-sheet-content *wwPortal>
              <h2 wwSheetTitle>First</h2>
              <ng-container [ngTemplateOutlet]="menusTpl" />
            </ww-sheet-content>
          </ng-container>
        } @else if (layer === 'AlertDialog') {
          <ng-container wwAlertDialog [(open)]="open">
            <ww-alert-dialog-content *wwPortal>
              <h2 wwAlertDialogTitle>First</h2>
              <ng-container [ngTemplateOutlet]="menusTpl" />
            </ww-alert-dialog-content>
          </ng-container>
        } @else {
          <ng-container wwDialog [(open)]="open">
            <ww-dialog-content *wwPortal>
              <h2 wwDialogTitle>First</h2>
              <ng-container [ngTemplateOutlet]="menusTpl" />
            </ww-dialog-content>
          </ng-container>
        }
        <ng-container wwDialog [(open)]="second">
          <ww-dialog-content *wwPortal>
            <h2 wwDialogTitle>Second</h2>
          </ww-dialog-content>
        </ng-container>
      }
    </div>
  `,
})
export default class Scene {
  private readonly props = (window as unknown as { scenarioProps?: Props }).scenarioProps ?? {}
  protected readonly layer: LayerKind = this.props.layer ?? "Dialog"
  protected readonly nonModal = this.props.nonModal ?? false
  protected readonly open = signal(false)
  protected readonly second = signal(false)
  protected readonly mounted = signal(true)
  protected readonly clicks = signal(0)
  protected readonly menusShown = signal(true)
  private readonly calls = ((window as unknown as { calls?: unknown[] }).calls ??= [])

  constructor() {
    Object.assign(window, {
      app: {
        open: (value: boolean) => this.open.set(value),
        second: (value: boolean) => this.second.set(value),
        unmount: () => this.mounted.set(false),
        menus: (value: boolean) => this.menusShown.set(value),
      },
    })
  }

  protected change(value: boolean) {
    this.calls.push(value)
  }

  protected outside() {
    this.calls.push("outside")
  }
}
