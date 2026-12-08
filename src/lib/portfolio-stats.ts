import type { PublicPortfolio } from "@/db/public-types";
import { techNames } from "@/db/dto";

export type HeroStat = { value: string; label: string };

function monthIndex(iso: string): number | null {
  const [y, m] = iso.split("-");
  const year = Number(y);
  const month = Number(m);
  if (!Number.isFinite(year) || !Number.isFinite(month) || month < 1 || month > 12) return null;
  return year * 12 + (month - 1);
}

/**
 * Whole years from the earliest role to `reference`, counting only time that is
 * actually covered by a role (a career gap should not inflate the number).
 * Overlapping roles are merged so two concurrent jobs do not count twice.
 */
function yearsOfExperience(portfolio: PublicPortfolio, reference: string): number {
  const now = monthIndex(reference.slice(0, 10));
  if (now === null) return 0;

  const spans: [number, number][] = [];
  for (const e of portfolio.experiences) {
    const start = monthIndex(e.startDate);
    const end = e.endDate ? monthIndex(e.endDate) : now;
    if (start === null || end === null || end < start) continue;
    spans.push([start, Math.min(end, now)]);
  }
  if (spans.length === 0) return 0;

  spans.sort((a, b) => a[0] - b[0]);
  let months = 0;
  let [cursorStart, cursorEnd] = spans[0] as [number, number];
  for (const [start, end] of spans.slice(1)) {
    if (start <= cursorEnd + 1) {
      cursorEnd = Math.max(cursorEnd, end);
    } else {
      months += cursorEnd - cursorStart + 1;
      cursorStart = start;
      cursorEnd = end;
    }
  }
  months += cursorEnd - cursorStart + 1;
  return Math.floor(months / 12);
}

/**
 * The four numbers under the hero. Zero-value entries are dropped rather than
 * shown as "0", so a young portfolio reads as focused instead of empty.
 */
export function heroStats(portfolio: PublicPortfolio): HeroStat[] {
  const years = yearsOfExperience(portfolio, portfolio.generatedAt);
  const tech = new Set<string>();
  // techNames drops tags a linked skill already covers, so "Node.js" typed as a
  // tag and tracked as a skill counts once.
  for (const e of portfolio.experiences)
    for (const t of techNames(e.techStack, e.skills)) tech.add(t.toLowerCase());
  for (const p of portfolio.projects)
    for (const t of techNames(p.techStack, p.skills)) tech.add(t.toLowerCase());
  const skillCount = portfolio.skillsByCategory.reduce((n, g) => n + g.skills.length, 0);

  const candidates: (HeroStat | null)[] = [
    years >= 1 ? { value: `${years}+`, label: years === 1 ? "Year of experience" : "Years of experience" } : null,
    portfolio.projects.length > 0
      ? {
          value: String(portfolio.projects.length),
          label: portfolio.projects.length === 1 ? "Project shipped" : "Projects shipped",
        }
      : null,
    tech.size > 0 ? { value: `${tech.size}`, label: "Technologies used" } : null,
    portfolio.certifications.length > 0
      ? {
          value: String(portfolio.certifications.length),
          label: portfolio.certifications.length === 1 ? "Certification" : "Certifications",
        }
      : skillCount > 0
        ? { value: String(skillCount), label: "Tracked skills" }
        : null,
  ];

  return candidates.filter((s): s is HeroStat => s !== null);
}

/* ===========================================================================
 * Focus areas
 *
 * The hero names what the owner works *on*, not what they type with - so the
 * chips under the headline are capability labels ("Retrieval / RAG"), not a
 * dump of the skills table. Each label is earned: it appears only when the
 * portfolio actually holds a technology that implies it, scanned across
 * skills, roles and projects at once.
 *
 * Matching is word-bounded, never a substring test. `"storage".includes("rag")`
 * is true, and a portfolio claiming retrieval expertise because it mentions
 * object storage is exactly the kind of quiet lie this file exists to avoid.
 * ========================================================================= */

/** Capability label, and the lowercase tokens that earn it. Order is display order. */
const FOCUS_VOCABULARY: { label: string; tokens: string[] }[] = [
  {
    label: "LLMs & agents",
    tokens: [
      "llm", "llms", "gpt", "openai", "anthropic", "claude", "llama", "mistral", "gemini",
      "transformers", "huggingface", "hugging face", "agents", "langgraph", "prompt engineering",
    ],
  },
  {
    label: "Retrieval / RAG",
    tokens: [
      "rag", "retrieval", "langchain", "llamaindex", "llama-index", "pinecone", "weaviate",
      "qdrant", "chroma", "chromadb", "pgvector", "faiss", "milvus", "embeddings", "vector search",
    ],
  },
  {
    label: "Deep learning",
    tokens: ["pytorch", "torch", "tensorflow", "keras", "jax", "deep learning", "neural networks", "cuda"],
  },
  {
    label: "Computer vision",
    tokens: ["opencv", "yolo", "computer vision", "cnn", "diffusion", "stable diffusion", "mediapipe", "detectron"],
  },
  {
    label: "NLP",
    tokens: ["nlp", "spacy", "nltk", "bert", "tokenization", "named entity recognition", "ner"],
  },
  {
    label: "MLOps",
    tokens: [
      "mlops", "mlflow", "kubeflow", "sagemaker", "vertex ai", "bentoml", "ray", "airflow",
      "dagster", "weights & biases", "wandb", "dvc", "prefect",
    ],
  },
  {
    label: "Model serving",
    tokens: ["triton", "onnx", "tensorrt", "vllm", "torchserve", "fastapi", "litserve", "ollama"],
  },
  {
    label: "Data engineering",
    tokens: ["pandas", "numpy", "polars", "spark", "pyspark", "dbt", "snowflake", "bigquery", "etl", "duckdb"],
  },
];

/** Shown when the portfolio has not been filled in with AI/ML work yet. */
const FOCUS_FALLBACK = ["LLMs & agents", "Retrieval / RAG", "Deep learning", "MLOps"];

/** Most chips the hero will show. Past this the row stops reading as a summary. */
const FOCUS_MAX = 6;

function escapeForRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * The capability chips under the hero headline, derived from every technology
 * the portfolio names. Falls back to a default set rather than rendering an
 * empty row, so a half-filled database still produces a finished-looking fold.
 */
export function heroFocus(portfolio: PublicPortfolio): string[] {
  const terms = new Set<string>();
  for (const g of portfolio.skillsByCategory) for (const s of g.skills) terms.add(s.name.toLowerCase());
  for (const e of portfolio.experiences) {
    for (const t of e.techStack) terms.add(t.toLowerCase());
    for (const s of e.skills) terms.add(s.name.toLowerCase());
  }
  for (const p of portfolio.projects) {
    for (const t of p.techStack) terms.add(t.toLowerCase());
    for (const s of p.skills) terms.add(s.name.toLowerCase());
  }
  if (terms.size === 0) return FOCUS_FALLBACK;

  // One joined haystack with explicit separators, so a word-bounded match can
  // never run across the join between two unrelated technologies.
  const haystack = ` ${[...terms].join(" | ")} `;
  const found = FOCUS_VOCABULARY.filter((entry) =>
    entry.tokens.some((token) => new RegExp(`(^|[^a-z0-9+#])${escapeForRegExp(token)}([^a-z0-9+#]|$)`).test(haystack)),
  ).map((entry) => entry.label);

  // Two chips do not read as a focus; they read as a thin portfolio.
  return found.length >= 3 ? found.slice(0, FOCUS_MAX) : FOCUS_FALLBACK;
}
