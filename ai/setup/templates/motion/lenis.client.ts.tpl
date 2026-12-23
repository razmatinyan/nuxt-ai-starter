import Lenis from 'lenis'

// One smooth-scroll instance for the whole app. Read it with useLenis().
export default defineNuxtPlugin({
	name: 'lenis',
	setup(nuxtApp) {
		// Keep native scrolling for people who ask the OS to reduce motion.
		const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
		const lenis = reduceMotion ? undefined : new Lenis({ anchors: true, autoRaf: true })
		if (lenis) {
			nuxtApp.hook('page:finish', () => lenis.resize())
		}
		return { provide: { lenis } }
	},
})
