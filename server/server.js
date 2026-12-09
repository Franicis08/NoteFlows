import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import "dotenv/config";
import connectDB from "./config/db.js";
import authRoutes from "./routes/authRoutes.js";
import noteRoutes from "./routes/noteRoutes.js";

const app = express();
app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    credentials: true,
  }),
);
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.get("/", (_req, res) =>
  res.json({ success: true, message: "Welcome to NoteFlow API" }),
);
app.get("/api/health", (_req, res) =>
  res.json({ success: true, message: "NoteFlow backend is running" }),
);
app.use("/api/auth", authRoutes);
app.use("/api/notes", noteRoutes);
app.use((err, _req, res, _next) => {
  console.error("API error:", err.message);
  const status = err.name === "MulterError" ? 400 : 500;
  res.status(status).json({ message: err.message || "Internal server error." });
});

const PORT = process.env.PORT || 5000;
try {
  if (!process.env.JWT_SECRET)
    throw new Error("JWT_SECRET is missing from server/.env");
  await connectDB();
  app.listen(PORT, () =>
    console.log(`NoteFlow API listening on http://localhost:${PORT}`),
  );
} catch (error) {
  console.error("Server startup failed:", error.message);
  process.exit(1);
}
