import "bun";
import mongoose from "mongoose";
import { logger } from "./utils";
import express from "express";
import cors from "cors";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import auth from "./routes/auth";
import admin from "./routes/admin";
import config from "./config";

const ao = config.origin;
mongoose
  .connect(config.db)
  .then(() => logger.info("db is connected"))
  .catch((err) => logger.error("db connection failure", err));

express()
  .use(cors({ origin: ao, credentials: true }))
  .use(cookieParser())
  .use(morgan("dev"))
  .use(express.json())
  .use(express.urlencoded({ extended: true }))
  .use("/auth", auth)
  .use("/", admin)
  .listen(process.env.PORT || 3000, () => logger.info("Server is running"));
