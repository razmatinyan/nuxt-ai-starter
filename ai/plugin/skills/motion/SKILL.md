---
name: motion
description: Animations with GSAP (useGsap, ScrollTrigger, timelines) and smooth scrolling with Lenis (useLenis) in Nuxt, without SSR errors, leaks or janky scroll. Use when adding or changing animations, scroll effects, smooth scrolling or scroll-to behaviour.
---

# GSAP and Lenis

Check "Stack notes" in AGENTS.md for which of the two are installed.

## How it's wired

| File | Does |
| --- | --- |
| `app/lib/gsap.ts` | The one list of GSAP plugins: ScrollTrigger, ScrollToPlugin, SplitText, Flip, Observer, Draggable, MotionPathPlugin, CustomEase, DrawSVGPlugin, MorphSVGPlugin |
| `app/plugins/gsap.client.ts` | Registers those plugins in the browser; refreshes ScrollTrigger after each page |
| `app/composables/useGsap.ts` | `useGsap(setup, { scope })`: one `gsap.context` per component, reverted on unmount. `setup` gets `{ gsap, ScrollTrigger, SplitText, Flip, … }` |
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
- **Plugins come from `useGsap()`'s arguments**, not new imports: `useGsap(({ gsap, SplitText, Flip }) => …)`. Outside a component, import them from `~/lib/gsap`. Never call `gsap.registerPlugin` elsewhere.
- Need a plugin that isn't listed (TextPlugin, InertiaPlugin, ScrambleTextPlugin…)? Add it to `gsapPlugins` in `app/lib/gsap.ts`. Every listed plugin is in the client bundle, so remove ones the project never uses.
- **SplitText:** create it inside `setup` with `autoSplit: true` and animate in `onSplit` (re-splits on resize and font load; reverted with the context). Keep the original text accessible: SplitText adds `aria-label` by default, don't turn it off.
- **Flip:** `const state = Flip.getState(targets)`, change the DOM/classes, then `Flip.from(state, { duration, ease })`, inside a `contextSafe` handler.
- **Scrolling to a position:** with Lenis installed use `lenis?.scrollTo`, not ScrollToPlugin (they fight). ScrollToPlugin is for projects without Lenis or for scrolling inner containers.

## Lenis rules

- Scroll programmatically with `useLenis()?.scrollTo(target, { offset, duration })` instead of `window.scrollTo` / `scrollIntoView`, which fight the smooth scroll.
- Nested scroll areas (modals, dropdowns, code blocks) need `data-lenis-prevent` on the scrolling element.
- When a modal or menu locks the page: `lenis?.stop()` on open, `lenis?.start()` on close.
- Read scroll position/velocity/progress from `useLenis(({ scroll, velocity, progress }) => …)`, not from `window` scroll listeners.
- Lenis is `undefined` on the server and for users who prefer reduced motion. Always use `?.` and keep native scrolling working.

## Docs

GSAP: https://gsap.com/docs/v3/ (Nuxt/Vue pattern: `gsap.context()` + revert). Lenis: https://github.com/darkroomengineering/lenis. Check them before using an option you're unsure of.
