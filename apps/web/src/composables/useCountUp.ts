import { onBeforeUnmount, ref, watch, type Ref } from 'vue'

export function useCountUp(target: Ref<number>, duration = 700) {
  const value = ref(0)
  let frame = 0

  watch(
    target,
    (next, previous) => {
      cancelAnimationFrame(frame)
      const start = performance.now()
      const from = previous ?? 0
      const step = (now: number) => {
        const progress = Math.min(1, (now - start) / duration)
        const eased = 1 - (1 - progress) ** 3
        value.value = from + (next - from) * eased
        if (progress < 1) frame = requestAnimationFrame(step)
        else value.value = next
      }
      frame = requestAnimationFrame(step)
    },
    { immediate: true },
  )

  onBeforeUnmount(() => cancelAnimationFrame(frame))
  return value
}
