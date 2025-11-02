import "bun";
import mongoose from "mongoose";
import config from "./configs/config";
import logger from "./utils/logger";
import express from "express";
import cors from "cors";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import { success } from "./utils/responder";
import auth from "./routes/auth";
import profile from "./routes/user";

const app = express();
const ao = config.origin;

app
  .use(cors({ origin: ao, credentials: true }))
  .use(cookieParser())
  .use(morgan("dev"))
  .use(express.json())
  .use(express.urlencoded({ extended: true }));

// security headers
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader(
    "Permissions-Policy",
    "geolocation=(), microphone=(), camera=()",
  );
  res.setHeader(
    "Strict-Transport-Security",
    "max-age=31536000; includeSubDomains",
  );
  res.setHeader(
    "Cache-Control",
    "no-store, no-cache, must-revalidate, private",
  );
  res.setHeader("Pragma", "no-cache");
  res.setHeader("Expires", "0");
  next();
});

app.get("/", (req, res) => success(res, "it is good!"));
app.use("/auth", auth);
app.use("/user", profile);


mongoose
  .connect(config.db)
  .then(() => logger.info("db is connected"))
  .catch((err) => logger.error("db connection failure", err));

app.listen(process.env.PORT || 3000, () => logger.info("Server is running"));
