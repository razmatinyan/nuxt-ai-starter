import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import type { MaybeRefOrGetter } from 'vue'

type GsapContext = ReturnType<typeof gsap.context>
// May return a cleanup function; gsap.context runs it on revert.
type GsapSetup = (tools: { gsap: typeof gsap, ScrollTrigger: typeof ScrollTrigger }) => unknown

/**
 * GSAP scoped to the calling component.
 *
 * Everything created in `setup` (runs on mount) or in handlers wrapped with `contextSafe` is recorded in one
 * gsap.context and reverted on unmount: tweens, timelines, ScrollTriggers and gsap.matchMedia().
 * With `scope`, selector strings only match elements inside that element.
 *
 * @example
 * const root = useTemplateRef('root')
 * const { gsap, contextSafe } = useGsap(({ gsap }) => {
 *   gsap.from('.card', { y: 40, opacity: 0, stagger: 0.1, scrollTrigger: { trigger: '.card', start: 'top 80%' } })
 * }, { scope: root })
 * const onHover = contextSafe(() => gsap.to('.card', { scale: 1.03 }))
 */
export function useGsap(setup?: GsapSetup, options: { scope?: MaybeRefOrGetter<Element | null | undefined> } = {}) {
	let context: GsapContext | undefined

	onMounted(() => {
		context = gsap.context(() => setup?.({ gsap, ScrollTrigger }), toValue(options.scope) ?? undefined)
	})

	onBeforeUnmount(() => {
		context?.revert()
		context = undefined
	})

	/** Wraps an event handler so the animations it creates are reverted with the component. */
	function contextSafe<Args extends unknown[], Result>(handler: (...args: Args) => Result) {
		return (...args: Args): Result | undefined => context?.add(() => handler(...args))
	}

	return { gsap, ScrollTrigger, contextSafe }
}
