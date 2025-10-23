import { defineConfig } from 'vite'

export default defineConfig({
  base: './', // Use relative paths for assets
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    target: 'node14',
    rollupOptions: {
      external: [
        'electron',
        'fs',
        'path',
        'crypto',
        'events',
        'util',
        'assert',
        'stream',
        'buffer',
        'process',
        'net',
        'tls',
        'url',
        'querystring',
        'worker_threads',
        'node:fs',
        'node:path',
        'node:crypto',
        'node:events',
        'node:util',
        'node:assert',
        'node:stream',
        'node:buffer',
        'node:process',
        'node:http',
        'node:https',
        'node:zlib',
        'node:net',
        'node:tls',
        'node:url',
        'node:querystring',
        'node:worker_threads',
        'node:os',
        'node:stream/web',
        // Common Node.js packages that need to run in main process
        'ldapjs',
        'activedirectory2',
        'auth0',
        'openid-client',
        'node-fetch',
        'jsonwebtoken',
        'bcryptjs',
        'electron-store',
        'chokidar',
        'uuid'
      ]
    }
  },
  server: {
    port: 5173
  },
  define: {
    global: 'globalThis',
  }
})