import express from "express";
import cors from "cors";
import { GoogleGenAI } from "@google/genai";

const app = express();
app.use(express.json());
app.use(cors());

const ai = new GoogleGenAI({});

function normalize(s) {
  return (s || "").trim();
}

// Extract choices embedded by your content.js like:
// "Choose exactly one from: A | B | C"
// "Choose one or more from: A | B | C"
function parseChoiceRule(questionText) {
  const q = questionText || "";

  const singleMatch = q.match(/Choose exactly one from[^:]*:\s*(.+)$/im);
  if (singleMatch) {
    const options = singleMatch[1].split("|").map(s => normalize(s)).filter(Boolean);
    return { kind: "single", options };
  }

  const multiMatch = q.match(/Choose one or more from[^:]*:\s*(.+)$/im);
  if (multiMatch) {
    const options = multiMatch[1].split("|").map(s => normalize(s)).filter(Boolean);
    return { kind: "multi", options };
  }

  return null;
}

// Pick best matching option (simple fuzzy contains)
function bestOptionMatch(answer, options) {
  const a = normalize(answer).toLowerCase();
  if (!a) return options[0] || "";

  // exact match (case-insensitive)
  const exact = options.find(o => o.toLowerCase() === a);
  if (exact) return exact;

  // contains match
  const contains = options.find(o => a.includes(o.toLowerCase()) || o.toLowerCase().includes(a));
  if (contains) return contains;

  // fallback: first option
  return options[0] || "";
}

function enforceChoices(answer, rule) {
  if (!rule || !rule.options?.length) return normalize(answer);

  if (rule.kind === "single") {
    return bestOptionMatch(answer, rule.options);
  }

  // multi: allow comma-separated
  const parts = (answer || "")
    .split(",")
    .map(s => normalize(s))
    .filter(Boolean);

  if (!parts.length) return rule.options[0] || "";

  const selected = [];
  for (const p of parts) {
    selected.push(bestOptionMatch(p, rule.options));
  }

  // remove duplicates while keeping order
  const seen = new Set();
  const uniq = selected.filter(x => {
    const k = x.toLowerCase();
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });

  return uniq.join(", ");
}

app.post("/suggest", async (req, res) => {
  try {
    const { questions, context } = req.body;

    if (!process.env.GEMINI_API_KEY && !process.env.GOOGLE_API_KEY) {
      return res.status(500).json({
        error: "Missing GEMINI_API_KEY (or GOOGLE_API_KEY) env var on the server"
      });
    }

    if (!Array.isArray(questions) || questions.length === 0) {
      return res.status(400).json({ error: "questions must be a non-empty array" });
    }

    const n = questions.length;

    const instructions = `
You are helping draft answers for a Google Form.

RULES:
- If a question includes "Choose exactly one from:", reply with EXACTLY ONE of the listed options, verbatim.
- If a question includes "Choose one or more from:", reply with a comma-separated list of options, each verbatim.
- If no choices are listed, write a short, sensible answer.
- Return ONLY valid JSON: an array of strings with exactly ${n} items, same order as questions. No extra text.
`.trim();

    const prompt = `
${instructions}

Context (optional):
${context || ""}

Questions:
${questions.map((q, i) => `${i + 1}. ${q}`).join("\n")}
`.trim();

    // Force JSON output via Structured Outputs
    // Docs show config.responseMimeType + config.responseJsonSchema for JS SDK. :contentReference[oaicite:2]{index=2}
    const resp = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseJsonSchema: {
          type: "array",
          items: { type: "string" },
          minItems: n,
          maxItems: n
        }
      }
    });

    const text = resp.text || "[]";

    let suggestions;
    try {
      suggestions = JSON.parse(text);
    } catch {
      // If something weird happens, fall back to 1-to-1 placeholder
      suggestions = questions.map((_q, i) => `Draft answer #${i + 1}`);
    }

    // Ensure it's an array with correct length
    if (!Array.isArray(suggestions)) {
      suggestions = questions.map((_q, i) => `Draft answer #${i + 1}`);
    }
    if (suggestions.length !== n) {
      // pad or trim
      const fixed = suggestions.slice(0, n);
      while (fixed.length < n) fixed.push("");
      suggestions = fixed;
    }

    // Enforce choices server-side (extra safety)
    const enforced = suggestions.map((ans, i) => {
      const rule = parseChoiceRule(questions[i]);
      return enforceChoices(ans, rule);
    });

    return res.json({ suggestions: enforced });
  } catch (e) {
    return res.status(500).json({ error: String(e) });
  }
});

app.listen(8787, () => {
  console.log("Gemini backend running at http://localhost:8787/suggest");
});
