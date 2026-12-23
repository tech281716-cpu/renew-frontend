import { createElement } from 'react'

function renderMarks(text, marks = [], keyPrefix = 'm') {
  return marks.reduce((acc, mark, idx) => {
    const key = `${keyPrefix}-${idx}`
    if (mark.type === 'bold') return <strong key={key}>{acc}</strong>
    if (mark.type === 'italic') return <em key={key}>{acc}</em>
    if (mark.type === 'underline') return <u key={key}>{acc}</u>
    if (mark.type === 'link') {
      const href = String(mark.attrs?.href || '').trim()
      const safe = href.startsWith('/') || /^https?:\/\//i.test(href)
      if (!safe) return acc
      return (
        <a
          key={key}
          href={href}
          target="_blank"
          rel="noopener noreferrer nofollow"
          className="text-teal-700 underline underline-offset-2 hover:text-teal-900"
        >
          {acc}
        </a>
      )
    }
    return acc
  }, text)
}

function renderNode(node, key, resolveMediaUrl) {
  if (!node || typeof node !== 'object') return null

  if (node.type === 'text') {
    return <span key={key}>{renderMarks(node.text || '', node.marks, key)}</span>
  }

  if (node.type === 'horizontalRule') {
    return <hr key={key} className="my-5 border-slate-200" />
  }

  if (node.type === 'image') {
    const mediaId = node.attrs?.mediaId
    const src = resolveMediaUrl ? resolveMediaUrl(mediaId) : `/api/v1/content/media/${mediaId}/content`
    if (!src) return null
    return (
      <figure key={key} className="cms-article-figure">
        <img src={src} alt={node.attrs?.alt || 'Article visual'} loading="lazy" />
        {node.attrs?.caption && <figcaption>{node.attrs.caption}</figcaption>}
      </figure>
    )
  }

  const children = Array.isArray(node.content)
    ? node.content.map((child, idx) => renderNode(child, `${key}-${idx}`, resolveMediaUrl))
    : null

  if (node.type === 'paragraph') {
    return <p key={key} className="my-3">{children?.length ? children : <br />}</p>
  }

  if (node.type === 'heading') {
    const level = [1, 2, 3, 4].includes(Number(node.attrs?.level)) ? Number(node.attrs.level) : 2
    return createElement(`h${level}`, { key }, children)
  }

  if (node.type === 'bulletList') return <ul key={key}>{children}</ul>
  if (node.type === 'orderedList') return <ol key={key}>{children}</ol>
  if (node.type === 'listItem') return <li key={key}>{children}</li>
  if (node.type === 'blockquote') return <blockquote key={key}>{children}</blockquote>
  if (node.type === 'table') {
    return (
      <div key={key} className="overflow-x-auto my-4">
        <table><tbody>{children}</tbody></table>
      </div>
    )
  }
  if (node.type === 'tableRow') return <tr key={key}>{children}</tr>
  if (node.type === 'tableHeader') return <th key={key}>{children}</th>
  if (node.type === 'tableCell') return <td key={key}>{children}</td>

  return null
}

export function ArticleContentRenderer({ document, resolveMediaUrl }) {
  const nodes = Array.isArray(document?.content) ? document.content : []
  if (nodes.length === 0) {
    return <p className="text-sm text-slate-500 italic">No article body content yet.</p>
  }
  return (
    <div className="cms-article-prose">
      {nodes.map((node, idx) => renderNode(node, `node-${idx}`, resolveMediaUrl))}
    </div>
  )
}
