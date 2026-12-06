import { expect, test, type Page } from "@playwright/test";

const languages = ["es", "ca", "en"];
const navigationLabels = {
	es: ["Servicios", "Proyectos", "Conócenos", "Contacto"],
	ca: ["Serveis", "Projectes", "Coneix-nos", "Contacte"],
	en: ["Services", "Projects", "About", "Contact"],
};
const representativeRoutes = [
	{ path: "about", landmark: "main" },
	{ path: "services", landmark: "main" },
	{ path: "contact", landmark: "main" },
	// Legal MDX pages render their stable content landmark as an article, not main.
	{ path: "legal-notice", landmark: "article", requiresContent: true },
	{ path: "privacy-policy", landmark: "article", requiresContent: true },
];

async function expectPage(page: Page, path: string, landmark = "main", requiresContent = false) {
	const response = await page.goto(path, { waitUntil: "domcontentloaded" });
	expect(response, `${path} did not return a response`).not.toBeNull();
	expect(response?.status(), path).toBe(200);
	const content = page.locator(landmark);
	expect(await content.count(), `${path} has no ${landmark} content`).toBeGreaterThan(0);
	if (requiresContent) {
		await expect(content.first(), `${path} has no rendered content`).toContainText(/\S/);
	}
}

test.describe("Senshac browser smoke contract", () => {
	test("loads localized content and representative editorial pages", async ({ page }) => {
		for (const language of languages) {
			await expectPage(page, `/${language}/`);
			expect(await page.locator("html").getAttribute("lang")).toBe(language);
			await expect(page.locator("main#main")).toContainText(/\S/);
			const navLinks = page.locator("header nav > ul a");
			await expect(navLinks).toHaveCount(4);
			expect((await navLinks.allTextContents()).map((label) => label.trim())).toEqual(
				navigationLabels[language as keyof typeof navigationLabels],
			);
		}

		for (const route of representativeRoutes) {
			await expectPage(page, `/en/${route.path}`, route.landmark, route.requiresContent);
		}
	});

	test("renders Tina field markers for live editing and representative blocks", async ({ page }) => {
		await expectPage(page, "/es/");
		expect(await page.locator("[data-tina-field]").count()).toBeGreaterThan(0);
		expect(await page.locator("header").count()).toBeGreaterThan(0);
		expect(await page.locator("footer").count()).toBeGreaterThan(0);
	});


	test("site typography presets map approved font roles across layouts and viewports", async ({ page }) => {
		const presets = [
			{ name: "senshac", body: "Sinteca", display: "Jozsika" },
			{ name: "sinteca", body: "Sinteca", display: "Sinteca" },
			{ name: "editorial", body: "Jozsika", display: "Sinteca" },
		];
		for (const width of [1280, 390]) {
			await page.setViewportSize({ width, height: 844 });
			for (const route of ["/es/", "/en/works"]) {
				await expectPage(page, route);
				const html = page.locator("html");
				await expect(html).toHaveAttribute("data-typography-preset", "senshac");
				for (const preset of presets) {
					await html.evaluate((element, name) => element.setAttribute("data-typography-preset", name), preset.name);
					const roles = await html.evaluate((element) => {
						const styles = getComputedStyle(element);
						return { body: styles.getPropertyValue("--site-font-body"), display: styles.getPropertyValue("--site-font-display") };
					});
					expect(roles.body).toContain(preset.body);
					expect(roles.display).toContain(preset.display);
				}
			}
		}
	});

	test("editorial navigation and grids adapt to desktop and mobile", async ({ page }) => {
		const headerNav = page.locator("header nav > ul");
		const footerGrid = page.locator("footer .grid").first();
		const worksGrid = page.locator(".works-index__list");
		const expectVisibleNav = async () => {
			await expect(headerNav).toBeVisible();
			const links = headerNav.getByRole("link");
			await expect(links).toHaveCount(4);
			expect((await links.allTextContents()).map((label) => label.trim())).toEqual([
				"Servicios",
				"Proyectos",
				"Conócenos",
				"Contacto",
			]);
			await expect(page.locator('button[aria-controls="mobile-menu"]')).toHaveCount(0);
			await expect(page.locator("#mobile-menu")).toHaveCount(0);
		};

		await page.setViewportSize({ width: 1280, height: 800 });
		await page.goto("/es/works/");
		await expectVisibleNav();
		await expect
			.poll(() =>
				footerGrid.evaluate((element) =>
					getComputedStyle(element).gridTemplateColumns.split(" ").length,
				),
			)
			.toBe(12);
		await expect
			.poll(() =>
				worksGrid.evaluate((element) =>
					getComputedStyle(element).gridTemplateColumns.split(" ").length,
				),
			)
			.toBe(12);

		await page.setViewportSize({ width: 390, height: 844 });
		await expectVisibleNav();
		await expect
			.poll(() =>
				footerGrid.evaluate((element) =>
					getComputedStyle(element).gridTemplateColumns.split(" ").length,
				),
			)
			.toBe(2);
		await expect
			.poll(() =>
				worksGrid.evaluate((element) =>
					getComputedStyle(element).gridTemplateColumns.split(" ").length,
				),
			)
			.toBe(1);
		const languageSelector = page.locator("header nav button");
		await expect(languageSelector).toBeVisible();
		await languageSelector.click();
		await expect(page.locator('header a[href="/ca/works/"]')).toBeVisible();
	});
	test("keeps the Tina admin entry point available", async ({ page }) => {
		const redirect = await page.request.get("/admin", { maxRedirects: 0 });
		expect(redirect.status()).toBe(302);
		expect(new URL(redirect.headers().location ?? "", "http://127.0.0.1").pathname).toBe(
			"/admin/index.html",
		);

		const admin = await page.goto("/admin/index.html", { waitUntil: "domcontentloaded" });
		expect(admin?.status()).toBe(200);
		expect(await page.locator("body").innerText()).not.toContain("404");
	});

	test("exposes the authenticated Tina island boundary", async ({ page }) => {
		const island = await page.request.get("/tina-island/header");
		expect(island.status()).toBe(405);

		const preview = await page.request.post("/tina-island/header", {
			headers: { "content-type": "application/json" },
		});
		expect(preview.status()).toBe(404);
	});
	test("Home phase cards scroll on desktop and remain touch-scrollable on mobile", async ({ page }) => {
		await page.setViewportSize({ width: 1280, height: 800 });
		await expectPage(page, "/es/");
		const phase = page.locator("[data-phase-scroll]");
		if ((await phase.count()) === 0) {
			test.skip(true, "paired content revision is not present in web CI");
		} else {
		const track = phase.locator("[data-phase-track]");
		const controls = phase.locator(".editorial-phase-scroll__controls");
		await expect(controls.locator("button")).toHaveCount(2);
		const previous = controls.getByRole("button").first();
		await expect(previous).toHaveAttribute("aria-label", /.+/);
		await expect(previous).toBeDisabled();
		await expect(phase.locator("[data-phase-card]")).toHaveCount(5);
		await expect(track).toHaveAttribute("tabindex", "0");
		const desktopOverflow = await track.evaluate(
			(element) => element.scrollWidth - element.clientWidth,
		);
		expect(desktopOverflow).toBeGreaterThan(0);
		const phaseGeometry = await phase.evaluate((carousel) => {
			const section = carousel.closest(".editorial-phase-scroll");
			if (!section) return null;
			const layout = section.querySelector(".editorial-phase-scroll__layout");
			const image = section.querySelector(".editorial-phase-scroll__image > div");
			const rail = section.querySelector("[data-phase-track]");
			const controls = section.querySelector(".editorial-phase-scroll__controls");
			if (!layout || !image || !rail || !controls) return null;
			const layoutBounds = layout.getBoundingClientRect();
			const carouselStyle = getComputedStyle(carousel);
			const imageBounds = image.getBoundingClientRect();
			const railBounds = rail.getBoundingClientRect();
			const controlsBounds = controls.getBoundingClientRect();
			return {
				imageTop: imageBounds.top,
				imageBottom: imageBounds.bottom,
				rightTop: carousel.getBoundingClientRect().top + parseFloat(carouselStyle.borderTopWidth),
				rightBottom: carousel.getBoundingClientRect().bottom - parseFloat(carouselStyle.borderBottomWidth),
				topRule: carousel.getBoundingClientRect().top,
				bottomRule: carousel.getBoundingClientRect().bottom,
				topRuleColor: carouselStyle.borderTopColor,
				bottomRuleColor: carouselStyle.borderBottomColor,
			};
		});
		expect(phaseGeometry).toBeTruthy();
		expect(Math.abs(phaseGeometry!.imageTop - phaseGeometry!.rightTop)).toBeLessThanOrEqual(1);
		expect(Math.abs(phaseGeometry!.imageBottom - phaseGeometry!.rightBottom)).toBeLessThanOrEqual(1);
		expect(Math.abs(phaseGeometry!.imageTop - phaseGeometry!.topRule)).toBeLessThanOrEqual(1);
		expect(Math.abs(phaseGeometry!.imageBottom - phaseGeometry!.bottomRule)).toBeLessThanOrEqual(1);
		const heightDelta = Math.abs(
			phaseGeometry!.rightBottom -
				phaseGeometry!.rightTop -
				(phaseGeometry!.imageBottom - phaseGeometry!.imageTop),
		);
		expect(heightDelta).toBeLessThanOrEqual(3);
		expect(phaseGeometry!.topRuleColor).toBe("rgb(17, 17, 17)");
		expect(phaseGeometry!.bottomRuleColor).toBe("rgb(17, 17, 17)");

		const next = phase.getByRole("button", { name: "Siguiente diapositiva" });
		await expect(next).toBeEnabled();
		await next.click();
		await expect
			.poll(() => track.evaluate((element) => element.scrollLeft))
			.toBeGreaterThan(0);
		const thirdCard = phase.locator("[data-phase-card]").nth(2);
		await expect
			.poll(() => thirdCard.evaluate((card) => {
				const rail = card.closest("[data-phase-track]");
				if (!rail) return false;
				const cardBounds = card.getBoundingClientRect();
				const railBounds = rail.getBoundingClientRect();
				return cardBounds.left >= railBounds.left - 1 && cardBounds.right <= railBounds.right + 1;
			}))
			.toBe(true);
		await expect(previous).toBeEnabled();
		await previous.click();
		await expect
			.poll(() => track.evaluate((element) => element.scrollLeft))
			.toBe(0);
		const fifthCard = phase.locator("[data-phase-card]").nth(4);
		const fifthCardVisible = () =>
			fifthCard.evaluate((card) => {
				const rail = card.closest("[data-phase-track]");
				if (!rail) return false;
				const cardBounds = card.getBoundingClientRect();
				const railBounds = rail.getBoundingClientRect();
				return cardBounds.left >= railBounds.left - 1 && cardBounds.right <= railBounds.right + 1;
			});
		const atMaxScroll = () =>
			track.evaluate((element) => element.scrollLeft + element.clientWidth >= element.scrollWidth - 2);
		for (let attempt = 0; attempt < 5; attempt += 1) {
			if ((await fifthCardVisible()) || (await atMaxScroll()) || (await next.isDisabled())) break;
			const scrollBeforeNext = await track.evaluate((element) => element.scrollLeft);
			await next.click();
			await expect
				.poll(() =>
					track.evaluate(
						(element, prevScroll) =>
							element.scrollLeft > prevScroll ||
							element.scrollLeft + element.clientWidth >= element.scrollWidth - 2,
						scrollBeforeNext,
					),
				)
				.toBe(true);
		}
		await expect.poll(fifthCardVisible).toBe(true);
		await expect(next).toBeDisabled();

		await page.setViewportSize({ width: 390, height: 844 });
		await page.reload();
		const mobileOverflow = await track.evaluate(
			(element) => element.scrollWidth - element.clientWidth,
		);
		expect(mobileOverflow).toBeGreaterThan(0);
		await expect(controls.locator("button")).toHaveCount(2);
		await expect
			.poll(async () => {
				const mobileTrackBox = await track.boundingBox();
				const mobileControlsBox = await controls.boundingBox();
				if (!mobileTrackBox || !mobileControlsBox) return false;
				return mobileControlsBox.y >= mobileTrackBox.y + mobileTrackBox.height - 2;
			})
			.toBe(true);
		}
	});

});
