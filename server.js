
const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");

const ROOT = __dirname;

const DATA_DIR =
  "/data/data/dev.homedroid/files/home/appdata/pocketbase";

const BINARY = path.join(ROOT, ".runtime", "pocketbase");

if (!fs.existsSync(BINARY)) {
  console.error("PocketBase binary missing. Run npm run build.");
  process.exit(1);
}

try {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.accessSync(DATA_DIR, fs.constants.W_OK);
} catch (error) {
  console.error("Persistent storage unavailable:", error);
  process.exit(1);
}

const port = process.env.PORT || "3002";

const child = spawn(
  BINARY,
  [
    "serve",
    "--http",
    `0.0.0.0:${port}`,
    "--dir",
    DATA_DIR
  ],
  {
    cwd: ROOT,
    stdio: "inherit",
    env: process.env
  }
);

child.on("error", (error) => {
  console.error("PocketBase failed to start:", error);
  process.exit(1);
});

child.on("exit", (code, signal) => {
  console.log(
    `PocketBase exited: code=${code}, signal=${signal}`
  );

  process.exit(code === null ? 1 : code);
});

function shutdown() {
  child.kill("SIGTERM");
}

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
