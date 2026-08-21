import express from "express";
import cors from "cors";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import "dotenv/config";

import { DatabaseError, closeDriver } from "./db.js";
import healthRouter from "./routes/health.js";
import productsRouter from "./routes/products.js";
import componentsRouter from "./routes/components.js";
import suppliersRouter from "./routes/suppliers.js";
import riskRouter from "./routes/risk.js";
import graphRouter from "./routes/graph.js";

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());

// --- API routes ---
app.use("/api/health", healthRouter);
app.use("/api/products", productsRouter);
app.use("/api/components", componentsRouter);
app.use("/api/suppliers", suppliersRouter);
app.use("/api/risk", riskRouter);
app.use("/api/graph", graphRouter);

app.use("/api", (_req, res) =>
  res.status(404).json({ error: "API route not found" }),
);

// --- Serve the built React app in production (single deployable) ---
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const clientDist = path.resolve(__dirname, "../../client/dist");
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get("*", (req, res) => res.sendFile(path.join(clientDist, "index.html")));
} else {
  app.get("/", (_req, res) =>
    res.json({
      name: "ChainScope API",
      docs: "/api/health",
      note: "client/dist not built — run `npm run build`",
    }),
  );
}

// --- Central error handler: DB failures become a clean 503, never a crash ---
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  if (err instanceof DatabaseError) {
    return res.status(503).json({
      error: err.message,
      hint: "Check that the CognoDB instance is running and that server/.env is correct.",
    });
  }
  console.error(err);
  res.status(500).json({ error: "Internal server error" });
});

app.listen(PORT, () => {
  console.log(`ChainScope API listening on http://localhost:${PORT}`);
});

process.on("SIGINT", async () => {
  await closeDriver();
  process.exit(0);
});
process.on("SIGTERM", async () => {
  await closeDriver();
  process.exit(0);
});
