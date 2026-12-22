<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import { tableCaptionClassName, type TablePartProps } from "."

  let { class: className, children, ...rest }: TablePartProps = $props()
</script>

<caption {...rest} data-slot="table-caption" class={cn(tableCaptionClassName, className)}>{@render children?.()}</caption>
