<script lang="ts">
  import { onMount, setContext } from "svelte"

  import ToasterGroup from "./ToasterGroup.svelte"
  import { toastState } from "./store.svelte"
  import { DEFAULT_LABELS, TOAST_POSITIONS, toastLabelsKey, type ToastLabelsContext, type ToasterProps } from "."

  // Mount one Toaster at the root of the app. F8 moves focus to the toasts. Toasts shown with state go in as children.
  let { position = "bottom-right", stack = true, maxVisible = 3, labels, label, class: className, children, ...rest }: ToasterProps = $props()

  const words = $derived({ region: labels?.region ?? DEFAULT_LABELS.region, dismiss: labels?.dismiss ?? DEFAULT_LABELS.dismiss })
  setContext<ToastLabelsContext>(toastLabelsKey, {
    get words() {
      return words
    },
  })

  // Only the first mounted Toaster shows the toast() toasts.
  const self = {}
  onMount(() => {
    toastState.toasters = [...toastState.toasters, self]
    return () => (toastState.toasters = toastState.toasters.filter((t) => t !== self))
  })
  const shown = $derived(toastState.toasters[0] === self ? toastState.records : [])

  // The Toaster's own position always has a list, for its children and the F8 hotkey. A toast() call that picks another
  // position adds a list there for as long as it has toasts.
  const positions = $derived.by(() => {
    const used = new Set(shown.map((record) => record.position ?? position))
    return TOAST_POSITIONS.filter((p) => p === position || used.has(p))
  })
</script>

{#each positions as p (p)}
  <ToasterGroup
    {...rest}
    position={p}
    {stack}
    {maxVisible}
    {words}
    {label}
    class={className}
    shown={shown.filter((record) => (record.position ?? position) === p)}
    children={p === position ? children : undefined}
  />
{/each}
