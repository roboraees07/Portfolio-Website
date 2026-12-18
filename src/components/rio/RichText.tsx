import { Fragment, type ReactNode } from 'react'

const INLINE = /(\*\*[^*]+\*\*|https?:\/\/[^\s)]+)/g

function inline(text: string): ReactNode[] {
  return text.split(INLINE).map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return <strong key={i}>{part.slice(2, -2)}</strong>
    }
    if (/^https?:\/\//.test(part)) {
      const url = part.replace(/[.,;:!?]+$/, '')
      const trailing = part.slice(url.length)
      return (
        <Fragment key={i}>
          <a href={url} target="_blank" rel="noopener noreferrer" className="break-all font-medium underline underline-offset-2" style={{ color: 'var(--accent)' }}>
            {url.replace(/^https?:\/\/(www\.)?/, '')}
          </a>
          {trailing}
        </Fragment>
      )
    }
    return <Fragment key={i}>{part}</Fragment>
  })
}

/** Renders Rio's light formatting (bold, "- " bullets, links) without injecting HTML. */
export function RichText({ text }: { text: string }) {
  const blocks: ReactNode[] = []
  let bullets: string[] = []
  const flush = () => {
    if (!bullets.length) return
    blocks.push(
      <ul key={`ul-${blocks.length}`} className="list-disc space-y-1 pl-5">
        {bullets.map((b, i) => (
          <li key={i}>{inline(b)}</li>
        ))}
      </ul>,
    )
    bullets = []
  }
  for (const line of text.split('\n')) {
    const bullet = line.match(/^\s*[-*•]\s+(.*)$/)
    if (bullet) {
      bullets.push(bullet[1])
      continue
    }
    flush()
    if (line.trim()) blocks.push(<p key={`p-${blocks.length}`}>{inline(line)}</p>)
  }
  flush()
  return <div className="space-y-2">{blocks}</div>
}
