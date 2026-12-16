export type MarkdownInline =
  | { type: 'text'; text: string }
  | { type: 'strong' | 'emphasis' | 'code'; text: string }
  | { type: 'link'; text: string; href: string }

export type MarkdownBlock =
  | { type: 'paragraph' | 'quote'; children: MarkdownInline[] }
  | { type: 'heading'; level: number; children: MarkdownInline[] }
  | { type: 'list'; ordered: boolean; items: MarkdownInline[][] }
  | { type: 'code'; text: string }

export function safeMarkdownHref(value: string): string | null {
  const href = value.trim()
  if (!href || href.startsWith('//') || href.includes('\\') || [...href].some(character => character.charCodeAt(0) < 32 || character.charCodeAt(0) === 127)) return null

  try {
    const parsed = new URL(href, 'https://luma.invalid')
    if (parsed.origin === 'https://luma.invalid') return href
    return ['http:', 'https:', 'mailto:'].includes(parsed.protocol) ? href : null
  } catch {
    return null
  }
}

export function parseSafeMarkdown(source: string): MarkdownBlock[] {
  const lines = source.replace(/\r\n?/g, '\n').split('\n')
  const blocks: MarkdownBlock[] = []
  let paragraph: string[] = []
  let code: string[] | null = null
  const flushParagraph = () => {
    if (paragraph.length) blocks.push({ type: 'paragraph', children: parseInline(paragraph.join('\n')) })
    paragraph = []
  }

  for (let index = 0; index < lines.length; index++) {
    const line = lines[index]
    if (/^\s*```/.test(line)) {
      flushParagraph()
      if (code === null) code = []
      else { blocks.push({ type: 'code', text: code.join('\n') }); code = null }
      continue
    }
    if (code !== null) { code.push(line); continue }
    if (!line.trim()) { flushParagraph(); continue }

    const heading = line.match(/^(#{1,6})\s+(.+)$/)
    if (heading) { flushParagraph(); blocks.push({ type: 'heading', level: heading[1].length, children: parseInline(heading[2]) }); continue }

    if (/^\s*>\s?/.test(line)) {
      flushParagraph()
      blocks.push({ type: 'quote', children: parseInline(line.replace(/^\s*>\s?/, '')) })
      continue
    }

    const listItem = line.match(/^\s*(?:[-*+]\s+|\d+[.)]\s+)(.*)$/)
    if (listItem) {
      flushParagraph()
      const ordered = /^\s*\d/.test(line)
      const previous = blocks.at(-1)
      if (previous?.type === 'list' && previous.ordered === ordered) previous.items.push(parseInline(listItem[1]))
      else blocks.push({ type: 'list', ordered, items: [parseInline(listItem[1])] })
      continue
    }

    paragraph.push(line)
  }

  flushParagraph()
  if (code !== null) blocks.push({ type: 'code', text: code.join('\n') })
  return blocks
}

function parseInline(text: string): MarkdownInline[] {
  const pattern = /\[([^\]]+)\]\(([^\s)]+)\)|\*\*([^*]+)\*\*|__([^_]+)__|\*([^*]+)\*|_([^_]+)_|`([^`]+)`/g
  const nodes: MarkdownInline[] = []
  let cursor = 0
  for (const match of text.matchAll(pattern)) {
    const start = match.index ?? 0
    if (start > cursor) nodes.push({ type: 'text', text: text.slice(cursor, start) })
    if (match[1] !== undefined) {
      const href = safeMarkdownHref(match[2])
      if (href) nodes.push({ type: 'link', text: match[1], href })
      else nodes.push({ type: 'text', text: match[0] })
    } else if (match[3] !== undefined || match[4] !== undefined) {
      nodes.push({ type: 'strong', text: match[3] ?? match[4] })
    } else if (match[5] !== undefined || match[6] !== undefined) {
      nodes.push({ type: 'emphasis', text: match[5] ?? match[6] })
    } else {
      nodes.push({ type: 'code', text: match[7] })
    }
    cursor = start + match[0].length
  }
  if (cursor < text.length) nodes.push({ type: 'text', text: text.slice(cursor) })
  return nodes
}
