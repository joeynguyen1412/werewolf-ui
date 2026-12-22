import { ref, watch, type Ref } from "vue"

/**
 * True while something that was on at the first render stays on: a panel open by default, a preset check. Put it on the
 * element as data-initial and write its entrance with not-data-initial:starting, because a starting style also runs when
 * the page first draws. The server renders the attribute too, so the entrance never plays before hydration.
 */
export function useInitial(on: () => boolean): Readonly<Ref<boolean>> {
  const initial = ref(on())
  if (initial.value) {
    const stop = watch(
      on,
      (next) => {
        if (next) return
        initial.value = false
        stop()
      },
      { flush: "sync" },
    )
  }
  return initial
}
