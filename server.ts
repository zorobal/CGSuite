import express from "express";
import path from "path";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";
import { createServer as createViteServer } from "vite";

// Load environment variables
dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "10mb" }));

// Initialize Gemini SDK with custom User-Agent for AI Studio Build
const apiKey = process.env.GEMINI_API_KEY;
let ai: GoogleGenAI | null = null;

if (apiKey && apiKey !== "MY_GEMINI_API_KEY") {
  try {
    ai = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
    console.log("Gemini API initialized successfully.");
  } catch (error) {
    console.error("Error initializing Gemini API:", error);
  }
} else {
  console.log("No valid GEMINI_API_KEY found. Running in simulation mode for AI features.");
}

// Helper to handle Gemini API generation or fallback
async function generateWithGemini(prompt: string, systemInstruction?: string): Promise<string> {
  if (ai) {
    try {
      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: systemInstruction ? { systemInstruction } : undefined,
      });
      return response.text || "Désolé, l'IA n'a pas pu générer de réponse.";
    } catch (err: any) {
      console.error("Gemini Generation Error:", err);
      return `[Erreur API réelle: ${err.message || err}]. Mode simulation actif. Voici ce que le contrôleur de gestion IA suggérerait: Réduction de 5% sur les frais de personnel et négociation des contrats fournisseurs à échéance.`;
    }
  } else {
    // Elegant financial simulated response when API key is missing
    return `[Mode Simulation] Analyse du contrôleur de gestion CGSuite :
Les écarts constatés proviennent principalement d'un effet volume défavorable (-12 000 €) sur l'activité Commerciale, compensé partiellement par un effet prix favorable (+4 500 €).
Recommandations prioritaires :
1. Renforcer le suivi des coûts d'approvisionnement (Matières Premières) dont la dérive de +8% pèse sur la marge brute.
2. Réajuster les clés de répartition du centre de coût 'DSI' pour refléter l'utilisation réelle par les filiales.
3. Planifier un rolling forecast révisé à 6 mois.`;
  }
}

// API Routes

// 1. Health check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", mode: ai ? "live" : "simulation" });
});

// 2. Chat Conversation Assistant (Interroger les données)
app.post("/api/gemini/chat", async (req, res) => {
  const { message, context } = req.body;
  
  const systemInstruction = `Tu es l'assistant de contrôle de gestion IA de la plateforme CGSuite. 
Ton rôle est d'analyser les données financières des clients, de donner des explications pédagogiques des écarts budgétaires, et de proposer des recommandations d'action.
Sois précis, professionnel, et utilise un ton d'expert-comptable ou de contrôleur de gestion senior. Réponds en français.`;

  const prompt = `Context: ${JSON.stringify(context || {})}
Question de l'utilisateur: ${message}

Rédige une réponse claire et structurée avec des puces pour aider à la décision opérationnelle.`;

  try {
    const text = await generateWithGemini(prompt, systemInstruction);
    res.json({ text });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 3. Comment Variance (NLG)
app.post("/api/gemini/comment-variance", async (req, res) => {
  const { budgetLine, varianceAmount, effectType, category } = req.body;

  const prompt = `Génère un commentaire analytique de contrôle de gestion professionnel et synthétique pour la ligne budgétaire suivante :
Catégorie/Service : ${category}
Ligne : ${budgetLine}
Écart constaté : ${varianceAmount} € (négatif = dépassement de budget ou sous-performance de revenu)
Effet identifié : ${effectType} (ex: effet volume, effet prix, effet mix, ou dérive de coûts)

Rédige un paragraphe de 3-4 phrases en français formel de contrôleur de gestion, expliquant l'origine probable de cet écart (par exemple, inflation des matières premières, baisse d'activité commerciale, ou retard d'embauche) et proposant une action corrective.`;

  try {
    const text = await generateWithGemini(prompt);
    res.json({ text });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 4. Time Series Forecast (Prévision automatique)
app.post("/api/gemini/forecast", async (req, res) => {
  const { historyData, metricName } = req.body;

  const prompt = `Voici l'historique mensuel pour la métrique '${metricName}' :
${JSON.stringify(historyData)}

En tant que contrôleur de gestion expert en modélisation financière, analyse cette tendance de séries temporelles.
Prévois les valeurs pour les 3 prochains mois (Mois N+1, Mois N+2, Mois N+3) avec une courte explication de la saisonnalité ou de la tendance linéaire observée.
Format de réponse souhaité:
- Prévision Mois N+1: X €
- Prévision Mois N+2: Y €
- Prévision Mois N+3: Z €
- Analyse de la tendance: [2-3 phrases]`;

  try {
    const text = await generateWithGemini(prompt);
    res.json({ text });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Vite Integration for Asset Serving
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`CGSuite server running on http://localhost:${PORT} in ${process.env.NODE_ENV || "development"} mode`);
  });
}

if (!process.env.VERCEL) {
  startServer();
}

export default app;
