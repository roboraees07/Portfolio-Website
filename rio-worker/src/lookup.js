// Lightweight public lookups for mentoring answers (no Google Search API quota needed).

const UA = 'RioPortfolioChat/1.0 (https://roboraees07.github.io; raees.info07@gmail.com)'

const SKIP =
  /^(hi|hello|hey|yo|sup|thanks|thank you|bye|goodbye|ok|okay|cool|nice|lol|haha)[\s!.?]*$/i

// Personal / bio / affection — answer from PROFILE or personality, never web lookup.
const NO_LOOKUP =
  /\b(love you|do you love|marry|dating|crush|girlfriend|boyfriend|kiss|born|birthday|hometown|your family|parents|siblings?|salary|phone|email|whatsapp|home address)\b|\b(where (?:are|were) you(?:\s+from|\s+born)?|where you (?:from|born)|who are you|your (?:name|age|bio|background|interests?|passions?|hobbies|experience|projects?|research))\b/i

const LOOKUP_HINT =
  /\b(what is|what are|what'?s|explain|define|definition|teach|guide|mentor|learn|difference|compare|versus|vs\.?|tell me about|how (?:does|do|can|to)|why (?:is|are|do)|sources?|research paper|agribot|drone|humanoid|llm|agentic|steam|robot|precision agriculture)\b/i

export function shouldLookup(text) {
  const t = (text || '').trim()
  if (!t || t.length < 12 || SKIP.test(t) || NO_LOOKUP.test(t)) return false
  return LOOKUP_HINT.test(t)
}

async function fetchJson(url, init = {}) {
  const res = await fetch(url, {
    ...init,
    headers: { Accept: 'application/json', 'User-Agent': UA, ...(init.headers || {}) },
  })
  if (!res.ok) return null
  return res.json().catch(() => null)
}

async function duckDuckGo(query) {
  // Prefer the non-www endpoint; some edge networks get empty/challenge pages otherwise.
  const url =
    'https://api.duckduckgo.com/?' +
    new URLSearchParams({ q: query, format: 'json', no_html: '1', skip_disambig: '1', t: 'rio-portfolio' })
  const data = await fetchJson(url)
  if (!data) return []
  const abstract = data.AbstractText || data.Abstract
  const out = []
  if (abstract && data.AbstractURL) {
    out.push({
      title: data.Heading || 'DuckDuckGo',
      uri: data.AbstractURL,
      snippet: String(abstract).slice(0, 420),
    })
  }
  for (const topic of data.RelatedTopics || []) {
    const item = topic.Topics ? topic.Topics[0] : topic
    if (!item?.FirstURL || !item?.Text) continue
    // Skip thin DuckDuckGo category pages like /c/The_Contours_songs
    if (/duckduckgo\.com\/c\//i.test(item.FirstURL)) continue
    out.push({
      title: item.Text.split(' - ')[0].slice(0, 80),
      uri: item.FirstURL,
      snippet: String(item.Text).slice(0, 280),
    })
    if (out.length >= 3) break
  }
  return out
}

async function wikipedia(query) {
  const searchUrl =
    'https://en.wikipedia.org/w/api.php?' +
    new URLSearchParams({
      action: 'opensearch',
      search: query,
      limit: '1',
      namespace: '0',
      format: 'json',
      origin: '*',
    })
  const search = await fetchJson(searchUrl)
  const title = Array.isArray(search?.[1]) ? search[1][0] : null
  if (!title) return []
  const summary = await fetchJson(
    `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`,
  )
  if (!summary?.extract) return []
  const uri = summary.content_urls?.desktop?.page || `https://en.wikipedia.org/wiki/${encodeURIComponent(title)}`
  return [
    {
      title: `Wikipedia: ${summary.title || title}`,
      uri,
      snippet: String(summary.extract).slice(0, 420),
    },
  ]
}

const ALIASES = {
  agribot: 'agricultural robot',
  agribots: 'agricultural robots',
  humanoid: 'humanoid robot',
  humanoids: 'humanoid robot',
  'agentic ai': 'intelligent agent',
  llms: 'large language model',
  llm: 'large language model',
  steam: 'STEAM education',
}

function normalizeQuery(text) {
  let q = String(text || '')
    .replace(
      /^(what(?:'s| is| are)|who(?:'s| is)|how(?: does| do| can| to)|why(?: is| are| do)|explain|define|tell me about)\s+/i,
      '',
    )
    .replace(/\b(please|briefly|guide me|mention your sources|cite(?: your)? sources|and sources)\b/gi, '')
    .replace(/[?!.]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 120)
  const lower = q.toLowerCase()
  for (const [from, to] of Object.entries(ALIASES)) {
    if (lower === from || lower.includes(from)) return to
  }
  return q || String(text || '').trim().slice(0, 120)
}

/**
 * Returns { block, sources } for injection into the model prompt.
 * Failures are soft — chat still works without lookup.
 */
export async function lookupWeb(query) {
  const q = normalizeQuery(query)
  if (!q) return { block: '', sources: [] }

  const settled = await Promise.allSettled([wikipedia(q), duckDuckGo(q)])
  const seen = new Set()
  const sources = []
  for (const result of settled) {
    if (result.status !== 'fulfilled') continue
    for (const item of result.value) {
      if (!item?.uri || seen.has(item.uri)) continue
      if (/duckduckgo\.com\/c\//i.test(item.uri)) continue
      seen.add(item.uri)
      sources.push(item)
      if (sources.length >= 3) break
    }
    if (sources.length >= 3) break
  }

  if (!sources.length) return { block: '', sources: [] }

  const block =
    'LOOKUP RESULTS (public web snippets for mentoring — use when helpful, cite them):\n' +
    sources
      .map((s, i) => `${i + 1}. ${s.title}\n   URL: ${s.uri}\n   Snippet: ${s.snippet}`)
      .join('\n')

  return { block, sources: sources.map(({ title, uri }) => ({ title, uri })) }
}
