<script lang="ts">
  import { getContext } from "svelte"
  import { DropdownMenu as MenuPrimitive } from "bits-ui"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { DROPDOWN_MENU_COLLISION_PADDING, DROPDOWN_MENU_SIDE_OFFSET, dropdownMenuContentClassName, dropdownMenuModalKey, type DropdownMenuContentProps } from "."

  // Attributes (an aria-label, a data-slot of a menu built on this one) go on the menu, not on the portal around it.
  let {
    side = "bottom",
    align = "start",
    sideOffset = DROPDOWN_MENU_SIDE_OFFSET,
    alignOffset = 0,
    collisionPadding = DROPDOWN_MENU_COLLISION_PADDING,
    avoidCollisions = true,
    loop = false,
    forceMount,
    class: className,
    onCloseAutoFocus,
    onInteractOutside,
    children,
    ...rest
  }: DropdownMenuContentProps = $props()
  const modal = getContext<((close?: boolean) => boolean) | undefined>(dropdownMenuModalKey) ?? (() => true)

  // After a press outside closes a non-modal menu, focus stays where the press puts it. A modal menu gives it back to the
  // trigger, but not after a right press.
  let stays = false
  let rightPress = false
  function interactOutside(event: PointerEvent) {
    onInteractOutside?.(event)
    if (!event.defaultPrevented && !(event.target as Element).closest("[role=menu]")) stays = !modal()
  }
  function closeAutoFocus(event: Event) {
    if (stays) event.preventDefault()
    onCloseAutoFocus?.(event)
    if (rightPress) event.preventDefault()
    stays = rightPress = false
  }

  // The menu takes a press outside it before anything else hears it, as a Dialog, Sheet or AlertDialog under a modal menu
  // still takes one. A mouse or a pen closes the menu at the press, and the contextmenu that follows is for
  // what is under it by then. A finger closes it at its click, or at the contextmenu of a long press, and a swipe leaves it
  // open. The listeners go with the click, the next press, or a moment after the pointer lifts. A non-modal menu lets the
  // press through, and closes itself only for a right or a middle one, which the primitive ignores.
  function guardPress(menu: HTMLElement) {
    function take(event: PointerEvent) {
      const target = event.target as Element
      // The layer pressed in, or else the first one. A Dialog that opened after the menu, so comes after it in the
      // document, keeps its presses.
      const layer = target.closest("[role$=dialog]") ?? document.querySelector("[role$=dialog]")
      // A press on the menu's own trigger, which names the menu it controls, is the primitive's to close. The id is
      // compared, as one the app sets may not fit in a selector.
      if ((layer && menu.compareDocumentPosition(layer) & 4) || menu.matches("[data-state=closed]") || (!modal() && !event.button) || target.closest('[role=menu]') || target.closest('[aria-controls]')?.getAttribute("aria-controls") === menu.id) return
      if (!modal()) {
        interactOutside(event)
        if (!event.defaultPrevented) modal(true)
        return
      }
      event.stopPropagation()
      interactOutside(event)
      // The app keeps the menu open, or it is closed already.
      let kept = event.defaultPrevented
      event.preventDefault()
      const closed = !kept && event.pointerType !== "touch"
      // Closes once: the root's answer is true here, so a long press's click does not close it again.
      if (closed) kept = modal(true)
      // With Control, a left press is a right click on a Mac.
      rightPress = closed && (event.button === 2 || (event.ctrlKey && !event.button))
      // On the page the contextmenu has to reach what is under the menu, such as the area that opens it again.
      if (!layer && rightPress) document.body.style.pointerEvents = ""
      // Each press has listeners of its own, so the last one's timer cannot take a newer one's away.
      const types = ["click", "auxclick", "contextmenu", "pointerdown", "pointerup", "pointercancel"]
      let timer: ReturnType<typeof setTimeout> | undefined
      const end = () => {
        clearTimeout(timer)
        types.map((each) => removeEventListener(each, after, true))
      }
      const closeIfOpen = () => {
        if (!kept && menu.isConnected && !menu.matches("[data-state=closed]")) kept = modal(true)
      }
      function after(event: Event, type = event.type) {
        // After a long press or swipe the click may not come; close 400ms after pointerup if none arrived.
        if (type === "pointerup") return void (timer = setTimeout(() => {
          end()
          closeIfOpen()
        }, 400))
        // A second finger is no next press.
        if (type === "pointerdown" && (event as PointerEvent).isPrimary === false) return
        // "click", "auxclick" and "contextmenu"
        if (type[0] !== "p" && !(closed && type === "contextmenu")) {
          event.preventDefault()
          event.stopPropagation()
          kept ||= modal(true)
        }
        if (type === "pointercancel") closeIfOpen()
        if (type === "click" || type[0] === "p" || (closed && type === "auxclick")) end()
      }
      types.map((each) => addEventListener(each, after, true))
    }
    addEventListener("pointerdown", take, true)
    return () => removeEventListener("pointerdown", take, true)
  }
</script>

<MenuPrimitive.Portal>
  <MenuPrimitive.Content
    data-slot="dropdown-menu-content"
    preventScroll={modal()}
    strategy="fixed"
    {...rest}
    {@attach guardPress}
    onCloseAutoFocus={closeAutoFocus}
    onInteractOutside={interactOutside}
    {side}
    {align}
    {sideOffset}
    {alignOffset}
    {collisionPadding}
    {avoidCollisions}
    {loop}
    forceMount={forceMount || undefined}
    class={cn(dropdownMenuContentClassName, className)}
  >
    {@render children?.()}
  </MenuPrimitive.Content>
</MenuPrimitive.Portal>
