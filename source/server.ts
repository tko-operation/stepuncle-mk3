import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import { exec } from "child_process";
import { promisify } from "util";
import fs from "fs";
import cors from "cors";
import dotenv from "dotenv";
import { MongoClient, ServerApiVersion } from "mongodb";
import Redis from "ioredis";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Middleware
  app.use(cors({
    origin: process.env.CORS_ORIGINS ? process.env.CORS_ORIGINS.split(",") : "*",
    credentials: true
  }));
  app.use(express.json());

  // Database setup (Lazy initialization)
  const MONGO_URL = process.env.MONGO_URL || "";
  const DB_NAME = process.env.DB_NAME || "faija";
  const REDIS_URL = process.env.REDIS_URL || "";
  const LIGHTNING_USER_ID = process.env.LIGHTNING_USER_ID;
  const LIGHTNING_API_KEY = process.env.LIGHTNING_API_KEY;
  const LIGHTNING_TEAM_NAME = process.env.LIGHTNING_TEAM_NAME || "timokolllin";
  const LIGHTNING_PROJECT_NAME = process.env.LIGHTNING_PROJECT_NAME || "get-gpu-project";
  const LIGHTNING_STUDIO_ID = process.env.LIGHTNING_STUDIO_ID || "detailed-aquamarine-udpa";
  
  const execAsync = promisify(exec);
  const EXPORT_DIR = path.join(process.cwd(), "public", "exports");
  if (!fs.existsSync(EXPORT_DIR)) {
    fs.mkdirSync(EXPORT_DIR, { recursive: true });
  }

  let mongoClient: MongoClient | null = null;
  let redisClient: Redis | null = null;

  async function getDb() {
    if (!mongoClient) {
      if (!MONGO_URL) throw new Error("MONGO_URL environment variable is not defined");
      try {
        console.log(`Attempting to connect to MongoDB...`);
        
        const isSrv = MONGO_URL.startsWith("mongodb+srv://");
        const isCloud = MONGO_URL.includes("mongodb.net") || MONGO_URL.includes("atlas");

        mongoClient = new MongoClient(MONGO_URL, {
          connectTimeoutMS: 15000,
          serverSelectionTimeoutMS: 15000,
          retryWrites: true,
          tls: isSrv || isCloud,
          tlsInsecure: true, 
          serverApi: (isSrv || isCloud) ? {
            version: ServerApiVersion.v1,
            strict: true,
            deprecationErrors: true,
          } : undefined,
          maxPoolSize: 10,
          minPoolSize: 1,
        });
        await mongoClient.connect();
        console.log("MongoDB connected successfully");
      } catch (error) {
        console.error("Critical: Initial Mongo connection failed", error);
        mongoClient = null; 
        throw error;
      }
    }
    return mongoClient.db(DB_NAME);
  }

  function getRedis() {
    const isInvalidUrl = !REDIS_URL || REDIS_URL === "/" || REDIS_URL.startsWith(".");
    const hasProtocol = REDIS_URL?.includes("://");

    if (!redisClient && !isInvalidUrl) {
      try {
        if (!hasProtocol) {
           console.error("Redis Error: REDIS_URL is missing a protocol (e.g., 'redis://' or 'rediss://').");
           return null;
        }

        console.log("Initializing Redis Client...");
        redisClient = new Redis(REDIS_URL, {
          maxRetriesPerRequest: 3,
          connectTimeout: 10000,
          retryStrategy: (times) => Math.min(times * 200, 5000),
        });
        redisClient.on("error", (err: any) => {
          if (err.code === 'EISDIR') {
            console.error("Redis Error: REDIS_URL points to a directory (likely '/'). Check your env vars.");
          } else {
            console.error("Redis Error:", err.message || err);
          }
        });
        redisClient.on("connect", () => {
          console.log("Redis connected successfully");
        });
      } catch (error) {
        console.error("Critical: Redis initialization failed", error);
        redisClient = null;
      }
    }
    return redisClient;
  }

  // API Routes (STEPUNCLE Core Health)
  app.get("/api/health", async (req, res) => {
    try {
      let mongoOk = false;
      let redisOk = false;

      // Check Mongo
      try {
        if (process.env.MONGO_URL) {
          const db = await getDb();
          await db.command({ ping: 1 });
          mongoOk = true;
        }
      } catch (e) {
        console.error("Mongo ping failed:", e);
        if (mongoClient) {
          try { await mongoClient.close(); } catch (closeErr) { /* ignore */ }
          mongoClient = null;
        }
      }

      // Check Redis
      try {
        const redis = getRedis();
        if (redis) {
          const ping = await redis.ping();
          redisOk = ping === "PONG";
        }
      } catch (e) {
        console.error("Redis ping failed:", e);
        if (redisClient) {
          redisClient.disconnect();
          redisClient = null;
        }
      }

      const lightningConfigured = !!LIGHTNING_USER_ID && !!LIGHTNING_API_KEY;

      res.json({
        ok: true,
        status: "up",
        mongo: mongoOk,
        redis: redisOk,
        lightning: {
          configured: lightningConfigured,
          team: LIGHTNING_TEAM_NAME,
          project: LIGHTNING_PROJECT_NAME,
          studioId: LIGHTNING_STUDIO_ID,
          hardware: lightningConfigured ? "NVIDIA_T4_GPU" : "LOCAL_CPU"
        },
        ffmpeg: true,
        version: "1.0.1"
      });
    } catch (error) {
      res.status(503).json({ ok: false, error: String(error) });
    }
  });

  // DSP Orbital Sequencer Routes
  app.post("/api/dsp/orbital-sequence", async (req, res) => {
    const params = req.body;
    try {
      const pythonScript = path.join(process.cwd(), "backend", "dsp", "orbital_sequencer.py");
      const { stdout, stderr } = await execAsync(`python3 "${pythonScript}" --params '${JSON.stringify(params).replace(/'/g, "'\\''")}'`);
      
      if (stderr && !stdout) {
        throw new Error(stderr);
      }

      const result = JSON.parse(stdout);
      res.json(result);
    } catch (error: any) {
      console.error("DSP Error:", error);
      res.status(500).json({ status: "error", message: error.message });
    }
  });

  app.post("/api/dsp/orbital-sequence/export", async (req, res) => {
    const params = req.body;
    const jobId = Math.random().toString(36).substring(7);
    const fileName = `orbital_${jobId}.wav`;
    const outputPath = path.join(EXPORT_DIR, fileName);

    try {
      const pythonScript = path.join(process.cwd(), "backend", "dsp", "orbital_sequencer.py");
      const { stdout, stderr } = await execAsync(`python3 "${pythonScript}" --params '${JSON.stringify(params).replace(/'/g, "'\\''")}' --export "${outputPath}"`);

      if (stderr && !stdout) {
        throw new Error(stderr);
      }

      res.json({
        job_id: jobId,
        status: "success",
        download_url: `/exports/${fileName}`,
      });
    } catch (error: any) {
      console.error("Export Error:", error);
      res.status(500).json({ status: "error", message: error.message });
    }
  });

  // Serve exports
  app.use("/exports", express.static(EXPORT_DIR));

  // Vite integration
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
    console.log("Vite middleware active");
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`STEPUNCLE Core Server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});

process.on("unhandledRejection", (reason, promise) => {
  console.error("Unhandled Rejection at:", promise, "reason:", reason);
});

process.on("uncaughtException", (err) => {
  console.error("Uncaught Exception:", err);
});
