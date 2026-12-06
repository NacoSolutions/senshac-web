import { expect, test } from "@playwright/test";

test("home inquiry links retain CMS-managed destinations", async ({ page }) => {
	await page.goto("/es/");
	const links = page.locator('.home-page [data-block-template="list"] a[href*="/contact?"]');
	await expect(links).toHaveCount(4);
	await expect(links.nth(0)).toHaveAttribute("href", /situation=first-space/);
	await expect(links.nth(1)).toHaveAttribute("href", /situation=existing-space/);
	await expect(links.nth(2)).toHaveAttribute("href", /situation=growth/);
	await expect(links.nth(3)).toHaveAttribute("href", /service=other-challenge/);
});

test("home inquiry paths distinguish primary choices from the fallback", async ({ page }) => {
	await page.goto("/es/");
	const links = page.locator('.home-page [data-block-template="list"] a[href*="/contact?"]');
	await expect(links).toHaveCount(4);
	for (let index = 0; index < 3; index++) {
		await expect(links.nth(index).locator("span")).toHaveAttribute("aria-hidden", "true");
		await expect(links.nth(index)).toHaveCSS("text-decoration-line", "none");
	}
	await expect(links.nth(3)).toHaveCSS("text-decoration-line", "none");
	const fallbackLink = links.nth(3);
	await fallbackLink.scrollIntoViewIfNeeded();
	const inquirySection = fallbackLink.locator("xpath=ancestor::section");
	await expect(inquirySection).toHaveClass(/is-revealed/);
	await expect(inquirySection).toHaveCSS("transform", "none");
	await fallbackLink.hover();
	await expect(fallbackLink).toHaveCSS("text-decoration-line", "none");
	await expect(fallbackLink).toHaveCSS("opacity", "0.78");
	const fallbackRules = await links.nth(3).evaluate((link) => {
		const article = link.closest("article")!;
		const style = getComputedStyle(article);
		const previous = article.previousElementSibling;
		return {
			previousBottom: previous ? getComputedStyle(previous).borderBottomWidth : "missing",
			top: style.borderTopWidth,
			bottom: style.borderBottomWidth,
		};
	});
	expect(fallbackRules).toEqual({ previousBottom: "1px", top: "0px", bottom: "0px" });
});

test("home hero CTA keeps its CMS destination and northeast arrow", async ({ page }) => {
	await page.goto("/es/");
	const cta = page.locator(".home-hero__cta");
	await expect(cta).toBeVisible();
	await expect(cta).toHaveAttribute("href", /\/es\//);
	await expect(cta.locator(".home-hero__cta-arrow")).toBeVisible();
});

test("homepage hero title exposes Tina metadata", async ({ page }) => {
	await page.goto("/es/");
	await expect(page.locator(".home-hero__title")).toHaveAttribute(
		"data-tina-field",
		/---home\.blocks\.\d+\.title$/,
	);
});

test("legacy and incompatible inquiry URLs fail visibly instead of falling back", async ({
	page,
}) => {
	await page.goto("/es/contact?path=first-space&package=integral");
	await expect(page.getByRole("alert")).toContainText(
		"Selecciona una situación y un servicio compatibles.",
	);
	await page.goto(
		"/es/contact?situation=growth&service=strategic-consultation",
	);
	await expect(page.getByRole("alert")).toContainText(
		"Selecciona una situación y un servicio compatibles.",
	);
	await expect(page.locator("#contact-form")).toHaveCount(0);
	await page.goto(
		"/es/contact?situation=existing-space&service=integral&service=decorative-restyling",
	);
	await expect(page.getByRole("alert")).toContainText(
		"Selecciona una situación y un servicio compatibles.",
	);
});

test("the two inquiry selectors prefill, filter services, and adapt the questionnaire", async ({
	page,
}) => {
	await page.goto(
		"/es/contact?situation=existing-space&service=decorative-restyling",
	);
	const situation = page.getByLabel("¿Cuál es la situación de tu negocio?");
	const service = page.getByLabel("¿Qué alcance de servicio necesitas?");
	await expect(page.locator("#inquiry-selection select")).toHaveCount(2);
	await expect(situation).toHaveValue("existing-space");
	await expect(service).toHaveValue("decorative-restyling");
	await expect(page.locator("#contact-form")).toBeVisible();
	await expect(
		page.getByLabel(/¿Quieres darnos algún detalle más sobre tu caso/),
	).toBeEnabled();
	await expect(page.getByLabel("Alcance que buscas")).toHaveCount(0);
	await expect(page.locator('#contact-form input[type="file"]')).toHaveAttribute(
		"accept",
		/\.pdf/,
	);

	await service.selectOption("strategic-consultation");
	await expect(page.locator("#contact-form")).toBeVisible();
	await expect(page.locator('#contact-form input[name="desiredService"]')).toHaveValue(
		"strategic-consultation",
	);
	await situation.selectOption("growth");
	await expect(service).toHaveValue("");
	await expect(page.locator("#selection-change-feedback")).toBeVisible();
	await expect(page.locator("#contact-form")).toBeHidden();
	await expect(page.locator(".contact-block")).toHaveAttribute(
		"data-form-expanded",
		"false",
	);
	await expect(
		service.locator('option[value="strategic-consultation"]'),
	).toHaveJSProperty("disabled", true);

	await service.selectOption("decorative-restyling");
	await expect(page.locator("#contact-form")).toBeVisible();
	await expect(page.locator(".contact-block")).toHaveAttribute(
		"data-form-expanded",
		"true",
	);
	await expect(page.getByLabel("¿Vas a abrir un nuevo espacio?")).toBeEnabled();
	await expect(page.locator("#contact-form")).toContainText("Quiero escalar mi negocio");

	await service.selectOption("other-challenge");
	await expect(
		page.getByLabel("¿En qué consiste tu proyecto o reto?"),
	).toBeEnabled();
	await expect(page.locator("#contact-form")).toContainText(
		"¿Tienes un reto diferente?",
	);

	await situation.selectOption("first-space");
	await expect(page.locator("#contact-form")).toBeHidden();
	await service.selectOption("integral");
	await expect(page.locator("#contact-form")).toBeVisible();
	await expect(
		page.getByLabel("¿Ya has elegido un local o estás buscando?"),
	).toBeEnabled();
	await expect(page.locator("#contact-form")).toContainText(
		"Quiero abrir mi primer espacio",
	);
});

test("preselected service stays editable and incompatible situations clear it", async ({
	page,
}) => {
	await page.goto("/es/contact?service=strategic-consultation&locked=service");
	const situation = page.getByLabel("¿Cuál es la situación de tu negocio?");
	const service = page.getByLabel("¿Qué alcance de servicio necesitas?");
	await expect(service).toHaveValue("strategic-consultation");
	await expect(service).toBeEnabled();
	await situation.selectOption("growth");
	await expect(service).toHaveValue("");
	await expect(page.locator("#selection-change-feedback")).toBeVisible();
	await expect(
		service.locator('option[value="strategic-consultation"]'),
	).toHaveJSProperty("disabled", true);
	await service.selectOption("other-challenge");
	await expect(page.locator("#contact-form")).toBeVisible();
	await expect(page.locator(".contact-block")).toHaveAttribute(
		"data-form-expanded",
		"true",
	);
	await expect(service).toBeEnabled();
	await expect(page.locator('#contact-form input[name="businessSituation"]')).toHaveValue("growth");
	await expect(page.locator('#contact-form input[name="desiredService"]')).toHaveValue("other-challenge");
});

test("direct contact page shows short form by default and switches to guided mode", async ({
	page,
}) => {
	await page.goto("/es/contact");
	await expect(page.locator(".contact-block")).toHaveAttribute(
		"data-contact-mode",
		"direct",
	);
	await expect(page.locator("#direct-contact-form")).toBeVisible();
	await expect(page.getByLabel("Nombre completo:")).toBeVisible();
	await expect(page.getByLabel("Empresa:")).toBeVisible();
	await expect(page.getByLabel("Mail:")).toBeVisible();
	await expect(page.getByLabel("Telf.:")).toBeVisible();
	await expect(page.getByLabel("Tu mensaje:")).toBeVisible();
	await expect(page.locator("#inquiry-selection")).toHaveCount(0);

	await page.locator('[data-contact-mode-switch="guided"]').click();
	await expect(page).toHaveURL(/\/es\/contact\?mode=guided/);
	await expect(page.locator(".contact-block")).toHaveAttribute(
		"data-contact-mode",
		"guided",
	);
	await expect(page.locator("#inquiry-selection")).toBeVisible();

	await page.locator('[data-contact-mode-switch="direct"]').click();
	await expect(page).toHaveURL(/\/es\/contact$/);
	await expect(page.locator("#direct-contact-form")).toBeVisible();
});

test("guided prompt and mode-switch links align consistently on mobile and desktop", async ({ page }) => {
	for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
		await page.setViewportSize(viewport);
		await page.goto("/es/contact");
		const directCard = page.locator(".contact-block__card");
		const directLink = directCard.locator('[data-contact-mode-switch="guided"]');
		await expect(directLink).toHaveCSS("text-decoration-line", "none");
		await expect(directLink).toHaveCSS("min-height", "44px");
		const directCardBox = await directCard.boundingBox();
		const directLinkBox = await directLink.boundingBox();
		if (!directCardBox || !directLinkBox) throw new Error("Direct contact card and mode link need measurable bounds");
		const directBottomGap = directCardBox.y + directCardBox.height - directLinkBox.y - directLinkBox.height;
		const directHeadingStyle = await page.locator(".contact-block__form > div:first-child > p").first().evaluate((element) => {
			const style = getComputedStyle(element);
			return { fontSize: style.fontSize, fontWeight: style.fontWeight, lineHeight: style.lineHeight };
		});

		await directLink.click();
		await expect(page).toHaveURL(/\/es\/contact\?mode=guided/);
		const guidedPrompt = page.getByRole("heading", { level: 2, name: "Queremos entenderte. ¿En qué punto está tu negocio?" });
		const guidedCard = page.locator(".contact-block__card");
		const guidedLink = guidedCard.locator('[data-contact-mode-switch="direct"]');
		await expect(guidedPrompt).toBeVisible();
		await expect(guidedCard.getByRole("heading", { name: "Queremos entenderte. ¿En qué punto está tu negocio?" })).toHaveCount(0);
		await expect(guidedLink).toHaveCSS("text-decoration-line", "none");
		await expect(guidedLink).toHaveCSS("min-height", "44px");
		const [promptBox, guidedCardBox, guidedLinkBox] = await Promise.all([
			guidedPrompt.boundingBox(), guidedCard.boundingBox(), guidedLink.boundingBox(),
		]);
		if (!promptBox || !guidedCardBox || !guidedLinkBox) throw new Error("Guided heading, card, and mode link need measurable bounds");
		expect(promptBox.y + promptBox.height).toBeLessThan(guidedCardBox.y);
		const guidedBottomGap = guidedCardBox.y + guidedCardBox.height - guidedLinkBox.y - guidedLinkBox.height;
		expect(Math.abs(guidedBottomGap - directBottomGap)).toBeLessThan(3);
		await expect(guidedPrompt).toHaveCSS("font-size", directHeadingStyle.fontSize);
		await expect(guidedPrompt).toHaveCSS("font-weight", directHeadingStyle.fontWeight);
		await expect(guidedPrompt).toHaveCSS("line-height", directHeadingStyle.lineHeight);
		await guidedLink.focus();
		await expect(guidedLink).toHaveCSS("outline-style", "solid");
	}
});

test("editorial legal links have no underline and retain a visible keyboard focus", async ({ page }) => {
	await page.goto("/es/legal-notice");
	const link = page.locator(".legal-page article a").first();
	await expect(link).toBeVisible();
	await expect(link).toHaveCSS("text-decoration-line", "none");
	await link.focus();
	await expect(link).toHaveCSS("outline-style", "solid");
	await expect(link).toHaveCSS("outline-width", "2px");
});

test("contact mode, utility, and editorial links stay unadorned with visible focus", async ({ page }) => {
	for (const [url, switchName] of [
		["/es/contact", "guided"],
		["/es/contact?mode=guided", "direct"],
	] as const) {
		await page.goto(url);
		const modeLink = page.locator(`[data-contact-mode-switch="${switchName}"]`);
		await expect(modeLink).toBeVisible();
		await expect(modeLink).toHaveCSS("text-decoration-line", "none");
		await modeLink.hover();
		await expect(modeLink).toHaveCSS("text-decoration-line", "none");
		await modeLink.focus();
		await expect(modeLink).toHaveCSS("outline-style", "solid");
		const focusOutlineWidth = await modeLink.evaluate((link) => Number.parseFloat(getComputedStyle(link).outlineWidth));
		expect(focusOutlineWidth).toBeGreaterThanOrEqual(1);
	}

	await page.evaluate(() => {
		const link = document.createElement("a");
		link.id = "underline-utility-regression-probe";
		link.className = "underline";
		link.href = "#main";
		link.textContent = "Utility regression probe";
		document.body.append(link);
	});
	await expect(page.locator("#underline-utility-regression-probe")).toHaveCSS("text-decoration-line", "none");

	await page.goto("/es/");
	const editorialLink = page.locator('.home-page [data-block-template="list"] a[href*="/contact?"]').last();
	await expect(editorialLink).toBeVisible();
	await expect(editorialLink).toHaveCSS("text-decoration-line", "none");
	await editorialLink.focus();
	await expect(editorialLink).toHaveCSS("outline-style", "solid");

	await page.goto("/es/legal-notice");
	const legalLink = page.locator(".legal-page article a").first();
	await expect(legalLink).toBeVisible();
	await expect(legalLink).toHaveCSS("text-decoration-line", "none");
	await legalLink.focus();
	await expect(legalLink).toHaveCSS("outline-style", "solid");
});

test("homepage accordion toggles with keyboard activation", async ({
	page,
}) => {
	await page.goto("/es/");
	const summary = page.locator("details > summary").first();
	const details = summary.locator("..");
	const content = details.locator("[data-accordion-content]");
	await expect(summary).toBeVisible();
	await expect(content).toBeHidden();
	await expect(content).toHaveJSProperty("offsetHeight", 0);
	await summary.focus();
	await summary.press("Enter");
	await expect(details).toHaveAttribute("open", "");
	await expect(content).toBeVisible();
	await expect.poll(() => content.evaluate((element) => element.getBoundingClientRect().height)).toBeGreaterThan(0);
	await summary.press("Space");
	await expect(details).not.toHaveAttribute("open", "");
	await expect(content).toBeHidden();
	await expect(content).toHaveJSProperty("offsetHeight", 0);
});

test("home and methods accordions toggle with compact summaries under both motion preferences", async ({ browser, baseURL }) => {
	for (const reducedMotion of ["no-preference", "reduce"] as const) {
		const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion });
		const page = await context.newPage();
		for (const path of ["/es/", "/es/methods"]) {
			await page.goto(`${baseURL}${path}`);
			const details = page.locator("[data-editorial-accordion] details").first();
			const summary = details.locator("summary");
			const title = summary.locator(".editorial-heading--compact");
			const content = details.locator("[data-accordion-content]");
			const metrics = await summary.evaluate((element) => ({
				height: element.getBoundingClientRect().height,
				marginBottom: getComputedStyle(element.querySelector(".editorial-heading--compact")!).marginBottom,
			}));
			expect(metrics.marginBottom).toBe("0px");
			expect(metrics.height).toBeLessThanOrEqual(180);
			await summary.click();
			await expect(details).toHaveAttribute("open", "");
			await expect(content).toHaveJSProperty("hidden", false);
			await expect.poll(() => content.evaluate((element) => element.getBoundingClientRect().height)).toBeGreaterThan(0);
			await summary.click();
			await expect(details).not.toHaveAttribute("open", "");
			await expect(content).toHaveJSProperty("hidden", true);
			await expect.poll(() => content.evaluate((element) => element.getBoundingClientRect().height)).toBe(0);
			await title.waitFor();
		}
		await context.close();
	}
});

test("client navigation rebinds FAQ and service card interactions", async ({ page }) => {
	await page.goto("/es/");
	await page.locator('header a[href="/es/methods"]').click();
	await expect(page).toHaveURL(/\/es\/methods$/);

	const faq = page.locator('.services-page [data-block-template="accordion"] details').first();
	const summary = faq.locator("summary");
	const faqContent = faq.locator("[data-accordion-content]");
	await summary.click();
	await expect(faqContent).toHaveJSProperty("hidden", false);
	await expect.poll(() => faqContent.evaluate((element) => element.getBoundingClientRect().height)).toBeGreaterThan(0);
	await summary.click();
	await expect(faqContent).toHaveJSProperty("hidden", true);

	const serviceToggle = page.locator('[data-service-toggle]').first();
	const serviceCard = serviceToggle.locator("xpath=ancestor::article");
	const serviceDetails = serviceCard.locator("[data-service-details]");
	await serviceToggle.click();
	await expect(serviceToggle).toHaveAttribute("aria-expanded", "true");
	await expect.poll(() => serviceDetails.evaluate((element) => element.getBoundingClientRect().height)).toBeGreaterThan(0);
	await serviceToggle.click();
	await expect(serviceToggle).toHaveAttribute("aria-expanded", "false");
	await expect.poll(() => serviceDetails.evaluate((element) => element.getBoundingClientRect().height)).toBe(0);
});

test("Spanish desktop editorial rails retain their layout and typography", async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 900 });

	await page.goto("/es/methods");
	const steps = page.locator('.services-page [data-block-template="accordion"]:nth-child(5) [data-editorial-accordion]');
	await expect.poll(() => steps.evaluate((element) => element.getBoundingClientRect().width)).toBeGreaterThan(500);
	const processItem = page.locator('.services-page [data-block-template="accordion"]:nth-child(5) details').first();
	await expect(processItem.locator('.editorial-accordion__summary-copy')).toBeVisible();
	await expect(processItem.locator('[data-accordion-content]')).toBeHidden();
	await processItem.locator('summary').click();
	await expect(processItem.locator('[data-accordion-content]')).toBeVisible();
	await expect.poll(() => page.locator('.services-page [data-block-template="accordion"] summary > span:first-child').evaluateAll((spans) => spans.filter((span) => span.textContent?.trim() === ".").length)).toBe(0);

	await page.goto("/es/studio");
	const awards = page.locator('.studio-page [data-block-template="list"] .editorial-shell > :is(.border-t, .border-t-0)');
	await expect.poll(() => awards.evaluate((element) => element.getBoundingClientRect().width)).toBeGreaterThan(500);

	await page.goto("/es/");
	const situationList = page.locator('.home-page [data-block-template="list"]:nth-child(9) .editorial-shell > :is(.border-t, .border-t-0)');
	await expect.poll(() => situationList.evaluate((element) => element.getBoundingClientRect().left)).toBeGreaterThan(550);
	await expect.poll(() => situationList.evaluate((element) => element.getBoundingClientRect().width)).toBeGreaterThan(600);
	const situationItems = situationList.locator("article");
	await expect.poll(() => situationItems.first().evaluate((element) => element.getBoundingClientRect().width)).toBeGreaterThan(500);
	const [firstFontSize, fourthFontSize] = await Promise.all([
		situationItems.nth(0).locator("h2, h3").evaluate((element) => parseFloat(getComputedStyle(element).fontSize)),
		situationItems.nth(3).locator("h2, h3").evaluate((element) => parseFloat(getComputedStyle(element).fontSize)),
	]);
	expect(fourthFontSize).toBeLessThan(firstFontSize);
	await expect.poll(() => page.locator('.home-page > [data-block-template="accordion"] .editorial-lede h2').evaluate((element) => getComputedStyle(element).fontFamily)).toMatch(/^Sinteca/);
});
