// Extract one tagged section from the raw LLM output
function extractSection(text, sectionName) {
  if (!text || typeof text !== "string") return "";

  const bracketRegex = new RegExp(
    `\\[${sectionName}\\]([\\s\\S]*?)(?=\\n\\[[A-Z_]+\\]|$)`,
    "i"
  );

  const match = text.match(bracketRegex);
  return match ? match[1].trim() : "";
}

// Convert raw output into structured fields
function parseStructuredResponse(rawText) {
  const text = String(rawText || "");

  return {
    code: extractSection(text, "CODE"),
    explanation: extractSection(text, "EXPLANATION"),
    reasoning: extractSection(text, "REASONING"),
    realLifeExample: extractSection(text, "REAL_LIFE_EXAMPLE"),
    notes: extractSection(text, "NOTES")
  };
}

module.exports = { parseStructuredResponse };