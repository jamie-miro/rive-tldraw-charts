import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import fs from 'node:fs'
import path from 'node:path'

function rivFilesPlugin(): Plugin {
  return {
    name: 'riv-files-api',
    configureServer(server) {
      server.middlewares.use('/api/riv-files', (_req, res) => {
        const publicDir = path.resolve(__dirname, 'public')
        const files = fs.readdirSync(publicDir).filter((f) => f.endsWith('.riv'))
        res.setHeader('Content-Type', 'application/json')
        res.end(JSON.stringify(files))
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), rivFilesPlugin()],
  server: {
    port: 4000,
  },
})
