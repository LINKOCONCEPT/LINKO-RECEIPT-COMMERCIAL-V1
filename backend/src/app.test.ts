import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildApp } from "./app";
import type { FastifyInstance } from "fastify";
let app: FastifyInstance;
beforeAll(async () => { app = buildApp(); await app.ready(); });
afterAll(async () => { await app.close(); });
describe("API foundation", () => {
  it("returns a healthy versioned API status", async () => { const response = await app.inject({ method: "GET", url: "/api/v1/health" }); expect(response.statusCode).toBe(200); expect(response.json().service).toBe("linko-cms-api"); });
  it("returns a consistent not-found response", async () => { const response = await app.inject({ method: "GET", url: "/api/v1/missing" }); expect(response.statusCode).toBe(404); expect(response.json().error.code).toBe("NOT_FOUND"); });
});
