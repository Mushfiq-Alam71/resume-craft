import { existsSync } from 'node:fs'
import { join, resolve, sep } from 'node:path'
import { app } from './app'

const port = Number(process.env.PORT ?? 8787)
const distDir = resolve('dist')

// In production the server also hosts the built SPA.
if (existsSync(join(distDir, 'index.html'))) {
  const indexFile = Bun.file(join(distDir, 'index.html'))

  app.get('*', async (c) => {
    const pathname = decodeURIComponent(new URL(c.req.url).pathname)
    if (pathname.startsWith('/api/')) return c.notFound()

    const target = resolve(join(distDir, pathname))
    const insideDist = target.startsWith(distDir + sep)
    if (insideDist) {
      const file = Bun.file(target)
      if (await file.exists()) return new Response(file)
    }

    return new Response(indexFile, { headers: { 'content-type': 'text/html; charset=utf-8' } })
  })
}

const server = Bun.serve({ port, fetch: app.fetch })

console.log(`ResumeCraft API listening on ${server.url}`)
