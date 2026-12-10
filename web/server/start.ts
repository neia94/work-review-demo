import { fileURLToPath } from "node:url";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import serveStatic from "@fastify/static";
import { createApi } from "./api.ts";
const path =
	process.env.CHECKLIST_DB ??
	fileURLToPath(new URL("../data/checklist.sqlite", import.meta.url));
mkdirSync(dirname(path), { recursive: true });
const app = createApi(path);
if (process.argv.includes("--serve-ui"))
	await app.register(serveStatic, {
		root: fileURLToPath(new URL("../dist", import.meta.url)),
	});
await app.listen({ host: "127.0.0.1", port: Number(process.env.PORT ?? 4181) });
