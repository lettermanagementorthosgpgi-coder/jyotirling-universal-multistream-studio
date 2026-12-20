"use strict";

const http = require("node:http");
const crypto = require("node:crypto");
const { spawn } = require("node:child_process");

const PORT = Number(process.env.PORT || 8080);
const CONTROL_TOKEN = process.env.CONTROL_TOKEN || "";
const INGEST_PATH = process.env.INGEST_PATH || "";
const OUTPUTS_RAW = process.env.OUTPUTS_JSON || "[]";
const INPUT_URL = `rtmp://mediamtx:1935/${INGEST_PATH}`;

function fail(message) {
  console.error(message);
  process.exit(1);
}

if (CONTROL_TOKEN.length < 32) fail("CONTROL_TOKEN must be a random secret of at least 32 characters.");
if (!/^[A-Za-z0-9_-]{24,128}$/.test(INGEST_PATH)) fail("INGEST_PATH must be 24-128 URL-safe random characters.");

let configuredOutputs;
try {
  configuredOutputs = JSON.parse(OUTPUTS_RAW);
} catch {
  fail("OUTPUTS_JSON is not valid JSON.");
}
if (!Array.isArray(configuredOutputs)) fail("OUTPUTS_JSON must be a JSON array.");

if (configuredOutputs.length > 10) fail("A maximum of 10 destinations is supported in this MVP.");
const outputNames = new Set();
const outputs = configuredOutputs.map((item, index) => {
  if (!item || typeof item.name !== "string" || typeof item.url !== "string") {
    fail(`Output ${index + 1} must contain string name and url fields.`);
  }
  if (outputNames.has(item.name)) fail(`Output name must be unique: ${item.name}`);
  outputNames.add(item.name);
  let parsed;
  try { parsed = new URL(item.url); } catch { fail(`Output ${index + 1} has an invalid URL.`); }
  if (!["rtmp:", "rtmps:"].includes(parsed.protocol)) fail(`Output ${index + 1} must use RTMP or RTMPS.`);
  return { name: item.name.slice(0, 40), url: item.url };
});

const children = new Map();
let starting = false;
let startGeneration = 0;

function safeEqual(a, b) {
  const aa = Buffer.from(a);
  const bb = Buffer.from(b);
  return aa.length === bb.length && crypto.timingSafeEqual(aa, bb);
}

function send(res, status, payload) {
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    "x-content-type-options": "nosniff"
  });
  res.end(JSON.stringify(payload));
}

function authorized(req) {
  const header = req.headers.authorization || "";
  if (!header.startsWith("Bearer ")) return false;
  return safeEqual(header.slice(7), CONTROL_TOKEN);
}

function snapshot() {
  return {
    state: starting ? "starting" : (children.size ? "running" : "stopped"),
    input: "rtmp ingest configured",
    outputs: outputs.map((o) => {
      const child = children.get(o.name);
      return { name: o.name, state: child ? "running" : "stopped" };
    })
  };
}

function probeInput() {
  return new Promise((resolve, reject) => {
    const child = spawn("ffprobe", [
      "-v", "error", "-show_entries", "stream=codec_type", "-of", "csv=p=0", "-read_intervals", "%+1", INPUT_URL
    ], { stdio: ["ignore", "pipe", "ignore"] });
    let output = "";
    const timer = setTimeout(() => {
      child.kill("SIGKILL");
      reject(new Error("Timed out waiting for the mobile RTMP publisher."));
    }, 12000);
    child.stdout.on("data", (chunk) => { output += chunk.toString(); });
    child.on("error", () => {
      clearTimeout(timer);
      reject(new Error("Could not start ffprobe."));
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      if (code === 0 && output.trim()) resolve();
      else reject(new Error("No active mobile stream was detected. Start the broadcaster and try again."));
    });
  });
}

function startOutput(output) {
  const args = [
    "-hide_banner", "-nostdin", "-loglevel", "error",
    "-i", INPUT_URL,
    "-map", "0:v:0?", "-map", "0:a:0?",
    "-c", "copy", "-f", "flv",
    output.url
  ];
  const child = spawn("ffmpeg", args, { stdio: ["ignore", "ignore", "ignore"] });
  children.set(output.name, child);
  child.on("error", () => {
    if (children.get(output.name) === child) children.delete(output.name);
  });
  child.on("close", () => {
    if (children.get(output.name) === child) children.delete(output.name);
  });
}

function stopAll() {
  for (const [name, child] of children) {
    children.delete(name);
    try { child.kill("SIGTERM"); } catch {}
  }
}

const server = http.createServer(async (req, res) => {
  if (req.method === "GET" && req.url === "/health") {
    return send(res, 200, { ok: true, service: "jyotirling-relay-controller" });
  }

  if (!authorized(req)) return send(res, 401, { error: "Unauthorized" });

  if (req.method === "GET" && req.url === "/api/status") {
    return send(res, 200, snapshot());
  }

  if (req.method === "POST" && req.url === "/api/start") {
    if (starting || children.size) return send(res, 409, { error: "Relay is already starting or running." });
    if (!outputs.length) return send(res, 400, { error: "No destinations are configured on the server." });
    starting = true;
    const generation = ++startGeneration;
    try {
      await probeInput();
      if (generation !== startGeneration) {
        starting = false;
        return send(res, 409, { error: "Start request was cancelled." });
      }
      for (const output of outputs) startOutput(output);
      starting = false;
      return send(res, 202, { ok: true, message: "Output processes launched. Check each destination in status.", status: snapshot() });
    } catch (error) {
      starting = false;
      return send(res, 409, { error: error.message });
    }
  }

  if (req.method === "POST" && req.url === "/api/stop") {
    startGeneration += 1;
    stopAll();
    starting = false;
    return send(res, 200, { ok: true, status: snapshot() });
  }

  return send(res, 404, { error: "Not found" });
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`Relay controller listening on port ${PORT}; ${outputs.length} destination(s) configured.`);
});

process.on("SIGTERM", () => { stopAll(); server.close(() => process.exit(0)); });
process.on("SIGINT", () => { stopAll(); server.close(() => process.exit(0)); });
