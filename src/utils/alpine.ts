import type { Alpine as AlpineType } from "alpinejs";

export function registerAlpineComponents(Alpine: AlpineType) {
	Alpine.data("carousel", () => ({
		current: 0,
		total: 0,
		isAnimating: false,
		queuedNavigation: null as number | null,

		startX: 0,
		currentX: 0,
		touching: false,

		init() {
			this.total = this.$root.querySelectorAll(".carousel-slide").length;
			if (this.total <= 1) return;

			const slides = Array.from(
				this.$root.querySelectorAll(".carousel-slide"),
			) as HTMLElement[];
			slides.forEach((slide, i) => {
				slide.style.position = "absolute";
				slide.style.top = "0";
				slide.style.left = "0";
				slide.style.width = "100%";
				slide.style.height = "100%";
				slide.classList.remove("hidden");

				if (i === 0) {
					slide.style.transform = "translateX(0)";
					slide.style.zIndex = "10";
				} else {
					slide.style.transform = "translateX(100%)";
					slide.style.zIndex = "1";
				}
			});

			this.$root.addEventListener("touchstart", this.onTouchStart.bind(this), {
				passive: true,
			});
			this.$root.addEventListener("touchmove", this.onTouchMove.bind(this), {
				passive: true,
			});
			this.$root.addEventListener("touchend", this.onTouchEnd.bind(this), {
				passive: true,
			});
		},

		onTouchStart(e: TouchEvent) {
			if ((e.target as HTMLElement).closest("button, a, input, textarea, select")) {
				this.touching = false;
				return;
			}
			this.touching = true;
			this.startX = e.touches[0].clientX;
			this.currentX = this.startX;
		},

		onTouchMove(e: TouchEvent) {
			this.currentX = e.touches[0].clientX;
		},

		onTouchEnd() {
			if (!this.touching) return;
			this.touching = false;
			const diff = this.startX - this.currentX;
			if (Math.abs(diff) > 50) {
				if (diff > 0) {
					this.next();
				} else {
					this.prev();
				}
			}
		},

		next() {
			if (this.current < this.total - 1) this.goTo(this.current + 1, "right");
		},

		prev() {
			if (this.current > 0) this.goTo(this.current - 1, "left");
		},

		goToTarget(index: number) {
			if (index > this.current) this.goTo(index, "right");
			else if (index < this.current) this.goTo(index, "left");
		},

		goTo(nextIndex: number, direction: "right" | "left") {
			if (this.isAnimating) {
				this.queuedNavigation = nextIndex;
				return;
			}
			if (nextIndex === this.current) return;
			this.isAnimating = true;

			const slides = Array.from(
				this.$root.querySelectorAll(".carousel-slide"),
			) as HTMLElement[];
			const currentSlide = slides[this.current];
			const nextSlide = slides[nextIndex];

			nextSlide.style.transition = "none";
			nextSlide.style.transform = `translateX(${direction === "right" ? "100%" : "-100%"})`;
			nextSlide.style.zIndex = "20";
			currentSlide.style.zIndex = "10";

			nextSlide.offsetHeight; // force reflow

			const prefersReducedMotion = window.matchMedia(
				"(prefers-reduced-motion: reduce)",
			).matches;
			const duration = prefersReducedMotion ? "0s" : "0.65s";

			const easing = getComputedStyle(document.documentElement).getPropertyValue("--site-ease").trim() || "cubic-bezier(0.45, 0, 0.55, 1)";
			nextSlide.style.transition = `transform ${duration} ${easing}`;
			currentSlide.style.transition = `transform ${duration} ${easing}`;

			nextSlide.style.transform = "translateX(0)";
			currentSlide.style.transform = `translateX(${direction === "right" ? "-100%" : "100%"})`;

			this.current = nextIndex;

			setTimeout(
				() => {
					currentSlide.style.zIndex = "1";
					nextSlide.style.zIndex = "10";
					this.isAnimating = false;
					const queuedNavigation = this.queuedNavigation;
					this.queuedNavigation = null;
					if (queuedNavigation !== null && queuedNavigation !== this.current) {
						this.goToTarget(queuedNavigation);
					}
				},
				prefersReducedMotion ? 0 : 500,
			);
		},
	}));

	Alpine.directive("reveal", (el, _options, { cleanup }) => {
		const prefersReducedMotion = window.matchMedia(
			"(prefers-reduced-motion: reduce)",
		).matches;
		if (prefersReducedMotion) return;

		el.classList.add("reveal-up");
		const observer = new IntersectionObserver(
			(entries) => {
				entries.forEach((entry) => {
					if (entry.isIntersecting) {
						el.classList.add("is-visible");
						observer.unobserve(el);
					}
				});
			},
			{ threshold: 0.1, rootMargin: "0px" },
		);

		observer.observe(el);
		cleanup(() => observer.disconnect());
	});
}
