<script lang="ts">
  import { setContext } from "svelte"

  import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/registry/werewolf/svelte/ui/dialog"
  import { commandDialogKey, commandDialogMotionClassName, type CommandDialogContext, type CommandDialogProps } from "."

  let { title, description, open = $bindable(), defaultOpen = false, onOpenChange, modal = true, children }: CommandDialogProps = $props()

  // svelte-ignore state_referenced_locally
  let own = $state(defaultOpen)
  const isOpen = $derived(open ?? own)
  function changeOpen(next: boolean) {
    own = next
    open = next
    onOpenChange?.(next)
  }
  // Choosing an option closes the palette; its search field takes focus when it opens.
  const palette: CommandDialogContext = { close: () => changeOpen(false), input: undefined }
  setContext(commandDialogKey, palette)

  const uid = $props.id()
  const descriptionId = `${uid}-description`
  let returnFocus: HTMLElement | null = null
  let composing = false
  let interactedOutside = false

  function onOpenAutoFocus(event: Event) {
    composing = false
    interactedOutside = false
    returnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
    palette.input?.focus()
    event.preventDefault()
  }
  function onCloseAutoFocus(event: Event) {
    if (!modal && interactedOutside) return
    if (returnFocus?.isConnected) {
      event.preventDefault()
      returnFocus.focus()
    }
  }
  // A key that ends an input method's composition is not the user leaving the palette.
  function onEscapeKeydown(event: KeyboardEvent) {
    if (composing || event.isComposing || event.keyCode === 229) event.preventDefault()
  }
</script>

<Dialog bind:open={() => isOpen, () => {}} {modal} onOpenChange={changeOpen}>
  <!-- A palette is opened from the keyboard many times a day, so it opens and closes at once, with no animation. -->
  <DialogContent
    aria-describedby={description ? descriptionId : undefined}
    class={commandDialogMotionClassName}
    overlayClass={commandDialogMotionClassName}
    onInteractOutside={() => (interactedOutside = true)}
    oncompositionstartcapture={() => (composing = true)}
    oncompositionendcapture={() => (composing = false)}
    onEscapeKeydown={onEscapeKeydown}
    {onOpenAutoFocus}
    {onCloseAutoFocus}
  >
    <DialogHeader>
      <DialogTitle>{title}</DialogTitle>
      {#if description}<DialogDescription id={descriptionId}>{description}</DialogDescription>{/if}
    </DialogHeader>
    {@render children?.()}
  </DialogContent>
</Dialog>
