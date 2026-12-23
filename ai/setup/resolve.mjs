// Turns the answers in ai.config.json into one flat list of what to install and write.
import { auth, dataLayer, extras, ui } from './catalog.mjs'
import { deepMerge, unique } from './utils.mjs'

export function resolveStack(config) {
	const { modules } = config
	const uiOption = ui[modules.ui] ?? ui.none
	const provided = new Set(uiOption.provides ?? [])
	const always = Object.keys(extras).filter(key => extras[key].always && !modules.extras.includes(key))
	const chosenExtras = [...modules.extras, ...always].filter(key => extras[key] && !provided.has(key))

	const parts = [
		uiOption,
		auth[modules.auth] ?? auth.none,
		dataLayer(modules),
		...chosenExtras.map(key => extras[key]),
	]

	const stack = {
		modules: [],
		deps: [],
		devDeps: [],
		css: [],
		config: {},
		files: {},
		env: [],
		scripts: {},
		skills: [],
		notes: [],
		gitignore: [],
		eslintIgnores: [],
		nextSteps: [],
		removes: [],
		postInstall: [],
		tailwind: false,
		site: false,
		appWrapper: uiOption.appWrapper,
		extras: chosenExtras,
	}

	for (const part of parts) {
		stack.modules.push(...(part.modules ?? []))
		stack.deps.push(...(part.deps ?? []))
		stack.devDeps.push(...(part.devDeps ?? []))
		stack.css.push(...(part.css ?? []))
		stack.env.push(...(part.env ?? []))
		stack.skills.push(...(part.skills ?? []))
		stack.notes.push(...(part.notes ?? []))
		stack.nextSteps.push(...(part.nextSteps ?? []))
		stack.removes.push(...(part.removes ?? []))
		stack.postInstall.push(...(part.postInstall ?? []))
		stack.gitignore.push(...(part.gitignore ?? []))
		stack.eslintIgnores.push(...(part.eslintIgnores ?? []))
		Object.assign(stack.files, part.files)
		Object.assign(stack.scripts, part.scripts)
		deepMerge(stack.config, part.config)
		stack.tailwind ||= Boolean(part.tailwind)
		stack.site ||= Boolean(part.site)
	}

	stack.modules = unique(stack.modules)
	stack.deps = unique(stack.deps)
	stack.devDeps = unique(stack.devDeps).filter(dep => !stack.deps.includes(dep))
	stack.css = unique(stack.css)
	stack.skills = unique(stack.skills)
	stack.notes = unique(stack.notes)
	stack.nextSteps = unique(stack.nextSteps)
	stack.env = stack.env.filter((entry, index, all) => all.findIndex(other => other.key === entry.key) === index)

	if (modules.auth === 'better-auth' && modules.database === 'none') {
		stack.nextSteps.unshift('Better Auth needs a database: re-run setup with a database, or configure one manually.')
	}
	return stack
}

/** Human-readable one-line summary of the chosen modules, for the wizard and AGENTS.md. */
export function stackSummary(config) {
	const { modules } = config
	const lines = []
	lines.push(`UI: ${ui[modules.ui]?.label ?? 'None'}`)
	lines.push(`Auth: ${auth[modules.auth]?.label ?? 'None'}`)
	const db = modules.database === 'none'
		? 'None'
		: ['postgresql', 'sqlite'].includes(modules.database)
				? `${modules.database === 'postgresql' ? 'PostgreSQL' : 'SQLite'} via ${{ nuxthub: 'NuxtHub (Drizzle)', drizzle: 'Drizzle', prisma: 'Prisma' }[effectiveOrm(modules)]}`
				: 'Supabase'
	lines.push(`Database: ${db}${modules.redis ? ' + Redis' : ''}`)
	const provided = new Set(ui[modules.ui]?.provides ?? [])
	const extraLabels = modules.extras.filter(key => extras[key] && !provided.has(key)).map(key => extras[key].label)
	lines.push(`Extras: ${extraLabels.length ? extraLabels.join(', ') : 'none'}`)
	return lines
}

// NuxtHub is offered for PostgreSQL only (see catalog.mjs); SQLite falls back to plain Drizzle.
function effectiveOrm(modules) {
	return modules.database === 'sqlite' && modules.orm === 'nuxthub' ? 'drizzle' : modules.orm
}
