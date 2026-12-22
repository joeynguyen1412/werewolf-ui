<script lang="ts">
  import { getContext, onDestroy } from "svelte"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { RESIZABLE_DEFAULT_MAX, RESIZABLE_DEFAULT_MIN, resizableGroupKey, resizablePanelClassName, type ResizableGroupContext, type ResizablePanelProps } from "."

  let { defaultSize, minSize, maxSize, id: idProp, class: className, children, ...rest }: ResizablePanelProps = $props()
  const injected = getContext<ResizableGroupContext | undefined>(resizableGroupKey)
  if (!injected) throw new Error("ResizablePanel and ResizableHandle must be used inside ResizablePanelGroup")
  const group = injected
  const uid = $props.id()
  const id = $derived(idProp ?? `${uid}-panel`)
  const { index, unregister } = group.registerPanel(() => ({ id, minSize: minSize ?? RESIZABLE_DEFAULT_MIN, maxSize: maxSize ?? RESIZABLE_DEFAULT_MAX, defaultSize }))
  onDestroy(unregister)
  const size = $derived(group.sizes[index] ?? 0)
</script>

<!-- Panels grow by their share of the space the handles leave. -->
<div {...rest} {id} data-slot="resizable-panel" class={cn(resizablePanelClassName, className)} style:flex-grow={size} style:flex-shrink="1" style:flex-basis="0">
  {@render children?.()}
</div>
