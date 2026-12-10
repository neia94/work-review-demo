import { strict as assert } from "node:assert";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { createApi } from "./api.ts";
test("validates updates and preserves state after reopening SQLite", async (t) => {
	const dir = await mkdtemp(join(tmpdir(), "checks-"));
	const path = join(dir, "test.sqlite");
	t.after(() => rm(dir, { recursive: true, force: true }));
	const app = createApi(path);
	try {
		for (const [id, done, status] of [
			["unknown", true, 400],
			["user-flow", "yes", 400],
			["regression", true, 200],
			["regression", true, 200],
		] as const) {
			const response = await app.inject({
				method: "PUT",
				url: `/api/checks/${id}`,
				payload: { done },
			});
			assert.equal(response.statusCode, status);
		}
	} finally {
		await app.close();
	}
	const reopened = createApi(path);
	try {
		assert.deepEqual((await reopened.inject("/api/checks")).json(), [
			"regression",
		]);
	} finally {
		await reopened.close();
	}
});
