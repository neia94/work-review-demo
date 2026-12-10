export const stages = ["접수", "진행 중", "검토", "완료"] as const;
export type Task = {
	id: string;
	version: number;
	request: string;
	title: string;
	project: string;
	author: string;
	owner: string;
	due: string;
	stage: (typeof stages)[number];
	criteria: {
		id: string;
		expected: string;
		actual: string;
		evidence: string;
		passed: boolean;
	}[];
	comments: { id: string; text: string }[];
	what: string;
	why: string;
	reviewer: string;
	pr: string;
	github: string;
};
export function blank(request: string): Task {
	return {
		id: crypto.randomUUID(),
		version: 0,
		request,
		title: request.split("\n")[0].slice(0, 80),
		project: "시연 프로젝트",
		author: "등록자",
		owner: "담당자",
		due: request.match(/\b\d{4}-\d{2}-\d{2}\b/)?.[0] ?? "",
		stage: "접수",
		criteria: [
			{
				id: crypto.randomUUID(),
				expected: /재접수/.test(request)
					? "문자 링크에서 수정 이미지를 선택하면 해당 주문에 재접수 결과가 저장된다"
					: "",
				actual: "",
				evidence: "",
				passed: false,
			},
		],
		comments: [],
		what: "",
		why: "",
		reviewer: "",
		pr: "",
		github: "",
	};
}
export function problem(t: Task): string {
	if (
		!t.request.trim() ||
		!t.title.trim() ||
		!t.owner.trim() ||
		!t.author.trim() ||
		!t.project.trim()
	)
		return "요청, 업무명, 프로젝트, 등록자와 담당자를 입력하세요.";
	if (!t.criteria.length || t.criteria.some((c) => !c.expected.trim()))
		return "각 완료 기준에 기대 결과를 입력하세요.";
	if (t.stage === "검토" || t.stage === "완료") {
		if (
			!t.what.trim() ||
			!t.why.trim() ||
			t.criteria.some((c) => !c.actual.trim() || !c.evidence.trim())
		)
			return "검토를 위해 실행 내용, 이유, 기준별 실제 결과와 근거가 필요합니다.";
	}
	if (
		t.stage === "완료" &&
		(!t.reviewer.trim() || t.criteria.some((c) => !c.passed))
	)
		return "모든 기준을 통과로 판정하고 검토자를 입력하세요.";
	return "";
}
