import "dotenv/config";
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === "production";

const ALLOWED_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_BASE64_LENGTH = 8 * 1024 * 1024; // ~6MB raw image

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

const ANALYSIS_RESPONSE_SCHEMA = {
  type: "object",
  properties: {
    avatarBlueprint: {
      type: "object",
      properties: {
        personaTitle: {
          type: "string",
          description: "Short playful 2-3 word geometric holohead archetype title, e.g. Prism Architect, Velvet Icosa, Solar Octa.",
        },
        geometryType: {
          type: "string",
          enum: ["icosa", "octa", "voxel", "torus"],
          description: "Best fitting 3D geometric holohead shape for this guest.",
        },
        primaryColor: {
          type: "string",
          description: "Hex color code for the main holographic projection beam (bright high-contrast cyan, teal, amber, coral, or violet).",
        },
        accentColor: {
          type: "string",
          description: "Complementary hex color code for geometric wireframe facets and halo rings.",
        },
        danceStyle: {
          type: "string",
          enum: ["pulse", "orbit", "vogue", "float"],
          description: "Recommended 3D dance choreography matching the guest's energy.",
        },
        bpm: {
          type: "integer",
          description: "Recommended dance beat tempo between 96 and 130.",
        },
        shapeDateBio: {
          type: "string",
          description: "One playful, friendly sentence (max 22 words) for their BookFace ShapeDate holographic card.",
        },
        visualAdaptationNotes: {
          type: "array",
          items: { type: "string" },
          description: "3 concise non-identifying stylistic notes describing how the 3D hologram translates their lighting, accessories, or expression into geometric light.",
        },
      },
      required: [
        "personaTitle",
        "geometryType",
        "primaryColor",
        "accentColor",
        "danceStyle",
        "bpm",
        "shapeDateBio",
        "visualAdaptationNotes",
      ],
    },
    safetyAudit: {
      type: "object",
      properties: {
        overallRisk: {
          type: "string",
          enum: ["high", "medium", "low"],
          description: "Overall security and privacy risk rating for ingesting this guest selfie into a public holographic dating/social app.",
        },
        summary: {
          type: "string",
          description: "Clear 1-2 sentence plain-language summary of the most important privacy, security, or safety observations in this selfie.",
        },
        biometricNotice: {
          type: "string",
          description: "One concise sentence explaining biometric / deepfake / likeness protection considerations for converting this selfie into a 3D avatar.",
        },
        concerns: {
          type: "array",
          items: {
            type: "object",
            properties: {
              id: { type: "string" },
              category: {
                type: "string",
                enum: ["pii_leak", "bystander_consent", "location_clue", "biometric_likeness", "device_screen", "content_safety"],
              },
              severity: {
                type: "string",
                enum: ["high", "medium", "low", "safe"],
              },
              title: { type: "string" },
              detail: {
                type: "string",
                description: "Specific, concrete observation grounded in what is actually visible in the photo or inherent to selfie-to-avatar ingestion.",
              },
              mitigation: {
                type: "string",
                description: "Actionable recommendation to resolve or reduce this risk.",
              },
              recommendedControl: {
                type: "string",
                enum: ["background_mask", "face_abstract", "ephemeral_only", "consent_gate"],
              },
            },
            required: [
              "id",
              "category",
              "severity",
              "title",
              "detail",
              "mitigation",
              "recommendedControl",
            ],
          },
          description: "4 to 6 concrete security, privacy, and safety findings based on the actual image plus biometric/avatar ingestion risks.",
        },
      },
      required: ["overallRisk", "summary", "biometricNotice", "concerns"],
    },
  },
  required: ["avatarBlueprint", "safetyAudit"],
};

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "12mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  app.post("/api/analyze-selfie", async (req, res) => {
    try {
      const { imageBase64, mimeType, guestAlias } = req.body ?? {};

      if (typeof imageBase64 !== "string" || imageBase64.length < 64) {
        res.status(400).json({ error: "A valid guest selfie image is required." });
        return;
      }
      if (imageBase64.length > MAX_BASE64_LENGTH) {
        res.status(413).json({ error: "Image payload is too large. Please keep selfies under 6 MB." });
        return;
      }
      if (typeof mimeType !== "string" || !ALLOWED_MIME_TYPES.has(mimeType)) {
        res.status(400).json({ error: "Unsupported image format. Use JPEG, PNG, or WebP." });
        return;
      }

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error:
            "Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets to enable AI avatar analysis and security auditing.",
        });
        return;
      }

      const safeAlias =
        typeof guestAlias === "string" && guestAlias.trim().length > 0
          ? guestAlias.trim().slice(0, 32)
          : "Guest";

      const systemInstruction = `You are the D9FMTV Holographic Avatar Architect & Privacy Safety Auditor for the BookFace ShapeDate 3D geometric holohead app.
Your job is twofold:
1. Design a creative, flattering 3D dancing geometric holohead avatar blueprint inspired by the guest's visual vibe, color palette, lighting, accessories (e.g. glasses, jewelry, jacket), and mood. Never guess sensitive protected attributes or identify real individuals by name.
2. Perform a sharp, honest, practical Security & Safety Audit of ingesting this specific guest selfie into a public 3D holographic social/dating app:
   - Carefully inspect the ACTUAL photo for real visual security/privacy risks: name badges/lanyards, readable text, open computer screens/code/documents, venue signs or recognizable location landmarks, unconsented bystanders in the background, reflections, or unsafe/sensitive items.
   - Also evaluate biometric & digital-avatar risks: facial geometry extraction, deepfake/likeness spoofing if raw selfies are shared publicly, EXIF/camera metadata leakage, and consent/minor-safety gating.
   - Return 4 to 6 distinct, concrete findings sorted from highest to lowest severity. If a risk is NOT present in the photo (e.g. clean plain wall with no bystanders), you may include 1 positive "safe" check confirming what is clean alongside the real concerns.`;

      const promptText = `Analyze this guest selfie for "${safeAlias}" to generate their BookFace ShapeDate 3D geometric holohead blueprint and highlight all concrete visual, biometric, privacy, and safety concerns.`;

      const interaction = await ai.interactions.create({
        model: "gemini-4-hydrogen",
        system_instruction: systemInstruction,
        input: [
          {
            type: "image",
            mime_type: mimeType,
            data: imageBase64,
          },
          {
            type: "text",
            text: promptText,
          },
        ],
        store: false,
        generation_config: {
          thinking_level: "low",
        },
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: ANALYSIS_RESPONSE_SCHEMA,
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({ error: "Gemini returned an empty analysis response." });
        return;
      }

      const parsed = JSON.parse(rawText);
      res.json({
        ...parsed,
        ephemeralProcessed: true,
        analyzedAt: new Date().toISOString(),
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to analyze guest selfie.";
      console.error("[/api/analyze-selfie] Error:", message);
      if (/API_KEY_INVALID|PERMISSION_DENIED|403|401/i.test(message)) {
        res.status(403).json({
          error:
            "Gemini API key authentication failed. Please verify GEMINI_API_KEY in Settings > Secrets.",
        });
        return;
      }
      if (/RESOURCE_EXHAUSTED|429/i.test(message)) {
        res.status(429).json({
          error:
            "Gemini API rate limit reached. Please wait a moment and try again, or check your quota in Settings > Secrets.",
        });
        return;
      }
      res.status(500).json({ error: message });
    }
  });

  app.post("/api/generate-joke", async (req, res) => {
    try {
      const topic =
        typeof req.body?.topic === "string" && req.body.topic.trim().length > 0
          ? req.body.topic.trim().slice(0, 80)
          : "hologram avatars, dancing geometry, and ROS2D2X*610NE";

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: "Gemini API key is not configured on the server.",
        });
        return;
      }

      const interaction = await ai.interactions.create({
        model: "gemini-4-hydrogen",
        system_instruction:
          "You write clever, clean, punchy 2-part stage jokes (setup + punchline) for a futuristic 3D hologram social lounge called BookFace ShapeDate. Keep jokes family-friendly, witty, and concise (under 18 words per part).",
        input: `Write one fresh, funny joke about: ${topic}`,
        store: false,
        generation_config: { thinking_level: "low" },
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              setup: { type: "string" },
              punchline: { type: "string" },
            },
            required: ["setup", "punchline"],
          },
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({ error: "Could not generate a joke right now." });
        return;
      }
      res.json(JSON.parse(rawText));
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to generate joke.";
      res.status(500).json({ error: message });
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
      },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("/{*path}", (_req, res) => {
      const indexPath = path.join(distDir, "index.html");
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send("Build artifacts not found.");
      }
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`BookFace ShapeDate · D9FMTV server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Server failed to start:", err);
  process.exit(1);
});
