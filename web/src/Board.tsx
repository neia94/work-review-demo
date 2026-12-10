import { useEffect, useState } from "react";
import { blank, problem, stages, type Task } from "./work";
import { list, save, pages, checksFor } from "./work-store";
import "./board.css";
export function Board() {
	const [tasks, setTasks] = useState<Task[]>([]),
		[task, edit] = useState<Task | null>(null),
		[request, input] = useState(""),
		[comment, note] = useState(""),
		[msg, tell] = useState(""),
		[busy, wait] = useState(false);
	useEffect(() => {
		list()
			.then(setTasks)
			.catch((e) => tell(e.message));
	}, []);
	function open(t: Task) {
		edit(t);
		note("");
		tell("");
	}
	function patch(data: Partial<Task>) {
		if (task) edit({ ...task, ...data });
	}
	async function commit(stage: Task["stage"]) {
		if (!task) return;
		const next = {
			...task,
			stage,
			comments: comment.trim()
				? [...task.comments, { id: crypto.randomUUID(), text: comment.trim() }]
				: task.comments,
		};
		const message = problem(next);
		if (message) {
			tell(message);
			return;
		}
		wait(true);
		try {
			const saved = await save(next);
			setTasks(await list());
			open(saved);
			tell("저장했습니다.");
		} catch (e) {
			tell(String(e));
		} finally {
			wait(false);
		}
	}
	function field(
		label: string,
		key:
			| "title"
			| "project"
			| "owner"
			| "due"
			| "author"
			| "what"
			| "why"
			| "reviewer"
			| "pr",
	) {
		return (
			<label>
				{label}
				<input
					type={key === "due" ? "date" : "text"}
					value={task?.[key] ?? ""}
					onChange={(e) =>
						patch({
							[key]: e.target.value,
							...(key === "pr" ? { github: "" } : {}),
						})
					}
				/>
			</label>
		);
	}
	return (
		<main className="board">
			<header>
				<h1>업무 보드</h1>
				<p>
					{pages ? "개인 브라우저에 저장되는 공개 시연" : "팀 업무 · 로컬 시연"}
				</p>
			</header>
			<div className="layout">
				<aside>
					<h2>업무 등록</h2>
					<label>
						요청 원문
						<textarea
							value={request}
							onChange={(e) => input(e.target.value)}
							placeholder="어떤 일을 처리해야 하나요?"
						/>
					</label>
					<button
						type="button"
						disabled={!request.trim() || busy}
						onClick={() => open(blank(request.trim()))}
					>
						업무 초안 만들기
					</button>
					<h2>등록한 업무</h2>
					{!tasks.length && <p>아직 등록한 업무가 없습니다.</p>}
					{tasks.map((t) => (
						<button
							type="button"
							className="card"
							key={t.id}
							disabled={busy}
							onClick={() => open(t)}
						>
							<b>{t.title}</b>
							<small>
								{t.project} · {t.stage}
							</small>
							<small>
								등록 {t.author} · 담당 {t.owner} · {t.due || "기한 미정"}
							</small>
						</button>
					))}
				</aside>
				<article>
					{task ? (
						<fieldset disabled={busy}>
							<legend>{task.version ? task.stage : "새 업무"}</legend>
							<h2>{task.title}</h2>
							<blockquote>{task.request}</blockquote>
							{task.version > 0 && (
								<section>
									<h3>업무 보고</h3>
									<p>{task.what || "실행 내용 미등록"}</p>
									<p>{task.why}</p>
									{task.criteria.map((c) => (
										<p key={c.id}>
											{c.expected} · {c.passed ? "통과" : "미확인"} · {c.actual}{" "}
											{c.evidence}
										</p>
									))}
								</section>
							)}
							<div className="fields">
								{field("업무명", "title")}
								{field("프로젝트", "project")}
								{field("등록자", "author")}
								{field("담당자", "owner")}
								{field("기한", "due")}
							</div>
							<h3>완료 기준과 검증</h3>
							{task.criteria.map((c, i) => (
								<div className="criterion" key={c.id}>
									{(["expected", "actual", "evidence"] as const).map((k, j) => (
										<label key={k}>
											{
												["기대 결과", "실제 결과", "근거 링크 또는 실행 기록"][
													j
												]
											}
											<input
												value={c[k]}
												onChange={(e) =>
													patch({
														criteria: task.criteria.map((x, n) =>
															i === n ? { ...x, [k]: e.target.value } : x,
														),
													})
												}
											/>
										</label>
									))}
									<label>
										<input
											type="checkbox"
											checked={c.passed}
											onChange={(e) =>
												patch({
													criteria: task.criteria.map((x, n) =>
														i === n ? { ...x, passed: e.target.checked } : x,
													),
												})
											}
										/>
										통과 확인
									</label>
								</div>
							))}
							<button
								type="button"
								onClick={() =>
									patch({
										criteria: [
											...task.criteria,
											{
												id: crypto.randomUUID(),
												expected: "",
												actual: "",
												evidence: "",
												passed: false,
											},
										],
									})
								}
							>
								기준 추가
							</button>
							<h3>실행과 보고</h3>
							{field("무엇을 했나요?", "what")}
							{field("왜 그렇게 했나요?", "why")}
							{field("검토자", "reviewer")}
							<h3>GitHub 검사</h3>
							{field("공개 PR 주소", "pr")}
							<button
								type="button"
								disabled={!task.pr}
								onClick={async () => {
									wait(true);
									try {
										patch({ github: await checksFor(task.pr) });
										tell("검사 결과를 가져왔습니다. 저장해 주세요.");
									} catch (e) {
										tell(String(e));
									} finally {
										wait(false);
									}
								}}
							>
								검사 결과 가져오기
							</button>
							{task.github && <pre>{task.github}</pre>}
							<h3>업무 대화</h3>
							{task.comments.map((s) => (
								<p key={s.id}>{s.text}</p>
							))}
							<label>
								댓글
								<textarea
									value={comment}
									onChange={(e) => note(e.target.value)}
								/>
							</label>
							<footer>
								<button type="button" onClick={() => commit(task.stage)}>
									저장
								</button>
								{task.version > 0 && task.stage !== "완료" && (
									<button
										type="button"
										onClick={() =>
											commit(stages[stages.indexOf(task.stage) + 1])
										}
									>
										{stages[stages.indexOf(task.stage) + 1]} 단계로 이동
									</button>
								)}
								{task.stage === "검토" && (
									<button type="button" onClick={() => commit("진행 중")}>
										보완 요청
									</button>
								)}
							</footer>
						</fieldset>
					) : (
						<p>요청을 입력하거나 등록한 업무를 선택하세요.</p>
					)}
					<p role="status">{msg}</p>
				</article>
			</div>
		</main>
	);
}
