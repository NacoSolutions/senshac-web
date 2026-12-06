import { expect, test } from "@playwright/test";

test("methods service cards have a non-zero gap at desktop and mobile", async ({ page }) => {
	for (const viewport of [
		{ width: 1440, height: 900 },
		{ width: 390, height: 844 },
	]) {
		await page.setViewportSize(viewport);
		await page.goto("/es/methods");
		const cards = page.locator('.services-page [data-block-template="list"]:nth-child(3) article');
		await expect(cards).toHaveCount(3);
		const gap = await cards.nth(1).evaluate((second) => {
			const first = second.previousElementSibling;
			if (!(first instanceof HTMLElement)) return null;
			return second.getBoundingClientRect().top - first.getBoundingClientRect().bottom;
		});
		expect(gap, `service card gap at ${viewport.width}px`).not.toBeNull();
		expect(gap).toBeGreaterThan(0);
	}
});

test("methods pages do not overflow horizontally at desktop or mobile sizes", async ({ page }) => {
	for (const viewport of [
		{ width: 1440, height: 900 },
		{ width: 390, height: 844 },
	]) {
		await page.setViewportSize(viewport);
		for (const language of ["es", "ca", "en"]) {
			await page.goto(`/${language}/methods`);
			const dimensions = await page.evaluate(() => ({
				clientWidth: document.documentElement.clientWidth,
				scrollWidth: document.documentElement.scrollWidth,
			}));
			expect(
				dimensions.scrollWidth,
				`${language} methods page at ${viewport.width}px should fit its viewport`,
			).toBeLessThanOrEqual(dimensions.clientWidth);
		}
	}
});

test("methods service details toggle by mouse, keyboard, and touch with one open card", async ({ page, browser }) => {
	const card = (index: number) => page.locator('.services-page [data-block-template="list"]:nth-child(3) article').nth(index);
	await page.setViewportSize({ width: 1440, height: 900 });
	await page.goto("/es/methods");
	const first = card(0);
	const second = card(1);
	const firstToggle = first.locator("[data-service-toggle]");
	const secondToggle = second.locator("[data-service-toggle]");
	await expect(firstToggle).toHaveAttribute("aria-expanded", "false");
	await expect(first.locator("[data-service-details]")).toHaveAttribute("aria-hidden", "true");
	const togglePlacement = await first.evaluate((card) => {
		const toggle = card.querySelector<HTMLElement>("[data-service-toggle]");
		if (!toggle) return null;
		const cardBox = card.getBoundingClientRect();
		const toggleBox = toggle.getBoundingClientRect();
		return { topGap: toggleBox.top - cardBox.top, rightGap: cardBox.right - toggleBox.right };
	});
	expect(togglePlacement).not.toBeNull();
	expect(togglePlacement!.topGap).toBeLessThan(20);
	expect(togglePlacement!.rightGap).toBeLessThan(20);
	await firstToggle.click();
	await expect(firstToggle).toHaveAttribute("aria-expanded", "true");
	await expect(first.locator("[data-service-details]")).toHaveAttribute("aria-hidden", "false");
	await secondToggle.focus();
	await page.keyboard.press("Enter");
	await expect(secondToggle).toHaveAttribute("aria-expanded", "true");
	await expect(firstToggle).toHaveAttribute("aria-expanded", "false");
	const touchContext = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
	const touchPage = await touchContext.newPage();
	await touchPage.goto("/es/methods");
	const touchFirst = touchPage.locator('.services-page [data-block-template="list"]:nth-child(3) article').nth(0);
	const touchSecond = touchPage.locator('.services-page [data-block-template="list"]:nth-child(3) article').nth(1);
	const touchFirstToggle = touchFirst.locator("[data-service-toggle]");
	const touchSecondToggle = touchSecond.locator("[data-service-toggle]");
	await touchSecondToggle.tap();
	await expect(touchSecondToggle).toHaveAttribute("aria-expanded", "true");
	await touchFirstToggle.tap();
	await expect(touchFirstToggle).toHaveAttribute("aria-expanded", "true");
	await expect(touchSecondToggle).toHaveAttribute("aria-expanded", "false");
	await touchContext.close();
});

test("home hero overlays its title on full-width media at desktop and mobile", async ({
	page,
}) => {
	for (const viewport of [
		{ width: 1440, height: 900 },
		{ width: 390, height: 844 },
	]) {
		await page.setViewportSize(viewport);
		await page.goto("/es/");
		const hero = page.locator(".home-hero");
		const media = page.locator(".home-hero__media");
		const title = page.locator(".home-hero__title");
		await expect(hero).toBeVisible();
		const heroBox = await hero.boundingBox();
		const mediaBox = await media.boundingBox();
		const titleBox = await title.boundingBox();
		if (!heroBox || !mediaBox || !titleBox) {
			throw new Error("Home hero, media, and title need measurable bounds");
		}
		expect(heroBox.x).toBeLessThan(1);
		expect(heroBox.width).toBeGreaterThanOrEqual(viewport.width - 20);
		expect(Math.abs(mediaBox.x - heroBox.x)).toBeLessThan(1);
		expect(Math.abs(mediaBox.width - heroBox.width)).toBeLessThan(2);
		expect(titleBox.y).toBeGreaterThanOrEqual(mediaBox.y);
		expect(titleBox.y + titleBox.height).toBeLessThan(
			mediaBox.y + mediaBox.height,
		);
	}
});

test("Home hero typography and CTA white-strip placement follow feedback", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/es/");
  const metrics = await page.evaluate(() => {
    const hero = document.querySelector(".home-hero");
    const image = document.querySelector(".home-hero__media");
    const title = document.querySelector(".home-hero__title");
    const intro = document.querySelector(".home-hero__intro");
    const cta = document.querySelector(".home-hero__cta");
    if (!hero || !image || !title || !intro || !cta) return null;
    const box = (el: Element) => el.getBoundingClientRect();
    const style = getComputedStyle(cta);
    return {
      hero: box(hero), image: box(image), title: box(title), intro: box(intro), cta: box(cta), shellRight: document.querySelector("#main .editorial-shell")?.getBoundingClientRect().right,
      ctaDisplay: style.display,
      ctaMarginTop: parseFloat(style.marginTop),
      ctaArrowDisplay: getComputedStyle(cta.querySelector(".home-hero__cta-arrow") ?? cta, cta.querySelector(".home-hero__cta-arrow") ? undefined : "::after").display,
      ctaTextBorder: getComputedStyle(cta.querySelector("span")!).borderBottomWidth,
      ctaTextDecoration: getComputedStyle(cta.querySelector("span")!).textDecorationLine,
      titleSize: parseFloat(getComputedStyle(title).fontSize),
      introSize: parseFloat(getComputedStyle(intro).fontSize),
      introWeight: getComputedStyle(intro).fontWeight,
      background: style.backgroundColor,
      paddingTop: parseFloat(style.paddingTop),
      paddingBottom: parseFloat(style.paddingBottom),
      label: cta.textContent?.trim(),
    };
  });
  expect(metrics).not.toBeNull();
  if (!metrics) throw new Error("Hero geometry unavailable");
  expect(metrics.titleSize).toBeGreaterThanOrEqual(43);
  expect(metrics.introSize).toBeGreaterThanOrEqual(25);
  expect(Number(metrics.introWeight)).toBe(600);
  expect(metrics.background).toBe("rgba(0, 0, 0, 0)");
  expect(metrics.label).toContain("Conócenos");
  expect(metrics.cta.right).toBeCloseTo(metrics.shellRight ?? 0, 0);
  expect(metrics.ctaDisplay).toBe("flex");
  expect(metrics.ctaMarginTop).toBeGreaterThanOrEqual(16);
  expect(metrics.ctaArrowDisplay).not.toBe("none");
  expect(metrics.ctaTextBorder).toBe("1px");
  expect(metrics.ctaTextDecoration).toBe("none");
  expect(metrics.cta.top).toBeGreaterThanOrEqual(metrics.image.bottom);
  expect(metrics.cta.top - metrics.image.bottom).toBeGreaterThanOrEqual(12);
  expect(metrics.paddingTop).toBeGreaterThanOrEqual(8);
  expect(metrics.paddingTop).toBeLessThanOrEqual(14);
  expect(metrics.paddingBottom).toBeGreaterThanOrEqual(8);
  expect(metrics.paddingBottom).toBeLessThanOrEqual(14);
  expect(metrics.cta.bottom).toBeLessThanOrEqual(metrics.hero.bottom);
});
test("home header uses light text over the dark full-bleed hero", async ({
	page,
}) => {
	await page.goto("/es/");
	const header = page.locator("header[data-chrome-scrolling]");
	await expect(header).toHaveAttribute(
		"data-chrome-scrolling",
		"transparent-light",
	);
	await expect(header).toHaveAttribute("data-chrome-at-final", "opaque-light");
	await expect(header).toHaveClass(/text-white/);
});

test("Studio tagline is centered on white and star divider uses configured symbol", async ({ page }) => {
	for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
		await page.setViewportSize(viewport);
		await page.goto("/es/studio");
		const tagline = page.locator('.studio-page [data-block-template="statement"] .editorial-display');
		await expect(tagline).toHaveText("Comunica,\nCautiva,\nConecta.");
		await expect(tagline).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
		const box = await tagline.boundingBox();
		if (!box) throw new Error("Studio tagline needs measurable bounds");
		const style = await tagline.evaluate((element) => getComputedStyle(element));
		expect(style.color).toBe("rgb(17, 17, 17)");
		expect(style.textAlign).toBe("center");
		expect(style.whiteSpace).toBe("normal");
		const divider = page.locator('.studio-page [data-studio-role="proposition"]');
		const dividerGeometry = await divider.evaluate((element) => {
			const style = getComputedStyle(element, "::before");
			const bounds = element.getBoundingClientRect();
			return {
				width: Number.parseFloat(style.width),
				center: bounds.left + bounds.width / 2,
				backgroundImage: style.backgroundImage,
			};
		});
		expect(dividerGeometry.width).toBeGreaterThanOrEqual(viewport.width === 390 ? 50 : 160);
		expect(dividerGeometry.width).toBeLessThanOrEqual(viewport.width === 390 ? 52 : 176);
		const dividerBox = await divider.boundingBox();
		if (!dividerBox) throw new Error("Studio proposition needs measurable bounds");
		expect(Math.abs(dividerGeometry.center - (dividerBox.x + dividerBox.width / 2))).toBeLessThan(1);
		const symbol = dividerGeometry.backgroundImage;
		expect(symbol).toContain("brand/symbol-senshac-optimized/320.webp");
		const response = await page.request.get("https://media.senshac.com/images/brand/symbol-senshac-optimized/320.webp");
		expect(response.ok()).toBeTruthy();
	}
});

test("Studio founder heading uses prominent page-title typography", async ({
	page,
}) => {
	await page.setViewportSize({ width: 1440, height: 900 });
	await page.goto("/es/studio");
	const heading = page.getByRole("heading", {
		level: 1,
		name: "Ester, sin hache",
	});
	await expect(heading).toBeVisible();
	const fontSize = await heading.evaluate((element) =>
		Number.parseFloat(getComputedStyle(element).fontSize),
	);
	expect(fontSize).toBeGreaterThanOrEqual(40);
});

test("Studio founder caption sits immediately below the portrait on desktop and mobile", async ({ page }) => {
	const captionText = "Ester Cobles · Fundadora & Directora Creativa";
	for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
		await page.setViewportSize(viewport);
		await page.goto("/es/studio");
		const caption = page.getByText(captionText, { exact: true });
		const image = page.locator('.services-page [role="img"], main [role="img"], main img').first();
		await expect(caption).toBeVisible();
		const imageBox = await image.boundingBox();
		const captionBox = await caption.boundingBox();
		if (!imageBox || !captionBox) throw new Error("Portrait and caption need measurable bounds");
		expect(captionBox.y).toBeGreaterThanOrEqual(imageBox.y + imageBox.height);
		expect(captionBox.y - imageBox.y - imageBox.height).toBeLessThan(32);
	}
});

test("Studio structural roles preserve centered and right-column layouts across locales and viewports", async ({ page }) => {
	for (const locale of ["es", "ca", "en"]) {
		for (const width of [390, 820, 1440]) {
			await page.setViewportSize({ width, height: 900 });
			await page.goto(`/${locale}/studio`);
			const proposition = page.locator('.studio-page [data-studio-role="proposition"]');
			const heading = proposition.locator(".editorial-heading");
			const body = proposition.locator(".editorial-body");
			const [headingBox, bodyBox, shellBox] = await Promise.all([heading.boundingBox(), body.boundingBox(), proposition.locator(".editorial-shell").boundingBox()]);
			if (!headingBox || !bodyBox || !shellBox) throw new Error(`${locale} proposition bounds unavailable`);
			expect(Math.abs(headingBox.x + headingBox.width / 2 - (shellBox.x + shellBox.width / 2))).toBeLessThan(4);
			expect(Math.abs(bodyBox.x + bodyBox.width / 2 - (shellBox.x + shellBox.width / 2))).toBeLessThan(4);
			if (width >= 768) {
				const trajectory = page.locator('.studio-page [data-studio-role="trajectory"]');
				const imageBox = await trajectory.locator("img").first().boundingBox();
				const trajectoryHeading = await trajectory.locator(".editorial-heading").boundingBox();
				const awards = page.locator('.studio-page [data-block-template="list"]');
				const awardsHeading = await awards.locator(".editorial-heading").boundingBox();
				const awardsRows = await awards.locator(".editorial-shell > :is(.border-t, .border-t-0)").boundingBox();
				const cta = page.locator('.studio-page [data-studio-role="project-cta"]');
				const ctaHeading = await cta.locator(".editorial-heading").boundingBox();
				const ctaBody = await cta.locator(".editorial-body").boundingBox();
				if (!imageBox || !trajectoryHeading || !awardsHeading || !awardsRows || !ctaHeading || !ctaBody) throw new Error(`${locale} studio columns unavailable`);
				expect(imageBox.x + imageBox.width).toBeLessThanOrEqual(trajectoryHeading.x);
				for (const box of [awardsHeading, awardsRows, ctaHeading, ctaBody]) expect(Math.abs(box.x - trajectoryHeading.x)).toBeLessThanOrEqual(4);
			}
		}
	}
});
test("Studio proposition is centered and project CTA copy shares the right column", async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 900 });
	await page.goto("/es/studio");
	const why = page.locator('.studio-page [data-studio-role="proposition"]');
	const whyShell = why.locator(".editorial-shell");
	const whyHeading = why.locator(".editorial-heading");
	const whyBody = why.locator(".editorial-body");
	const cta = page.locator('.studio-page [data-studio-role="project-cta"]');
	const ctaHeading = cta.locator(".editorial-heading");
	const ctaBody = cta.locator(".editorial-body");
	const [shellBox, headingBox, bodyBox, ctaHeadingBox, ctaBodyBox] = await Promise.all([
		whyShell.boundingBox(), whyHeading.boundingBox(), whyBody.boundingBox(), ctaHeading.boundingBox(), ctaBody.boundingBox(),
	]);
	if (!shellBox || !headingBox || !bodyBox || !ctaHeadingBox || !ctaBodyBox) {
		throw new Error("Studio proposition and CTA need measurable bounds");
	}
	const whyCenter = shellBox.x + shellBox.width / 2;
	expect(Math.abs(headingBox.x + headingBox.width / 2 - whyCenter)).toBeLessThan(3);
	expect(Math.abs(bodyBox.x + bodyBox.width / 2 - whyCenter)).toBeLessThan(3);
	expect(Math.abs(ctaHeadingBox.x - ctaBodyBox.x)).toBeLessThan(3);
	expect(ctaHeadingBox.x).toBeGreaterThan(shellBox.x + shellBox.width * 0.4);
});

test("Studio divider star clears the proposition heading", async ({ page }) => {
	for (const viewport of [{ width: 390, height: 844 }, { width: 1440, height: 900 }, { width: 1920, height: 1080 }]) {
		await page.setViewportSize(viewport);
		await page.goto("/es/studio");
		const geometry = await page.locator('.studio-page [data-studio-role="proposition"]').evaluate((section) => {
			const star = section.querySelector("::before");
			const heading = section.querySelector(".editorial-heading");
			if (!heading) return null;
			const headingTop = heading.getBoundingClientRect().top;
			const style = getComputedStyle(section, "::before");
			const bottom = section.getBoundingClientRect().top + parseFloat(style.top) + parseFloat(style.width);
			return { bottom, headingTop };
		});
		expect(geometry).not.toBeNull();
		if (geometry) expect(geometry.headingTop - geometry.bottom).toBeGreaterThanOrEqual(64);
	}
});

test("Studio media sits beside its matching copy on desktop and stacks on mobile", async ({ page }) => {
	for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
		await page.setViewportSize(viewport);
		await page.goto("/es/studio");
		const mission = page.locator(".studio-mission-detail");
		const missionImage = mission.locator("img").first();
		const missionHeading = mission.getByRole("heading", { level: 2, name: "MISIÓN" });
		const trajectory = page.locator('.studio-page [data-block-template="text"]').filter({ hasText: "TRAYECTORIA" });
		const trajectoryImage = trajectory.locator("img").first();
		const trajectoryHeading = trajectory.getByRole("heading", { level: 2, name: "TRAYECTORIA" });
		await expect(missionImage).toBeVisible();
		await expect(trajectoryImage).toBeVisible();
		await expect(missionHeading).toBeVisible();
		await expect(trajectoryHeading).toBeVisible();
		for (const [section, image] of [[mission, missionImage], [trajectory, trajectoryImage]] as const) {
			const text = section.locator(".editorial-body").first();
			const textBox = await text.boundingBox();
			const imageBox = await image.boundingBox();
			if (!textBox || !imageBox) throw new Error("Studio copy and companion media need measurable bounds");
			if (viewport.width < 768) {
				expect(imageBox.y).toBeGreaterThanOrEqual(textBox.y + textBox.height - 2);
			} else {
				const heading = section === mission ? missionHeading : trajectoryHeading;
				const headingBox = await heading.boundingBox();
				if (!headingBox) throw new Error("Studio companion heading needs measurable bounds");
				expect(Math.abs(imageBox.y - headingBox.y)).toBeLessThan(20);
				expect(Math.abs((imageBox.x + imageBox.width / 2) - (textBox.x + textBox.width / 2))).toBeGreaterThan(50);
				expect(imageBox.width).toBeGreaterThan(300);
				if (section === trajectory) expect(imageBox.x).toBeLessThan(headingBox.x);
			}
		}
	}
});

test("questionnaire layout is responsive without changing form semantics", async ({
	page,
}) => {
	await page.setViewportSize({ width: 1280, height: 900 });
	await page.goto("/es/contact?situation=first-space&service=integral");
	await expect(page.locator("#contact-form")).toBeVisible();
	const content = page.locator(".contact-block__content");
	const contentBox = await content.boundingBox();
	if (!contentBox) {
		throw new Error("Contact content needs measurable bounds");
	}
	expect(contentBox.width).toBeGreaterThan(800);

	const contentColumns = await content.evaluate(
		(element) =>
			getComputedStyle(element).gridTemplateColumns.trim().split(/\s+/).length,
	);
	expect(contentColumns).toBe(1);

	const name = page.locator('#contact-form input[name="name"]');
	await expect(name).toHaveAttribute("required", "");
	await expect(name).toHaveJSProperty("type", "text");
	const field = page.locator("#contact-form .contact-form__field").first();
	await expect(field).toHaveCSS("display", "grid");
	const desktopColumns = await field.evaluate(
		(element) =>
			getComputedStyle(element).gridTemplateColumns.trim().split(/\s+/).length,
	);
	expect(desktopColumns).toBe(2);
	await expect(name).toHaveCSS("border-bottom-style", "solid");

	await name.focus();
	await page.keyboard.press("Tab");
	const company = page.locator('#contact-form input[name="company"]');
	await expect(company).toBeFocused();
	await expect(company).toHaveCSS("outline-width", "2px");

	await page.setViewportSize({ width: 390, height: 844 });
	await page.reload();
	const mobileColumns = await field.evaluate(
		(element) =>
			getComputedStyle(element).gridTemplateColumns.trim().split(/\s+/).length,
	);
	expect(mobileColumns).toBe(1);
});
