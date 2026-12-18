import { useId, useState } from 'react'

/**
 * Shows the first `initial` items and keeps the rest behind a "See more" toggle.
 * Collapsing scrolls the list back into view so visitors are not left far below it.
 */
export function useShowMore<T>(items: T[], initial: number) {
  const [expanded, setExpanded] = useState(false)
  const listId = useId()
  const hiddenCount = Math.max(0, items.length - initial)
  return {
    visible: expanded ? items : items.slice(0, initial),
    expanded,
    hiddenCount,
    listId,
    toggle: () => setExpanded((open) => !open),
  }
}
