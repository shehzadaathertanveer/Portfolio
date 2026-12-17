import fs from 'node:fs'
import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

const normalizeBase = (value) => {
  const trimmed = String(value ?? '').trim()
  if (!trimmed || trimmed === '/') return '/'
  return `/${trimmed.replace(/^\/+|\/+$/g, '')}/`
}

/**
 * GitHub Pages has no server-side rewrites, so deep links like
 * `/Portfolio/studio-7f3a9c` would 404. Copying the built index.html to
 * 404.html lets the SPA boot on any path (assets use the absolute Vite base),
 * and `.nojekyll` stops Jekyll from ignoring files/folders that start with `_`.
 */
const githubPagesFallback = () => {
  let outDir = ''
  return {
    name: 'github-pages-fallback',
    apply: 'build',
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir)
    },
    closeBundle() {
      const indexFile = path.join(outDir, 'index.html')
      if (!fs.existsSync(indexFile)) return
      fs.copyFileSync(indexFile, path.join(outDir, '404.html'))
      fs.writeFileSync(path.join(outDir, '.nojekyll'), '')
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')

  return {
    base: normalizeBase(env.VITE_BASE_PATH),
    plugins: [react(), tailwindcss(), githubPagesFallback()],
    server: {
      port: 5173,
      proxy: {
        '/api': {
          target: 'http://localhost:5000',
          changeOrigin: true,
        },
      },
    },
    preview: {
      port: 4173,
    },
  }
})
