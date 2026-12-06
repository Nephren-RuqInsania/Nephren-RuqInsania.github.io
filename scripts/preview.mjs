import { createReadStream } from "node:fs";
import { realpath, stat } from "node:fs/promises";
import { createServer } from "node:http";
import path from "node:path";
import { pipeline } from "node:stream/promises";

const host = process.env.PREVIEW_HOST || "127.0.0.1";
const port = 4173;
const contentTypes = {
  ".css": "text/css; charset=utf-8",
  ".gif": "image/gif",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".jpeg": "image/jpeg",
  ".jpg": "image/jpeg",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json",
  ".pdf": "application/pdf",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".webp": "image/webp",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
};

let root;
try {
  root = await realpath("out");
  const index = await stat(path.join(root, "index.html"));
  if (!index.isFile() || index.size === 0)
    throw new Error("Missing static homepage");
} catch {
  console.error("No static export in out/. Run npm run build first.");
  process.exit(1);
}

function isInsideExport(file) {
  const relative = path.relative(root, file);
  return (
    relative !== ".." &&
    !relative.startsWith(`..${path.sep}`) &&
    !path.isAbsolute(relative)
  );
}

async function resolveInExport(file) {
  if (!isInsideExport(file)) return null;
  // A link inside out/ must also resolve to a path inside out/.
  const resolved = await realpath(file);
  return isInsideExport(resolved) ? resolved : null;
}

const server = createServer(async (request, response) => {
  if (request.method !== "GET" && request.method !== "HEAD") {
    response.writeHead(405, { Allow: "GET, HEAD" }).end();
    return;
  }

  try {
    const url = new URL(request.url, "http://localhost");
    const pathname = decodeURIComponent(url.pathname);
    if (
      pathname.startsWith("//") ||
      pathname.includes("\\") ||
      pathname.includes("\0")
    ) {
      response.writeHead(400).end();
      return;
    }

    let file = await resolveInExport(path.resolve(root, `.${pathname}`));
    if (!file) {
      response.writeHead(404).end();
      return;
    }

    let info = await stat(file);
    if (info.isDirectory()) {
      if (!url.pathname.endsWith("/")) {
        response
          .writeHead(301, { Location: `${url.pathname}/${url.search}` })
          .end();
        return;
      }
      file = await resolveInExport(path.join(file, "index.html"));
      info = file && (await stat(file));
    }

    if (!info?.isFile()) {
      response.writeHead(404).end();
      return;
    }

    response.writeHead(200, {
      "Content-Type":
        contentTypes[path.extname(file).toLowerCase()] ??
        "application/octet-stream",
      "Content-Length": info.size,
      "Cache-Control": "no-cache",
    });
    if (request.method === "HEAD") response.end();
    else await pipeline(createReadStream(file), response);
  } catch (error) {
    if (response.headersSent || response.destroyed) return;
    if (error instanceof URIError) response.writeHead(400).end();
    else if (error.code === "ENOENT" || error.code === "ENOTDIR")
      response.writeHead(404).end();
    else {
      console.error(error);
      response.writeHead(500).end();
    }
  }
});

server.on("error", (error) => {
  console.error(`Unable to start preview on ${host}:${port}: ${error.message}`);
  process.exitCode = 1;
});

server.listen(port, host, () => {
  const address = host.includes(":") ? `[${host}]` : host;
  console.log(`Serving out/ at http://${address}:${port}/`);
});
