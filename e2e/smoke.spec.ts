import { expect, test } from "@playwright/test";

test("홈 화면이 열리고 URL 입력창과 빈 상태가 보인다", async ({ page }) => {
  await page.goto("/");

  await expect(page).toHaveTitle("Feedme");
  await expect(page.getByLabel("웹 페이지 URL")).toBeVisible();
  await expect(page.getByText("아직 변환한 페이지가 없어요")).toBeVisible();
});
