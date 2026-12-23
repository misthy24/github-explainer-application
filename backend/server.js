import app from './app.js';
import { isGeminiConfigured } from './services/geminiService.js';

const PORT = Number(process.env.PORT) || 5000;

app.listen(PORT, () => {
  console.log(`RepoLens AI backend listening on http://localhost:${PORT}`);
  console.log(
    `Gemini API key: ${isGeminiConfigured() ? 'Configured' : 'MISSING (set GEMINI_API_KEY in backend/.env)'}`
  );
});
