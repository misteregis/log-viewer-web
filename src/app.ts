import express, { Express } from "express";
import path from "path";
import { createLogsRouter } from "./routes/logs";
import { LogService } from "./services/logService";

export function createApp(logsDirectory: string): Express {
  const app = express();
  const publicDirectory = path.resolve(__dirname, "../public");

  app.use(express.json());
  app.use(express.static(publicDirectory));
  app.use("/api/logs", createLogsRouter(new LogService(logsDirectory)));

  return app;
}
