import http from "node:http";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, "public");

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8"
};

export function crearServidorPortal({ apiUrl = process.env.API_URL ?? "http://localhost:4100" } = {}) {
  return http.createServer(async (req, res) => {
    const url = new URL(req.url ?? "/", `http://${req.headers.host ?? "localhost"}`);

    if (req.method === "GET" && url.pathname === "/health") {
      res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify({ status: "ok", service: "novacel-recargas-portal", apiUrl }));
      return;
    }

    if (req.method === "GET" && url.pathname === "/config.js") {
      res.writeHead(200, { "Content-Type": "application/javascript; charset=utf-8" });
      res.end(`window.NOVACEL_CONFIG = ${JSON.stringify({ apiUrl })};`);
      return;
    }

    const archivoRelativo = url.pathname === "/" ? "index.html" : url.pathname.replace(/^\/+/, "");
    const rutaArchivo = path.resolve(PUBLIC_DIR, archivoRelativo);
    if (!rutaArchivo.startsWith(PUBLIC_DIR)) {
      res.writeHead(403);
      res.end("Prohibido");
      return;
    }

    try {
      const contenido = await fs.readFile(rutaArchivo);
      const ext = path.extname(rutaArchivo);
      res.writeHead(200, { "Content-Type": MIME_TYPES[ext] ?? "application/octet-stream" });
      res.end(contenido);
    } catch {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Recurso no encontrado");
    }
  });
}
