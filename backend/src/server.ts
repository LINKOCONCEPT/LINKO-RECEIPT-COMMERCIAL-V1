import { buildApp } from "./app";
import { env } from "./config/env";
async function main() {
  const app = buildApp();
  const shutdown = async (signal: string) => { app.log.info({ signal }, "Shutting down"); await app.close(); process.exit(0); };
  process.once("SIGINT", () => void shutdown("SIGINT"));
  process.once("SIGTERM", () => void shutdown("SIGTERM"));
  try { await app.listen({ host: env.API_HOST, port: env.API_PORT }); }
  catch (error) { app.log.error(error); process.exit(1); }
}
void main();
