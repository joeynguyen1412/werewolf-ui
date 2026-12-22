<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import { IMAGE_RATIOS, imageBlurredClassName, imageClassName, imageRadiusVariants, imageRootClassName, type ImageProps, type ImageRatio, type ImageStatus } from "."

  let { src, alt, placeholderSrc, ratio, radius = "auto", class: className, style, onload, onerror, ...rest }: ImageProps = $props()
  let status = $state<ImageStatus>("loading")
  let img = $state<HTMLImageElement | null>(null)
  // An image already in the cache, or one that loaded before the page became interactive, has fired its load event
  // before Svelte listened. Read it once mounted, so a cached image shows at once with no blur. A new src starts over:
  // the placeholder shows again until the new image loads.
  $effect(() => {
    void src
    status = "loading"
    const element = img
    if (!element || !src || !element.complete) return
    status = element.naturalWidth > 0 ? "loaded" : "error"
  })
  const resolvedRatio = $derived(typeof ratio === "string" && ratio in IMAGE_RATIOS ? IMAGE_RATIOS[ratio as ImageRatio] : ratio)
</script>

<!-- Until there is a src the frame stands in for the image, so it carries the name. -->
<span
  data-slot="image"
  data-status={status}
  role={!src && alt ? "img" : undefined}
  aria-label={!src && alt ? alt : undefined}
  class={cn(imageRootClassName, imageRadiusVariants[radius], className)}
  {style}
  style:aspect-ratio={resolvedRatio}
>
  {#if placeholderSrc}<img data-slot="image-blurred" src={placeholderSrc} alt="" aria-hidden="true" class={imageBlurredClassName} />{/if}
  <!-- A failed image shows too, so the browser's broken-image box and the alt text replace the placeholder. -->
  {#if src}
    <img
      {...rest}
      bind:this={img}
      data-slot="image-full"
      data-loaded={status !== "loading" ? "" : undefined}
      {src}
      {alt}
      class={imageClassName}
      onload={(event) => {
        status = "loaded"
        onload?.(event)
      }}
      onerror={(event) => {
        status = "error"
        onerror?.(event)
      }}
    />
    <!-- Without JavaScript the load event never fires, so the image is drawn plainly on top. -->
    <noscript><img {src} {alt} class="absolute inset-0 size-full object-cover" /></noscript>
  {/if}
</span>
