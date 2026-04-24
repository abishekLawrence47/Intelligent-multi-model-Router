const { buildStructuredPrompt } = require("../services/promptBuilder");
const { parseStructuredResponse } = require("../services/parseService");
const { scoreModelResponse } = require("../services/scoringService");
const {
  callGroqModel,
  callMistralModel,
  callOpenRouterModel
} = require("../services/modelService");
const { classifyPrompt } = require("../services/classifyService");

// Normalizes parsed output and applies safe fallbacks.
// For coding prompts, if [CODE] is missing, rawOutput is treated as code.
function normalizeParsedOutput(parsed, rawOutput, category) {
  const safeParsed = { ...parsed };

  if (!safeParsed.code) {
    if (category === "coding" && rawOutput) {
      safeParsed.code = rawOutput;
    } else {
      safeParsed.code = "No code required.";
    }
  }

  if (!safeParsed.explanation && rawOutput && category !== "coding") {
    safeParsed.explanation = rawOutput;
  }

  if (!safeParsed.explanation) {
    safeParsed.explanation = "No explanation available.";
  }

  if (!safeParsed.reasoning) {
    safeParsed.reasoning =
      "No distinct reasoning section was returned by this model.";
  }

  if (!safeParsed.realLifeExample) {
    safeParsed.realLifeExample =
      "No distinct real-life example was returned by this model.";
  }

  if (!safeParsed.notes) {
    safeParsed.notes =
      "- No notes returned\n- Check formatting\n- Improve prompt compliance";
  }

  return safeParsed;
}

async function compareModels(req, res) {
  try {
    const userPrompt = req.body.message;
    const mode = req.body.mode || "smart";

    if (!userPrompt || !userPrompt.trim()) {
      return res.status(400).json({ error: "Prompt is required" });
    }

    const category = classifyPrompt(userPrompt);
    const prompt = buildStructuredPrompt(userPrompt, category);

    // ------------------------------------------------------------
    // CODING + SMART MODE
    // Code comes only from OpenRouter.
    // Explanation/reasoning are compared across all models.
    // ------------------------------------------------------------
    if (category === "coding" && mode !== "compare") {
      // 1. Get CODE from OpenRouter only
      const codeStart = Date.now();
      const codeRawOutput = await callOpenRouterModel(prompt);
      const codeLatencyMs = Date.now() - codeStart;

      const parsedCode = parseStructuredResponse(codeRawOutput);
      const normalizedCode = normalizeParsedOutput(
        parsedCode,
        codeRawOutput,
        "coding"
      );

      // 2. Compare all 3 models for explanation/reasoning quality
      const models = [
        { modelName: "Groq", callModel: callGroqModel },
        { modelName: "Mistral", callModel: callMistralModel },
        { modelName: "OpenRouter", callModel: callOpenRouterModel }
      ];

      const analysisResponses = await Promise.all(
        models.map(async ({ modelName, callModel }) => {
          try {
            const start = Date.now();
            const rawOutput = await callModel(prompt);
            const latencyMs = Date.now() - start;

            const parsed = parseStructuredResponse(rawOutput);
            const normalized = normalizeParsedOutput(parsed, rawOutput, "coding");

            const scoreResult = scoreModelResponse({
              explanation: normalized.explanation,
              reasoning: normalized.reasoning,
              realLifeExample: normalized.realLifeExample,
              notes: normalized.notes,
              latencyMs
            });

            return {
              modelName,
              status: "success",
              latencyMs,
              simpleScore: scoreResult.total,
              scoreBreakdown: scoreResult.breakdown,
              tokenEstimate: Math.max(1, Math.floor((rawOutput || "").length / 4)),
              rawOutput,
              ...normalized
            };
          } catch (error) {
            return {
              modelName,
              status: "failed",
              latencyMs: null,
              simpleScore: 0,
              scoreBreakdown: {
                richnessScore: 0,
                latencyScore: 0,
                explanationLength: 0,
                reasoningLength: 0,
                exampleLength: 0,
                notesLength: 0
              },
              tokenEstimate: 0,
              rawOutput: "",
              code: "No code required.",
              explanation: "",
              reasoning: "",
              realLifeExample: "",
              notes: `Model failed: ${error.message}`
            };
          }
        })
      );

      // 3. Pick best explanation and best reasoning separately
      const bestExplanationModel = analysisResponses.reduce((best, current) =>
        (current.scoreBreakdown?.explanationLength || 0) >
        (best.scoreBreakdown?.explanationLength || 0)
          ? current
          : best
      );

      const bestReasoningModel = analysisResponses.reduce((best, current) =>
        (current.scoreBreakdown?.reasoningLength || 0) >
        (best.scoreBreakdown?.reasoningLength || 0)
          ? current
          : best
      );

      const fastestModel = analysisResponses.reduce((best, current) => {
        if (best.latencyMs == null) return current;
        if (current.latencyMs == null) return best;
        return current.latencyMs < best.latencyMs ? current : best;
      });

      // 4. Return one merged smart response
      return res.json({
        mode: "rule-based-coding",
        category,
        bestModel: "OpenRouter",
        routingReason:
          "For coding prompts, code is generated by OpenRouter/DeepSeek. Explanation and reasoning are selected from the best model outputs.",
        categoryWinners: {
          codeModel: "OpenRouter",
          bestExplanation: bestExplanationModel.modelName,
          bestReasoning: bestReasoningModel.modelName,
          fastestModel: fastestModel.modelName
        },
        scoringReport: {
          summary:
            "For coding prompts, code comes from OpenRouter while explanation and reasoning are selected using richness and latency.",
          parameters: {
            richness:
              "Measures how detailed the explanation, reasoning, example, and notes are.",
            latency:
              "Rewards faster responses from the model."
          }
        },
        responses: [
          {
            modelName: "OpenRouter",
            status: "success",
            latencyMs: codeLatencyMs,
            tokenEstimate: Math.max(
              1,
              Math.floor((codeRawOutput || "").length / 4)
            ),
            rawOutput: codeRawOutput,
            code: normalizedCode.code,
            explanation: bestExplanationModel.explanation,
            reasoning: bestReasoningModel.reasoning,
            realLifeExample: bestExplanationModel.realLifeExample,
            notes: bestReasoningModel.notes
          }
        ],
        analysisResponses
      });
    }

    // ------------------------------------------------------------
    // NON-CODING SMART MODE OR COMPARE MODE
    // Compare all 3 models normally
    // ------------------------------------------------------------
    const models = [
      { modelName: "Groq", callModel: callGroqModel },
      { modelName: "Mistral", callModel: callMistralModel },
      { modelName: "OpenRouter", callModel: callOpenRouterModel }
    ];

    const responses = await Promise.all(
      models.map(async ({ modelName, callModel }) => {
        try {
          const start = Date.now();
          const rawOutput = await callModel(prompt);
          const latencyMs = Date.now() - start;

          const parsed = parseStructuredResponse(rawOutput);
          const normalized = normalizeParsedOutput(parsed, rawOutput, category);

          const scoreResult = scoreModelResponse({
            explanation: normalized.explanation,
            reasoning: normalized.reasoning,
            realLifeExample: normalized.realLifeExample,
            notes: normalized.notes,
            latencyMs
          });

          return {
            modelName,
            status: "success",
            latencyMs,
            simpleScore: scoreResult.total,
            scoreBreakdown: scoreResult.breakdown,
            tokenEstimate: Math.max(1, Math.floor((rawOutput || "").length / 4)),
            rawOutput,
            ...normalized
          };
        } catch (error) {
          return {
            modelName,
            status: "failed",
            latencyMs: null,
            simpleScore: 0,
            scoreBreakdown: {
              richnessScore: 0,
              latencyScore: 0,
              explanationLength: 0,
              reasoningLength: 0,
              exampleLength: 0,
              notesLength: 0
            },
            tokenEstimate: 0,
            rawOutput: "",
            code: "No code required.",
            explanation: "",
            reasoning: "",
            realLifeExample: "",
            notes: `Model failed: ${error.message}`
          };
        }
      })
    );

    const bestResponse = responses.reduce((best, current) =>
      current.simpleScore > best.simpleScore ? current : best
    );

    const bestExplanation = responses.reduce((best, current) =>
      (current.scoreBreakdown?.explanationLength || 0) >
      (best.scoreBreakdown?.explanationLength || 0)
        ? current
        : best
    );

    const bestReasoning = responses.reduce((best, current) =>
      (current.scoreBreakdown?.reasoningLength || 0) >
      (best.scoreBreakdown?.reasoningLength || 0)
        ? current
        : best
    );

    const fastestModel = responses.reduce((best, current) => {
      if (best.latencyMs == null) return current;
      if (current.latencyMs == null) return best;
      return current.latencyMs < best.latencyMs ? current : best;
    });

    return res.json({
      mode: mode === "compare" ? "compare" : "smart-compare",
      category,
      bestModel: bestResponse.modelName,
      categoryWinners: {
        bestOverall: bestResponse.modelName,
        bestExplanation: bestExplanation.modelName,
        bestReasoning: bestReasoning.modelName,
        fastestModel: fastestModel.modelName
      },
      scoringReport: {
        summary:
          "For non-coding prompts, models are compared using only richness and latency.",
        parameters: {
          richness:
            "Measures how detailed the explanation, reasoning, example, and notes are.",
          latency:
            "Rewards faster responses from the model."
        }
      },
      responses
    });
  } catch (error) {
    return res.status(500).json({
      error: "Server error: " + error.message
    });
  }
}

module.exports = { compareModels };