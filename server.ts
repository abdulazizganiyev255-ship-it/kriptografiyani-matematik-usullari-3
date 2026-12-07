import express, { type Request, type Response } from 'express'
import path from 'node:path'
import { readdirSync, readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { fileURLToPath } from 'node:url'
import { createApiApp } from './server/apiApp.js'

async function startServer() {
  const app = createApiApp()
  const __dirname = path.dirname(fileURLToPath(import.meta.url))
  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist')
    // Match typical production CDN delivery for built text assets. API routes are unchanged.
    const assetsDir = path.join(distDir, 'assets')
    const compressedAssets = new Map(
      readdirSync(assetsDir).filter(name => /\.(js|css)$/.test(name)).map(name => [
        '/' + name, { type: path.extname(name), bytes: gzipSync(readFileSync(path.join(assetsDir, name))) },
      ]),
    )
    app.use('/assets', (req, res, next) => {
      const asset = compressedAssets.get(req.path)
      if (!asset || !['GET', 'HEAD'].includes(req.method)) return next()
      res.vary('Accept-Encoding')
      if (req.acceptsEncodings('gzip', 'identity') !== 'gzip') return next()
      res.type(asset.type).set('Content-Encoding', 'gzip').set('Cache-Control', 'public, max-age=31536000, immutable').send(asset.bytes)
    })
    app.use(express.static(distDir))
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'))
    })
  } else {
    const { createServer: createViteServer } = await import('vite')
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    })
    app.use(vite.middlewares)
  }

  const port = Number(process.env.PORT ?? 3000)
  app.listen(port, '0.0.0.0', () => {
    console.log(`PrimeGuard server listening on http://0.0.0.0:${port}`)
  })
}

startServer().catch(err => {
  console.error('Failed to start server:', err)
  process.exit(1)
})
