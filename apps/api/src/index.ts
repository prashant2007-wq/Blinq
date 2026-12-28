import "dotenv/config";
import { createServer } from "node:http";
import { createApp } from "./app.js";

const port = Number(process.env.PORT ?? 4000);
const corsOrigin = process.env.CORS_ORIGIN ?? "http://localhost:3000";

const app = createApp(corsOrigin);
const server = createServer(app);

server.listen(port, () => {
  console.warn(`Blinq API listening on http://localhost:${port}`);
});
