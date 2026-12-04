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
    const style = getComputedStyle(overlay);
    const rule = getComputedStyle(overlay, "::after");
    const scrim = getComputedStyle(element, "::before");
    const bounds = overlay.getBoundingClientRect();
    return {
      leftInset: bounds.left - slide.left,
      rightInset: slide.right - bounds.right,
      topInset: bounds.top - slide.top,
      bottomInset: slide.bottom - bounds.bottom,
      borderBottom: rule.borderBottomWidth,
      paddingLeft: style.paddingLeft,
      paddingRight: style.paddingRight,
      gridRow: rule.gridRow,
      overlayOpacity: style.opacity,
      headerBackground: style.backgroundImage,
      smokeBackground: scrim.backgroundColor,
    };
  });
  expect(Math.abs(header.leftInset)).toBeLessThanOrEqual(1);
  expect(Math.abs(header.rightInset)).toBeLessThanOrEqual(1);
  expect(Math.abs(header.topInset)).toBeLessThanOrEqual(1);
  expect(Math.abs(header.bottomInset)).toBeLessThanOrEqual(1);
  expect(header.borderBottom).toBe("0px");
  expect(parseFloat(header.paddingLeft)).toBeGreaterThan(0);
  expect(parseFloat(header.paddingRight)).toBeGreaterThan(0);
  expect(header.gridRow).toBe("auto");
  expect(header.overlayOpacity).toBe("0");
  expect(header.headerBackground).toBe("none");
  expect(header.smokeBackground).toBe("rgba(0, 0, 0, 0.58)");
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

test("Home carousel reveals its caption on the first touch without leaving the page", async ({ browser, baseURL }) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  const page = await context.newPage();
  await page.goto(`${baseURL}/es/`);
  const slide = page.locator("[data-project-carousel] [data-project-slide]").first();
  await slide.scrollIntoViewIfNeeded();
  await slide.tap();
  await expect(page).toHaveURL(/\/es\/$/);
  await expect(slide).toHaveAttribute("aria-expanded", "true");
  await expect(slide).toHaveAttribute("data-overlay-pinned", "true");
  const overlay = slide.locator(".showcase-project-carousel__overlay");
  await expect(overlay).toHaveCSS("opacity", "1");
  await context.close();
});

test("Home Instagram carousel keeps a three-card viewport with paired controls", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/es/");
  const instagram = page.locator('.home-page [data-block-template="feed"] [data-instagram-carousel]');
  await expect(instagram).toBeVisible();
  await expect(instagram).toHaveAttribute("data-visible-items", "3");
  const available = Number(await instagram.getAttribute("data-available-items"));
  expect(available).toBe(4);
  const items = instagram.locator("[data-instagram-track] > .instagram-feed__item");
  await expect(items).toHaveCount(4);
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
  const controls = instagram.locator(".instagram-carousel__controls button");
  await expect(controls).toHaveCount(2);
  await expect(controls.first()).toHaveCSS("width", "44px");
  await instagram.locator("[data-instagram-track]").evaluate((track: HTMLElement) => {
    track.scrollLeft = track.scrollWidth;
    track.dispatchEvent(new Event("scroll"));
  });
  await expect(controls.last()).toBeDisabled();
  await expect(controls.first()).toBeEnabled();
});
