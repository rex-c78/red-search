// Red Search image generation — free Pollinations AI, no key needed.

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  const { prompt } = req.body || {};
  if (!prompt) return res.status(400).json({ error: 'Prompt is required' });

  const seed = Math.floor(Math.random() * 1000000);
  const url = 'https://image.pollinations.ai/prompt/' + encodeURIComponent(prompt)
    + '?width=1024&height=1024&seed=' + seed + '&nologo=true&model=flux';

  try {
    const r = await fetch(url);
    if (!r.ok) return res.status(502).json({ error: 'Image service error ' + r.status });
    const buf = Buffer.from(await r.arrayBuffer());
    const type = r.headers.get('content-type') || 'image/jpeg';
    res.status(200).json({ image: 'data:' + type + ';base64,' + buf.toString('base64') });
  } catch (e) {
    res.status(502).json({ error: 'Image service unreachable' });
  }
}
