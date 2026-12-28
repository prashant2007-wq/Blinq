import "dotenv/config";
import { createServer } from "node:http";
import { createApp } from "./app.js";
import { loadEnv } from "./config/env.js";

const env = loadEnv();
const app = createApp(env.CORS_ORIGIN);
const server = createServer(app);

server.listen(env.PORT, () => {
  console.warn(`Blinq API listening on http://localhost:${env.PORT}`);
});
