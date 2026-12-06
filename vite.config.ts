import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { viteSingleFile } from 'vite-plugin-singlefile'
import fs from 'node:fs'
import path from 'node:path'

function githubRootStaticPlugin(): Plugin {
  return {
    name: 'github-root-static-entry',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = req.url?.split('?')[0]
        if (url === '/' || url === '/index.html') {
          try {
            const rawHtml = fs.readFileSync(
              path.resolve(__dirname, 'app.html'),
              'utf-8'
            )
            const transformed = await server.transformIndexHtml(req.url || '/', rawHtml)
            res.statusCode = 200
            res.setHeader('Content-Type', 'text/html')
            res.end(transformed)
            return
          } catch (err) {
            next(err)
            return
          }
        }
        next()
      })
    },
    closeBundle() {
      const distApp = path.resolve(__dirname, 'dist/app.html')
      const distIndex = path.resolve(__dirname, 'dist/index.html')
      const rootIndex = path.resolve(__dirname, 'index.html')
      if (fs.existsSync(distApp)) {
        const html = fs.readFileSync(distApp, 'utf-8')
        fs.writeFileSync(distIndex, html, 'utf-8')
        fs.writeFileSync(rootIndex, html, 'utf-8')
        fs.unlinkSync(distApp)
      }
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), viteSingleFile(), githubRootStaticPlugin()],
  build: {
    outDir: 'dist',
    assetsInlineLimit: 100000000,
    rollupOptions: {
      input: path.resolve(__dirname, 'app.html'),
    },
  },
})
