import { expect, test } from "@playwright/test";

const instagramPosts = [
	{
		media_type: "IMAGE",
		media_url: "https://media.senshac.com/images/instagram/18106843550293476_thumb/1200.webp",
		permalink: "https://www.instagram.com/p/test-gallery/",
		caption: "Deterministic gallery post for keyboard and touch overlay checks.",
	},
	{
		media_type: "IMAGE",
		media_url: "https://media.senshac.com/images/instagram/17852446080694211_thumb/1200.webp",
		permalink: "https://www.instagram.com/p/test-gallery-two/",
		caption: "Second deterministic gallery post.",
	},
	{
		media_type: "IMAGE",
		media_url: "https://media.senshac.com/images/instagram/17914483824399793_thumb/1200.webp",
		permalink: "https://www.instagram.com/p/test-gallery-three/",
		caption: "Third deterministic gallery post.",
	},
	{
		media_type: "IMAGE",
		media_url: "https://media.senshac.com/images/instagram/17863403337632815_main/1200.webp",
		permalink: "https://www.instagram.com/p/test-gallery-four/",
		caption: "Fourth deterministic gallery post.",
	},
];

test.beforeEach(async ({ page }) => {
	await page.route("https://media.senshac.com/instagram/posts.json", (route) =>
		route.fulfill({ json: instagramPosts }),
	);
});
test("works index hides secondary cards only on mobile", async ({ page }) => {
	for (const locale of ["es", "en"]) {
		await page.setViewportSize({ width: 390, height: 844 });
		await page.goto(`/${locale}/works/`);
		const secondary = page.locator('[data-works-block="split-small"]');
		await expect(secondary).toHaveCount(4);
		for (const card of await secondary.all()) await expect(card).toBeHidden();
		const main = page.locator('[data-works-block="full"], [data-works-block="split-hero"]');
		await expect(main).toHaveCount(6);
		for (const card of await main.all()) await expect(card).toBeVisible();
	}
	await page.setViewportSize({ width: 820, height: 900 });
	await page.goto("/es/works/");
	for (const card of await page.locator('[data-works-block="split-small"]').all()) await expect(card).toBeVisible();
	await page.setViewportSize({ width: 1440, height: 900 });
	for (const card of await page.locator('[data-works-block="split-small"]').all()) await expect(card).toBeVisible();
});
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
		await page.screenshot({ path: `/tmp/works-overlay-${width}.png`, fullPage: false });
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
				scrimCoversSurface: (() => {
					const pseudo = getComputedStyle(surface, "::before");
					return pseudo.top === "0px" && pseudo.right === "0px" && pseudo.bottom === "0px" && pseudo.left === "0px";
				})(),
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
		expect(geometry.scrimCoversSurface).toBe(true);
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

test("works index mini galleries overlay paired controls inside full-height media aligned with row siblings", async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 900 });
	await page.goto("/es/works/");
	const gallery = page.locator("[data-works-mini-carousel]").first();
	const previous = gallery.getByRole("button", { name: "Imagen anterior" });
	const next = gallery.getByRole("button", { name: "Imagen siguiente" });
	await expect(gallery).toHaveAttribute("aria-roledescription", "carousel");
	await expect(previous).toBeDisabled();
	await expect(next).toBeEnabled();
	const mediaAlignment = await gallery.evaluate((root) => {
		const media = root.querySelector(".works-index__carousel-slides")!.getBoundingClientRect();
		const card = root.closest(".works-index__card")!.getBoundingClientRect();
		const controls = root.querySelector(".works-index__carousel-controls")!.getBoundingClientRect();
		const previous = root.querySelector("[data-carousel-prev]")!.getBoundingClientRect();
		const next = root.querySelector("[data-carousel-next]")!.getBoundingClientRect();
		const controlStyle = getComputedStyle(root.querySelector(".works-index__carousel-controls")!);
		const mediaStyle = getComputedStyle(root.querySelector(".works-index__carousel-slides")!);
		const scrimStyle = getComputedStyle(root.querySelector(".works-index__carousel-slides")!, "::before");
		const overlayStyle = getComputedStyle(root.querySelector(".works-index__overlay")!);
		return {
			mediaFillsCard: Math.abs(media.top - card.top) <= 1 && Math.abs(media.bottom - card.bottom) <= 1,
			controlsInsideBottom: previous.top >= media.top && previous.bottom <= media.bottom - 8 && next.bottom <= media.bottom - 8,
			previousWidth: previous.width, previousHeight: previous.height,
			previousMinWidth: getComputedStyle(root.querySelector("[data-carousel-prev]")!).minWidth,
			nextWidth: next.width, nextHeight: next.height,
			controlsZ: Number(controlStyle.zIndex), scrimZ: Number(scrimStyle.zIndex), overlayZ: Number(overlayStyle.zIndex),
			cardBackground: getComputedStyle(root.closest(".works-index__card")!).backgroundColor,
			mediaBackground: mediaStyle.backgroundColor,
		};
	});
	expect(mediaAlignment.mediaFillsCard).toBe(true);
	expect(mediaAlignment.controlsInsideBottom).toBe(true);
	expect(mediaAlignment).toMatchObject({ previousMinWidth: "2.75rem", previousHeight: 44, nextHeight: 44, controlsZ: 4, scrimZ: 2, overlayZ: 3, cardBackground: "rgb(222, 222, 222)" });
	for (const [carouselId, heroId] of [["doley-desk", "doley-salon"], ["la-trobada-carta", "la-trobada-bar"]]) {
		const aligned = await page.locator(`[data-works-card="${carouselId}"]`).evaluate((card, siblingId) => {
			const slides = card.querySelector(".works-index__carousel-slides")!.getBoundingClientRect();
			const sibling = document.querySelector(`[data-works-card="${siblingId}"] .works-index__surface`)!.getBoundingClientRect();
			return Math.abs(slides.top - sibling.top) <= 1 && Math.abs(slides.bottom - sibling.bottom) <= 1;
		}, heroId);
		expect(aligned, `${carouselId} aligns with ${heroId}`).toBe(true);
	}
	await expect(previous).toHaveCSS("width", "44px");
	await expect(previous).toHaveCSS("height", "44px");
	await expect(next).toHaveCSS("width", "44px");
	await expect(next).toHaveCSS("height", "44px");
	await expect(previous.locator("span")).toHaveClass(/i-lucide-arrow-left/);
	await expect(next.locator("span")).toHaveClass(/i-lucide-arrow-right/);
	await expect(previous).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
	await expect(previous).toHaveCSS("color", "rgba(255, 255, 255, 0.5)");
	await expect(next).toHaveCSS("color", "rgb(255, 255, 255)");
	const frame = gallery.locator(".works-index__carousel-slides");
	await frame.hover();
	await expect.poll(() => frame.evaluate((element) => getComputedStyle(element, "::before").opacity)).toBe("1");
	const scrimStack = await gallery.evaluate((root) => {
		const frame = root.querySelector<HTMLElement>(".works-index__carousel-slides")!;
		const card = root.closest<HTMLElement>(".works-index__card")!;
		const active = frame.querySelector<HTMLElement>('[data-active="true"]')!;
		const control = root.querySelector<HTMLElement>("[data-carousel-next]")!;
		return {
			cardBackground: getComputedStyle(card).backgroundColor,
			frameBackground: getComputedStyle(frame).backgroundColor,
			scrim: getComputedStyle(frame, "::before").backgroundColor,
			scrimOpacity: getComputedStyle(frame, "::before").opacity,
			activeZ: Number(getComputedStyle(active).zIndex),
			scrimZ: Number(getComputedStyle(frame, "::before").zIndex),
			controlsZ: Number(getComputedStyle(root.querySelector(".works-index__carousel-controls")!).zIndex),
			overlayZ: Number(getComputedStyle(root.querySelector(".works-index__overlay")!).zIndex),
			controlBackground: getComputedStyle(control).backgroundColor,
			controlOpacity: getComputedStyle(control).opacity,
		};
	});
	expect(scrimStack).toEqual({
		cardBackground: "rgb(222, 222, 222)",
		frameBackground: "rgb(222, 222, 222)",
		scrim: "rgba(0, 0, 0, 0.58)",
		scrimOpacity: "1",
		activeZ: 1,
		scrimZ: 2,
		controlsZ: 4,
		overlayZ: 3,
		controlBackground: "rgba(0, 0, 0, 0)",
		controlOpacity: "1",
	});
	const assertNoOverlayOverlap = async () => {
		await frame.hover();
		const overlaps = await gallery.evaluate((root) => {
			const controls = root.querySelector(".works-index__carousel-controls")!.getBoundingClientRect();
			const bar = root.querySelector(".works-index__overlay-bar")!.getBoundingClientRect();
			return controls.top > bar.bottom + 16;
		});
		expect(overlaps).toBe(true);
	};
	await assertNoOverlayOverlap();
	await page.setViewportSize({ width: 820, height: 900 });
	await assertNoOverlayOverlap();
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

test("home showcase, project galleries, and phase navigation share usable arrow controls", async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 900 });
	await page.goto("/es/");
	const showcase = page.locator("[data-project-carousel]").first();
	const showcaseButtons = showcase.locator(".showcase-project-carousel__controls button");
	await expect(showcaseButtons).toHaveCount(2);
	await expect(showcaseButtons.first()).toHaveCSS("width", "44px");
	await expect(showcaseButtons.first()).toBeEnabled();
	await expect(showcaseButtons.last()).toBeEnabled();

	const phase = page.locator("[data-phase-scroll]");
	if (await phase.count()) {
		const controls = phase.locator(".editorial-phase-scroll__controls button");
		await expect(controls.first()).toHaveCSS("width", "44px");
		await expect(controls.first()).toHaveCSS("color", "rgb(156, 163, 175)");
	}

	const instagram = page.locator("[data-instagram-carousel]");
	await expect(instagram).toBeVisible();
	const controls = instagram.locator(".instagram-carousel__controls button");
	await expect(controls).toHaveCount(2);
	await expect(controls.first()).toHaveCSS("width", "44px");
	const item = instagram.locator(".instagram-feed__item").first();
	const scrim = item.locator(".instagram-feed__scrim");
	await expect(scrim).toHaveCSS("opacity", "0");
	await item.focus();
	await expect(scrim).toHaveCSS("opacity", "1");
	await page.screenshot({ path: "/tmp/home-instagram-focus-1440.png", fullPage: false });
});

test("Instagram card overlay reveals on keyboard focus and the first touch", async ({ browser, baseURL }) => {
	const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
	const page = await context.newPage();
	await page.route("https://media.senshac.com/instagram/posts.json", (route) => route.fulfill({ json: instagramPosts }));
	await page.goto(`${baseURL}/es/`);
	const item = page.locator("[data-instagram-carousel] .instagram-feed__item").first();
	await expect(item).toHaveCount(1);
	const scrim = item.locator(".instagram-feed__scrim");
	await item.focus();
	await expect(scrim).toHaveCSS("opacity", "1");
	await item.scrollIntoViewIfNeeded();
	await page.screenshot({ path: "/tmp/home-instagram-focus-390.png", fullPage: false });
	await item.evaluate((element) => element.blur());
	await item.tap();
	await expect(item).toHaveAttribute("data-overlay-pinned", "true");
	await expect(scrim).toHaveCSS("opacity", "1");
	await page.screenshot({ path: "/tmp/home-instagram-touch-390.png", fullPage: false });
	await context.close();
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
