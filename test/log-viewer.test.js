const assert = require("node:assert/strict");
const fsSync = require("node:fs");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const { after, afterEach, before, test } = require("node:test");

const { createApp } = require("../dist/app");
const { resolveLogsDirectory } = require("../dist/config");
const { LogService } = require("../dist/services/logService");
const publicPagePath = path.join(__dirname, "../public/index.html");
const tailwindInputPath = path.join(__dirname, "../src/styles.css");
const frontendScriptPath = path.join(__dirname, "../public/scripts/app.js");

const temporaryDirectories = [];
let apiDirectory;
let apiServer;
let baseUrl;

before(async () => {
  apiDirectory = await fs.mkdtemp(path.join(os.tmpdir(), "log-viewer-api-"));
  const olderPath = path.join(apiDirectory, "older.log");
  const latestPath = path.join(apiDirectory, "latest.log");
  await fs.writeFile(olderPath, "antigo\n");
  await fs.writeFile(latestPath, "linha de teste\n");
  await fs.utimes(olderPath, new Date(1000), new Date(1000));
  await fs.utimes(latestPath, new Date(2000), new Date(2000));
  await fs.writeFile(path.join(apiDirectory, "ignore.txt"), "não é log\n");

  apiServer = createApp(apiDirectory).listen(0);
  await new Promise((resolve) => apiServer.once("listening", resolve));
  baseUrl = `http://127.0.0.1:${apiServer.address().port}`;
});

after(async () => {
  await new Promise((resolve, reject) =>
    apiServer.close((error) => (error ? reject(error) : resolve())),
  );
  await fs.rm(apiDirectory, { recursive: true, force: true });
});

afterEach(async () => {
  await Promise.all(
    temporaryDirectories
      .splice(0)
      .map((directory) => fs.rm(directory, { recursive: true, force: true })),
  );
});

test("lista somente logs ordenados pelo arquivo mais recente", async () => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), "log-viewer-"));
  temporaryDirectories.push(directory);
  await fs.writeFile(path.join(directory, "older.log"), "antigo\n");
  await fs.writeFile(path.join(directory, "latest.log"), "linha de teste\n");
  await fs.writeFile(path.join(directory, "ignore.txt"), "não é log\n");

  const service = new LogService(directory);
  const logs = await service.list();

  assert.deepEqual(
    logs.map((log) => log.name),
    ["latest.log", "older.log"],
  );
  assert.equal(
    logs.every((log) => log.name.endsWith(".log")),
    true,
  );
});

test("lê um log e rejeita tentativa de traversal", async () => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), "log-viewer-"));
  temporaryDirectories.push(directory);
  await fs.writeFile(path.join(directory, "latest.log"), "linha de teste\n");

  const service = new LogService(directory);
  const content = await service.read("latest.log");

  assert.equal(content.content, "linha de teste\n");
  await assert.rejects(() => service.read("../outside.log"), /not found/i);
});

test("expõe lista e conteúdo do log pela API", async () => {
  const response = await fetch(`${baseUrl}/api/logs`);
  assert.equal(response.status, 200);
  const payload = await response.json();
  assert.deepEqual(
    payload.logs.map((log) => log.name),
    ["latest.log", "older.log"],
  );

  const contentResponse = await fetch(`${baseUrl}/api/logs/latest.log`);
  assert.equal(contentResponse.status, 200);
  assert.equal((await contentResponse.json()).content, "linha de teste\n");
});

test("rejeita tentativa de traversal pela API", async () => {
  const response = await fetch(`${baseUrl}/api/logs/%2E%2E%2Foutside.log`);
  assert.equal(response.status, 404);
});

test("usa logs da aplicação por padrão e aceita LOGS_DIR configurado", () => {
  const applicationRoot = path.join("C:", "apps", "log-viewer-web");

  assert.equal(
    resolveLogsDirectory(applicationRoot),
    path.resolve(applicationRoot, "logs"),
  );
  assert.equal(
    resolveLogsDirectory(applicationRoot, "runtime-logs"),
    path.resolve(applicationRoot, "runtime-logs"),
  );
});

test("usa Tailwind como fonte dos estilos da página", () => {
  assert.equal(fsSync.existsSync(tailwindInputPath), true);
  const page = fsSync.readFileSync(publicPagePath, "utf8");
  const styles = fsSync.readFileSync(tailwindInputPath, "utf8");
  const script = fsSync.readFileSync(frontendScriptPath, "utf8");

  assert.match(styles, /@import\s+["']tailwindcss["']/);
  assert.match(styles, /@custom-variant\s+dark/);
  assert.match(styles, /\.scrollbar-slim/);
  assert.match(page, /\/styles\/tailwind\.css/);
  assert.match(page, /id="theme-toggle"/);
  assert.match(page, /prefers-color-scheme/);
  assert.match(script, /localStorage/);
  assert.match(script, /matchMedia/);
  assert.doesNotMatch(page, /\/styles\/main\.css/);
  assert.equal(
    fsSync.existsSync(path.join(__dirname, "../public/styles/main.css")),
    false,
  );
});
