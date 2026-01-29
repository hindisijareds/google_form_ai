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
forms-ai-helper/
extension/ # Edge extension
backend/ # Node server (Gemini)
.gitignore
README.md


---

# Step-by-step setup (Windows + Edge)

## 1) Create your Gemini API key
1. Open Google AI Studio and create/view an API key.
2. Copy the key (you’ll use it as an environment variable). :contentReference[oaicite:2]{index=2}

---

## 2) Backend setup (Node server)

### 2.1 Open a terminal in the backend folder
```powershell
cd backend
2.2 Install dependencies
npm install
2.3 Set your API key (recommended: environment variable)
Option A — Fast (only for this terminal session)
$env:GEMINI_API_KEY="PASTE_YOUR_KEY_HERE"
PowerShell uses $env:NAME=... to set environment variables for the current session. 

Option B — Persistent (works after reopening terminal)
setx GEMINI_API_KEY "PASTE_YOUR_KEY_HERE"
After using setx, close and reopen PowerShell so the new variable loads. 

✅ Verify the key is visible:

$env:GEMINI_API_KEY
2.4 Run the backend
node server.js
You should see:

Gemini backend running at http://localhost:8787/suggest
2.5 (Optional) Test the backend quickly
curl -Method POST http://localhost:8787/suggest `
  -ContentType "application/json" `
  -Body '{"questions":["Test question?"],"context":"Answer short."}'
You should get:

{"suggestions":["..."]}
3) Install the Edge extension (Developer Mode)
3.1 Open the Extensions page
In Edge, go to:

edge://extensions/

3.2 Enable Developer mode
Turn ON Developer mode (toggle).

3.3 Load the extension
Click Load unpacked

Select the folder: extension/

This is Microsoft’s official “sideload / Load unpacked” flow for local testing. 

4) Use it on Google Forms
Open a Google Form (must be on docs.google.com/forms/...)

Click the extension icon (pin it for convenience)

In the popup, set the Server URL to:

http://localhost:8787/suggest

Click Get AI drafts

You’ll see an AI Answer card above each question.

How choices are handled (important)
If the question includes choices (example radio buttons / checkboxes), the extension sends them as part of the prompt like:

“Choose exactly one from: A | B | C”

“Choose one or more from: A | B | C”

The backend enforces that the AI must pick from the listed options.

Note: Some dropdown options may only appear in the page after clicking the dropdown once.

Troubleshooting
“Server error (500) Missing GEMINI_API_KEY…”
You didn’t set the environment variable, or you set it in a different terminal.

Fix: set it again and restart the backend.

Gemini quickstart: if you set GEMINI_API_KEY, the client picks it up automatically. 

“Failed to fetch” (popup)
Backend not running

Wrong Server URL

Port blocked by firewall

Make sure node server.js is running and URL is http://localhost:8787/suggest.

AI outputs not JSON / broken format
This project uses Gemini Structured Outputs to force JSON responses using a JSON Schema. 

Development notes
Do NOT commit secrets
Never commit .env or keys to GitHub. Keep secrets in environment variables. 

Suggested .gitignore
At minimum:

node_modules/
.env
.env.*
!.env.example
)Do not commit node_modules/.(
