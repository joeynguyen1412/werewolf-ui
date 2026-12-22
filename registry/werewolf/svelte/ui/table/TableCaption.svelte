<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import { tableCaptionClassName, type TablePartProps } from "."

  let { class: className, children, ...rest }: TablePartProps = $props()
</script>

<caption data-slot="table-caption" {...rest} class={cn(tableCaptionClassName, className)}>{@render children?.()}</caption>
