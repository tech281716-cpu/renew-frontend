import { useEffect } from 'react'

const DEFAULT_TITLE = 'Green Hour Energy — Clean energy, clearly connected'
const DEFAULT_DESCRIPTION = 'Green Hour Energy — Renewable energy marketplace.'

export function useDocumentTitle(title, description) {
  useEffect(() => {
    if (typeof document === 'undefined') return
    document.title = title ? `${title} | Green Hour Energy` : DEFAULT_TITLE

    const meta = document.head.querySelector('meta[name="description"]')
    if (meta) {
      meta.setAttribute('content', description || DEFAULT_DESCRIPTION)
    }
  }, [title, description])
}
