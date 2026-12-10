import type { FastifyInstance } from "fastify";
import type { DatabaseSync } from "node:sqlite";
import { type Task, stages, problem } from "../src/work.ts";
const str = { type: "string", maxLength: 20000 };
function fields(names: string[]) {
	return Object.fromEntries(names.map((k) => [k, str]));
}
function object(properties: Record<string, unknown>) {
	return {
		type: "object",
		additionalProperties: false,
		properties,
		required: Object.keys(properties),
	};
}
export function workRoutes(app: FastifyInstance, db: DatabaseSync) {
	db.exec(
		"CREATE TABLE IF NOT EXISTS work (id TEXT PRIMARY KEY, version INTEGER NOT NULL, payload TEXT NOT NULL)",
	);
	app.get("/api/work", async () =>
		db
			.prepare("SELECT payload FROM work ORDER BY rowid DESC")
			.all()
			.map((r) => JSON.parse(String(r.payload))),
	);
	app.put<{ Body: Task }>(
		"/api/work",
		{
			schema: {
				body: object({
					...fields([
						"id",
						"request",
						"title",
						"project",
						"author",
						"owner",
						"due",
						"what",
						"why",
						"reviewer",
						"pr",
						"github",
					]),
					version: { type: "integer", minimum: 0 },
					stage: { enum: stages },
					comments: { type: "array", items: object(fields(["id", "text"])) },
					criteria: {
						type: "array",
						minItems: 1,
						items: object({
							...fields(["id", "expected", "actual", "evidence"]),
							passed: { type: "boolean" },
						}),
					},
				}),
			},
		},
		async (req, reply) => {
			const t = req.body;
			const message = problem(t);
			if (message) return reply.code(400).send({ message });
			const saved = { ...t, version: t.version + 1 };
			const data = JSON.stringify(saved);
			const result =
				t.version === 0
					? db
							.prepare("INSERT OR IGNORE INTO work VALUES (?,1,?)")
							.run(t.id, data)
					: db
							.prepare(
								"UPDATE work SET version=version+1,payload=? WHERE id=? AND version=?",
							)
							.run(data, t.id, t.version);
			if (!result.changes)
				return reply.code(409).send({
					message: "다른 변경이 있습니다. 새로고침 후 다시 시도하세요.",
				});
			return saved;
		},
	);
}
