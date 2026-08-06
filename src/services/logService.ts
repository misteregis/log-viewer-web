import { Dirent, promises as fs } from "fs";
import path from "path";
import { LogContent, LogFile } from "../types";

export class LogNotFoundError extends Error {
  constructor(fileName: string) {
    super(`Log not found: ${fileName}`);
    this.name = "LogNotFoundError";
  }
}

export class LogService {
  private readonly directory: string;

  constructor(logsDirectory: string) {
    this.directory = path.resolve(logsDirectory);
  }

  async list(): Promise<LogFile[]> {
    let entries: Dirent[];

    try {
      entries = await fs.readdir(this.directory, { withFileTypes: true });
    } catch (error) {
      if (this.isFileSystemError(error, "ENOENT")) {
        return [];
      }
      throw error;
    }

    const logs = await Promise.all(
      entries
        .filter((entry) => entry.isFile() && path.extname(entry.name).toLowerCase() === ".log")
        .map(async (entry) => {
          const filePath = path.join(this.directory, entry.name);
          const stats = await fs.stat(filePath);
          return {
            name: entry.name,
            size: stats.size,
            modifiedAt: stats.mtime.toISOString(),
          } satisfies LogFile;
        }),
    );

    return logs.sort((left, right) => right.modifiedAt.localeCompare(left.modifiedAt));
  }

  async read(fileName: string): Promise<LogContent> {
    const filePath = this.resolveLogPath(fileName);

    let stats;
    try {
      stats = await fs.lstat(filePath);
    } catch (error) {
      if (this.isFileSystemError(error, "ENOENT")) {
        throw new LogNotFoundError(fileName);
      }
      throw error;
    }

    if (!stats.isFile()) {
      throw new LogNotFoundError(fileName);
    }

    const content = await fs.readFile(filePath, "utf8");
    return {
      name: path.basename(filePath),
      size: stats.size,
      modifiedAt: stats.mtime.toISOString(),
      content,
    };
  }

  private resolveLogPath(fileName: string): string {
    const resolvedPath = path.resolve(this.directory, fileName);
    const isDirectChild = path.dirname(resolvedPath) === this.directory;
    const hasLogExtension = path.extname(resolvedPath).toLowerCase() === ".log";

    if (!isDirectChild || !hasLogExtension) {
      throw new LogNotFoundError(fileName);
    }

    return resolvedPath;
  }

  private isFileSystemError(error: unknown, code: string): boolean {
    return error instanceof Error && "code" in error && error.code === code;
  }
}
