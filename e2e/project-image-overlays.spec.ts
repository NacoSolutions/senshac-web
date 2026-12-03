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

test("Calma project galleries navigate with accessible paired controls and fit desktop and mobile widths", async ({ page }) => {
	for (const width of [1440, 390]) {
		await page.setViewportSize({ width, height: 900 });
		await page.goto("/es/works/calma/");
		const galleries = page.locator('[data-block-template="gallery"] .carousel-viewport--gallery');
		await expect(galleries).toHaveCount(3);
		const gallery = galleries.first();
		const previous = gallery.getByRole("button", { name: "Diapositiva anterior" });
		const next = gallery.getByRole("button", { name: "Siguiente diapositiva" });
		await expect(gallery).toHaveAttribute("aria-roledescription", "carousel");
		await expect(previous).toBeDisabled();
		await expect(next).toBeEnabled();
		await expect(gallery.getByRole("group", { name: "Diapositiva 1" })).toBeVisible();
		await next.click();
		await previous.click();
		await expect(previous).toBeDisabled();
		await expect(gallery.getByRole("group", { name: "Diapositiva 1" })).toBeVisible();
		await next.click();
		await expect(previous).toBeEnabled();
		await expect(next).toBeDisabled();
		await previous.click();
		await expect(previous).toBeDisabled();
		await expect(next).toBeEnabled();
		await expect(async () => {
			await gallery.focus();
			await page.keyboard.press("ArrowRight");
			await expect(previous).toBeEnabled({ timeout: 200 });
		}).toPass();
		await expect(next).toBeDisabled();
		await expect(gallery.getByRole("group", { name: "Diapositiva 2" })).toBeVisible();
		const overflow = await gallery.evaluate((element) => element.scrollWidth > element.clientWidth);
		expect(overflow).toBe(false);
	}
});

test("Calma gallery responds to touch swipes and respects reduced motion", async ({ browser, baseURL }) => {
	const context = await browser.newContext({
		viewport: { width: 390, height: 844 },
		isMobile: true,
		hasTouch: true,
		reducedMotion: "reduce",
	});
	const page = await context.newPage();
	await page.goto(`${baseURL}/es/works/calma/`);
	const gallery = page.locator('[data-block-template="gallery"] .carousel-viewport--gallery').first();
	await gallery.scrollIntoViewIfNeeded();
	await expect(gallery.getByRole("button", { name: "Diapositiva anterior" })).toBeDisabled();
	await gallery.evaluate((element) => {
		const dispatchTouch = (type: string, x: number, active: boolean) => {
			const touch = new Touch({ identifier: 1, target: element, clientX: x, clientY: 300 });
			element.dispatchEvent(new TouchEvent(type, {
				bubbles: true,
				touches: active ? [touch] : [],
				changedTouches: [touch],
			}));
		};
		dispatchTouch("touchstart", 280, true);
		dispatchTouch("touchmove", 180, true);
		dispatchTouch("touchend", 180, false);
	});
	await expect(gallery.getByRole("button", { name: "Diapositiva anterior" })).toBeEnabled();
	const transition = await gallery.locator(".carousel-slide").nth(1).evaluate((slide) => getComputedStyle(slide).transitionDuration);
	expect(transition).toBe("0s");
	await context.close();
});

test("works index mini galleries keep paired controls below media with Showcase state cues", async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 900 });
	await page.goto("/es/works/");
	const gallery = page.locator("[data-works-mini-carousel]").first();
	const previous = gallery.getByRole("button", { name: "Imagen anterior" });
	const next = gallery.getByRole("button", { name: "Imagen siguiente" });
	await expect(gallery).toHaveAttribute("aria-roledescription", "carousel");
	await expect(previous).toBeDisabled();
	await expect(next).toBeEnabled();
	const controlsBelowMedia = await gallery.evaluate((root) => {
		const media = root.querySelector(".works-index__carousel-slides")!.getBoundingClientRect();
		const previous = root.querySelector("[data-carousel-prev]")!.getBoundingClientRect();
		const next = root.querySelector("[data-carousel-next]")!.getBoundingClientRect();
		return previous.top >= media.bottom && next.top >= media.bottom;
	});
	expect(controlsBelowMedia).toBe(true);
	await next.click();
	await expect(previous).toBeEnabled();
	await expect(gallery.locator('[data-carousel-slide="1"]')).toHaveAttribute("aria-hidden", "false");
	await previous.click();
	await expect(previous).toBeDisabled();
	await gallery.focus();
	await page.keyboard.press("End");
	await expect(next).toBeDisabled();
	await expect(gallery.locator('[data-carousel-slide="4"]')).toHaveAttribute("aria-hidden", "false");
	const focusStyle = await next.evaluate((button) => {
		button.focus();
		const style = getComputedStyle(button);
		return { offset: style.outlineOffset, width: style.outlineWidth };
	});
	expect(focusStyle).toEqual({ offset: "0px", width: "3px" });
});

test("editorial galleries use paired Showcase controls while preserving keyboard and touch navigation", async ({ browser, baseURL }) => {
	const context = await browser.newContext({
		viewport: { width: 390, height: 844 },
		isMobile: true,
		hasTouch: true,
		reducedMotion: "reduce",
	});
	const page = await context.newPage();
	await page.goto(`${baseURL}/es/works/calma/`);
	const gallery = page.locator('[data-block-template="gallery"] .carousel-viewport--gallery').first();
	const previous = gallery.getByRole("button", { name: "Diapositiva anterior" });
	const next = gallery.getByRole("button", { name: "Siguiente diapositiva" });
	await expect(previous).toBeDisabled();
	await expect(next).toBeEnabled();
	await gallery.focus();
	await page.keyboard.press("Tab");
	await expect(next).toBeFocused();
	const controlStyle = await next.evaluate((button) => {
		const style = getComputedStyle(button);
		return {
			offset: style.outlineOffset,
			width: style.outlineWidth,
			style: style.outlineStyle,
			transition: style.transitionDuration,
		};
	});
	expect(controlStyle).toEqual({ offset: "3px", width: "2px", style: "solid", transition: "0s" });
	await gallery.evaluate((element) => {
		const touch = (type: string, x: number, active: boolean) => {
			const point = new Touch({ identifier: 1, target: element, clientX: x, clientY: 300 });
			element.dispatchEvent(new TouchEvent(type, { bubbles: true, touches: active ? [point] : [], changedTouches: [point] }));
		};
		touch("touchstart", 280, true);
		touch("touchmove", 180, true);
		touch("touchend", 180, false);
	});
	await expect(previous).toBeEnabled();
	await expect(gallery.getByRole("group", { name: "Diapositiva 2" })).toBeVisible();
	await previous.click();
	await expect(previous).toBeDisabled();
	await expect(next).toBeEnabled();
	await context.close();
});
