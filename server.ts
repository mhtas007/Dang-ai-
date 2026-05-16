import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Modality } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
app.use(express.json());

const PORT = 3000;

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

// Retry helper for Gemini API calls
async function generateContentWithRetry(ai: any, params: any, maxRetries = 3) {
  let attempt = 0;
  while (attempt < maxRetries) {
    try {
      return await ai.models.generateContent(params);
    } catch (error: any) {
      attempt++;
      console.error(`Attempt ${attempt} failed:`, error.message || error);
      
      const isRetryable = error.message?.includes('fetch failed') || 
                          error.message?.includes('ECONNRESET') || 
                          error.message?.includes('429') || 
                          error.status === 429 || 
                          error.status >= 500;

      if (!isRetryable || attempt >= maxRetries) {
        throw error;
      }
      
      // Exponential backoff
      const delay = Math.min(1000 * Math.pow(2, attempt) + Math.random() * 1000, 10000);
      console.log(`Retrying in ${Math.round(delay)}ms...`);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
}

// Translation Endpoint
app.post("/api/translate", async (req, res) => {
  try {
    const { text, sourceLang, targetLang, tone } = req.body;
    
    if (!text) {
      return res.status(400).json({ error: "Text is required" });
    }

    const prompt = `You are a professional, highly capable, and culturally-aware translator.
Translate the following text from ${sourceLang} to ${targetLang}.
Maintain a ${tone} tone. Keep the translation natural and fluent.
If translating to/from Kurdish, prioritize accuracy, correct grammar (whether Sorani or Kurmanji, output in the requested dialect appropriately, default to Sorani if unspecified, but keep it high quality).
Only output the translated text. No pleasantries, no quotes.

TEXT TO TRANSLATE:
${text}`;

    const response = await generateContentWithRetry(ai, {
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        temperature: 0.2, // Low temperature for factual translation
      }
    });

    res.json({ translatedText: response.text?.trim() || "" });
  } catch (error: any) {
    console.error("Translation error:", error);
    res.status(500).json({ error: error.message || "Failed to translate text" });
  }
});

// TTS Endpoint
app.post("/api/tts", async (req, res) => {
  try {
    const { text, voiceId } = req.body;
    
    if (!text) {
      return res.status(400).json({ error: "Text is required" });
    }

    // Voice options from Gemini TTS ('Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr')
    const voiceName = voiceId || 'Kore';

    const response = await generateContentWithRetry(ai, {
      model: "gemini-3.1-flash-tts-preview",
      contents: [{ parts: [{ text }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName },
            },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (base64Audio) {
      res.json({ audio: base64Audio });
    } else {
      res.status(500).json({ error: "Failed to generate audio" });
    }
  } catch (error: any) {
    console.error("TTS error:", error);
    res.status(500).json({ error: error.message || "Failed to generate speech" });
  }
});

async function startServer() {
  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // In Express v4, we can use app.use(express.static) and app.get('*')
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
