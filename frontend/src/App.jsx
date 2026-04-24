import { useMemo, useState } from "react";
import ReactMarkdown from "react-markdown";
import "./App.css";

function App() {
  const [prompt, setPrompt] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [latency, setLatency] = useState(null);
  const [selectedModel, setSelectedModel] = useState(null);
  const [view, setView] = useState("code");
  const [pageMode, setPageMode] = useState("smart");

  const modelCards = [
    { name: "Groq", label: "Groq (LLaMA 3.1)", color: "#2ECC71" },
    { name: "Mistral", label: "Mistral AI", color: "#3498DB" },
    { name: "OpenRouter", label: "OpenRouter(DeepSeek)", color: "#E67E22" }
  ];

  const runRequest = async (mode) => {
    if (!prompt.trim()) return;

    setLoading(true);
    setResult(null);
    setLatency(null);
    setSelectedModel(null);
    setPageMode(mode);

    const start = performance.now();

    try {
      const response = await fetch("http://localhost:5000/api/compare-models", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          message: prompt,
          mode
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP error ${response.status}`);
      }

      const data = await response.json();
      const end = performance.now();

      setLatency((end - start).toFixed(0));
      setResult(data);
      setSelectedModel(data.bestModel || data.responses?.[0]?.modelName || null);
      setView("code");
    } catch (error) {
      setResult({
        error: "Failed to fetch response: " + error.message
      });
    } finally {
      setLoading(false);
    }
  };

  const handleGenerate = () => runRequest("smart");
  const handleCompare = () => runRequest("compare");

  const resetHome = () => {
    setPrompt("");
    setResult(null);
    setLatency(null);
    setSelectedModel(null);
    setView("code");
    setPageMode("smart");
  };

  const currentModel = useMemo(() => {
    return result?.responses?.find((r) => r.modelName === selectedModel) || null;
  }, [result, selectedModel]);

  const getContent = (model, currentView) => {
    if (!model) return "";

    if (currentView === "code") return model.code || "No code required.";
    if (currentView === "explanation") return model.explanation || "No explanation available.";
    if (currentView === "reasoning") return model.reasoning || "No reasoning available.";
    if (currentView === "realLifeExample") return model.realLifeExample || "No real-life example available.";
    if (currentView === "notes") return model.notes || "No notes available.";

    return "";
  };

  return (
    <div className="app-container">
      <h1>Multi-LLM Orchestrator</h1>

      <div className="prompt-box">
        <textarea
          placeholder="Enter your prompt..."
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
        />

        <div className="button-row">
          <button onClick={handleGenerate} disabled={loading}>
            {loading && pageMode === "smart" ? "Generating..." : "Generate Smart Response"}
          </button>

          <button onClick={handleCompare} disabled={loading}>
            {loading && pageMode === "compare" ? "Comparing..." : "Compare Models"}
          </button>

          <button onClick={resetHome} disabled={loading}>
            Clear
          </button>
        </div>
      </div>

      <div className="model-grid">
        {modelCards.map((model) => (
          <div
            key={model.name}
            className={`model-card-header ${selectedModel === model.name ? "selected-model" : ""}`}
            style={{ borderTop: `6px solid ${model.color}` }}
            onClick={() => result?.responses && setSelectedModel(model.name)}
          >
            <h2 style={{ color: model.color }}>{model.label}</h2>
          </div>
        ))}
      </div>

      {latency && (
        <div className="meta-card">
          <p><strong>Frontend Latency:</strong> {latency} ms</p>
        </div>
      )}

      {result?.error && <p className="error">{result.error}</p>}

      {result && !result.error && (
        <>
          
        

          {pageMode === "smart" && currentModel && (
            <div className="result-card">
              <h2>Smart Response</h2>

              <div className="meta-card details-card">
                <p><strong>Category:</strong> {result.category}</p>
                <p><strong>Selected Model:</strong> {currentModel.modelName}</p>
                <p><strong>Best Model:</strong> {result.bestModel}</p>
                <p><strong>Total Score:</strong> {currentModel.simpleScore}</p>
                <p><strong>Backend Latency:</strong> {currentModel.latencyMs ?? "N/A"} ms</p>
                <p><strong>Estimated Tokens:</strong> {currentModel.tokenEstimate ?? 0}</p>
                <p><strong>Status:</strong> {currentModel.status}</p>
              </div>

              <div className="tab-buttons">
                <button className={view === "code" ? "active-tab" : ""} onClick={() => setView("code")}>Code</button>
                <button className={view === "explanation" ? "active-tab" : ""} onClick={() => setView("explanation")}>Explanation</button>
                <button className={view === "reasoning" ? "active-tab" : ""} onClick={() => setView("reasoning")}>Reasoning</button>
                <button className={view === "realLifeExample" ? "active-tab" : ""} onClick={() => setView("realLifeExample")}>Real-Life Example</button>
                <button className={view === "notes" ? "active-tab" : ""} onClick={() => setView("notes")}>Notes</button>
              </div>

              <div className="response-box markdown-body">
                <ReactMarkdown>{getContent(currentModel, view)}</ReactMarkdown>
              </div>
            </div>
          )}

          {pageMode === "compare" && (
            <div className="compare-wrapper">
              <h2>Compare Models</h2>
              <div className="compare-grid">
                {result.responses?.map((model) => (
                  <div key={model.modelName} className="compare-column">
                    <div className="compare-head">
                      <h3>{model.modelName}</h3>
                      <p><strong>Status:</strong> {model.status}</p>
                      <p><strong>Score:</strong> {model.simpleScore}</p>
                      <p><strong>Latency:</strong> {model.latencyMs ?? "N/A"} ms</p>
                      <p><strong>Tokens:</strong> {model.tokenEstimate}</p>
                    </div>

                    <div className="compare-section">
                      <h4>Code</h4>
                      <div className="compare-content">
                        <ReactMarkdown>{model.code || "No code required."}</ReactMarkdown>
                      </div>
                    </div>

                    <div className="compare-section">
                      <h4>Explanation</h4>
                      <div className="compare-content">
                        <ReactMarkdown>{model.explanation || "No explanation available."}</ReactMarkdown>
                      </div>
                    </div>

                    <div className="compare-section">
                      <h4>Reasoning</h4>
                      <div className="compare-content">
                        <ReactMarkdown>{model.reasoning || "No reasoning available."}</ReactMarkdown>
                      </div>
                    </div>

                    <div className="compare-section">
                      <h4>Real-Life Example</h4>
                      <div className="compare-content">
                        <ReactMarkdown>{model.realLifeExample || "No real-life example available."}</ReactMarkdown>
                      </div>
                    </div>

                    <div className="compare-section">
                      <h4>Notes</h4>
                      <div className="compare-content">
                        <ReactMarkdown>{model.notes || "No notes available."}</ReactMarkdown>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default App;