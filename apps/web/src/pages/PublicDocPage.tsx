import { useEffect, useState } from 'react'
import { Helmet } from 'react-helmet'
import { useParams } from 'react-router-dom'
import MarkdownPreview from '../components/MarkdownPreview'
import type { PublicDoc } from '../types'
import { excerpt, formatDate } from '../utils'

export default function PublicDocPage() {
  const { slug } = useParams()
  const [doc, setDoc] = useState<PublicDoc | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isError, setIsError] = useState(false)

  useEffect(() => {
    fetch(`${import.meta.env.VITE_API_URL}/api/public/${slug}`)
      .then((res) => {
        if (!res.ok) throw new Error('not found')
        return res.json()
      })
      .then(setDoc)
      .catch(() => setIsError(true))
      .finally(() => setIsLoading(false))
  }, [slug])

  if (isLoading) return <div className="p-8 text-gray-500">Loading...</div>
  if (isError || !doc) {
    return (
      <div className="mx-auto max-w-2xl p-8">
        <Helmet>
          <title>Page not found | powerdocs</title>
        </Helmet>
        <h1 className="text-xl font-semibold text-gray-900">This page does not exist</h1>
        <p className="mt-2 text-gray-600">It may have been unpublished.</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-white">
      <Helmet>
        <title>{doc.title} | powerdocs</title>
        <meta name="description" content={excerpt(doc.content, 155)} />
        <meta property="og:title" content={doc.title} />
      </Helmet>
      <main className="mx-auto max-w-2xl px-6 py-12">
        <h1 className="mb-2 text-3xl font-bold text-gray-900">{doc.title}</h1>
        <p className="mb-8 text-sm text-gray-500">
          {doc.author} · {formatDate(doc.updatedAt)}
        </p>
        <MarkdownPreview source={doc.content} />
      </main>
    </div>
  )
}
