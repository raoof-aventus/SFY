require("dotenv").config();

const express = require("express");
const cors = require("cors");

const app = require("./app");
const { testConnection } = require("../config/db");

// ✅ Allow both Frontend & Admin Panel
app.use(
  cors({
    origin: [
      "http://localhost:5173",  // Frontend UI
      "http://localhost:5174",  // Admin Panel
    ],
    credentials: true,
  })
);

app.use(express.json());

const PORT = Number(process.env.PORT || 5000);
let server;

async function start() {
  try {
    await testConnection();
    console.info("Database connection established");

    server = app.listen(PORT, () => {
      console.info(`API listening on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("Database connection failed", error.message);
    process.exit(1);
  }
}

function gracefulShutdown(signal) {
  console.info(`Received ${signal}. Closing HTTP server...`);

  if (server) {
    server.close(() => {
      console.info("Server closed. Bye!");
      process.exit(0);
    });
  } else {
    process.exit(0);
  }
}

["SIGINT", "SIGTERM"].forEach((signal) =>
  process.on(signal, () => gracefulShutdown(signal))
);

process.on("unhandledRejection", (reason) => {
  console.error("Unhandled promise rejection", reason);
});

start();
