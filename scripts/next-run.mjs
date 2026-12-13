#!/usr/bin/env node
import { spawn } from "node:child_process";
import net from "node:net";
import path from "node:path";

const mode = process.argv[2];
if (mode !== "dev" && mode !== "start") {
  console.error("Uso: node scripts/next-run.mjs <dev|start>");
  process.exit(2);
}

const basePort = Number(process.env.PORT ?? 3000);
if (!Number.isInteger(basePort) || basePort < 1 || basePort > 65535) {
  console.error(`Puerto inválido: ${process.env.PORT}`);
  process.exit(2);
}

function portIsFree(port) {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.once("error", () => resolve(false));
    server.once("listening", () => server.close(() => resolve(true)));
    server.listen(port);
  });
}

const maxPort = Math.min(65535, basePort + 100);
let port = basePort;
while (!(await portIsFree(port))) {
  if (port >= maxPort) {
    console.error(`No se encontró un puerto libre entre ${basePort} y ${maxPort}`);
    process.exit(1);
  }
  const nextPort = port + 1;
  console.warn(`[WARN] El puerto ${port} está ocupado; probando ${nextPort}`);
  port = nextPort;
}

if (port !== basePort) console.log(`[INFO] Usando puerto ${port}`);

const nextBin = path.join(process.cwd(), "node_modules", "next", "dist", "bin", "next");
const child = spawn(process.execPath, [nextBin, mode, "-p", String(port)], {
  stdio: "inherit",
  env: { ...process.env, PORT: String(port) },
});

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => {
    if (!child.killed) child.kill(signal);
  });
}

child.on("error", (error) => {
  console.error(`No se pudo iniciar Next.js: ${error.message}`);
  process.exit(1);
});

child.on("exit", (code, signal) => {
  process.exit(signal ? 0 : code ?? 1);
});
