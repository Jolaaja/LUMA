import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

function matchingBraceEnd(text, openingIndex) {
  let depth = 0
  let quote = null
  let escaped = false
  for (let index = openingIndex; index < text.length; index += 1) {
    const char = text[index]
    if (quote) {
      if (escaped) escaped = false
      else if (char === '\\') escaped = true
      else if (char === quote) quote = null
      continue
    }
    if (char === "'" || char === '"' || char === '`') { quote = char; continue }
    if (char === '{') depth += 1
    if (char === '}' && --depth === 0) return index + 1
  }
  throw new Error('Unclosed locale object in App.tsx')
}

test('all static translated UI labels have an entry for every supported language', async () => {
  const app = await readFile(new URL('./App.tsx', import.meta.url), 'utf8')
  const catalogs = app.slice(0, app.indexOf('const tr ='))
  const used = new Set([...app.matchAll(/\btr\('([^']+)'\)/g)].map(match => match[1]))
  const missing = []

  for (const language of ['id', 'es', 'zh']) {
    const entries = new Set()
    const localePattern = new RegExp(`\\b${language}\\s*:\\s*\\{`, 'g')
    for (const match of catalogs.matchAll(localePattern)) {
      const openingIndex = catalogs.indexOf('{', match.index)
      const localeText = catalogs.slice(openingIndex, matchingBraceEnd(catalogs, openingIndex))
      for (const keyMatch of localeText.matchAll(/(?:'((?:\\.|[^'])*)'|"((?:\\.|[^"])*)"|([\w$]+))\s*:/g)) {
        entries.add(keyMatch[1] ?? keyMatch[2] ?? keyMatch[3])
      }
    }
    for (const label of used) if (!entries.has(label)) missing.push(`${language}: ${label}`)
  }

  assert.deepEqual(missing, [], `Missing UI translations:\n${missing.join('\n')}`)
})
