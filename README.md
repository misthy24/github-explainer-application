# RepoLens AI — Understand Any Codebase. Instantly.

RepoLens AI is an AI-powered GitHub repository analyzer and interactive codebase explainer built with **React**, **Express**, the **GitHub REST API**, and the **Google Gemini API (`@google/genai`)**.

Paste any public GitHub repository URL and RepoLens AI fetches live metadata, builds an interactive folder explorer, visualizes the repository's real architecture using React Flow, explains individual files in Beginner or Developer mode, generates configuration-accurate setup instructions, and provides a repository-grounded AI chat assistant.

---

## Key Features

- **GitHub Repository Analyzer**: Validates public GitHub URLs, retrieves live metadata (stars, forks, languages, default branch), builds the recursive folder tree, and prioritizes key files (`README`, manifests, entry points, core modules).
- **Gemini-Powered Overview & Health Insights**: Generates project summaries, problem solved, target audience, major functionalities, missing documentation notes, and improvement suggestions.
- **Interactive Folder Explorer**: Collapsible file tree with live search filtering, Prism.js syntax highlighting, and on-demand Gemini file explanations (purpose, functions, dependencies, interactions, and execution flow).
- **Beginner & Developer Explanation Modes**: Toggle between plain-language explanations for students/newcomers and detailed technical breakdowns for engineers.
- **Interactive Architecture Map (React Flow)**: Visualizes actual repository components and directed relationships with a clickable Component Inspector that jumps straight to associated source files.
- **Ask RepoLens AI Chatbot**: Conversational Q&A grounded strictly in the analyzed repository's tree, metadata, and sampled files—explicitly noting when context is insufficient rather than inventing answers.
- **Project Setup Guide & Markdown Export**: Generates installation and run steps from actual manifest/config files with one-click copy and full Markdown report export.

---

## Technology Stack

| Layer | Technology |
| --- | --- |
| AI Engine | Google Gemini API (`@google/genai`) |
| Frontend | React 18, Vite, Tailwind CSS |
| Architecture Visualization | React Flow (`@xyflow/react`) |
| Syntax Highlighting | Prism.js |
| Icons | Lucide React |
| Backend | Node.js, Express.js |
| GitHub Data | GitHub REST API v3 |

---

## Screenshots

> _Add screenshots of the Landing Page, Overview Dashboard, Interactive File Explorer, React Flow Architecture Diagram, and RepoLens AI Chat here._

---

## System & API Architecture

```
React + Vite Frontend  --->  Express Backend (/api)  --->  GitHub REST API
                                    |
                                    +--->  Google Gemini API (@google/genai)
```

### Backend Endpoints

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Check backend readiness and `GEMINI_API_KEY` configuration status |
| `POST` | `/api/repo/analyze` | Validate URL, fetch GitHub metadata/tree/key files, run Gemini analysis |
| `GET` | `/api/repo/tree` | Retrieve recursive folder structure for a repository |
| `GET` | `/api/repo/file` | Fetch a single file's content from GitHub |
| `POST` | `/api/ai/explain` | Generate Beginner or Developer mode explanation for a selected file |
| `POST` | `/api/ai/chat` | Answer repository-specific questions using analyzed context |

---

## Environment Variables

Create `backend/.env` (see `backend/.env.example`):

```env
GEMINI_API_KEY=your_gemini_api_key_here
PORT=5000
# Optional: GitHub Personal Access Token to raise GitHub API rate limits (60 -> 5000 req/hr)
GITHUB_TOKEN=
```

> **Security Note:** Never put your `GEMINI_API_KEY` in frontend code or commit `.env` files to GitHub. `.gitignore` already excludes `.env`.

---

## Installation & Running Locally

### 1. Install Backend Dependencies

```bash
cd backend
npm install
```

### 2. Configure Environment Variables

Add your Google Gemini API key from [Google AI Studio](https://aistudio.google.com/) into `backend/.env`:

```env
GEMINI_API_KEY=your_actual_key
PORT=5000
```

### 3. Install Frontend Dependencies

```bash
cd frontend
npm install
```

### 4. Run Backend and Frontend

In terminal 1 (backend on `http://localhost:5000`):

```bash
cd backend
npm run dev
```

In terminal 2 (frontend on `http://localhost:5173`, proxying `/api` to port `5000`):

```bash
cd frontend
npm run dev
```

Open `http://localhost:5173` in your browser and try analyzing `https://github.com/expressjs/express`.
