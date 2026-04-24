const axios = require("axios");

// Calls Groq model
async function callGroqModel(message) {
  const url = "https://api.groq.com/openai/v1/chat/completions";

  const response = await axios.post(
    url,
    {
      model: "llama-3.1-8b-instant",
      messages: [{ role: "user", content: message }],
      temperature: 0.2
    },
    {
      headers: {
        Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
        "Content-Type": "application/json"
      },
      timeout: 60000
    }
  );

  return response.data?.choices?.[0]?.message?.content || "";
}

// Calls Mistral model
async function callMistralModel(message) {
  const url = "https://api.mistral.ai/v1/chat/completions";

  const response = await axios.post(
    url,
    {
      model: "mistral-small-latest",
      messages: [{ role: "user", content: message }],
      temperature: 0.2
    },
    {
      headers: {
        Authorization: `Bearer ${process.env.MISTRAL_API_KEY}`,
        "Content-Type": "application/json"
      },
      timeout: 60000
    }
  );

  return response.data?.choices?.[0]?.message?.content || "";
}

// Calls OpenRouter model
// You can set OPENROUTER_MODEL in .env to a DeepSeek model if you want.
async function callOpenRouterModel(message) {
  const url = "https://openrouter.ai/api/v1/chat/completions";

  try {
    const response = await axios.post(
      url,
      {
        model: process.env.OPENROUTER_MODEL || "openrouter/free",
        messages: [{ role: "user", content: message }],
        temperature: 0.2
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
          "Content-Type": "application/json",
          "HTTP-Referer": "http://localhost:5173",
          "X-Title": "Multi-LLM Orchestrator"
        },
        timeout: 60000
      }
    );

    return response.data?.choices?.[0]?.message?.content || "";
  } catch (error) {
    const providerMessage =
      error.response?.data?.error?.message ||
      error.response?.data?.message ||
      error.message;

    throw new Error(`OpenRouter failed: ${providerMessage}`);
  }
}

module.exports = {
  callGroqModel,
  callMistralModel,
  callOpenRouterModel
};