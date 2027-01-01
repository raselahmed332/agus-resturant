import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: process.env.GITHUB_PAGES === 'true' ? '/agus-resturant/' : '/',
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        // Stable (unhashed) font filenames so index.html can preload the
        // critical woff2 files; everything else keeps content hashes.
        assetFileNames: (assetInfo) =>
          /\.(woff2?|ttf|otf)$/.test(assetInfo.name || '')
            ? 'assets/[name][extname]'
            : 'assets/[name]-[hash][extname]',
      },
    },
  },
  server: {
    port: 5173,
    open: false,
  },
})
