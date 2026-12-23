import type Lenis from 'lenis'

/**
 * The app-wide Lenis instance from plugins/lenis.client.ts.
 * It is `undefined` on the server and when the user prefers reduced motion, so use `lenis?.`.
 * `onScroll` is subscribed on mount and removed on unmount.
 *
 * @example
 * const progress = ref(0)
 * const lenis = useLenis(({ progress: value }) => { progress.value = value })
 * const toPricing = () => lenis?.scrollTo('#pricing', { offset: -80 })
 */
export function useLenis(onScroll?: (lenis: Lenis) => void): Lenis | undefined {
	const lenis = import.meta.client ? useNuxtApp().$lenis : undefined
	if (lenis && onScroll) {
		let off: (() => void) | undefined
		onMounted(() => {
			off = lenis.on('scroll', onScroll)
		})
		onBeforeUnmount(() => off?.())
	}
	return lenis
}
