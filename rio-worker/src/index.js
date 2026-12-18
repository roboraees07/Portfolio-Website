// Rio chat API: keeps the Gemini key on the server and streams Rio's replies as plain text.
import { SYSTEM_PROMPT } from './prompt.js'

const MAX_MESSAGES = 16
const MAX_CHARS = 1200

function cors(origin, env) {
  const allowed = (env.ALLOWED_ORIGINS || '').split(',').map((o) => o.trim()).filter(Boolean)
  const ok = origin && allowed.includes(origin)
  return {
    'Access-Control-Allow-Origin': ok ? origin : allowed[0] || '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  }
}

function reply(status, text, headers) {
  return new Response(text, { status, headers: { ...headers, 'Content-Type': 'text/plain; charset=utf-8' } })
}

function validate(body) {
  const messages = body && Array.isArray(body.messages) ? body.messages.slice(-MAX_MESSAGES) : null
  if (!messages || messages.length === 0) return null
  for (const m of messages) {
    if (!m || (m.role !== 'user' && m.role !== 'assistant') || typeof m.content !== 'string') return null
    if (!m.content.trim() || m.content.length > MAX_CHARS * 3) return null
  }
  if (messages[messages.length - 1].role !== 'user' || messages[messages.length - 1].content.length > MAX_CHARS) {
    return null
  }
  // Gemini expects the conversation to start with a user turn.
  while (messages.length && messages[0].role !== 'user') messages.shift()
  return messages
}

export default {
  async fetch(request, env) {
    const headers = cors(request.headers.get('Origin'), env)
    const url = new URL(request.url)

    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers })
    if (url.pathname === '/health') return reply(200, 'ok', headers)
    if (request.method !== 'POST' || url.pathname !== '/chat') return reply(404, 'Not found', headers)

    const origin = request.headers.get('Origin')
    const allowed = (env.ALLOWED_ORIGINS || '').split(',').map((o) => o.trim())
    if (!origin || !allowed.includes(origin)) return reply(403, 'Origin not allowed', headers)

    if (env.RIO_LIMITER) {
      const ip = request.headers.get('CF-Connecting-IP') || 'unknown'
      const { success } = await env.RIO_LIMITER.limit({ key: ip })
      if (!success) return reply(429, 'Too many messages, please wait a minute.', headers)
    }

    if (!env.GEMINI_API_KEY) return reply(500, 'Server is missing GEMINI_API_KEY', headers)

    let body
    try {
      body = await request.json()
    } catch {
      return reply(400, 'Invalid JSON', headers)
    }
    const messages = validate(body)
    if (!messages) return reply(400, 'Invalid messages', headers)

    const model = env.GEMINI_MODEL || 'gemini-flash-latest'
    const upstream = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:streamGenerateContent?alt=sse`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
          contents: messages.map((m) => ({
            role: m.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: m.content }],
          })),
          generationConfig: { temperature: 0.7, maxOutputTokens: 2048 },
        }),
      },
    )

    if (!upstream.ok || !upstream.body) {
      const detail = await upstream.text().catch(() => '')
      console.error('Gemini error', upstream.status, detail.slice(0, 500))
      const status = upstream.status === 429 ? 429 : 502
      return reply(status, status === 429 ? 'Rio is very popular right now, please try again in a minute.' : 'Upstream error', headers)
    }

    // Turn Gemini's server-sent events into a plain text stream of reply chunks.
    const encoder = new TextEncoder()
    const decoder = new TextDecoder()
    let buffer = ''
    const stream = upstream.body.pipeThrough(
      new TransformStream({
        transform(chunk, controller) {
          buffer += decoder.decode(chunk, { stream: true })
          const lines = buffer.split('\n')
          buffer = lines.pop() ?? ''
          for (const line of lines) {
            if (!line.startsWith('data:')) continue
            try {
              const data = JSON.parse(line.slice(5))
              const parts = data.candidates?.[0]?.content?.parts ?? []
              const text = parts.filter((p) => !p.thought && typeof p.text === 'string').map((p) => p.text).join('')
              if (text) controller.enqueue(encoder.encode(text))
            } catch {
              // Ignore partial or keep-alive lines.
            }
          }
        },
      }),
    )

    return new Response(stream, {
      headers: { ...headers, 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
    })
  },
}
