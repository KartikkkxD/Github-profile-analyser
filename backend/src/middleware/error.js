import { log } from "../config/logger.js";

export function notFound(req, res) {
  res.status(404).json({ error: "not_found", path: req.path });
}

export function errorHandler(err, req, res, _next) {
  log.error(`${req.method} ${req.path}`, err?.message || err);
  const status = err.status || 500;
  res.status(status).json({ error: err.code || "internal", message: err.message });
}
