import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, Monitor, Smartphone } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { blogKeys, fetchBlogPostPreview, getProtectedMediaUrl } from '../../api/blogManager.js'
import { ArticleContentRenderer } from '../../components/blog/ArticleContentRenderer.jsx'
import { ArticleHeader } from '../../components/blog/ArticleHeader.jsx'
import { DashboardPageHeader, DashboardState } from '../../components/shared/DashboardPrimitives.jsx'
import { AdminDashboardLayout } from '../../layouts/Dashboard/AdminDashboardLayout.jsx'
import { BlogManagerDashboardLayout } from '../../layouts/Dashboard/BlogManagerDashboardLayout.jsx'
import '../../styles/blog-cms.css'

export function BlogPostPreviewPage({ scope = 'blog-manager' }) {
  const { id } = useParams()
  const isAdmin = scope === 'admin'
  const Layout = isAdmin ? AdminDashboardLayout : BlogManagerDashboardLayout
  const [viewportMode, setViewportMode] = useState('desktop')

  const query = useQuery({
    queryKey: blogKeys.preview(scope, id),
    queryFn: () => fetchBlogPostPreview(id, { admin: isAdmin }),
  })

  const post = query.data
  const rev = post?.previewRevision

  return (
    <Layout
      breadcrumbs={[
        { label: 'Articles', to: isAdmin ? '/admin/blog/posts' : '/blog-manager/posts' },
        { label: 'Draft Preview' },
      ]}
    >
      <DashboardPageHeader
        title="Authenticated Draft Preview"
        description="Private preview of the current working revision. Never accessible via public URLs."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              className={`button text-xs inline-flex items-center gap-1 ${viewportMode === 'desktop' ? 'button-navy' : 'button-outline'}`}
              onClick={() => setViewportMode('desktop')}
            >
              <Monitor size={14} aria-hidden="true" /> Desktop
            </button>
            <button
              type="button"
              className={`button text-xs inline-flex items-center gap-1 ${viewportMode === 'mobile' ? 'button-navy' : 'button-outline'}`}
              onClick={() => setViewportMode('mobile')}
            >
              <Smartphone size={14} aria-hidden="true" /> Mobile
            </button>
            <Link
              to={isAdmin ? '/admin/blog/posts' : `/blog-manager/posts/${id}/edit`}
              className="button button-outline text-xs inline-flex items-center gap-1"
            >
              <ArrowLeft size={14} aria-hidden="true" /> {isAdmin ? 'Back to Articles' : 'Back to Editor'}
            </Link>
          </div>
        }
      />

      {query.isLoading && <DashboardState state="loading" title="Loading preview" message="Preparing draft preview…" />}
      {query.isError && (
        <DashboardState
          state="error"
          title="Unable to load preview"
          message={query.error?.message || 'Preview failed to load.'}
          onRetry={() => query.refetch()}
        />
      )}

      {post && rev && (
        <div className={`cms-card cms-preview-frame ${viewportMode === 'mobile' ? 'is-mobile' : 'max-w-4xl'}`}>
          <ArticleHeader
            title={rev.title}
            summary={rev.summary}
            categoryName={rev.categoryName}
            contentType={post.contentType}
            authorDisplayName={rev.authorDisplayName}
            publishedAt={post.publishedAt}
            updatedAt={rev.updatedAt}
            readingTimeMinutes={rev.readingTimeMinutes}
            featuredImageUrl={rev.featuredImageId ? getProtectedMediaUrl(rev.featuredImageId, { admin: isAdmin }) : null}
            featuredImageAlt={rev.featuredImageAlt}
            featuredImageCaption={rev.featuredImageCaption}
            featuredImageCredit={rev.featuredImageCredit}
            sourceName={rev.sourceName}
            sourceUrl={rev.sourceUrl}
            isDraftPreview
          />
          <div className="mt-6">
            <ArticleContentRenderer
              document={rev.structuredContent}
              resolveMediaUrl={(mediaId) => getProtectedMediaUrl(mediaId, { admin: isAdmin })}
            />
          </div>
        </div>
      )}
    </Layout>
  )
}
