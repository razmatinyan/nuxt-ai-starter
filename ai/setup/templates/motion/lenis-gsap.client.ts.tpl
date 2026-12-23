import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'

// One smooth-scroll instance for the whole app, driven by GSAP. Read it with useLenis().
export default defineNuxtPlugin({
	name: 'lenis',
	dependsOn: ['gsap'],
	setup(nuxtApp) {
		// Keep native scrolling for people who ask the OS to reduce motion.
		const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
		const lenis = reduceMotion ? undefined : createLenis()
		if (lenis) {
			nuxtApp.hook('page:finish', () => lenis.resize())
		}
		return { provide: { lenis } }
	},
})

function createLenis() {
	const lenis = new Lenis({ anchors: true, autoRaf: false })
	// GSAP's ticker drives Lenis and every Lenis scroll updates ScrollTrigger,
	// so animations and scrolling use the same frame and the same position.
	lenis.on('scroll', () => ScrollTrigger.update())
	gsap.ticker.add(time => lenis.raf(time * 1000))
	gsap.ticker.lagSmoothing(0)
	return lenis
}
