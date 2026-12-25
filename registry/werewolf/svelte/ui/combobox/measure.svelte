<script module lang="ts">
  import { mount, unmount, type Snippet } from "svelte"

  import Measure from "./measure.svelte"

  /** The words a snippet draws, read by drawing it once off the page. In the browser only; on the server it is "". */
  export function snippetText(snippet: Snippet): string {
    if (typeof document === "undefined") return ""
    const host = document.createElement("div")
    const instance = mount(Measure, { target: host, props: { snippet } })
    const text = host.textContent ?? ""
    unmount(instance)
    return text
  }
</script>

<script lang="ts">
  let { snippet }: { snippet: Snippet } = $props()
</script>

{@render snippet()}
