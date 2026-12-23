import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

// Registers GSAP plugins once, in the browser. Register more here (SplitText, Flip, … are free since GSAP 3.13).
export default defineNuxtPlugin({
	name: 'gsap',
	setup(nuxtApp) {
		gsap.registerPlugin(ScrollTrigger)
		// A new page changes the layout, so trigger positions must be measured again.
		nuxtApp.hook('page:finish', () => {
			requestAnimationFrame(() => ScrollTrigger.refresh())
		})
	},
})
