FORMS AI HELPER (Draft Answers) — Edge/Chrome MV3 Extension
==========================================================

What it does
- Reads Google Forms questions on https://docs.google.com/forms/*
- Shows an "AI Answer" card above each question with a suggested draft
- Does NOT auto-submit and does NOT bypass any access controls

Important: API key safety
- Do NOT put your OpenAI API key inside the extension.
- Route requests through YOUR server.
OpenAI key safety best practices:
https://help.openai.com/en/articles/5112595-best-practices-for-api-key-safety

How to install on Microsoft Edge
1) Open edge://extensions/
2) Enable Developer mode
3) Click "Load unpacked"
4) Select the folder "forms-ai-helper" (the one that contains manifest.json)

Backend contract
- The popup calls: http://localhost:8787/suggest by default.
- Your server must accept POST JSON: { questions: string[], context?: string }
- It should return: { suggestions: string[] }

If you change your server URL, update it in the popup (it saves to storage).

Note
- Google Forms HTML can change, so selectors may need tweaks for some forms.
