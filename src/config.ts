import path from "path";

export const DEFAULT_LOGS_DIRECTORY = "logs";

export function resolveLogsDirectory(
  applicationRoot: string,
  configuredPath = process.env.LOGS_DIR,
): string {
  const logsPath = configuredPath?.trim() || DEFAULT_LOGS_DIRECTORY;

  return path.isAbsolute(logsPath)
    ? path.normalize(logsPath)
    : path.resolve(applicationRoot, logsPath);
}
