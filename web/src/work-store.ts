import type { Task } from "./work";
export const pages = import.meta.env.MODE === "pages";
const key = "work-review-demo-v1";
export async function list(): Promise<Task[]> {
	if (pages) return JSON.parse(localStorage.getItem(key) ?? "[]");
	const r = await fetch("/api/work");
	if (!r.ok) throw Error("업무를 불러올 수 없습니다.");
	return r.json();
}
export async function save(task: Task): Promise<Task> {
	if (pages) {
		const tasks = await list();
		const old = tasks.find((t) => t.id === task.id);
		if ((old?.version ?? 0) !== task.version)
			throw Error("다른 변경이 있습니다. 새로고침하세요.");
		const next = { ...task, version: task.version + 1 };
		localStorage.setItem(
			key,
			JSON.stringify([next, ...tasks.filter((t) => t.id !== task.id)]),
		);
		return next;
	}
	const r = await fetch("/api/work", {
		method: "PUT",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(task),
	});
	const data = await r.json();
	if (!r.ok) throw Error(data.message);
	return data;
}
export async function checksFor(link: string): Promise<string> {
	const parts =
		/^https:\/\/github\.com\/([\w.-]+)\/([\w.-]+)\/pull\/(\d+)\/?$/.exec(
			link.trim(),
		);
	if (!parts) throw Error("공개 GitHub PR 주소를 입력하세요.");
	const base = `https://api.github.com/repos/${parts[1]}/${parts[2]}`;
	async function read(url: string) {
		const r = await fetch(url);
		if (!r.ok) throw Error(`GitHub 조회 실패 (${r.status})`);
		return r.json();
	}
	const pr = await read(`${base}/pulls/${parts[3]}`);
	const sha = pr.head.sha;
	const runs = await read(`${base}/commits/${sha}/check-runs?per_page=100`);
	return [
		link,
		sha,
		new Date().toISOString(),
		...runs.check_runs.map(
			(r: {
				name: string;
				conclusion: string | null;
				status: string;
				html_url: string;
			}) => `${r.name} · ${r.conclusion ?? r.status} · ${r.html_url}`,
		),
		...(runs.total_count === 0 ? ["등록된 검사 없음"] : []),
	].join("\n");
}
