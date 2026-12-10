import { expect, test } from "@playwright/test";
test("사용자가 검증 항목을 완료하고 취소한다", async ({ page }) => {
	await page.goto("/?checklist");
	const status = page.getByRole("status");
	await expect(status).toHaveText("0 / 3 완료");
	const boxes = await page.getByRole("checkbox").all();
	for (const box of boxes) {
		await box.click();
		await expect(box).toBeChecked();
	}
	await expect(status).toHaveText("3 / 3 완료");
	await boxes[0].click();
	await expect(status).toHaveText("2 / 3 완료");
	await page.reload();
	await expect(status).toHaveText("2 / 3 완료");
	await expect(boxes[0]).not.toBeChecked();
});
