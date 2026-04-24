function buildStructuredPrompt(userPrompt, category = "general") {
  const prompt = String(userPrompt || "").trim();
  const normalizedCategory = String(category || "general").toLowerCase();
  const lower = prompt.toLowerCase();

  // Detect whether the prompt is coding-related
  const isCoding =
    normalizedCategory === "coding" ||
    lower.includes("code") ||
    lower.includes("program") ||
    lower.includes("java") ||
    lower.includes("python") ||
    lower.includes("javascript") ||
    lower.includes("react") ||
    lower.includes("node") ||
    lower.includes("algorithm") ||
    lower.includes("function") ||
    lower.includes("debug") ||
    lower.includes("bfs") ||
    lower.includes("dfs") ||
    lower.includes("sql");

  // For coding prompts, force real code.
  // For non-coding prompts, code is optional.
  const codeInstruction = isCoding
    ? [
        "Provide complete working code.",
        "The code must be directly usable.",
        "Use proper syntax and proper indentation.",
        "Include function definition and example usage if useful.",
        "Do NOT say 'No code required'."
      ].join(" ")
    : [
        "Provide code only if it genuinely helps answer the task.",
        "If code is not needed, write exactly: No code required."
      ].join(" ");

  return `
You are an expert AI assistant.

You must answer in a very structured, readable format.
Use ALL sections exactly as written below.
Do not skip any section.
Do not rename any section.
Do not write anything before [CODE].
Do not write anything after [NOTES].

CATEGORY:
${normalizedCategory}

[CODE]
${codeInstruction}

Rules for CODE:
- Use proper formatting
- Use proper indentation
- Keep syntax correct
- For coding prompts, provide real working code

[EXPLANATION]
Write a clear and detailed explanation.

[REASONING]
Explain why this answer or approach makes sense.

[REAL_LIFE_EXAMPLE]
Give one simple practical example if relevant.

[NOTES]
Mention important points, edge cases, or tips.

USER PROMPT:
${prompt}
`.trim();
}

module.exports = { buildStructuredPrompt };