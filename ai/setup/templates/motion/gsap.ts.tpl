import { gsap } from 'gsap'
import { CustomEase } from 'gsap/CustomEase'
import { Draggable } from 'gsap/Draggable'
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin'
import { Flip } from 'gsap/Flip'
import { MorphSVGPlugin } from 'gsap/MorphSVGPlugin'
import { MotionPathPlugin } from 'gsap/MotionPathPlugin'
import { Observer } from 'gsap/Observer'
import { ScrollToPlugin } from 'gsap/ScrollToPlugin'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'

// The popular GSAP plugins, registered once by app/plugins/gsap.client.ts and handed to useGsap().
// All plugins are free and ship in the gsap package since 3.13. Every plugin listed here is in the client
// bundle: remove the ones you don't use, add others (TextPlugin, InertiaPlugin, ScrambleTextPlugin, …) the same way.
// ScrollSmoother is left out on purpose: smooth scrolling is Lenis's job.
export const gsapPlugins = {
	ScrollTrigger,
	ScrollToPlugin,
	SplitText,
	Flip,
	Observer,
	Draggable,
	MotionPathPlugin,
	CustomEase,
	DrawSVGPlugin,
	MorphSVGPlugin,
}

export type GsapTools = typeof gsapPlugins & { gsap: typeof gsap }

export { CustomEase, Draggable, DrawSVGPlugin, Flip, gsap, MorphSVGPlugin, MotionPathPlugin, Observer, ScrollToPlugin, ScrollTrigger, SplitText }
