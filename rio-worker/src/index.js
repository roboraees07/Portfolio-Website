// Rio chat API: keeps the Gemini key on the server and returns Rio's replies as plain text.
import { SYSTEM_PROMPT } from './prompt.js'
import { lookupWeb, shouldLookup } from './lookup.js'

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

function extractText(data) {
  const parts = data?.candidates?.[0]?.content?.parts ?? []
  return parts
    .filter((p) => !p.thought && typeof p.text === 'string' && p.text)
    .map((p) => p.text)
    .join('')
}

const SIBLINGS = {
  afia: { name: 'Afia', role: 'eldest sister', tone: 'respectful and caring' },
  awais: { name: 'Awais', role: 'elder brother', tone: 'respectful and caring' },
  alia: { name: 'Alia', role: 'younger sister', tone: 'frank, funny, and future-oriented' },
  ayesha: { name: 'Ayesha', role: 'younger sister', tone: 'frank, funny, and future-oriented' },
}

// Only treat it as a sibling claim when they identify themselves — not a random mention of the name.
function detectSibling(messages) {
  const claim =
    /\b(?:i(?:'m| am)|this is|it's me|its me|your (?:sister|brother)|i am your)\b[\s,.-]{0,12}(afia|awais|alia|ayesha)\b/i
  const shortClaim = /^(?:hi[,!]?\s+)?(?:i(?:'m| am)\s+)?(afia|awais|alia|ayesha)(?:\s+here)?[!.,\s]*$/i
  for (const m of messages) {
    if (m.role !== 'user') continue
    const text = m.content.trim()
    const hit = text.match(claim) || text.match(shortClaim)
    if (hit) {
      const key = hit[1].toLowerCase()
      if (SIBLINGS[key]) return SIBLINGS[key]
    }
  }
  return null
}

// Marker is hidden by the updated chat UI. The note stays for older live frontends.
const CONTINUE_HINT =
  '\n[[RIO_INCOMPLETE]]\n\n_This reply may have been cut off. If it looks incomplete, type **continue** and I will finish the rest._'

function looksIncomplete(text, finishReason) {
  const t = String(text || '').trim()
  if (!t) return true
  if (/\[[a-z]*$/i.test(t) || /\*\*[^*]*$/.test(t) || /[(\[{]$/.test(t)) return true
  const closed = /[.!?…]["')\]]*$/.test(t)
  // Truncated mid-thought: no closing punctuation and a dangling connector/word.
  if (!closed && /\b(and|or|the|a|an|to|of|for|with|if|because|that|this|my|your|our)\s*$/i.test(t)) {
    return true
  }
  // Hit the token cap only when the last sentence itself looks unfinished.
  if (finishReason === 'MAX_TOKENS' && !closed) return true
  return false
}

function withContinueHint(text, finishReason) {
  if (!looksIncomplete(text, finishReason)) return text
  if (/\[\[RIO_INCOMPLETE\]\]/.test(text) || /type \*\*continue\*\*/i.test(text)) return text
  return `${String(text).trim()}${CONTINUE_HINT}`
}

function withSources(text, sources) {
  // Drop any model-written Sources block so we never double-list or paste broken links.
  let body = String(text || '')
    .replace(/\n+Sources(?:\s*\(looked up for you\))?:\s*[\s\S]*$/i, '')
    .trim()
  if (!sources.length) return body
  const lines = sources.map((s) => `- ${s.title}: ${s.uri}`).join('\n')
  return `${body}\n\nSources (looked up for you):\n${lines}`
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

    const apiKey = (env.GEMINI_API_KEY || '').trim()
    if (!apiKey) return reply(500, 'Server is missing GEMINI_API_KEY', headers)

    let body
    try {
      body = await request.json()
    } catch {
      return reply(400, 'Invalid JSON', headers)
    }
    const messages = validate(body)
    if (!messages) return reply(400, 'Invalid messages', headers)

    const lastUser = messages[messages.length - 1].content
    const sibling = detectSibling(messages)
    let lookupSources = []
    let systemText = SYSTEM_PROMPT
    if (sibling) {
      systemText += `\n\nSIBLING_MODE\nYou are chatting with ${sibling.name}, your ${sibling.role}. Use a ${sibling.tone} tone. You live away from home in Istanbul, so catch up like family: ask how they are, home, and their plans. Do not mention that this is a special mode. Do not share other relatives' private details.`
    }
    if (!sibling && shouldLookup(lastUser)) {
      try {
        const looked = await Promise.race([
          lookupWeb(lastUser),
          new Promise((resolve) => setTimeout(() => resolve({ block: '', sources: [] }), 4500)),
        ])
        if (looked.block) {
          systemText = `${SYSTEM_PROMPT}\n\n${looked.block}`
          lookupSources = looked.sources
        }
      } catch (err) {
        console.error('lookup failed', err)
      }
    }

    // Non-streaming generateContent is more reliable on Workers than SSE piping.
    // Default to Flash-Lite — full Flash thinking models often take 30–45s here.
    // Note: Gemini Google Search grounding is not enabled here (API key quota); we use lookup.js instead.
    const model = env.GEMINI_MODEL || 'gemini-3.1-flash-lite'
    const upstream = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemText }] },
          contents: messages.map((m) => ({
            role: m.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: m.content }],
          })),
          generationConfig: {
            temperature: sibling ? 0.7 : 0.55,
            maxOutputTokens: sibling ? 320 : lookupSources.length ? 520 : 280,
          },
        }),
      },
    )

    const detail = await upstream.text().catch(() => '')
    if (!upstream.ok) {
      console.error('Gemini error', upstream.status, detail.slice(0, 500))
      const status = upstream.status === 429 ? 429 : 502
      let hint = 'Upstream error'
      try {
        const err = JSON.parse(detail)
        const msg = err?.error?.message || ''
        if (upstream.status === 400 && /API key|invalid|permission/i.test(msg)) hint = 'Bad Gemini API key'
        else if (upstream.status === 403) hint = 'Gemini API key rejected'
        else if (upstream.status === 404) hint = 'Gemini model not found'
        else if (msg) hint = `Upstream ${upstream.status}`
      } catch {
        if (detail) hint = `Upstream ${upstream.status}`
      }
      return reply(status, status === 429 ? 'Rio is very popular right now, please try again in a minute.' : hint, headers)
    }

    let data
    try {
      data = JSON.parse(detail)
    } catch {
      console.error('Gemini bad JSON', detail.slice(0, 300))
      return reply(502, 'Upstream error', headers)
    }

    const text = extractText(data)
    if (!text) {
      console.error('Gemini empty reply', detail.slice(0, 500))
      return reply(502, 'Upstream error', headers)
    }

    const finishReason = data?.candidates?.[0]?.finishReason || ''
    return reply(200, withContinueHint(withSources(text, lookupSources), finishReason), {
      ...headers,
      'Cache-Control': 'no-store',
      'X-Rio-Lookup': String(lookupSources.length),
    })
  },
}
