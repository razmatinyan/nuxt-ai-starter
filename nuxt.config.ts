// https://nuxt.com/docs/api/configuration/nuxt-config
// Run `node ai/setup/index.mjs` to choose modules; it rewrites this file on first setup.
export default defineNuxtConfig({
	modules: ['@nuxt/eslint'],
	devtools: { enabled: true },
	compatibilityDate: '2025-07-15',
	eslint: {
		config: {
			// The only formatter: editors, AI agent hooks and the pre-commit hook all use these rules.
			stylistic: {
				indent: 'tab',
				quotes: 'single',
				semi: false,
			},
			formatters: {
				css: true,
				html: true,
			},
		},
	},
})
