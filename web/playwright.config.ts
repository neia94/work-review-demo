import { defineConfig } from "@playwright/test";
export default defineConfig({
	testDir: "./tests",
	use: { channel: "chrome", baseURL: "http://127.0.0.1:4182" },
	webServer: {
		command: "node server/start.ts --serve-ui",
		env: { PORT: "4182", CHECKLIST_DB: ":memory:" },
		url: "http://127.0.0.1:4182",
	},
});
