import 'dotenv/config'
import bcrypt from 'bcryptjs'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

const demoPassword = process.env.DEMO_PASSWORD ?? 'demo-pass-2026'

const caching = `# Caching strategy

We cache everything forever. Then we regret it.

## What we cache today

- Rendered doc pages, keyed by slug
- The list of folders per user
- Comment counts

## Proposal

Move to a short TTL for rendered pages and invalidate on publish. Folder lists change rarely, so they can keep a longer TTL.

Cache keys include the doc revision, so a restore never serves stale content.
`

const onboarding = `# Onboarding checklist

A short list for the first week.

1. Get access to the repository and the staging environment.
2. Read the product overview and try the editor.
3. Write a doc, publish it and open the public link.
4. Leave a comment on a teammate's doc.

## Who to ask

Questions about the editor go to the product channel. Questions about access go to your manager.
`

const errors = `# API error format

Every error response has the same shape:

\`\`\`json
{ "error": "Human readable message" }
\`\`\`

## Status codes

- 400 for bad input
- 401 when there is no session
- 404 when the doc does not exist or belongs to someone else

We do not return stack traces. They go to the server log.
`

const planning = `# Q1 planning notes

Rough notes from the planning session.

- Ship the public pages
- Look into slow first load on mobile
- Decide what to do about doc history

Nothing is decided yet.
`

async function main() {
  await prisma.user.deleteMany({ where: { email: { in: ['demo@powerdocs.local', 'sam@powerdocs.local'] } } })

  const passwordHash = await bcrypt.hash(demoPassword, 10)
  const demo = await prisma.user.create({
    data: { email: 'demo@powerdocs.local', name: 'Demo', passwordHash, avatar: '🦊', commentColor: 'yellow' },
  })
  const sam = await prisma.user.create({
    data: { email: 'sam@powerdocs.local', name: 'Sam', passwordHash, avatar: '🐙', commentColor: 'blue' },
  })

  const engineering = await prisma.folder.create({ data: { name: 'Engineering', userId: demo.id } })
  const product = await prisma.folder.create({ data: { name: 'Product', userId: demo.id } })

  async function makeDoc(
    title: string,
    content: string,
    folderId: number | null,
    drafts: string[],
    extra: { published?: boolean; slug?: string } = {},
  ) {
    const doc = await prisma.doc.create({
      data: { title, content, folderId, userId: demo.id, ...extra },
    })
    // older versions first, then the current one
    const versions = [...drafts, content]
    for (let i = 0; i < versions.length; i++) {
      await prisma.revision.create({
        data: {
          docId: doc.id,
          title,
          content: versions[i],
          createdAt: new Date(Date.now() - (versions.length - i) * 3_600_000),
        },
      })
    }
    return doc
  }

  const cachingDoc = await makeDoc('Caching strategy', caching, engineering.id, [
    '# Caching strategy\n\nWe cache everything forever.\n',
    '# Caching strategy\n\nWe cache everything forever. Then we regret it.\n\n## What we cache today\n\n- Rendered doc pages\n',
  ])
  const onboardingDoc = await makeDoc('Onboarding checklist', onboarding, product.id, ['# Onboarding checklist\n\nDraft in progress.\n'], {
    published: true,
    slug: 'onboarding-checklist',
  })
  const errorsDoc = await makeDoc('API error format', errors, engineering.id, [
    '# API error format\n\nEvery error has a message.\n',
  ])
  await makeDoc('Q1 planning notes', planning, null, [])

  const at = (text: string, quote: string) => text.indexOf(quote)

  async function comment(
    docId: number,
    authorId: number,
    text: string,
    quote: string,
    body: string,
    status = 'open',
    minutesAgo = 90,
  ) {
    return prisma.comment.create({
      data: {
        docId,
        authorId,
        body,
        status,
        anchorQuote: quote,
        anchorOffset: Math.max(0, at(text, quote)),
        createdAt: new Date(Date.now() - minutesAgo * 60_000),
      },
    })
  }

  async function reply(docId: number, parentId: number, authorId: number, body: string, minutesAgo: number) {
    return prisma.comment.create({
      data: { docId, parentId, authorId, body, createdAt: new Date(Date.now() - minutesAgo * 60_000) },
    })
  }

  const c1 = await comment(cachingDoc.id, sam.id, caching, 'We cache everything forever.', 'Forever is a strong word. Can we say what the TTL actually is?', 'open', 120)
  await reply(cachingDoc.id, c1.id, demo.id, 'Fair. I will put real numbers in the proposal.', 100)
  await reply(cachingDoc.id, c1.id, sam.id, 'Thanks, that helps.', 30)

  await comment(cachingDoc.id, sam.id, caching, 'invalidate on publish', 'Do we also invalidate when a doc is unpublished?', 'open', 45)
  await comment(cachingDoc.id, demo.id, caching, 'Comment counts', 'Is this per doc or per user?', 'resolved', 200)
  // the quoted sentence was rewritten after this comment, so it no longer matches
  await prisma.comment.create({
    data: {
      docId: cachingDoc.id,
      authorId: sam.id,
      body: 'We should mention the CDN here too.',
      anchorQuote: 'The CDN keeps pages for a day.',
      anchorOffset: 140,
      createdAt: new Date(Date.now() - 600 * 60_000),
    },
  })

  await comment(onboardingDoc.id, sam.id, onboarding, 'Write a doc, publish it and open the public link.', 'Nice, this is the part people skip.', 'open', 300)
  await comment(errorsDoc.id, sam.id, errors, '404 when the doc does not exist or belongs to someone else', 'Should this be 403 for docs owned by someone else?', 'open', 60)
  await prisma.docRead.create({ data: { userId: demo.id, docId: onboardingDoc.id, readAt: new Date() } })

  console.log('Seeded demo@powerdocs.local with 4 docs')
}

main()
  .catch((err) => {
    console.error(err)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
