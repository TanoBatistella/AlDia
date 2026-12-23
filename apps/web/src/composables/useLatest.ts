export function useLatest() {
  let lastRequest = 0

  return async function applyLatest<T>(request: Promise<T>, apply: (value: T) => void) {
    const current = ++lastRequest
    const value = await request
    if (current === lastRequest) apply(value)
  }
}
