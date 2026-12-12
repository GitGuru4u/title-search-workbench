"use strict";
/*
 * Title Desk shared server — no npm packages required (Node 18+).
 *
 *   node server.js
 *
 * Environment variables
 *   PORT         HTTP port (default 3000)
 *   DATA_DIR     Where orders and uploaded files are stored (default ./data)
 *   ACCESS_CODE  Optional shared code. When set, every API call needs it.
 */
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(__dirname, "data"));
const FILES_DIR = path.join(DATA_DIR, "files");
const ORDERS_FILE = path.join(DATA_DIR, "orders.json");
const FILES_FILE = path.join(DATA_DIR, "files.json");
const ACCESS_CODE = process.env.ACCESS_CODE || "";
const MAX_FILE_BYTES = 25 * 1024 * 1024;
const MAX_JSON_BYTES = 2 * 1024 * 1024;
const ALLOWED_EXTENSIONS = new Set(["pdf", "jpg", "jpeg", "png", "tif", "tiff", "doc", "docx", "rtf"]);
const ID_PATTERN = /^[\w.-]{1,80}$/;

const STATIC_FILES = {
  "/": "index.html", "/index.html": "index.html", "/preview.html": "preview.html",
  "/app.js": "app.js", "/preview.js": "preview.js", "/report.js": "report.js", "/sync.js": "sync.js",
  "/styles.css": "styles.css", "/favicon.svg": "favicon.svg"
};
const MIME = { html: "text/html; charset=utf-8", js: "text/javascript; charset=utf-8", css: "text/css; charset=utf-8", svg: "image/svg+xml" };

fs.mkdirSync(FILES_DIR, { recursive: true });

function readJson(file, fallback) {
  try { return JSON.parse(fs.readFileSync(file, "utf8")); } catch { return fallback; }
}

const orders = new Map(Object.entries(readJson(ORDERS_FILE, {})));
const files = new Map(Object.entries(readJson(FILES_FILE, {})));
let seqCounter = Math.max(0, ...[...orders.values()].map((order) => Number(order.createdSeq) || 0));

// ---- persistence (debounced, atomic) ------------------------------------------------
const timers = {};
function persist(name, file, map) {
  clearTimeout(timers[name]);
  timers[name] = setTimeout(() => {
    const temp = `${file}.tmp`;
    fs.writeFile(temp, JSON.stringify(Object.fromEntries(map)), (writeError) => {
      if (writeError) return console.error(`Could not save ${name}:`, writeError);
      fs.rename(temp, file, (renameError) => { if (renameError) console.error(`Could not save ${name}:`, renameError); });
    });
  }, 150);
}
const saveOrders = () => persist("orders", ORDERS_FILE, orders);
const saveFiles = () => persist("files", FILES_FILE, files);
function flushSync() {
  fs.writeFileSync(ORDERS_FILE, JSON.stringify(Object.fromEntries(orders)));
  fs.writeFileSync(FILES_FILE, JSON.stringify(Object.fromEntries(files)));
}
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => { try { flushSync(); } finally { process.exit(0); } });

// ---- live updates (Server-Sent Events) ----------------------------------------------
const listeners = new Set();
function broadcast(event) {
  const message = `data: ${JSON.stringify(event)}\n\n`;
  for (const response of listeners) response.write(message);
}
setInterval(() => { for (const response of listeners) response.write(": ping\n\n"); }, 25000).unref();

// ---- helpers --------------------------------------------------------------------------
function attachmentMap(orderId) {
  const map = {};
  const list = [...files.values()].filter((meta) => meta.orderId === orderId)
    .sort((first, second) => first.uploadedAt.localeCompare(second.uploadedAt));
  for (const meta of list) (map[meta.documentId] ||= []).push({ name: meta.name, size: meta.size });
  return map;
}

function send(response, status, body, headers = {}) {
  const isJson = body !== undefined && typeof body !== "string" && !Buffer.isBuffer(body);
  const payload = body === undefined ? "" : isJson ? JSON.stringify(body) : body;
  response.writeHead(status, {
    "Content-Type": isJson ? "application/json; charset=utf-8" : "text/plain; charset=utf-8",
    "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", ...headers
  });
  response.end(payload);
}

function readBody(request, limit) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    request.on("data", (chunk) => {
      size += chunk.length;
      if (size > limit) { reject(Object.assign(new Error("Request is too large."), { status: 413 })); request.destroy(); return; }
      chunks.push(chunk);
    });
    request.on("end", () => resolve(Buffer.concat(chunks)));
    request.on("error", reject);
  });
}

function authorized(request, url) {
  if (!ACCESS_CODE) return true;
  const given = String(request.headers["x-access-code"] || url.searchParams.get("code") || "");
  const a = crypto.createHash("sha256").update(given).digest();
  const b = crypto.createHash("sha256").update(ACCESS_CODE).digest();
  return crypto.timingSafeEqual(a, b);
}

function removeFileRecords(predicate) {
  let removed = 0;
  for (const [id, meta] of files) {
    if (!predicate(meta)) continue;
    fs.rm(path.join(FILES_DIR, id), { force: true }, () => {});
    files.delete(id);
    removed += 1;
  }
  if (removed) saveFiles();
  return removed;
}

function refreshAttachmentFiles(orderId) {
  const order = orders.get(orderId);
  const attachmentFiles = attachmentMap(orderId);
  if (order) { order.attachmentFiles = attachmentFiles; saveOrders(); }
  broadcast({ type: "files", orderId, attachmentFiles });
}

// ---- API ------------------------------------------------------------------------------
async function handleApi(request, response, url) {
  const parts = url.pathname.split("/").filter(Boolean).slice(1); // drop "api"
  const [resource, id] = parts;
  const clientId = String(request.headers["x-client-id"] || url.searchParams.get("client") || "").slice(0, 80);

  if (resource === "health") return send(response, 200, { ok: true, authRequired: Boolean(ACCESS_CODE) });
  if (!authorized(request, url)) return send(response, 401, { error: "Access code required." });

  if (resource === "events" && request.method === "GET") {
    response.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-store", Connection: "keep-alive", "X-Accel-Buffering": "no" });
    response.write("retry: 2000\n\n");
    listeners.add(response);
    request.on("close", () => listeners.delete(response));
    return undefined;
  }

  if (resource === "orders") {
    if (!id && request.method === "GET") {
      return send(response, 200, [...orders.values()].sort((a, b) => (b.createdSeq || 0) - (a.createdSeq || 0)));
    }
    if (!id || !ID_PATTERN.test(id)) return send(response, 400, { error: "Invalid order id." });
    if (request.method === "GET") {
      return orders.has(id) ? send(response, 200, orders.get(id)) : send(response, 404, { error: "Order not found." });
    }
    if (request.method === "PUT") {
      let incoming;
      try { incoming = JSON.parse((await readBody(request, MAX_JSON_BYTES)).toString("utf8")); } catch (error) {
        return send(response, error.status || 400, { error: error.status ? error.message : "Body must be valid JSON." });
      }
      if (!incoming || typeof incoming !== "object" || Array.isArray(incoming) || incoming.id !== id) {
        return send(response, 400, { error: "Order body must be an object with a matching id." });
      }
      const existing = orders.get(id);
      if (existing && request.headers["if-none-match"] === "*") return send(response, 409, { error: "An order with this id already exists." });
      const saved = {
        ...incoming,
        createdSeq: existing?.createdSeq ?? ++seqCounter,
        rev: (existing?.rev || 0) + 1,
        attachmentFiles: attachmentMap(id)
      };
      orders.set(id, saved);
      saveOrders();
      broadcast({ type: "order", order: saved, by: clientId });
      return send(response, 200, saved);
    }
    if (request.method === "DELETE") {
      if (!orders.has(id)) return send(response, 204);
      orders.delete(id);
      removeFileRecords((meta) => meta.orderId === id);
      saveOrders();
      broadcast({ type: "delete", id, by: clientId });
      return send(response, 204);
    }
  }

  if (resource === "files") {
    if (request.method === "POST" && !id) {
      const orderId = url.searchParams.get("orderId") || "";
      const documentId = url.searchParams.get("documentId") || "";
      const name = path.basename(String(url.searchParams.get("name") || "")).slice(0, 200);
      const extension = name.split(".").pop().toLowerCase();
      if (!ID_PATTERN.test(orderId) || !ID_PATTERN.test(documentId) || !name) return send(response, 400, { error: "orderId, documentId and name are required." });
      if (!ALLOWED_EXTENSIONS.has(extension)) return send(response, 415, { error: "That file type is not allowed." });
      let body;
      try { body = await readBody(request, MAX_FILE_BYTES); } catch (error) { return send(response, error.status || 400, { error: error.message }); }
      const fileId = `att-${Date.now()}-${crypto.randomBytes(4).toString("hex")}`;
      fs.writeFileSync(path.join(FILES_DIR, fileId), body);
      const meta = {
        id: fileId, orderId, documentId, name, size: body.length,
        type: String(request.headers["content-type"] || "application/octet-stream").slice(0, 100),
        uploadedAt: new Date().toISOString()
      };
      files.set(fileId, meta);
      saveFiles();
      refreshAttachmentFiles(orderId);
      return send(response, 201, meta);
    }
    if (request.method === "GET" && !id) {
      const documentId = url.searchParams.get("documentId");
      const orderId = url.searchParams.get("orderId");
      const list = [...files.values()]
        .filter((meta) => (documentId ? meta.documentId === documentId : orderId ? meta.orderId === orderId : false))
        .sort((a, b) => a.uploadedAt.localeCompare(b.uploadedAt));
      return send(response, 200, list);
    }
    if (request.method === "GET" && id) {
      const meta = files.get(id);
      if (!meta || !ID_PATTERN.test(id)) return send(response, 404, { error: "File not found." });
      response.writeHead(200, {
        "Content-Type": meta.type, "Content-Length": meta.size, "X-Content-Type-Options": "nosniff",
        "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(meta.name)}`, "Cache-Control": "private, max-age=60"
      });
      return fs.createReadStream(path.join(FILES_DIR, id)).on("error", () => response.end()).pipe(response);
    }
    if (request.method === "DELETE") {
      const touched = new Set();
      if (id) {
        const meta = files.get(id);
        if (meta) touched.add(meta.orderId);
        removeFileRecords((record) => record.id === id);
      } else {
        const documentId = url.searchParams.get("documentId");
        const orderId = url.searchParams.get("orderId");
        if (!documentId && !orderId) return send(response, 400, { error: "documentId or orderId is required." });
        removeFileRecords((record) => {
          const match = documentId ? record.documentId === documentId : record.orderId === orderId;
          if (match) touched.add(record.orderId);
          return match;
        });
      }
      for (const orderId of touched) refreshAttachmentFiles(orderId);
      return send(response, 204);
    }
  }
  return send(response, 404, { error: "Not found." });
}

// ---- server ---------------------------------------------------------------------------
http.createServer(async (request, response) => {
  const url = new URL(request.url, `http://${request.headers.host || "localhost"}`);
  try {
    if (url.pathname.startsWith("/api/")) return await handleApi(request, response, url);
    const name = STATIC_FILES[url.pathname];
    if (!name || request.method !== "GET") return send(response, 404, "Not found");
    const body = fs.readFileSync(path.join(__dirname, name));
    return send(response, 200, body, { "Content-Type": MIME[name.split(".").pop()] || "application/octet-stream", "Cache-Control": "no-cache" });
  } catch (error) {
    console.error(error);
    return send(response, 500, { error: "Server error." });
  }
}).listen(PORT, () => {
  console.log(`Title Desk running at http://localhost:${PORT}  (data: ${DATA_DIR})${ACCESS_CODE ? "  [access code required]" : ""}`);
});
