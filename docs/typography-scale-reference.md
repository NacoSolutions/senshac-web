# Typography scale reference

The active scale in `src/styles/typography.css` is **Option 1.B: Strict × 0.72 InDesign Scale**. At a 1440px viewport, the fluid values map the supplied 2000pt InDesign artboard through its 0.72 scale factor. The scale clamps from 390px mobile through 1920px desktop.

## Option 1.B (active)

```css
:root {
  --type-nav: clamp(0.95rem, 1.4vw, 1.25rem);
  --type-body: clamp(1.125rem, 1.8vw, 1.625rem);
  --type-body-compact: clamp(1rem, 1.5vw, 1.375rem);
  --type-hero-intro: clamp(1.125rem, 1.8vw, 1.625rem);
  --type-hero-title: clamp(2.25rem, 3vw, 3.375rem);
  --type-h1: clamp(2.25rem, 3.6vw, 3.5rem);
  --type-h2: clamp(1.85rem, 3vw, 2.875rem);
  --type-h3: clamp(1.5rem, 2.4vw, 2.25rem);
  --type-accordion-title: clamp(1.2rem, 1.8vw, 1.625rem);
  --type-service-card-title: clamp(1.2rem, 1.75vw, 1.625rem);
  --type-faq: clamp(1.05rem, 1.35vw, 1.25rem);
}
```

## Option 1.A (saved reference)

Option 1.A keeps the same semantic token names and heading hierarchy while using a balanced 18–20px body baseline at the 1440px reference viewport.

```css
:root {
  --type-nav: clamp(0.9rem, 1.25vw, 1.125rem);
  --type-body: clamp(1.125rem, 1.3vw, 1.25rem);
  --type-body-compact: clamp(1rem, 1.15vw, 1.125rem);
  --type-hero-intro: clamp(1.125rem, 1.3vw, 1.25rem);
  --type-hero-title: clamp(2.25rem, 3vw, 3.375rem);
  --type-h1: clamp(2.25rem, 3.6vw, 3.5rem);
  --type-h2: clamp(1.85rem, 3vw, 2.875rem);
  --type-h3: clamp(1.5rem, 2.4vw, 2.25rem);
  --type-accordion-title: clamp(1.15rem, 1.65vw, 1.5rem);
  --type-service-card-title: clamp(1.15rem, 1.6vw, 1.5rem);
  --type-faq: clamp(1rem, 1.25vw, 1.125rem);
}
```

## Switching scales

Replace only the semantic token declarations in the first `:root` block of `src/styles/typography.css` with the desired block above. Keep the site font and motion tokens in that root block. The route and component styles consume the semantic names, so they do not need individual edits when switching options.
