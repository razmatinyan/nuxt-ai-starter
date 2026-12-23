import { gsap, gsapPlugins, ScrollTrigger } from '~/lib/gsap'

// Registers the GSAP plugins from app/lib/gsap.ts once, in the browser.
export default defineNuxtPlugin({
	name: 'gsap',
	setup(nuxtApp) {
		gsap.registerPlugin(...Object.values(gsapPlugins))
		// A new page changes the layout, so trigger positions must be measured again.
		nuxtApp.hook('page:finish', () => {
			requestAnimationFrame(() => ScrollTrigger.refresh())
		})
	},
})
