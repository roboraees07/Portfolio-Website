import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { RotateCcw, Send, X } from 'lucide-react'
import { RioAvatar } from './RioAvatar'
import { RichText } from './RichText'
import { parseReply } from './emotions'
import { useRioChat } from './useRioChat'

const SUGGESTIONS = [
  'What is your research about?',
  'What do you do at TÜBİTAK?',
  'Which projects are you proudest of?',
  'Are you open to PhD positions?',
  'How can I contact you?',
]

type Props = {
  open: boolean
  onClose: () => void
}

export default function RioChatPanel({ open, onClose }: Props) {
  const { messages, status, emotion, send, reset } = useRioChat()
  const [draft, setDraft] = useState('')
  const listRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const busy = status !== 'idle'
  const asked = messages.some((msg) => msg.role === 'user')
  const last = messages[messages.length - 1]

  useEffect(() => {
    // Focus the input with a mouse or keyboard; on touch screens wait for a tap so the keyboard doesn't jump up.
    if (open && window.matchMedia('(pointer: fine)').matches) inputRef.current?.focus({ preventScroll: true })
  }, [open])

  useEffect(() => {
    const list = listRef.current
    if (list) list.scrollTo({ top: list.scrollHeight, behavior: 'smooth' })
  }, [messages, status])

  // Lock page scroll behind the full-screen chat on phones.
  useEffect(() => {
    if (!open || !window.matchMedia('(max-width: 639px)').matches) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [open])

  const submit = (text: string) => {
    if (!text.trim() || busy) return
    send(text)
    setDraft('')
  }

  const onSubmit = (ev: FormEvent) => {
    ev.preventDefault()
    submit(draft)
  }

  const onKeyDown = (ev: KeyboardEvent<HTMLTextAreaElement>) => {
    if (ev.key === 'Enter' && !ev.shiftKey && !ev.nativeEvent.isComposing) {
      ev.preventDefault()
      submit(draft)
    }
  }

  const statusLabel = status === 'waiting' ? 'Thinking…' : status === 'streaming' ? 'Typing…' : 'Online'
  const finishedReply = status === 'idle' && last?.role === 'assistant' ? parseReply(last.content).text : ''

  return (
    <div
      id="rio-chat"
      role="dialog"
      aria-modal="false"
      aria-label="Chat with Rio, Raees's AI twin"
      hidden={!open}
      onKeyDown={(ev) => ev.key === 'Escape' && onClose()}
      className="fixed inset-0 z-[60] flex flex-col overflow-hidden sm:inset-auto sm:bottom-5 sm:right-5 sm:h-[min(640px,calc(100dvh-2.5rem))] sm:w-[400px] sm:rounded-2xl sm:border sm:shadow-2xl"
      style={{ background: 'var(--bg-elevated)', borderColor: 'var(--border)', color: 'var(--text)' }}
    >
      {/* Stage: Rio reacts here */}
      <div
        className="relative flex shrink-0 items-end gap-3 border-b px-4 pt-3"
        style={{
          borderColor: 'var(--border)',
          background: 'linear-gradient(160deg, var(--accent-soft), transparent 75%)',
        }}
      >
        <RioAvatar
          emotion={emotion}
          talking={status === 'streaming'}
          pondering={status === 'waiting'}
          className="h-32 w-32 shrink-0"
        />
        <div className="min-w-0 flex-1 pb-4">
          <p className="text-lg font-bold leading-tight">Rio</p>
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
            Raees's AI twin
          </p>
          <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
            <span
              className={`h-2 w-2 rounded-full ${busy ? 'animate-pulse' : ''}`}
              style={{ background: busy ? '#f59e0b' : '#10b981' }}
              aria-hidden="true"
            />
            {statusLabel}
          </p>
        </div>
        <div className="absolute right-2 top-2 flex gap-1">
          <button
            type="button"
            onClick={reset}
            className="flex h-10 w-10 items-center justify-center rounded-full transition-colors hover:bg-[var(--accent-soft)]"
            aria-label="Start a new chat"
            title="Start a new chat"
          >
            <RotateCcw size={18} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-full transition-colors hover:bg-[var(--accent-soft)]"
            aria-label="Close chat"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Conversation */}
      <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto overscroll-contain px-4 py-4">
        {messages.map((msg) => {
          const mine = msg.role === 'user'
          const text = mine ? msg.content : parseReply(msg.content, status === 'streaming').text
          if (!text) return null
          return (
            <div key={msg.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${mine ? 'rounded-br-md text-white' : 'rounded-bl-md border'}`}
                style={
                  mine
                    ? { background: 'linear-gradient(135deg, var(--cta-from), var(--cta-to))' }
                    : { background: 'var(--bg)', borderColor: 'var(--border)' }
                }
              >
                {mine ? <p className="whitespace-pre-wrap break-words">{text}</p> : <RichText text={text} />}
              </div>
            </div>
          )
        })}

        {status === 'waiting' && (
          <div className="flex justify-start" aria-hidden="true">
            <div className="flex gap-1 rounded-2xl rounded-bl-md border px-4 py-3" style={{ background: 'var(--bg)', borderColor: 'var(--border)' }}>
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className="h-2 w-2 animate-bounce rounded-full motion-reduce:animate-none"
                  style={{ background: 'var(--text-muted)', animationDelay: `${i * 0.15}s` }}
                />
              ))}
            </div>
          </div>
        )}

        {!asked && (
          <div className="flex flex-wrap gap-2 pt-1">
            {SUGGESTIONS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => submit(q)}
                disabled={busy}
                className="min-h-10 rounded-full border px-3 py-1.5 text-left text-xs font-medium transition-colors hover:bg-[var(--accent-soft)] disabled:opacity-50"
                style={{ borderColor: 'var(--border)', color: 'var(--accent)' }}
              >
                {q}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Screen readers hear each finished reply once */}
      <p className="sr-only" aria-live="polite">
        {finishedReply && `Rio says: ${finishedReply}`}
      </p>

      <form onSubmit={onSubmit} className="shrink-0 border-t px-3 pb-3 pt-3" style={{ borderColor: 'var(--border)' }}>
        <div className="flex items-end gap-2">
          <label htmlFor="rio-input" className="sr-only">
            Ask Rio a question
          </label>
          <textarea
            id="rio-input"
            ref={inputRef}
            value={draft}
            onChange={(ev) => setDraft(ev.target.value)}
            onKeyDown={onKeyDown}
            rows={1}
            maxLength={1200}
            placeholder="Ask me anything about Raees…"
            className="max-h-32 min-h-11 flex-1 resize-none rounded-xl border px-3 py-2.5 text-sm [field-sizing:content] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            style={{ background: 'var(--bg)', borderColor: 'var(--border)', color: 'var(--text)' }}
          />
          <button
            type="submit"
            disabled={busy || !draft.trim()}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white transition-opacity disabled:opacity-40"
            style={{ background: 'linear-gradient(135deg, var(--cta-from), var(--cta-to))' }}
            aria-label="Send message"
          >
            <Send size={18} aria-hidden="true" />
          </button>
        </div>
        <p className="mt-2 text-center text-[11px]" style={{ color: 'var(--text-muted)' }}>
          Rio is an AI and can make mistakes. For anything important, contact Raees directly.
        </p>
      </form>
    </div>
  )
}
