import dotenv from "dotenv";
import path from "path";
import { createApp } from "./app";
import { resolveLogsDirectory } from "./config";

dotenv.config({ path: path.resolve(__dirname, "../.env"), quiet: true });

const parsedPort = Number.parseInt(process.env.PORT ?? "", 10);
const port = Number.isInteger(parsedPort) && parsedPort > 0 ? parsedPort : 3050;
const applicationRoot = path.resolve(__dirname, "..");
const logsDirectory = resolveLogsDirectory(applicationRoot);
const app = createApp(logsDirectory);

app.listen(port, () => {
  console.log(`Log Monitor disponível em http://localhost:${port}`);
});
