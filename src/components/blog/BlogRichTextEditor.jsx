import { useEffect, useState } from 'react'
import { Node, mergeAttributes } from '@tiptap/core'
import { EditorContent, useEditor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Underline from '@tiptap/extension-underline'
import Link from '@tiptap/extension-link'
import { Table } from '@tiptap/extension-table'
import { TableRow } from '@tiptap/extension-table-row'
import { TableHeader } from '@tiptap/extension-table-header'
import { TableCell } from '@tiptap/extension-table-cell'
import {
  Bold,
  Heading2,
  Heading3,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  Minus,
  Quote,
  Redo2,
  Table as TableIcon,
  Underline as UnderlineIcon,
  Undo2,
  Unlink,
} from 'lucide-react'
import { getProtectedMediaUrl } from '../../api/blogManager.js'
import { MediaPickerModal } from './MediaPickerModal.jsx'
import '../../styles/blog-cms.css'

const BlogImage = Node.create({
  name: 'image',
  group: 'block',
  atom: true,
  draggable: true,

  addAttributes() {
    return {
      mediaId: { default: null },
      alt: { default: '' },
      caption: { default: '' },
    }
  },

  parseHTML() {
    return [{ tag: 'figure[data-blog-media-id]' }]
  },

  renderHTML({ HTMLAttributes }) {
    const mediaId = HTMLAttributes.mediaId
    const alt = HTMLAttributes.alt || 'Article visual'
    const caption = HTMLAttributes.caption || ''
    const src = mediaId ? getProtectedMediaUrl(mediaId) : ''
    return [
      'figure',
      mergeAttributes({ 'data-blog-media-id': String(mediaId || ''), class: 'cms-article-figure' }),
      ['img', { src, alt }],
      ...(caption ? [['figcaption', {}, caption]] : []),
    ]
  },
})

function isSafeLinkHref(raw) {
  const val = String(raw || '').trim()
  if (!val) return false
  if (val.startsWith('/')) return !val.startsWith('//') && !/[\s<>"'`]/.test(val)
  try {
    const parsed = new URL(val)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
  } catch {
    return false
  }
}

export function BlogRichTextEditor({ value, onChange, disabled = false }) {
  const [mediaOpen, setMediaOpen] = useState(false)
  const [linkPromptOpen, setLinkPromptOpen] = useState(false)
  const [linkUrl, setLinkUrl] = useState('')
  const [linkError, setLinkError] = useState('')

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3, 4] },
        codeBlock: false,
        code: false,
        strike: false,
      }),
      Underline,
      Link.configure({
        openOnClick: false,
        autolink: false,
        HTMLAttributes: {
          target: '_blank',
          rel: 'noopener noreferrer nofollow',
        },
      }),
      Table.configure({ resizable: false }),
      TableRow,
      TableHeader,
      TableCell,
      BlogImage,
    ],
    content: value || { type: 'doc', content: [{ type: 'paragraph', content: [] }] },
    editable: !disabled,
    onUpdate: ({ editor: ed }) => {
      onChange?.(ed.getJSON())
    },
  })

  useEffect(() => {
    if (!editor) return
    editor.setEditable(!disabled)
  }, [editor, disabled])

  useEffect(() => {
    if (!editor || !value) return
    const currentStr = JSON.stringify(editor.getJSON())
    const nextStr = JSON.stringify(value)
    if (currentStr !== nextStr) {
      editor.commands.setContent(value, false)
    }
  }, [editor, value])

  if (!editor) return null

  function handleApplyLink(e) {
    e.preventDefault()
    if (!isSafeLinkHref(linkUrl)) {
      setLinkError('Enter a valid http://, https://, or relative /path URL.')
      return
    }
    editor.chain().focus().extendMarkRange('link').setLink({ href: linkUrl.trim() }).run()
    setLinkUrl('')
    setLinkError('')
    setLinkPromptOpen(false)
  }

  return (
    <div className="cms-editor-wrap">
      <div className="cms-toolbar" role="toolbar" aria-label="Article formatting toolbar">
        <button
          type="button"
          className={`cms-toolbar-btn ${editor.isActive('heading', { level: 2 }) ? 'is-active' : ''}`}
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          disabled={disabled}
          aria-label="Heading 2"
        >
          <Heading2 size={16} />
        </button>
        <button
          type="button"
          className={`cms-toolbar-btn ${editor.isActive('heading', { level: 3 }) ? 'is-active' : ''}`}
          onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
          disabled={disabled}
          aria-label="Heading 3"
        >
          <Heading3 size={16} />
        </button>
        <button
          type="button"
          className={`cms-toolbar-btn ${editor.isActive('bold') ? 'is-active' : ''}`}
          onClick={() => editor.chain().focus().toggleBold().run()}
          disabled={disabled}
          aria-label="Bold"
        >
          <Bold size={16} />
        </button>
        <button
          type="button"
          className={`cms-toolbar-btn ${editor.isActive('italic') ? 'is-active' : ''}`}
          onClick={() => editor.chain().focus().toggleItalic().run()}
          disabled={disabled}
          aria-label="Italic"
        >
          <Italic size={16} />
        </button>
        <button
          type="button"
          className={`cms-toolbar-btn ${editor.isActive('underline') ? 'is-active' : ''}`}
          onClick={() => editor.chain().focus().toggleUnderline().run()}
          disabled={disabled}
          aria-label="Underline"
        >
          <UnderlineIcon size={16} />
        </button>
        <button
          type="button"
          className={`cms-toolbar-btn ${editor.isActive('bulletList') ? 'is-active' : ''}`}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          disabled={disabled}
          aria-label="Bullet list"
        >
          <List size={16} />
        </button>
        <button
          type="button"
          className={`cms-toolbar-btn ${editor.isActive('orderedList') ? 'is-active' : ''}`}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          disabled={disabled}
          aria-label="Ordered list"
        >
          <ListOrdered size={16} />
        </button>
        <button
          type="button"
          className={`cms-toolbar-btn ${editor.isActive('blockquote') ? 'is-active' : ''}`}
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
          disabled={disabled}
          aria-label="Blockquote"
        >
          <Quote size={16} />
        </button>
        <button
          type="button"
          className={`cms-toolbar-btn ${editor.isActive('link') ? 'is-active' : ''}`}
          onClick={() => {
            setLinkUrl(editor.getAttributes('link').href || '')
            setLinkError('')
            setLinkPromptOpen((v) => !v)
          }}
          disabled={disabled}
          aria-label="Insert hyperlink"
        >
          <Link2 size={16} />
        </button>
        {editor.isActive('link') && (
          <button
            type="button"
            className="cms-toolbar-btn"
            onClick={() => editor.chain().focus().unsetLink().run()}
            disabled={disabled}
            aria-label="Remove hyperlink"
          >
            <Unlink size={16} />
          </button>
        )}
        <button
          type="button"
          className="cms-toolbar-btn"
          onClick={() => setMediaOpen(true)}
          disabled={disabled}
          aria-label="Insert inline image"
        >
          <ImagePlus size={16} />
        </button>
        <button
          type="button"
          className="cms-toolbar-btn"
          onClick={() => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}
          disabled={disabled}
          aria-label="Insert table"
        >
          <TableIcon size={16} />
        </button>
        <button
          type="button"
          className="cms-toolbar-btn"
          onClick={() => editor.chain().focus().setHorizontalRule().run()}
          disabled={disabled}
          aria-label="Horizontal rule"
        >
          <Minus size={16} />
        </button>
        <button
          type="button"
          className="cms-toolbar-btn"
          onClick={() => editor.chain().focus().undo().run()}
          disabled={disabled || !editor.can().undo()}
          aria-label="Undo"
        >
          <Undo2 size={16} />
        </button>
        <button
          type="button"
          className="cms-toolbar-btn"
          onClick={() => editor.chain().focus().redo().run()}
          disabled={disabled || !editor.can().redo()}
          aria-label="Redo"
        >
          <Redo2 size={16} />
        </button>
      </div>

      {linkPromptOpen && (
        <form onSubmit={handleApplyLink} className="flex flex-wrap items-center gap-2 border-b border-slate-200 bg-slate-50 px-3 py-2">
          <input
            type="url"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            placeholder="https://example.com or /news/..."
            className="dash-input flex-1 min-w-[200px] text-xs"
          />
          <button type="submit" className="button button-navy text-xs">Apply Link</button>
          <button type="button" className="button button-outline text-xs" onClick={() => setLinkPromptOpen(false)}>Cancel</button>
          {linkError && <span className="text-xs text-red-700 w-full">{linkError}</span>}
        </form>
      )}

      <div className="cms-editor-surface">
        <EditorContent editor={editor} />
      </div>

      <MediaPickerModal
        open={mediaOpen}
        onClose={() => setMediaOpen(false)}
        title="Insert Inline Article Image"
        onSelect={(media) => {
          editor
            .chain()
            .focus()
            .insertContent({
              type: 'image',
              attrs: {
                mediaId: media.id,
                alt: media.altText || media.originalFilename || 'Article image',
                caption: media.caption || '',
              },
            })
            .run()
        }}
      />
    </div>
  )
}
