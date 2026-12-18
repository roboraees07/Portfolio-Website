import { useEffect, useState, type RefObject } from 'react'

/** Tracks whether an element is on screen so 3D scenes can stop rendering when hidden. */
export function useInViewport(ref: RefObject<Element | null>, rootMargin = '100px') {
  const [inView, setInView] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { rootMargin },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [ref, rootMargin])

  return inView
}
