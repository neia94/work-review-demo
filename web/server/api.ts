import { workRoutes } from "./work.ts";
import { DatabaseSync } from "node:sqlite";
import Fastify from "fastify";
import { checks } from "../src/checks.ts";

export function createApi(path: string) {
	const app = Fastify({
		ajv: { customOptions: { coerceTypes: false, removeAdditional: false } },
	});
	const db = new DatabaseSync(path);
	workRoutes(app, db);
	db.exec("CREATE TABLE IF NOT EXISTS completed (id TEXT PRIMARY KEY)");
	app.addHook("onClose", async () => db.close());
	const read = db.prepare("SELECT id FROM completed ORDER BY id");
	const state = () => read.all().map((row) => row.id);
	app.get("/api/checks", async () => state());
	app.put<{ Params: { id: string }; Body: { done: boolean } }>(
		"/api/checks/:id",
		{
			schema: {
				params: {
					type: "object",
					properties: { id: { type: "string", enum: checks.map((c) => c.id) } },
				},
				body: {
					type: "object",
					required: ["done"],
					additionalProperties: false,
					properties: { done: { type: "boolean" } },
				},
			},
		},
		async (request) => {
			db.prepare(
				request.body.done
					? "INSERT OR IGNORE INTO completed VALUES (?)"
					: "DELETE FROM completed WHERE id = ?",
			).run(request.params.id);
			return state();
		},
	);
	return app;
}
