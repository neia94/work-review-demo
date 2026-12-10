import { Board } from "./Board";
import { useCallback, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "./style.css";

import { checks } from "./checks";

function Checklist() {
	const [done, setDone] = useState<string[]>([]);
	const [busy, setBusy] = useState(true);
	const [error, setError] = useState(false);
	const sync = useCallback(async (id?: string, checked?: boolean) => {
		setBusy(true);
		setError(false);
		try {
			const response = id
				? await fetch(`/api/checks/${id}`, {
						method: "PUT",
						headers: { "Content-Type": "application/json" },
						body: JSON.stringify({ done: checked }),
					})
				: await fetch("/api/checks");
			if (!response.ok) throw new Error("Checklist request failed");
			setDone(await response.json());
		} catch {
			setError(true);
		} finally {
			setBusy(false);
		}
	}, []);
	useEffect(() => {
		void sync();
	}, [sync]);
	return (
		<main>
			<header>
				<h1>변경 검증 노트</h1>
				<p>이번 변경에서 직접 확인한 항목을 표시하세요.</p>
			</header>
			<section aria-label="검증 항목">
				<strong role="status">
					{done.length} / {checks.length} 완료
				</strong>
				{error && (
					<p role="alert">
						상태를 확인할 수 없습니다.{" "}
						<button type="button" onClick={() => void sync()}>
							다시 불러오기
						</button>
					</p>
				)}
				{checks.map(({ id, label }) => (
					<label key={id}>
						<input
							type="checkbox"
							disabled={busy || error}
							checked={done.includes(id)}
							onChange={(event) => void sync(id, event.target.checked)}
						/>
						{label}
					</label>
				))}
			</section>
		</main>
	);
}
const root = document.getElementById("root");
if (root)
	createRoot(root).render(
		location.search === "?checklist" ? <Checklist /> : <Board />,
	);
