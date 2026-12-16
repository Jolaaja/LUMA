import { parseSafeMarkdown } from './markdown'

export function SafeMarkdown({ content }: { content: string }) {
  return <div className="markdown-preview">{parseSafeMarkdown(content).map((block, index) => {
    const children = block.type === 'code' ? block.text : block.type === 'list' ? null : block.children.map((node, nodeIndex) => {
      if (node.type === 'link') return <a key={nodeIndex} href={node.href} rel="noreferrer noopener" target="_blank">{node.text}</a>
      if (node.type === 'strong') return <strong key={nodeIndex}>{node.text}</strong>
      if (node.type === 'emphasis') return <em key={nodeIndex}>{node.text}</em>
      if (node.type === 'code') return <code key={nodeIndex}>{node.text}</code>
      return <span key={nodeIndex}>{node.text}</span>
    })
    if (block.type === 'heading') return <h2 key={index} className={`markdown-h${block.level}`}>{children}</h2>
    if (block.type === 'quote') return <blockquote key={index}>{children}</blockquote>
    if (block.type === 'code') return <pre key={index}><code>{children}</code></pre>
    if (block.type === 'list') {
      const List = block.ordered ? 'ol' : 'ul'
      return <List key={index}>{block.items.map((item, itemIndex) => <li key={itemIndex}>{item.map((node, nodeIndex) => node.type === 'link' ? <a key={nodeIndex} href={node.href} rel="noreferrer noopener" target="_blank">{node.text}</a> : node.type === 'strong' ? <strong key={nodeIndex}>{node.text}</strong> : node.type === 'emphasis' ? <em key={nodeIndex}>{node.text}</em> : node.type === 'code' ? <code key={nodeIndex}>{node.text}</code> : <span key={nodeIndex}>{node.text}</span>)}</li>)}</List>
    }
    return <p key={index}>{children}</p>
  })}</div>
}
