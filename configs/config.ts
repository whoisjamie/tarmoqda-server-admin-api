// ./config/config.ts
const environment =
  (process.env.NODE_ENV as "development" | "test" | "production") ||
  "development";

const config = {
  development: {
    db: process.env.DB || "mongodb://localhost/tarmoqda",
    logLevel: "debug",
    origin: ["http://localhost:5501"],
  },
  test: {
    db: "mongodb://localhost/test_db",
    logLevel: "warn",
    origin: ["http://localhost:5501"],
  },
  production: {
    db: process.env.DB || "mongodb://localhost/tarmoqda",
    logLevel: "error",
    origin: ["https://tarmoqda.uz"],
  },
};

export default config[environment];
