import { expect, Page, test } from "@playwright/test";

const breakpointAt = (page: Page, line: number) =>
  page.locator(".asm-breakpoints .cm-gutterElement").nth(line - 1);
const control = (page: Page, name: string) =>
  page.locator(`execution-controls button[title="${name}"]`);

test("the program stops on a breakpoint and goes on from it", async ({
  page,
}) => {
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect(page.locator(".cm-line").nth(4)).toContainText(
    "MOV EAX, hello"
  );
  await expect(control(page, "START")).toBeEnabled();

  // Line 6 prints the string, line 8 pushes the parameter
  await breakpointAt(page, 6).click();
  await breakpointAt(page, 8).click();
  await expect(page.locator(".asm-breakpoints .active")).toHaveCount(2);

  await control(page, "START").click();
  await expect(control(page, "CONTINUE")).toBeEnabled();
  await expect(page.locator(".cm-activeLine")).toContainText("INT 2");
  await expect(page.locator("console")).not.toContainText("Hello world!");

  // A breakpoint that is removed while the program is stopped is ignored
  await breakpointAt(page, 8).click();
  await breakpointAt(page, 9).click();
  await control(page, "CONTINUE").click();
  await expect(page.locator("console")).toContainText("Hello world!");
  await expect(control(page, "CONTINUE")).toBeEnabled();
  await expect(page.locator(".cm-activeLine")).toContainText("CALL factorial");
});
