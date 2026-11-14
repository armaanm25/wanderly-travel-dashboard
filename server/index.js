import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import express from "express";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const ENV_FILE = join(ROOT, ".env");

// Load keys from .env before anything reads process.env.
if (existsSync(ENV_FILE)) {
  process.loadEnvFile(ENV_FILE);
}

const { pruneCache } = await import("./db.js");
const { fillDestinationImages, seedDestinations, syncCountries } = await import(
  "./seed.js"
);
const { api } = await import("./routes.js");

const PORT = Number(process.env.PORT) || 8787;
const DIST = join(ROOT, "dist");

const app = express();

app.disable("x-powered-by");
app.use("/api", api);

app.use("/api", (req, res) => {
  res.status(404).json({ message: "Unknown API route." });
});

// eslint-disable-next-line no-unused-vars
app.use("/api", (err, req, res, next) => {
  const status = err.status ?? 500;

  if (status >= 500) {
    console.error("[api]", err.message);
  }

  res.status(status).json({ status: false, message: err.message });
});

// In production the server also hosts the built frontend.
if (existsSync(DIST)) {
  app.use(express.static(DIST));

  app.use((req, res, next) => {
    if (req.method !== "GET") return next();
    res.sendFile(join(DIST, "index.html"));
  });
}

seedDestinations();

try {
  await syncCountries();
} catch (err) {
  console.warn("[seed] country sync failed, using stored data:", err.message);
}

pruneCache();

app.listen(PORT, () => {
  console.log(`Wanderly API on http://localhost:${PORT}`);
});

// Photos load in the background so the server starts straight away.
fillDestinationImages().catch((err) =>
  console.warn("[seed] photo fetch failed:", err.message),
);
