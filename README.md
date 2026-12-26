# Red Search — free website

Perplexity-style AI search: ask anything, get an answer with sources,
in the same language you asked in. English interface, Black R logo.

## Cost: FREE
- Hosting: Vercel free plan
- AI answers: Google Gemini free tier (free API key)
- Sources: DuckDuckGo + Wikipedia (no key needed)
- Domain: optional. Free address looks like `red-search.vercel.app`.
  A custom domain (redsearch.com) costs money per year — add later if you want.

## How to put it online (free, 5 minutes)
1. Get a free Gemini API key: https://aistudio.google.com/apikey
2. Make a free Vercel account: https://vercel.com
3. In Vercel, import this folder as a new project (or drag-and-drop deploy).
4. In the project: Settings → Environment Variables → add
   `GEMINI_API_KEY` = your key.
5. Deploy. Your website is live at `your-project.vercel.app`.

## Files
- `public/index.html` — the website (design, logo, search box)
- `api/ask.js` — the brain (sources + AI answer)
