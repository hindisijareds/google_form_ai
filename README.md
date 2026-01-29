```md
# Forms AI Helper (Edge Extension + Gemini Backend)

A Microsoft Edge extension that shows an **“AI Answer”** card above each Google Forms question. It calls a **local backend server** (Gemini) to generate draft answers.

✅ Draft suggestions only — no auto-submit.

---

## Why there’s a backend (important)
This project uses a backend server so your **API key stays on your machine** (environment variable).  
Do **NOT** put API keys inside the browser extension.

Gemini API keys guide (environment variables):  
https://ai.google.dev/gemini-api/docs/api-key

---

## What you get
- Injects a clean “AI Answer” UI above each question on Google Forms
- Extracts choices when available (radio/checkbox/dropdown)
- Requests suggestions from backend: `POST http://localhost:8787/suggest`
- Lets you Copy/Hide answers per question

---

## Requirements
- Microsoft Edge (Windows)
- Node.js (for backend)
- A Gemini API key (Google AI Studio)

Edge “Load unpacked / sideload” guide:  
https://learn.microsoft.com/en-us/microsoft-edge/extensions/getting-started/extension-sideloading

Gemini Quickstart (Node SDK install and first request):  
https://ai.google.dev/gemini-api/docs/quickstart

---

## Repo structure
Recommended layout:

```

forms-ai-helper/
extension/
manifest.json
content.js
popup.html
popup.js
icons/
forms-ai-backend/
server.js
package.json
package-lock.json
.env.example
.gitignore
README.md

````

If your files are named slightly differently (ex: `backend/` instead of `forms-ai-backend/`), just update the paths in commands below.

---

# Setup (Windows + Edge)

## 1) Create your Gemini API key
1. Open Google AI Studio (API Key page):
   https://aistudio.google.com/app/apikey
2. Create a key and copy it.

Docs: https://ai.google.dev/gemini-api/docs/api-key

---

## 2) Backend setup (Gemini server)

### 2.1 Open PowerShell in the backend folder
From repo root:

```powershell
cd forms-ai-backend
````

### 2.2 Install dependencies

```powershell
npm install
```

### 2.3 Set your API key using environment variables

Set **one** of these:

* `GEMINI_API_KEY` (recommended)
* `GOOGLE_API_KEY`

Docs show using `GEMINI_API_KEY` locally: [https://ai.google.dev/gemini-api/docs/api-key](https://ai.google.dev/gemini-api/docs/api-key)

#### Option A (fast for testing; current terminal session only)

```powershell
$env:GEMINI_API_KEY="PASTE_YOUR_KEY_HERE"
```

#### Option B (persistent; works after reopening terminal)

```powershell
setx GEMINI_API_KEY "PASTE_YOUR_KEY_HERE"
```

✅ After `setx`, **close PowerShell and open again**, then confirm:

```powershell
$env:GEMINI_API_KEY
```

### 2.4 Start the backend

```powershell
node server.js
```

Expected output:

```
Gemini backend running at http://localhost:8787/suggest
```

### 2.5 Quick backend test (optional)

```powershell
curl -Method POST http://localhost:8787/suggest `
  -ContentType "application/json" `
  -Body '{"questions":["Test question?"],"context":"Answer short."}'
```

Expected JSON:

```json
{"suggestions":["..."]}
```

---

## 3) Install the Edge extension (Developer Mode)

### 3.1 Open the extensions page

In Edge address bar, go to:

```
edge://extensions/
```

### 3.2 Enable Developer mode

Turn ON the **Developer mode** toggle.

### 3.3 Load the extension

1. Click **Load unpacked**
2. Select the folder:

   ```
   extension/
   ```

Official Edge sideload guide:
[https://learn.microsoft.com/en-us/microsoft-edge/extensions/getting-started/extension-sideloading](https://learn.microsoft.com/en-us/microsoft-edge/extensions/getting-started/extension-sideloading)

---

## 4) Use it on Google Forms

1. Open a form (must be on):

   ```
   https://docs.google.com/forms/...
   ```
2. Click the extension icon (pin it if you want)
3. In the popup, set:

   * Server URL: `http://localhost:8787/suggest`
4. Click **Get AI drafts**
5. “AI Answer” cards appear above each question.

---

# How choice questions work (very important)

When Google Forms has selectable options, the extension includes them inside the question text it sends, like:

* `Choose exactly one from: A | B | C`
* `Choose one or more from: A | B | C`

The backend is designed to:

* Return **one exact option** for “Choose exactly one…”
* Return a **comma-separated list** of exact options for “Choose one or more…”

⚠️ Dropdown note: Some dropdown options may only exist in the page DOM after clicking the dropdown at least once.

---

# Editing / Customizing (How to change stuff)

## Change the backend port

In `forms-ai-backend/server.js`, change:

```js
app.listen(8787, ...)
```

If you change the port, you must also change the extension popup Server URL to match.

---

## Change the Gemini model

In `forms-ai-backend/server.js`, change the model name in:

```js
model: "gemini-3-flash-preview"
```

Tip: Keep a fast model for quick drafts.

---

## Make answers longer/shorter or more strict

In `forms-ai-backend/server.js`, edit the `instructions` prompt text:

* Add “Answer in 1 sentence” or “Answer in bullet points”
* Add style rules (formal/casual)
* Add constraints like “No emojis”

---

## Force JSON output (recommended)

This project uses Gemini **Structured Outputs** so the model returns valid JSON according to a schema.

Docs:
[https://ai.google.dev/gemini-api/docs/structured-output](https://ai.google.dev/gemini-api/docs/structured-output)

If you remove structured outputs, you may get broken JSON more often.

---

## Change the injected UI design

Edit styles inside `extension/content.js` in `createShadowCard()`:

* background, blur, colors, font size
* button text (“Copy”, “Hide”)
* badge title (“AI Answer”)

Because the UI uses Shadow DOM, it stays isolated from Google Forms styling.

Content scripts concept (DOM read/write on pages):
[https://developer.chrome.com/docs/extensions/develop/concepts/content-scripts](https://developer.chrome.com/docs/extensions/develop/concepts/content-scripts)

---

## Add “Auto-fill” (NOT included by default)

This repo intentionally shows drafts only.
If you want auto-fill, you must:

* detect question types
* click/select the matching option elements
* handle required validations and grid questions
* be careful not to submit automatically

---

# Troubleshooting

## Popup shows “Server error (500) Missing GEMINI_API_KEY…”

Your backend process can’t see the key.

Fix:

1. Stop backend (Ctrl+C)
2. Set the key again:

   ```powershell
   $env:GEMINI_API_KEY="YOUR_KEY"
   ```
3. Run:

   ```powershell
   node server.js
   ```

Key docs:
[https://ai.google.dev/gemini-api/docs/api-key](https://ai.google.dev/gemini-api/docs/api-key)

---

## Popup shows “Failed to fetch”

Common causes:

* backend not running
* wrong Server URL
* firewall blocks local port

Fix:

* Make sure backend terminal shows:
  `Gemini backend running at http://localhost:8787/suggest`
* Ensure popup URL is exactly:
  `http://localhost:8787/suggest`

---

## Choices are not detected (only question text)

Possible reasons:

* Form type not supported (grid/linear scale)
* Dropdown options not loaded until opened
* Google Forms DOM changed

Fix:

* Click/open dropdown once
* Update selectors inside `extension/content.js` (choice extraction)

---

## I see weird text like `:contentReference[oaicite:...]` in README

Delete it. That text is NOT valid markdown and came from copy/paste artifacts.

---

# GitHub publishing notes

## DO NOT commit secrets

Never commit:

* `.env`
* API keys
* `node_modules/`

Use `.gitignore` to block them.

---

# Credits / References

* Edge “Load unpacked / sideloading”:
  [https://learn.microsoft.com/en-us/microsoft-edge/extensions/getting-started/extension-sideloading](https://learn.microsoft.com/en-us/microsoft-edge/extensions/getting-started/extension-sideloading)
* Gemini API key usage:
  [https://ai.google.dev/gemini-api/docs/api-key](https://ai.google.dev/gemini-api/docs/api-key)
* Gemini Quickstart:
  [https://ai.google.dev/gemini-api/docs/quickstart](https://ai.google.dev/gemini-api/docs/quickstart)
* Gemini Structured Outputs (JSON schema):
  [https://ai.google.dev/gemini-api/docs/structured-output](https://ai.google.dev/gemini-api/docs/structured-output)
* Content scripts:
  [https://developer.chrome.com/docs/extensions/develop/concepts/content-scripts](https://developer.chrome.com/docs/extensions/develop/concepts/content-scripts)

```

---

If you want, paste your repo’s root `ls` output and I’ll **edit the README paths** so they match your exact folder names (like if your backend folder is `backend/` instead of `forms-ai-backend/`).
::contentReference[oaicite:0]{index=0}
```
