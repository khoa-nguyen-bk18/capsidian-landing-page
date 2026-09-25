import { resolve } from 'path'
import { defineConfig } from 'vite'

const ngrokHosts = ['.ngrok-free.app', '.ngrok.app', '.ngrok.io','happy-kebab-swung.ngrok-free.dev']

export default defineConfig({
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
        privacy: resolve(__dirname, 'privacy.html'),
        terms: resolve(__dirname, 'terms.html'),
        support: resolve(__dirname, 'support.html'),
      },
    },
  },
})
