// Red Search API — free tier, fast.
// Sources (DuckDuckGo + Wikipedia) fetched in parallel with short timeouts,
// then one Gemini call with thinking off for speed.

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  const { question, mode } = req.body || {};
  if (!question) return res.status(400).json({ error: 'Question is required' });

  const key = process.env.GEMINI_API_KEY;
  if (!key) return res.status(500).json({ error: 'GEMINI_API_KEY is not set on the server' });

  const timed = (url, ms) => {
    const c = new AbortController();
    const t = setTimeout(() => c.abort(), ms);
    return fetch(url, { signal: c.signal }).finally(() => clearTimeout(t));
  };

  // 1) Free sources in parallel, max 4s each
  const [ddgR, wikiR] = await Promise.allSettled([
    timed('https://api.duckduckgo.com/?q=' + encodeURIComponent(question) + '&format=json&no_html=1', 4000).then(r => r.json()),
    timed('https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=' + encodeURIComponent(question) + '&format=json&srlimit=4', 4000).then(r => r.json())
  ]);

  const sources = [];
  if (ddgR.status === 'fulfilled') {
    const d = ddgR.value;
    if (d.AbstractURL) sources.push({ title: d.Heading || question, url: d.AbstractURL, snippet: (d.AbstractText || '').slice(0, 300) });
    (d.RelatedTopics || []).slice(0, 4).forEach(t => {
      if (t.FirstURL && t.Text) sources.push({ title: t.Text.split(' - ')[0], url: t.FirstURL, snippet: t.Text.slice(0, 300) });
    });
  }
  if (wikiR.status === 'fulfilled') {
    (wikiR.value.query?.search || []).forEach(s => {
      sources.push({
        title: s.title + ' — Wikipedia',
        url: 'https://en.wikipedia.org/wiki/' + encodeURIComponent(s.title.replace(/ /g, '_')),
        snippet: (s.snippet || '').replace(/<[^>]+>/g, '').slice(0, 300)
      });
    });
  }

  const top = sources.slice(0, 5);
  const sourceText = top.map((s, i) => `[${i + 1}] ${s.title} (${s.url})\n${s.snippet}`).join('\n\n');

  const prompt = `You are Red Search, an AI answer engine.
Answer in the SAME language and script as the question (Roman Urdu, Pashto, English, Arabic, Spanish, any language).
Use the sources and cite inline as [1], [2] after the facts they support.
${mode === 'deep' ? 'Give a detailed answer with clear sections.' : 'Give a clear, concise answer, under 180 words.'}
End with "RELATED:" then 3 follow-up questions in the same language, separated by " | ".

Sources:
${sourceText || '(no sources — answer from your knowledge, no citations)'}

Question: ${question}`;

  const g = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=' + key, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        maxOutputTokens: mode === 'deep' ? 1200 : 600
      }
    })
  });
  const gj = await g.json();
  if (!g.ok) return res.status(502).json({ error: gj.error?.message || 'AI service error' });

  let answer = gj.candidates?.[0]?.content?.parts?.map(p => p.text).join('') || '';
  let related = [];
  const rel = answer.split(/RELATED:/i);
  if (rel.length > 1) {
    answer = rel[0].trim();
    related = rel[1].split('|').map(s => s.trim()).filter(Boolean).slice(0, 3);
  }

  res.status(200).json({ answer, sources: top, related });
}
