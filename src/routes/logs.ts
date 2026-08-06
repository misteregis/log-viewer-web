import { Request, Response, Router } from "express";
import { LogNotFoundError, LogService } from "../services/logService";

export function createLogsRouter(logService: LogService): Router {
  const router = Router();

  router.get("/", async (_request: Request, response: Response) => {
    try {
      const logs = await logService.list();
      response.json({ logs });
    } catch {
      response.status(500).json({ message: "Não foi possível listar os logs" });
    }
  });

  router.get("/:fileName", async (request: Request<{ fileName: string }>, response: Response) => {
    try {
      const log = await logService.read(request.params.fileName);
      response.json(log);
    } catch (error) {
      if (error instanceof LogNotFoundError) {
        response.status(404).json({ message: "Log não encontrado" });
        return;
      }
      response.status(500).json({ message: "Não foi possível ler o log" });
    }
  });

  return router;
}
