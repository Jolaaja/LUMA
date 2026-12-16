import test from 'node:test'
import assert from 'node:assert/strict'
import { parseSafeMarkdown, safeMarkdownHref } from './markdown.ts'

test('parses common Markdown without interpreting raw HTML', () => {
  const blocks = parseSafeMarkdown('# Heading\n\n**bold** and *soft* and `code`\n\n- first\n- second\n\n> quote')
  assert.equal(blocks[0].type, 'heading')
  assert.deepEqual(blocks[1].children.map(node => node.type), ['strong', 'text', 'emphasis', 'text', 'code'])
  assert.equal(blocks[2].type, 'list')
  assert.equal(blocks[2].items.length, 2)
  assert.equal(blocks[3].type, 'quote')
  assert.equal(parseSafeMarkdown('<img src=x onerror=alert(1)>')[0].children[0].text, '<img src=x onerror=alert(1)>')
})

test('rejects script, data, and protocol-relative links while allowing safe URLs', () => {
  assert.equal(safeMarkdownHref('javascript:alert(1)'), null)
  assert.equal(safeMarkdownHref('data:text/html,<script>alert(1)</script>'), null)
  assert.equal(safeMarkdownHref('//attacker.example/path'), null)
  assert.equal(safeMarkdownHref('https://example.com/path'), 'https://example.com/path')
  assert.equal(safeMarkdownHref('/notes/42'), '/notes/42')
  assert.equal(parseSafeMarkdown('[bad](javascript:alert(1))')[0].children.some(node => node.type === 'link'), false)
})
