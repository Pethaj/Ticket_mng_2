import express from "express";
import { fileURLToPath } from "url";
import path from "path";
import uploadHandler from "./upload-handler.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3005;

app.use(express.json({ limit: "50mb" }));

// Use upload handler router
app.use(uploadHandler);

// Health check
app.get("/health", (req, res) => {
  res.json({ status: "OK", timestamp: new Date().toISOString() });
});

app.listen(PORT, () => {
  console.log(`🚀 Backend server běží na http://localhost:${PORT}`);
  console.log(`📌 Upload endpoint: POST http://localhost:${PORT}/api/upload-to-zaslat`);
});
