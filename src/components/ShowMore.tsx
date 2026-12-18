import { ChevronDown } from 'lucide-react'

export function ShowMoreButton({
  expanded,
  hiddenCount,
  label,
  listId,
  onToggle,
}: {
  expanded: boolean
  hiddenCount: number
  label: string
  listId: string
  onToggle: () => void
}) {
  if (hiddenCount <= 0) return null

  const handleClick = () => {
    if (expanded) {
      const list = document.getElementById(listId)
      if (list && list.getBoundingClientRect().top < 0) {
        list.scrollIntoView({ block: 'start' })
      }
    }
    onToggle()
  }

  return (
    <div className="mt-6 flex justify-center">
      <button
        type="button"
        onClick={handleClick}
        aria-expanded={expanded}
        aria-controls={listId}
        className="inline-flex min-h-11 items-center gap-2 rounded-full border px-5 text-sm font-semibold transition duration-200 hover:-translate-y-0.5"
        style={{ borderColor: 'var(--border)', background: 'var(--bg-elevated)' }}
      >
        {expanded
          ? `Show fewer ${label}`
          : `See ${hiddenCount} more ${hiddenCount === 1 ? label.replace(/s$/, '') : label}`}
        <ChevronDown
          className={`h-4 w-4 transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>
    </div>
  )
}
