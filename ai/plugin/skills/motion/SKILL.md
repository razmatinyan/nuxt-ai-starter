---
name: motion
description: Animations with GSAP (useGsap, ScrollTrigger, timelines) and smooth scrolling with Lenis (useLenis) in Nuxt, without SSR errors, leaks or janky scroll. Use when adding or changing animations, scroll effects, smooth scrolling or scroll-to behaviour.
---

# GSAP and Lenis

Check "Stack notes" in AGENTS.md for which of the two are installed.

## How it's wired

| File | Does |
| --- | --- |
| `app/plugins/gsap.client.ts` | Registers GSAP plugins (ScrollTrigger) in the browser; refreshes ScrollTrigger after each page |
| `app/composables/useGsap.ts` | `useGsap(setup, { scope })`: one `gsap.context` per component, reverted on unmount |
| `app/plugins/lenis.client.ts` | The single Lenis instance (`$lenis`). With GSAP: driven by `gsap.ticker`, updates ScrollTrigger on scroll |
| `app/composables/useLenis.ts` | `useLenis(onScroll?)`: the instance (or `undefined`) plus a scroll listener removed on unmount |

Don't create another Lenis instance, don't add `lenis/nuxt` or `<VueLenis>` (a second, unsynced instance), and don't use GSAP ScrollSmoother next to Lenis.

## GSAP rules

- **Always animate through `useGsap()`.** Its `setup` runs on mount (browser only) inside a scoped context; everything is reverted on unmount, so pages don't leak tweens or ScrollTriggers.
- **Scope selectors.** Pass a template ref as `scope` and use class selectors inside it, or animate template refs directly. Never target global selectors from a component.
- **Event handlers that animate** must be wrapped: `const onClick = contextSafe(() => gsap.to(...))`.
- **Reduced motion:** wrap motion in `gsap.matchMedia()` inside `setup`:

```ts
const root = useTemplateRef('root')
useGsap(({ gsap }) => {
	const mm = gsap.matchMedia()
	mm.add('(prefers-reduced-motion: no-preference)', () => {
		gsap.from('.item', { y: 24, opacity: 0, stagger: 0.08, scrollTrigger: { trigger: '.item', start: 'top 85%' } })
	})
}, { scope: root })
```

- Animate `transform` (x, y, scale, rotation) and `opacity`, not `top`/`left`/`width`/`height`.
- Content must be visible without JS: prefer `gsap.from()` (elements render visible on the server) and avoid CSS that hides content until an animation runs.
- After layout changes that GSAP can't see (images loading, accordions), call `ScrollTrigger.refresh()`.
- Use `markers: true` only while debugging; never commit it.
- Register extra GSAP plugins (SplitText, Flip, MotionPathPlugin…) in `gsap.client.ts`, once.

## Lenis rules

- Scroll programmatically with `useLenis()?.scrollTo(target, { offset, duration })` instead of `window.scrollTo` / `scrollIntoView`, which fight the smooth scroll.
- Nested scroll areas (modals, dropdowns, code blocks) need `data-lenis-prevent` on the scrolling element.
- When a modal or menu locks the page: `lenis?.stop()` on open, `lenis?.start()` on close.
- Read scroll position/velocity/progress from `useLenis(({ scroll, velocity, progress }) => …)`, not from `window` scroll listeners.
- Lenis is `undefined` on the server and for users who prefer reduced motion. Always use `?.` and keep native scrolling working.

## Docs

GSAP: https://gsap.com/docs/v3/ (Nuxt/Vue pattern: `gsap.context()` + revert). Lenis: https://github.com/darkroomengineering/lenis. Check them before using an option you're unsure of.
