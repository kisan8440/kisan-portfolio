/**
 * Local role matcher. Compares a job description to portfolio items
 * in the browser. Nothing is uploaded.
 */

const ALIASES = {
  "node.js": ["node.js", "nodejs", "node js"],
  "express.js": ["express.js", "expressjs", "express"],
  "rest": ["rest", "restful", "rest api", "rest apis", "restful apis"],
  microservices: ["microservices", "microservice"],
  mysql: ["mysql"],
  mongodb: ["mongodb", "mongo db", "mongo"],
  "sql server": ["sql server", "mssql"],
  redis: ["redis"],
  php: ["php"],
  laravel: ["laravel"],
  cakephp: ["cakephp", "cake php"],
  yii: ["yii"],
  "react.js": ["react.js", "reactjs", "react"],
  "next.js": ["next.js", "nextjs", "next"],
  graphql: ["graphql", "graph ql"],
  javascript: ["javascript", "es6"],
  git: ["git", "github"],
  claude: ["claude"],
  cursor: ["cursor"],
  "prompt engineering": ["prompt engineering", "prompting"],
  llm: ["llm", "llms", "large language model"],
  rag: ["rag", "retrieval augmented", "retrieval-augmented"],
  agentic: ["agentic", "ai agent", "ai agents", "tool calling", "function calling"],
  "role-based access": ["role-based", "rbac", "access control"],
  payments: ["payment", "payments", "payment gateway", "stripe"],
  legal: ["legal", "law", "qfc", "case management"],
  crm: ["crm"],
  fintech: ["fintech", "finance", "invoicing", "accounting"],
  media: ["media", "multimedia", "audio", "video", "music"],
  edtech: ["edtech", "education", "courses"],
};

const AI_TERMS = ["agentic", "llm", "rag", "claude", "cursor", "prompt engineering"];

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function containsTerm(text, term) {
  const source = String(text || "");
  const needle = String(term || "").trim().toLowerCase();
  if (!needle) return false;
  const pattern = new RegExp(`(^|[^a-z0-9])${escapeRegExp(needle)}([^a-z0-9]|$)`, "i");
  return pattern.test(source);
}

function formsFor(keyword) {
  const key = String(keyword || "").trim().toLowerCase();
  return ALIASES[key] || [key];
}

export function matchedKeywords(jobDescription, keywords) {
  const hits = [];
  for (const keyword of keywords || []) {
    const forms = formsFor(keyword);
    if (forms.some((form) => containsTerm(jobDescription, form))) {
      hits.push(keyword);
    }
  }
  return hits;
}

export function hasAgenticIntent(jobDescription) {
  return AI_TERMS.some((term) => matchedKeywords(jobDescription, [term]).length > 0);
}

/**
 * @param {string} jobDescription
 * @param {{ id: string, title: string, keywords: string[] }[]} items
 */
export function rankItems(jobDescription, items) {
  const text = String(jobDescription || "").trim();
  if (!text) {
    return (items || []).map((item) => ({ ...item, hits: [], score: 0 }));
  }

  return (items || [])
    .map((item) => {
      const hits = matchedKeywords(text, item.keywords);
      return { ...item, hits, score: hits.length };
    })
    .sort((a, b) => b.score - a.score || String(a.title || a.name).localeCompare(String(b.title || b.name)));
}
