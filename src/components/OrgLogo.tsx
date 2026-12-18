import { useState } from 'react'

/** Initials from the organization name, e.g. "Stixor Technologies, Islamabad" -> "ST". */
function initials(org: string) {
  const name = org.split(/[,·(]/)[0]
  const words = name.split(/\s+/).filter((w) => /^[A-Za-zÀ-ž]/.test(w) && !/^(of|and|the|for|&)$/i.test(w))
  return (words.length > 1 ? words[0][0] + words[1][0] : name.replace(/[^A-Za-zÀ-ž]/g, '').slice(0, 2)).toUpperCase()
}

/** Organization logo on a white tile (logos stay legible in dark mode); initials until a logo file exists. */
export function OrgLogo({ src, org }: { src?: string; org: string }) {
  const [failed, setFailed] = useState(false)
  const showImage = src && !failed

  return (
    <span
      className="flex h-12 w-[4.75rem] shrink-0 items-center justify-center overflow-hidden rounded-xl border text-sm font-bold"
      style={{
        borderColor: 'var(--border)',
        background: showImage ? '#ffffff' : 'var(--accent-soft)',
        color: 'var(--text)',
      }}
      aria-hidden="true"
    >
      {showImage ? (
        <img
          src={src}
          alt=""
          width={76}
          height={48}
          className="max-h-[88%] max-w-[92%] object-contain"
          loading="lazy"
          onError={() => setFailed(true)}
        />
      ) : (
        initials(org)
      )}
    </span>
  )
}
