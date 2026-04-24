function classifyPrompt(prompt) {
  const text = String(prompt || "").toLowerCase();

  // Coding-related prompt
  if (
    text.includes("write code") ||
    text.includes("code") ||
    text.includes("implement") ||
    text.includes("program") ||
    text.includes("algorithm") ||
    text.includes("function") ||
    text.includes("debug") ||
    text.includes("solve in") ||
    text.includes("solution") ||
    text.includes("python") ||
    text.includes("java") ||
    text.includes("javascript") ||
    text.includes("c++") ||
    text.includes("cpp") ||
    text.includes("sql") ||
    text.includes("react") ||
    text.includes("node") ||
    text.includes("bfs") ||
    text.includes("dfs") ||
    text.includes("binary search") ||
    text.includes("linked list") ||
    text.includes("tree") ||
    text.includes("graph") ||
    text.includes("dp") ||
    text.includes("dynamic programming") ||
    text.includes("leetcode") ||
    text.includes("competitive programming")
  ) {
    return "coding";
  }

  // Reasoning-related prompt
  if (
    text.includes("why") ||
    text.includes("analyze") ||
    text.includes("compare") ||
    text.includes("justify") ||
    text.includes("reason")
  ) {
    return "reasoning";
  }

  // Explanation-related prompt
  if (
    text.includes("explain") ||
    text.includes("what is") ||
    text.includes("how does") ||
    text.includes("describe")
  ) {
    return "explanation";
  }

  return "general";
}

module.exports = { classifyPrompt };