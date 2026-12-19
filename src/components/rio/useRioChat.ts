import { useCallback, useEffect, useRef, useState } from 'react'
import { parseReply, type Emotion } from './emotions'

export type ChatMessage = {
  id: string
  role: 'user' | 'assistant'
  /** Raw text, including emotion tags for Rio's replies. */
  content: string
  /** Local notices (errors, greeting) are shown but never sent to the server. */
  local?: boolean
  /** True when the model reply was truncated and the visitor should type continue. */
  incomplete?: boolean
}

const INCOMPLETE_MARKER = /\[\[RIO_INCOMPLETE\]\]/gi
const INCOMPLETE_NOTE =
  /\n*_?This reply may have been cut off\. If it looks incomplete, type \*{0,2}continue\*{0,2} and I will finish the rest\._?/gi

export function splitIncomplete(raw: string): { text: string; incomplete: boolean } {
  const incomplete = /\[\[RIO_INCOMPLETE\]\]/i.test(raw) || /this reply may have been cut off/i.test(raw)
  const text = raw.replace(INCOMPLETE_MARKER, '').replace(INCOMPLETE_NOTE, '').trim()
  return { text, incomplete }
}

const STORAGE_KEY = 'rio-chat-v1'
const API_URL = (import.meta.env.VITE_RIO_API_URL as string | undefined)?.replace(/\/+$/, '')

export const rioConfigured = Boolean(API_URL)

const GREETING: ChatMessage = {
  id: 'greeting',
  role: 'assistant',
  local: true,
  content:
    "[waving] Hi, I'm **Rio**, Raees's digital twin! Ask me anything about my research, projects, experience, or how to get in touch.",
}

let counter = 0
const newId = () => `${Date.now().toString(36)}-${(counter++).toString(36)}`

function load(): ChatMessage[] {
  try {
    const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY) || 'null')
    if (Array.isArray(saved) && saved.length) return normalizeLoaded(saved)
  } catch {
    // Ignore unreadable storage.
  }
  return [GREETING]
}

function normalizeLoaded(messages: ChatMessage[]): ChatMessage[] {
  return messages.map((msg) => {
    if (msg.role !== 'assistant' || msg.local) return msg
    const { text, incomplete } = splitIncomplete(msg.content)
    return incomplete ? { ...msg, content: text, incomplete: true } : { ...msg, content: text }
  })
}

export function useRioChat() {
  const [messages, setMessages] = useState<ChatMessage[]>(load)
  const [status, setStatus] = useState<'idle' | 'waiting' | 'streaming'>('idle')
  const [emotion, setEmotion] = useState<Emotion>('waving')
  const abortRef = useRef<AbortController | null>(null)
  const settleRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  useEffect(() => {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-30)))
    } catch {
      // Storage full or blocked: the chat still works for this visit.
    }
  }, [messages])

  // After a reaction, Rio relaxes back into a friendly smile.
  const settle = useCallback((after = 4500) => {
    clearTimeout(settleRef.current)
    settleRef.current = setTimeout(() => setEmotion('happy'), after)
  }, [])

  useEffect(() => {
    settle(2500)
    return () => {
      clearTimeout(settleRef.current)
      abortRef.current?.abort()
    }
  }, [settle])

  const send = useCallback(
    async (text: string) => {
      const question = text.trim().slice(0, 1200)
      if (!question || status !== 'idle') return

      const userMsg: ChatMessage = { id: newId(), role: 'user', content: question }
      const replyId = newId()
      const history = [...messages, userMsg]
      setMessages(history)
      setStatus('waiting')
      clearTimeout(settleRef.current)
      setEmotion('thinking')

      const fail = (content: string) => {
        setMessages((prev) => [
          ...prev.filter((m) => m.id !== replyId),
          { id: replyId, role: 'assistant', local: true, content },
        ])
        setEmotion('sympathetic')
        settle()
      }

      if (!API_URL) {
        fail(
          "[sympathetic] I'm not connected yet, so I can't answer right now. You can reach the real Raees through the **contact form** on this page.",
        )
        setStatus('idle')
        return
      }

      const controller = new AbortController()
      abortRef.current = controller
      try {
        const res = await fetch(`${API_URL}/chat`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            messages: history
              .filter((m) => !m.local)
              .slice(-16)
              .map(({ role, content }) => ({ role, content: splitIncomplete(content).text })),
          }),
        })
        if (!res.ok || !res.body) {
          fail(
            res.status === 429
              ? "[sympathetic] So many questions at once! I need a short breather. Please try again in a minute."
              : "[sympathetic] Oops, something went wrong on my side. Please try again, or use the **contact form** to reach Raees directly.",
          )
          return
        }

        const reader = res.body.getReader()
        const decoder = new TextDecoder()
        let raw = ''
        setStatus('streaming')
        for (;;) {
          const { done, value } = await reader.read()
          if (done) break
          raw += decoder.decode(value, { stream: true })
          const { text: visible, incomplete } = splitIncomplete(raw)
          const { emotion: found } = parseReply(visible, true)
          if (found) setEmotion(found)
          setMessages((prev) => {
            const rest = prev.filter((m) => m.id !== replyId)
            return [...rest, { id: replyId, role: 'assistant', content: visible, incomplete }]
          })
        }
        const finished = splitIncomplete(raw)
        if (finished.incomplete) {
          setMessages((prev) => {
            const rest = prev.filter((m) => m.id !== replyId)
            return [...rest, { id: replyId, role: 'assistant', content: finished.text, incomplete: true }]
          })
        }
        if (!parseReply(finished.text).text) {
          fail("[sympathetic] Hmm, I lost my words there. Could you ask that again?")
          return
        }
        settle()
      } catch (err) {
        if ((err as Error).name === 'AbortError') return
        fail(
          "[sympathetic] I couldn't connect just now. Please check your connection and try again, or use the **contact form**.",
        )
      } finally {
        if (abortRef.current === controller) abortRef.current = null
        setStatus('idle')
      }
    },
    [messages, status, settle],
  )

  const reset = useCallback(() => {
    abortRef.current?.abort()
    setStatus('idle')
    setMessages([GREETING])
    setEmotion('waving')
    settle(2500)
  }, [settle])

  return { messages, status, emotion, send, reset }
}
