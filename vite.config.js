import fs from 'node:fs'
import { resolve } from 'path'
import { defineConfig } from 'vite'

const ngrokHosts = ['.ngrok-free.app', '.ngrok.app', '.ngrok.io', 'happy-kebab-swung.ngrok-free.dev']

function createCleanUrlMiddleware(baseDir) {
  return (req, _res, next) => {
    if (!req.url || (req.method !== 'GET' && req.method !== 'HEAD')) {
      return next()
    }
    const [pathname, query] = req.url.split('?')
    if (!pathname || pathname === '/' || pathname.includes('.')) {
      return next()
    }
    const cleanPath = pathname.replace(/\/+$/, '')
    if (!cleanPath) {
      return next()
    }
    const htmlCandidate = resolve(baseDir, `${cleanPath.slice(1)}.html`)
    if (fs.existsSync(htmlCandidate)) {
      req.url = `${cleanPath}.html${query ? `?${query}` : ''}`
    }
    return next()
  }
}

function cleanUrlsPlugin() {
  return {
    name: 'capsidian-clean-urls',
    configureServer(server) {
      server.middlewares.use(createCleanUrlMiddleware(__dirname))
    },
    configurePreviewServer(server) {
      server.middlewares.use(createCleanUrlMiddleware(resolve(__dirname, 'dist')))
    },
  }
}

const blogInputs = {}
if (fs.existsSync(resolve(__dirname, 'blog.html'))) {
  blogInputs.blog = resolve(__dirname, 'blog.html')
}
const blogDir = resolve(__dirname, 'blog')
if (fs.existsSync(blogDir)) {
  for (const file of fs.readdirSync(blogDir)) {
    if (file.endsWith('.html')) {
      const name = `blog-${file.replace(/\.html$/, '')}`
      blogInputs[name] = resolve(blogDir, file)
    }
  }
}

export default defineConfig({
  plugins: [cleanUrlsPlugin()],
  server: {
    allowedHosts: ngrokHosts,
  },
  preview: {
    allowedHosts: ngrokHosts,
  },
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        vi: resolve(__dirname, 'vi.html'),
        privacy: resolve(__dirname, 'privacy.html'),
        terms: resolve(__dirname, 'terms.html'),
        support: resolve(__dirname, 'support.html'),
        ...blogInputs,
      },
    },
  },
})
