import { GoogleGenAI } from '@google/genai';

export const DEFAULT_MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
const FALLBACK_MODELS = ['gemini-3.5-flash-lite', 'gemini-2.5-flash-lite'];

export class GeminiServiceError extends Error {
  constructor(message, statusCode = 500, code = 'GEMINI_ERROR') {
    super(message);
    this.name = 'GeminiServiceError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

export function isGeminiConfigured() {
  const key = process.env.GEMINI_API_KEY?.trim();
  return Boolean(key && key !== 'your_gemini_api_key_here');
}

function getClient() {
  if (!isGeminiConfigured()) {
    throw new GeminiServiceError(
      'GEMINI_API_KEY is not configured. Add your Google Gemini API key to backend/.env and restart the backend server.',
      503,
      'GEMINI_API_KEY_MISSING'
    );
  }
  return new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY.trim() });
}

function parseJsonResponse(rawText) {
  if (!rawText || typeof rawText !== 'string') {
    throw new GeminiServiceError('Gemini returned an empty response.', 502, 'EMPTY_RESPONSE');
  }

  let cleaned = rawText.trim();
  // Strip optional markdown code fences if present
  if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  }

  try {
    return JSON.parse(cleaned);
  } catch {
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      try {
        return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1));
      } catch (innerErr) {
        throw new GeminiServiceError(
          `Failed to parse structured JSON from Gemini: ${innerErr.message}`,
          502,
          'INVALID_JSON_RESPONSE'
        );
      }
    }
    throw new GeminiServiceError(
      'Gemini response was not valid JSON.',
      502,
      'INVALID_JSON_RESPONSE'
    );
  }
}

async function callGemini({ contents, jsonMode = false, systemInstruction }) {
  const ai = getClient();
  const config = {};
  if (jsonMode) {
    config.responseMimeType = 'application/json';
  }
  if (systemInstruction) {
    config.systemInstruction = systemInstruction;
  }

  const modelsToTry = Array.from(new Set([DEFAULT_MODEL, ...FALLBACK_MODELS]));
  let lastErr = null;

  for (const model of modelsToTry) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents,
        config,
      });

      const text = response?.text;
      if (!text) {
        throw new GeminiServiceError('Gemini returned no text output.', 502, 'EMPTY_RESPONSE');
      }
      return text;
    } catch (err) {
      if (err instanceof GeminiServiceError) throw err;
      lastErr = err;
      const msg = err?.message || '';
      const isModelNotFound = err?.status === 404 || /404|not found|no longer available/i.test(msg);
      const isTransientUnavailable =
        err?.status === 503 || /503|unavailable|high demand/i.test(msg);
      if (isModelNotFound || isTransientUnavailable) {
        if (isTransientUnavailable) {
          await new Promise((resolve) => setTimeout(resolve, 800));
        }
        continue;
      }
      break;
    }
  }

  const msg = lastErr?.message || 'Gemini API request failed.';
  if (/api[_ ]?key/i.test(msg) || lastErr?.status === 401 || lastErr?.status === 403) {
    throw new GeminiServiceError(
      'Invalid or unauthorized Gemini API key. Verify GEMINI_API_KEY in backend/.env.',
      401,
      'GEMINI_AUTH_ERROR'
    );
  }
  if (lastErr?.status === 429 || /quota|rate limit/i.test(msg)) {
    throw new GeminiServiceError(
      'Gemini API rate limit or quota reached. Please wait a moment and try again.',
      429,
      'GEMINI_RATE_LIMITED'
    );
  }

  throw new GeminiServiceError(`Gemini API error: ${msg}`, 502, 'GEMINI_API_ERROR');
}

function formatTreeSummary(flatTree, maxPaths = 220) {
  const paths = flatTree.slice(0, maxPaths).map((item) => {
    const prefix = item.type === 'tree' ? '[DIR] ' : '      ';
    return `${prefix}${item.path}`;
  });
  if (flatTree.length > maxPaths) {
    paths.push(`... (${flatTree.length - maxPaths} more items omitted)`);
  }
  return paths.join('\n');
}

function formatSourceFiles(importantFiles) {
  if (!importantFiles.length) return 'No source files were retrieved.';
  return importantFiles
    .map(
      (file) =>
        `=== FILE: ${file.path} (${file.size} bytes) ===\n${file.content}\n=== END FILE: ${file.path} ===`
    )
    .join('\n\n');
}

export async function analyzeRepository({ metadata, flatTree, importantFiles }) {
  const treeSummary = formatTreeSummary(flatTree);
  const filesBundle = formatSourceFiles(importantFiles);

  const prompt = `You are RepoLens AI, an expert software architect and senior full-stack developer.
Your task is to analyze a public GitHub repository based STRICTLY on the supplied repository metadata, folder structure, README documentation, and sampled source code files.

REPOSITORY METADATA:
- Full Name: ${metadata.fullName}
- Description: ${metadata.description}
- Primary Language: ${metadata.primaryLanguage}
- Languages Breakdown (bytes): ${JSON.stringify(metadata.languages)}
- Stars: ${metadata.stars} | Forks: ${metadata.forks}
- Default Branch: ${metadata.defaultBranch}
- Topics: ${metadata.topics.join(', ') || 'None'}
- License: ${metadata.license}
- URL: ${metadata.htmlUrl}

FOLDER STRUCTURE (${flatTree.length} items):
${treeSummary}

SAMPLED SOURCE & CONFIG FILES (${importantFiles.length} files):
${filesBundle}

INSTRUCTIONS:
1. Base every claim on the supplied repository data above.
2. NEVER invent files, folders, dependencies, scripts, or technologies that are not evidenced above.
3. Clearly identify missing information when files were not sampled or details are absent.
4. Distinguish verified facts from reasonable architectural inferences.
5. For the architecture diagram (nodes and edges), derive nodes directly from actual folders, entry points, modules, and layers found in THIS repository (5 to 10 nodes, clear directed edges).
6. For setupGuide.steps, use the ACTUAL package manager, scripts, or configuration files observed (e.g., package.json scripts, requirements.txt, pyproject.toml, Cargo.toml, go.mod, Dockerfile). If a start script is missing, say so explicitly.

Return a single valid JSON object matching this exact schema:
{
  "overview": {
    "summary": "Clear 2-3 sentence explanation of what the project does.",
    "problemSolved": "What specific developer or user problem it solves.",
    "targetAudience": "Who should use or contribute to this project.",
    "majorFunctionalities": ["functionality 1", "functionality 2"],
    "beginnerExplanation": "Simple, jargon-free explanation of the project for a student or beginner.",
    "developerExplanation": "Concise technical summary of design patterns, runtime, and architecture."
  },
  "techStack": [
    {
      "name": "Technology name",
      "category": "Language | Framework | Library | Build Tool | Styling | Testing | Runtime | Tooling",
      "purpose": "Role in this repository",
      "evidence": "File or metadata where it was observed"
    }
  ],
  "architecture": {
    "pattern": "e.g., Middleware Pipeline, MVC, Modular CLI, Client-Server SPA",
    "summary": "Detailed architectural explanation grounded in actual modules.",
    "nodes": [
      {
        "id": "node-1",
        "label": "Short Component Name",
        "layer": "entry | routing | core | middleware | data | ui | config | external",
        "filePaths": ["actual/file/path.js"],
        "description": "What this component does in the codebase"
      }
    ],
    "edges": [
      {
        "id": "edge-1",
        "source": "node-1",
        "target": "node-2",
        "label": "short interaction verb (e.g., dispatches to, imports, configures)"
      }
    ]
  },
  "folders": [
    {
      "path": "folder/path",
      "purpose": "What this directory contains and its responsibility",
      "importance": "High | Medium | Low"
    }
  ],
  "importantFiles": [
    {
      "path": "exact/file/path",
      "role": "Short role tag (e.g., Entry Point, Router, Manifest)",
      "responsibility": "Why this file is important and what it does",
      "importance": "High | Medium"
    }
  ],
  "executionFlow": [
    {
      "step": 1,
      "title": "Step title",
      "description": "What happens during this phase of execution",
      "involvedFiles": ["exact/file/path"]
    }
  ],
  "dependencies": [
    {
      "name": "package-name",
      "type": "runtime | dev | config",
      "purpose": "What this dependency is used for in this project"
    }
  ],
  "setupGuide": {
    "prerequisites": ["Node.js >= ...", "etc. (only if evidenced, otherwise note what is standard for the stack)"],
    "steps": [
      {
        "stepNumber": 1,
        "title": "Clone Repository",
        "command": "git clone ${metadata.htmlUrl}.git",
        "description": "Clone the public repository locally."
      }
    ],
    "envVariables": [
      {
        "name": "ENV_VAR_NAME",
        "purpose": "Purpose if found in README/.env.example/code",
        "required": true
      }
    ],
    "notes": "Any caveats or missing configuration details."
  },
  "healthInsights": {
    "disclaimer": "AI-generated observations from sampled repository files, not verified security audit findings.",
    "missingDocumentation": ["Observation about missing docs if applicable"],
    "complexModules": ["Observation about complex or densely coupled modules"],
    "securityConsiderations": ["General security/config observation if evidenced"],
    "dependencyConcerns": ["Dependency observation if evidenced"],
    "improvements": [
      {
        "title": "Actionable improvement title",
        "description": "Why and how this improves maintainability or clarity",
        "priority": "High | Medium | Low"
      }
    ]
  },
  "missingInformation": [
    "List areas where full source files were not sampled or info was absent in the repo."
  ]
}`;

  const rawText = await callGemini({
    contents: prompt,
    jsonMode: true,
  });

  return parseJsonResponse(rawText);
}

export async function explainFile({ metadata, file, mode = 'developer', repoSummary = '' }) {
  const safeMode = mode === 'beginner' ? 'beginner' : 'developer';
  const maxContentChars = 18000;
  const contentSnippet =
    file.content.length > maxContentChars
      ? `${file.content.slice(0, maxContentChars)}\n// ... [truncated at ${maxContentChars} chars]`
      : file.content;

  const prompt = `You are RepoLens AI explaining a single file from the GitHub repository "${metadata.fullName}" (${metadata.primaryLanguage}).
Target audience mode: ${safeMode.toUpperCase()}.
${
  safeMode === 'beginner'
    ? 'Use clear, friendly, simple language suitable for a student or someone new to the codebase. Avoid unexplained jargon.'
    : 'Provide precise technical explanations including exported symbols, function responsibilities, control flow, dependencies, and module interactions.'
}

Repository Overview Context:
${repoSummary || metadata.description}

Selected File Path: ${file.path}
File Size: ${file.size} bytes

FILE SOURCE CODE:
\`\`\`
${contentSnippet}
\`\`\`

RULES:
- Base your explanation strictly on the file source code shown above and repository context.
- Do not invent functions or imports that do not exist in this file.
- If the file is truncated or depends on unseen files, mention that clearly.

Return valid JSON matching this schema:
{
  "filePath": "${file.path}",
  "mode": "${safeMode}",
  "purpose": "Concise 1-2 sentence summary of what this file does.",
  "importance": "Why this file matters in the overall project.",
  "explanation": "Thorough explanation tailored to ${safeMode} mode (2-4 clear paragraphs).",
  "importantFunctions": [
    {
      "name": "functionOrClassOrExportName",
      "description": "What it takes, does, and returns"
    }
  ],
  "dependencies": [
    {
      "name": "imported module or external package",
      "kind": "external | internal | builtin",
      "purpose": "How it is used in this file"
    }
  ],
  "interactions": [
    {
      "target": "Related file, module, or subsystem",
      "relationship": "How this file interacts with it"
    }
  ],
  "executionFlow": [
    "Step 1 of what happens when this file loads or runs",
    "Step 2..."
  ],
  "missingContext": "Note any external modules referenced that were not inspected here, or empty string if self-contained."
}`;

  const rawText = await callGemini({
    contents: prompt,
    jsonMode: true,
  });

  return parseJsonResponse(rawText);
}

export async function chatWithRepository({
  metadata,
  flatTree,
  importantFiles,
  analysis,
  message,
  history = [],
  mode = 'developer',
}) {
  const safeMode = mode === 'beginner' ? 'beginner' : 'developer';
  const treeSummary = formatTreeSummary(flatTree, 160);
  const filesBundle = formatSourceFiles(importantFiles);

  const systemInstruction = `You are RepoLens AI, an expert repository-specific codebase assistant for "${metadata.fullName}" (${metadata.htmlUrl}).

RULES:
1. Answer questions strictly using the supplied repository metadata, folder tree, analysis summary, and sampled source files below.
2. When referencing code, cite exact file paths and symbol names you observed in the provided files.
3. If the available repository context does NOT contain enough information to answer accurately (for example, a file wasn't among the sampled files), explicitly state what is missing instead of guessing or hallucinating.
4. Adapt your tone to ${safeMode.toUpperCase()} mode: ${
    safeMode === 'beginner'
      ? 'explain concepts simply with intuitive analogies where helpful.'
      : 'give concise, technically accurate answers with architectural and code-level detail.'
  }
5. Format answers cleanly in Markdown (short paragraphs, bullet points, inline \`code\` for file paths and symbols).

REPOSITORY CONTEXT:
Metadata: ${JSON.stringify({
    fullName: metadata.fullName,
    description: metadata.description,
    primaryLanguage: metadata.primaryLanguage,
    defaultBranch: metadata.defaultBranch,
    stars: metadata.stars,
    forks: metadata.forks,
    license: metadata.license,
  })}

High-Level Analysis Summary:
${JSON.stringify({
  overview: analysis?.overview,
  architecture: analysis?.architecture?.summary,
  techStack: analysis?.techStack?.map((t) => `${t.name} (${t.category})`),
  executionFlow: analysis?.executionFlow,
})}

Folder Structure:
${treeSummary}

Sampled Source Files:
${filesBundle}`;

  const recentHistory = Array.isArray(history)
    ? history
        .slice(-10)
        .filter((h) => h && (h.role === 'user' || h.role === 'assistant') && typeof h.content === 'string')
        .map((h) => `${h.role === 'user' ? 'User' : 'RepoLens AI'}: ${h.content}`)
        .join('\n\n')
    : '';

  const fullPrompt = recentHistory
    ? `Previous Conversation:\n${recentHistory}\n\nUser's New Question:\n${message}`
    : message;

  const reply = await callGemini({
    contents: fullPrompt,
    jsonMode: false,
    systemInstruction,
  });

  return {
    reply: reply.trim(),
    mode: safeMode,
  };
}
