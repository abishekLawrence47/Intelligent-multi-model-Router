function scoreModelResponse(response) {
  const explanation = (response.explanation || "").trim();
  const reasoning = (response.reasoning || "").trim();
  const realLifeExample = (response.realLifeExample || "").trim();
  const notes = (response.notes || "").trim();
  const latencyMs = Number(response.latencyMs || 0);

  let richnessScore = 0;
  let latencyScore = 0;

  // RICHNESS SCORE
  // Reward detailed explanation, reasoning, example, and notes.
  // Caps are used so very long output does not dominate unfairly.
  richnessScore += Math.min(explanation.length / 18, 12);
  richnessScore += Math.min(reasoning.length / 18, 10);
  richnessScore += Math.min(realLifeExample.length / 20, 5);
  richnessScore += Math.min(notes.length / 20, 5);

  // LATENCY SCORE
  // Faster response gets more points.
  if (latencyMs > 0) {
    if (latencyMs <= 1500) latencyScore = 10;
    else if (latencyMs <= 3000) latencyScore = 8;
    else if (latencyMs <= 5000) latencyScore = 6;
    else if (latencyMs <= 8000) latencyScore = 4;
    else latencyScore = 2;
  }

  // Final total score uses only richness + latency
  const total = Math.max(
    0,
    Math.min(100, Math.round(richnessScore + latencyScore))
  );

  return {
    total,
    breakdown: {
      richnessScore: Math.round(richnessScore),
      latencyScore: Math.round(latencyScore),
      explanationLength: explanation.length,
      reasoningLength: reasoning.length,
      exampleLength: realLifeExample.length,
      notesLength: notes.length
    }
  };
}

module.exports = { scoreModelResponse };