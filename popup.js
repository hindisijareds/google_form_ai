const out = document.getElementById("out");
const btnSuggest = document.getElementById("btnSuggest");
const btnClear = document.getElementById("btnClear");
const contextEl = document.getElementById("context");
const serverUrlEl = document.getElementById("serverUrl");

function setOut(msg) { out.textContent = msg; }

async function getActiveTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab;
}

async function loadSettings() {
  const { serverUrl = "http://localhost:8787/suggest", context = "" } =
    await chrome.storage.sync.get(["serverUrl", "context"]);
  serverUrlEl.value = serverUrl;
  contextEl.value = context;
}

async function saveSettings() {
  await chrome.storage.sync.set({
    serverUrl: serverUrlEl.value.trim(),
    context: contextEl.value
  });
}

btnClear.addEventListener("click", async () => {
  const tab = await getActiveTab();
  try {
    await chrome.tabs.sendMessage(tab.id, { type: "CLEAR_AI_ANSWERS" });
    setOut("Cleared AI overlays.");
  } catch {
    setOut("Couldn't clear. Make sure you're on a Google Form page.");
  }
});

btnSuggest.addEventListener("click", async () => {
  btnSuggest.disabled = true;
  try {
    await saveSettings();
    const tab = await getActiveTab();

    setOut("Reading questions from the form...");
    const resp = await chrome.tabs.sendMessage(tab.id, { type: "GET_QUESTIONS" });
    const questions = resp?.questions || [];

    if (!questions.length) {
      setOut("No questions found. (Form layout may differ or page not fully loaded.)");
      return;
    }

    const serverUrl = serverUrlEl.value.trim() || "http://localhost:8787/suggest";
    setOut(`Found ${questions.length} questions.\nRequesting drafts from:\n${serverUrl}`);

    const r = await fetch(serverUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ questions, context: contextEl.value })
    });

    if (!r.ok) {
      const txt = await r.text();
      setOut(`Server error (${r.status}).\n${txt}`);
      return;
    }

    const data = await r.json();
    const drafts = data?.suggestions;

    if (!Array.isArray(drafts)) {
      setOut("Server response didn't contain `suggestions: string[]`.\n" + JSON.stringify(data, null, 2));
      return;
    }

    await chrome.tabs.sendMessage(tab.id, { type: "SHOW_AI_ANSWERS", drafts });
    setOut("Injected AI Answer cards above questions.\n(Scroll the form to see them.)");
  } catch (e) {
    setOut("Error: " + String(e) + "\n\nTip: Your backend must be running and allow CORS.");
  } finally {
    btnSuggest.disabled = false;
  }
});

loadSettings();
