<script lang="ts">
import { Comment, Fragment, Text, defineComponent, h, mergeProps, type Component, type PropType, type VNode } from "vue"
import { IconExternalLink } from "@tabler/icons-vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { linkClassName, linkColors, safeRel, type LinkVariant } from "."

function flatten(nodes: unknown): VNode[] {
  if (!Array.isArray(nodes)) return []
  return (nodes as VNode[]).flatMap((node) =>
    node.type === Fragment
      ? flatten(node.children)
      : node.type === Comment || (node.type === Text && String(node.children).trim() === "")
        ? []
        : [node],
  )
}

// A link that opens a new tab gets noopener and noreferrer, whatever rel says.
export default defineComponent({
  name: "Link",
  inheritAttrs: false,
  props: {
    variant: { type: String as PropType<LinkVariant>, default: "default" },
    external: { type: Boolean, default: false },
    asChild: { type: Boolean, default: false },
    href: { type: String, default: undefined },
    target: { type: String, default: undefined },
    rel: { type: String, default: undefined },
    class: { type: [String, Array, Object] as PropType<unknown>, default: undefined },
  },
  setup(props, { attrs, slots }) {
    return () => {
      const icon = props.external ? h(IconExternalLink, { size: 16, "aria-hidden": "true" }) : null
      const baseClass = cn(linkClassName, linkColors[props.variant], props.class as string | undefined)
      if (!props.asChild) {
        return h(
          "a",
          mergeProps(
            {
              "data-slot": "link",
              "data-variant": props.variant,
              "data-external": props.external || undefined,
              href: props.href,
              target: props.target,
              rel: safeRel(props.target, props.rel),
            },
            attrs,
            { class: baseClass },
          ),
          [...(slots.default?.() ?? []), icon],
        )
      }
      const children = flatten(slots.default?.() ?? [])
      if (children.length !== 1) throw new Error("Link asChild requires a single link element")
      const child = children[0]
      const childProps = (child.props ?? {}) as Record<string, unknown>
      const resolvedTarget = (childProps.target as string | undefined) ?? props.target
      const resolvedRel = safeRel(resolvedTarget, props.rel, childProps.rel as string | undefined)
      const merged = mergeProps(
        {
          "data-slot": "link",
          "data-variant": props.variant,
          "data-external": props.external || undefined,
          href: props.href,
          target: props.target,
        },
        attrs,
        childProps,
        {
          target: resolvedTarget,
          rel: resolvedRel,
          class: cn(baseClass, childProps.class as string | undefined),
        },
      )
      if (typeof child.type === "string") {
        const inner = Array.isArray(child.children) ? child.children : typeof child.children === "string" ? [child.children] : []
        return h(child.type, merged, icon ? [...inner, icon] : inner)
      }
      const childSlots = (child.children && typeof child.children === "object" && !Array.isArray(child.children)
        ? child.children
        : {}) as Record<string, ((...args: unknown[]) => unknown) | undefined>
      return h(child.type as Component, merged, {
        ...childSlots,
        default: (...args: unknown[]) => {
          const base = childSlots.default?.(...args)
          const list = Array.isArray(base) ? base : base != null ? [base] : []
          return icon ? [...list, icon] : list
        },
      })
    }
  },
})
</script>
