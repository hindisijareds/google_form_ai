# Forms AI Helper (Edge Extension + Gemini Backend)

A Microsoft Edge extension that shows an **“AI Answer”** card above each Google Forms question, using a **local backend server** (Gemini) to generate draft answers.

✅ Draft suggestions only — **no auto-submit**.

---

## Important security note (API keys)
**Do NOT put any API key inside the browser extension.**  
Keep keys only on the backend server using environment variables. This is standard best practice for protecting keys. :contentReference[oaicite:0]{index=0}

---

## What you get
- Reads questions from Google Forms pages (`docs.google.com/forms/*`)
- Extracts choices (radio/checkbox/dropdown when available)
- Sends questions to your local backend: `POST /suggest`
- Displays “AI Answer” overlays above each question

---

## Requirements
- Microsoft Edge (Windows)
- Node.js installed (for the backend)
- A **Gemini API key** created in Google AI Studio :contentReference[oaicite:1]{index=1}

---

## Repo structure (recommended)
