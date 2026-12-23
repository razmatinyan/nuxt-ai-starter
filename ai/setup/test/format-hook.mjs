// Checks that the agent format hook produces exactly what the project's ESLint rules require,
// for a Claude Code payload (file_path) and a Codex payload (apply_patch text).
// Run from a set-up project root: node ai/setup/test/format-hook.mjs
import { spawnSync } from 'node:child_process'
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'

const root = process.cwd()
const hook = resolve(root, 'ai/plugin/scripts/format-file.mjs')

const cases = [
	{
		file: 'app/utils/__format-check__.ts',
		messy: 'import { ref } from "vue";\nexport function useCounter() {\n    const count = ref(0);\n    return { count }\n}\n',
		expected: 'import { ref } from \'vue\'\n\nexport function useCounter() {\n\tconst count = ref(0)\n\treturn { count }\n}\n',
	},
	{
		file: 'app/components/FormatCheck.vue',
		messy: '<script setup lang="ts">\nconst props = defineProps<{ title: string }>();\n</script>\n<template>\n  <div class="card"><h2>{{ props.title }}</h2></div>\n</template>\n',
		expected: '<script setup lang="ts">\nconst props = defineProps<{ title: string }>()\n</script>\n\n<template>\n\t<div class="card">\n\t\t<h2>{{ props.title }}</h2>\n\t</div>\n</template>\n',
	},
]

const payloads = {
	'Claude Code': file => ({ tool_name: 'Write', tool_input: { file_path: resolve(root, file) }, cwd: root }),
	'Codex': file => ({ tool_name: 'apply_patch', tool_input: { command: `*** Begin Patch\n*** Update File: ${file}\n@@\n*** End Patch\n` }, cwd: root }),
}

let failed = false
for (const [tool, payload] of Object.entries(payloads)) {
	for (const { file, messy, expected } of cases) {
		const target = resolve(root, file)
		mkdirSync(dirname(target), { recursive: true })
		writeFileSync(target, messy)
		spawnSync(process.execPath, [hook], { cwd: root, input: JSON.stringify(payload(file)), env: { ...process.env, CLAUDE_PROJECT_DIR: root } })
		const actual = readFileSync(target, 'utf8')
		rmSync(target)
		if (actual === expected) {
			console.log(`✓ ${tool}: ${file}`)
		}
		else {
			failed = true
			console.log(`✗ ${tool}: ${file}\n--- expected\n${JSON.stringify(expected)}\n--- actual\n${JSON.stringify(actual)}`)
		}
	}
}
process.exit(failed ? 1 : 0)
