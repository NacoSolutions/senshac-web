import { expect, test } from "@playwright/test";

test("works index descriptions and titles stay within cards at desktop and mobile widths", async ({ page }) => {
	for (const width of [1440, 390]) {
		await page.setViewportSize({ width, height: 900 });
		await page.goto("/es/works/");
		const card = page.locator(".works-index__surface[data-image-overlay]").first();
		const overlay = card.locator(".works-index__overlay");
		await expect(overlay).toHaveCSS("opacity", "0");
		await card.scrollIntoViewIfNeeded();
		await card.hover();
		await expect(overlay).toHaveCSS("opacity", "1");
		const geometry = await card.evaluate((surface) => {
			const box = surface.getBoundingClientRect();
			const overlay = surface.querySelector<HTMLElement>(".works-index__overlay")!;
			const description = surface.querySelector<HTMLElement>(".works-index__overlay-description")!;
			const meta = surface.querySelector<HTMLElement>(".works-index__overlay-meta")!;
			const bar = surface.querySelector<HTMLElement>(".works-index__overlay-bar")!;
			const descriptionBox = description.getBoundingClientRect();
			const metaBox = meta.getBoundingClientRect();
			const barBox = bar.getBoundingClientRect();
			return {
				overlayBottomOverflow: overlay.getBoundingClientRect().bottom - box.bottom,
				descriptionRightOverflow: descriptionBox.right - box.right,
				descriptionBottomOverflow: descriptionBox.bottom - box.bottom,
				metaRightOverflow: metaBox.right - box.right,
				metaBottomOverflow: metaBox.bottom - box.bottom,
				barBottomInset: box.bottom - barBox.bottom,
				ruleWidth: getComputedStyle(bar).borderBottomWidth,
				scrim: getComputedStyle(surface, "::before").backgroundColor,
			};
		});
		expect(geometry.overlayBottomOverflow).toBeLessThanOrEqual(1);
		expect(geometry.descriptionRightOverflow).toBeLessThanOrEqual(1);
		expect(geometry.descriptionBottomOverflow).toBeLessThanOrEqual(1);
		expect(geometry.metaRightOverflow).toBeLessThanOrEqual(1);
		expect(geometry.metaBottomOverflow).toBeLessThanOrEqual(1);
		expect(geometry.barBottomInset).toBeGreaterThan(0);
		expect(geometry.ruleWidth).toBe("1px");
		expect(geometry.scrim).toBe("rgba(0, 0, 0, 0.58)");
	}
});

test("works index reveals its description on the first touch without navigation", async ({ browser, baseURL }) => {
	const context = await browser.newContext({
		viewport: { width: 390, height: 844 },
		isMobile: true,
		hasTouch: true,
	});
	const page = await context.newPage();
	await page.goto(`${baseURL}/es/works/`);
	const card = page.locator(".works-index__surface[data-image-overlay]").first();
	const overlay = card.locator(".works-index__overlay");
	await expect(overlay).toHaveCSS("opacity", "0");
	await card.scrollIntoViewIfNeeded();
	await card.tap();
	await expect(page).toHaveURL(/\/es\/works\/$/);
	await expect(card).toHaveAttribute("aria-expanded", "true");
	await expect(card).toHaveAttribute("data-overlay-pinned", "true");
	await expect(overlay).toHaveCSS("opacity", "1");
	await context.close();
});

test("project gallery captions fit the image at desktop and mobile widths", async ({ page }) => {
	for (const width of [1440, 390]) {
		await page.setViewportSize({ width, height: 900 });
		await page.goto("/es/works/doley/");
		const galleryItems = page.locator(".project-gallery__item");
		const longestCaptionIndex = await galleryItems.evaluateAll((items) => {
			const lengths = items.map((item) => item.querySelector(".project-gallery__caption")?.textContent?.trim().length ?? 0);
			return lengths.indexOf(Math.max(...lengths));
		});
		const item = galleryItems.nth(longestCaptionIndex);
		const caption = item.locator(".project-gallery__caption");
		await expect(caption).toBeVisible();
		await expect(caption).toHaveCSS("opacity", "0");
		await item.scrollIntoViewIfNeeded();
		await item.hover();
		await expect(caption).toHaveCSS("opacity", "1");
		const geometry = await item.evaluate((figure) => {
			const box = figure.getBoundingClientRect();
			const caption = figure.querySelector<HTMLElement>(".project-gallery__caption")!;
			const captionBox = caption.getBoundingClientRect();
			return {
				rightOverflow: captionBox.right - box.right,
				bottomOverflow: captionBox.bottom - box.bottom,
				captionText: caption.textContent?.trim() ?? "",
				wrap: getComputedStyle(caption).overflowWrap,
				background: getComputedStyle(figure, "::before").backgroundColor,
			};
		});
		expect(geometry.captionText).not.toBe("");
		expect(geometry.rightOverflow).toBeLessThanOrEqual(1);
		expect(geometry.bottomOverflow).toBeLessThanOrEqual(1);
		expect(geometry.wrap).toBe("anywhere");
		expect(geometry.background).toBe("rgba(0, 0, 0, 0.58)");
	}
});

test("project gallery caption reveals on the first touch", async ({ browser, baseURL }) => {
	const context = await browser.newContext({
		viewport: { width: 390, height: 844 },
		isMobile: true,
		hasTouch: true,
	});
	const page = await context.newPage();
	await page.goto(`${baseURL}/es/works/doley/`);
	const item = page.locator(".project-gallery__item").first();
	const caption = item.locator(".project-gallery__caption");
	await expect(item).toHaveAttribute("aria-expanded", "false");
	await expect(caption).toHaveCSS("opacity", "0");
	await item.scrollIntoViewIfNeeded();
	await item.tap();
	await expect(item).toHaveAttribute("aria-expanded", "true");
	await expect(item).toHaveAttribute("data-overlay-pinned", "true");
	await expect(caption).toHaveCSS("opacity", "1");
	await context.close();
});
