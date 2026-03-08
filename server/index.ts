import express from "express";
import cors from "cors";
import { createXlsRoute } from "./routes/create-xls";
import { uploadZaslat } from "./routes/upload-zaslat";

const app = express();
const PORT = 3001;

app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));
app.use(cors());

// Health check
app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

// API routes
app.post("/api/create-xls", createXlsRoute);
app.post("/api/upload-zaslat", uploadZaslat);

app.listen(PORT, () => {
  console.log(`✅ Backend běží na http://localhost:${PORT}`);
});
