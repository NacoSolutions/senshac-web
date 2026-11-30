import { expect, test } from "@playwright/test";

test("Home carousel headers and RUDE feature follow the PDF image layout", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/es/");

  const projectCarousel = page.locator(".home-page [data-project-carousel]").first();
  const slide = projectCarousel.locator("[data-project-slide]").first();
  const overlay = slide.locator(".showcase-project-carousel__overlay");
  await expect(overlay).toBeVisible();
  const header = await slide.evaluate((element) => {
    const overlay = element.querySelector(".showcase-project-carousel__overlay")!;
    const slide = element.getBoundingClientRect();
    const rule = overlay.getBoundingClientRect();
    const style = getComputedStyle(overlay);
    return {
      leftInset: rule.left - slide.left,
      rightInset: slide.right - rule.right,
      topInset: rule.top - slide.top,
      borderBottom: style.borderBottomWidth,
      borderTop: style.borderTopWidth,
      headerBackground: style.backgroundImage,
      smokeBackground: getComputedStyle(element, "::before").backgroundImage,
    };
  });
  expect(header.leftInset).toBeGreaterThan(0);
  expect(header.rightInset).toBeGreaterThan(0);
  expect(header.topInset).toBeGreaterThan(0);
  expect(header.borderBottom).toBe("1px");
  expect(header.borderTop).toBe("0px");
  expect(header.headerBackground).toContain("linear-gradient");
  expect(header.smokeBackground).toBe("none");
  const rude = page.locator('.home-page [data-block-template="showcase"] [data-showcase-items].rude-feature');
  await expect(rude.locator(":scope > *")).toHaveCount(2);
  const leftImage = rude.locator(":scope > :first-child");
  const media = leftImage.locator(".rude-feature__media");
  const fill = await media.evaluate((element) => {
    const box = element.getBoundingClientRect();
    const inner = element.firstElementChild?.getBoundingClientRect();
    return inner && { widthDelta: Math.abs(box.width - inner.width), heightDelta: Math.abs(box.height - inner.height) };
  });
  expect(fill).toBeTruthy();
  expect(fill!.widthDelta).toBeLessThanOrEqual(2);
  expect(fill!.heightDelta).toBeLessThanOrEqual(2);
  await expect(rude.locator(":scope > :nth-child(2) .rude-feature__overlay")).toBeVisible();
});

test("Home Instagram feed fills the three-post row at desktop and mobile sizes", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/es/");
  const instagram = page.locator('.home-page [data-block-template="feed"] [data-instagram-carousel]');
  await expect(instagram).toBeVisible();
  await expect(instagram).toHaveAttribute("data-visible-items", "3");
  const available = Number(await instagram.getAttribute("data-available-items"));
  expect(available).toBe(3);
  const items = instagram.locator("[data-instagram-track] > .instagram-feed__item");
  await expect(items).toHaveCount(3);
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    const cards = await items.evaluateAll((elements) =>
      elements.map((element) => {
        const { top, left, right } = element.getBoundingClientRect();
        return { top, left, right };
      }),
    );
    const trackBox = await instagram.locator("[data-instagram-track]").boundingBox();
    const rowHeight = Math.max(...cards.map(({ top }) => top)) - Math.min(...cards.map(({ top }) => top));
    expect(rowHeight).toBeLessThanOrEqual(1);
    const coverage = cards.at(-1)!.right - cards[0].left;
    expect(coverage).toBeGreaterThanOrEqual(trackBox!.width - 2);
  }
  await expect(instagram.locator(".instagram-carousel__controls")).toHaveCount(0);
});
