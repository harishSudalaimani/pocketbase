
const https = require("https");
const { URL: NodeURL } = require("node:url");
const fs = require("fs");
const path = require("path");
const extract = require("extract-zip");

const VERSION = "0.43.1";

const DOWNLOAD_URL =
  `https://ganigeorgiev.com/meta/pocketbase/pocketbase/download/v${VERSION}/pocketbase_${VERSION}_linux_arm64.zip`;

const RUNTIME = path.join(__dirname, ".runtime");
const ZIP = path.join(RUNTIME, "pocketbase.zip");

function download(url, destination, redirects = 0) {
  return new Promise((resolve, reject) => {
    if (redirects > 5) {
      return reject(new Error("Too many redirects"));
    }

    https.get(url, (response) => {
      if ([301, 302, 303, 307, 308].includes(response.statusCode)) {
        const next = new NodeURL(
          response.headers.location,
          url
        ).toString();

        response.resume();
        return resolve(download(next, destination, redirects + 1));
      }

      if (response.statusCode !== 200) {
        response.resume();
        return reject(
          new Error(`Download failed: HTTP ${response.statusCode}`)
        );
      }

      const file = fs.createWriteStream(destination);

      response.pipe(file);

      file.on("finish", () => {
        file.close(resolve);
      });

      file.on("error", reject);
    }).on("error", reject);
  });
}

async function main() {
  if (process.platform !== "linux" || process.arch !== "arm64") {
    throw new Error("This deployment requires Linux ARM64");
  }

  fs.mkdirSync(RUNTIME, { recursive: true });

  console.log(`Downloading PocketBase v${VERSION}...`);

  await download(DOWNLOAD_URL, ZIP);

  console.log("Extracting PocketBase...");

  await extract(ZIP, { dir: RUNTIME });

  const binary = path.join(RUNTIME, "pocketbase");

  if (!fs.existsSync(binary)) {
    throw new Error("PocketBase binary not found after extraction");
  }

  fs.chmodSync(binary, 0o755);
  fs.unlinkSync(ZIP);

  console.log("PocketBase installation completed!");
}

main().catch((error) => {
  console.error("Installation failed:", error);
  process.exit(1);
});
