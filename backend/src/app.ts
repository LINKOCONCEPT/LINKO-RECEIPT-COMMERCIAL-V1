import Fastify from "fastify";
import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import rateLimit from "@fastify/rate-limit";
import { env } from "./config/env";

export function buildApp() {
  const app = Fastify({ logger: { level: env.LOG_LEVEL }, bodyLimit: 1_048_576, requestIdHeader: "x-request-id", genReqId: () => crypto.randomUUID() });
  app.register(helmet, { global: true });
  app.register(cors, { origin: env.CORS_ORIGIN, credentials: false, methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"] });
  app.register(rateLimit, { max: 120, timeWindow: "1 minute" });
  app.get("/api/v1/health", async () => ({ status: "ok", service: "linko-cms-api", version: "1.0.0", timestamp: new Date().toISOString() }));
  app.setNotFoundHandler((request, reply) => reply.code(404).send({ error: { code: "NOT_FOUND", message: "The requested resource was not found.", requestId: request.id } }));
  app.setErrorHandler((error, request, reply) => {
    request.log.error({ err: error }, "Request failed");
    const status = error.statusCode && error.statusCode >= 400 && error.statusCode < 600 ? error.statusCode : 500;
    reply.code(status).send({ error: { code: status === 500 ? "INTERNAL_ERROR" : "REQUEST_ERROR", message: status === 500 ? "An unexpected error occurred." : error.message, requestId: request.id } });
  });
  return app;
}
