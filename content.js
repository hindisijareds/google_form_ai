const ANSWER_ATTR = "data-ai-answer-injected";

/* ---------------- UI (same as yours) ---------------- */

function createShadowCard(answerText, { onCopy, onHide }) {
  const host = document.createElement("div");
  const shadow = host.attachShadow({ mode: "open" });

  const style = document.createElement("style");
  style.textContent = `
    :host { all: initial; }
    .card {
      font-family: ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Arial;
      border-radius: 14px;
      padding: 10px 12px;
      margin: 8px 0 10px 0;
      background: rgba(18, 18, 22, 0.78);
      backdrop-filter: blur(10px);
      -webkit-backdrop-filter: blur(10px);
      border: 1px solid rgba(255,255,255,0.12);
      box-shadow: 0 10px 24px rgba(0,0,0,0.18);
      color: #fff;
      display: grid;
      gap: 8px;
    }
    .top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }
    .badge {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      font-weight: 650;
      font-size: 12px;
      letter-spacing: 0.2px;
    }
    .dot {
      width: 9px;
      height: 9px;
      border-radius: 999px;
      background: #7CFF6B;
      box-shadow: 0 0 0 4px rgba(124,255,107,0.15);
    }
    .actions {
      display: inline-flex;
      gap: 8px;
    }
    button {
      all: unset;
      cursor: pointer;
      user-select: none;
      padding: 6px 10px;
      border-radius: 10px;
      font-size: 12px;
      border: 1px solid rgba(255,255,255,0.14);
      background: rgba(255,255,255,0.08);
      transition: transform 0.06s ease, background 0.12s ease;
    }
    button:hover { background: rgba(255,255,255,0.12); }
    button:active { transform: translateY(1px); }
    .answer {
      font-size: 13px;
      line-height: 1.35;
      color: rgba(255,255,255,0.92);
      white-space: pre-wrap;
      word-break: break-word;
    }
    .muted {
      font-size: 11px;
      color: rgba(255,255,255,0.65);
    }
  `;
  shadow.appendChild(style);

  const card = document.createElement("div");
  card.className = "card";

  const top = document.createElement("div");
  top.className = "top";

  const badge = document.createElement("div");
  badge.className = "badge";
  badge.innerHTML = `<span class="dot"></span><span>AI Answer</span>`;

  const actions = document.createElement("div");
  actions.className = "actions";

  const copyBtn = document.createElement("button");
  copyBtn.textContent = "Copy";
  copyBtn.addEventListener("click", onCopy);

  const hideBtn = document.createElement("button");
  hideBtn.textContent = "Hide";
  hideBtn.addEventListener("click", onHide);

  actions.append(copyBtn, hideBtn);
  top.append(badge, actions);

  const answer = document.createElement("div");
  answer.className = "answer";
  answer.textContent = answerText || "…";

  const note = document.createElement("div");
  note.className = "muted";
  note.textContent = "Draft only — review before submitting.";

  card.append(top, answer, note);
  shadow.appendChild(card);

  return host;
}

function getQuestionBlocks() {
  return Array.from(document.querySelectorAll('[role="listitem"]'));
}

function getQuestionTextFromBlock(block) {
  const heading = block.querySelector('[role="heading"]');
  const text = heading?.innerText?.trim();
  return text || null;
}

function injectAnswerAboveQuestion(block, answerText) {
  if (block.querySelector(`[${ANSWER_ATTR}="1"]`)) return;

  const heading = block.querySelector('[role="heading"]');
  if (!heading) return;

  const wrapper = document.createElement("div");
  wrapper.setAttribute(ANSWER_ATTR, "1");

  const cardHost = createShadowCard(answerText, {
    onCopy: async () => {
      try { await navigator.clipboard.writeText(answerText || ""); } catch {}
    },
    onHide: () => wrapper.remove()
  });

  wrapper.appendChild(cardHost);
  heading.parentElement?.insertBefore(wrapper, heading);
}

function clearAllInjected() {
  document.querySelectorAll(`[${ANSWER_ATTR}="1"]`).forEach(el => el.remove());
}

function upsertAllAnswers(drafts) {
  const blocks = getQuestionBlocks();
  let idx = 0;
  for (const block of blocks) {
    const qText = getQuestionTextFromBlock(block);
    if (!qText) continue;
    const ans = Array.isArray(drafts) ? (drafts[idx] ?? "") : "";
    injectAnswerAboveQuestion(block, ans);
    idx++;
  }
}

/* ---------------- NEW: choice extraction ----------------
   We detect common Google Forms choice widgets via ARIA roles:
   - role="radio" (multiple choice)
   - role="checkbox" (checkboxes)
   - role="listbox" + role="option" (dropdowns)
   These ARIA roles are standard definitions. :contentReference[oaicite:2]{index=2}
---------------------------------------------------------- */

function normalizeText(s) {
  return (s || "").replace(/\s+/g, " ").trim();
}

function optionLabelFromEl(el) {
  // Best-effort: Forms often stores usable labels in aria-label or data-value.
  const candidates = [
    el.getAttribute?.("data-value"),
    el.getAttribute?.("aria-label"),
    el.getAttribute?.("title"),
    el.innerText
  ];
  for (const c of candidates) {
    const t = normalizeText(c);
    if (t) return t;
  }
  return null;
}

function uniqueNonEmpty(arr) {
  const seen = new Set();
  const out = [];
  for (const v of arr) {
    const t = normalizeText(v);
    if (!t) continue;
    if (seen.has(t)) continue;
    seen.add(t);
    out.push(t);
  }
  return out;
}

function extractChoiceInfo(block) {
  // Multiple choice (single select)
  const radios = Array.from(block.querySelectorAll('[role="radio"]'));
  if (radios.length) {
    const options = uniqueNonEmpty(radios.map(optionLabelFromEl).filter(Boolean));
    if (options.length) return { kind: "single", options };
  }

  // Checkboxes (multi select)
  const checks = Array.from(block.querySelectorAll('[role="checkbox"]'));
  if (checks.length) {
    const options = uniqueNonEmpty(checks.map(optionLabelFromEl).filter(Boolean));
    if (options.length) return { kind: "multi", options };
  }

  // Dropdowns (listbox -> option)
  const listbox = block.querySelector('[role="listbox"]');
  if (listbox) {
    const opts = Array.from(listbox.querySelectorAll('[role="option"]'));
    const options = uniqueNonEmpty(opts.map(optionLabelFromEl).filter(Boolean));
    if (options.length) return { kind: "single", options };
  }

  return null;
}

function formatQuestionForAI(qText, choiceInfo) {
  if (!choiceInfo || !choiceInfo.options?.length) return qText;

  const instruction =
    choiceInfo.kind === "multi"
      ? "Choose one or more from (reply using ONLY these exact options; separate multiple with commas):"
      : "Choose exactly one from (reply using ONLY one of these exact options):";

  const choicesLine = choiceInfo.options.join(" | ");
  return `${qText}\n${instruction} ${choicesLine}`;
}

/* ---------------- Messages ---------------- */

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg?.type === "GET_QUESTIONS") {
    const questions = [];

    for (const b of getQuestionBlocks()) {
      const qText = getQuestionTextFromBlock(b);
      if (!qText) continue;

      const choiceInfo = extractChoiceInfo(b);
      questions.push(formatQuestionForAI(qText, choiceInfo));
    }

    sendResponse({ questions });
    return true;
  }

  if (msg?.type === "SHOW_AI_ANSWERS") {
    upsertAllAnswers(msg.drafts || []);
    sendResponse({ ok: true });
    return true;
  }

  if (msg?.type === "CLEAR_AI_ANSWERS") {
    clearAllInjected();
    sendResponse({ ok: true });
    return true;
  }
});

/* ---------------- Observer (same as yours) ---------------- */

const mo = new MutationObserver(() => {
  // If Forms re-renders, you can optionally re-inject here.
});
mo.observe(document.documentElement, { childList: true, subtree: true });
