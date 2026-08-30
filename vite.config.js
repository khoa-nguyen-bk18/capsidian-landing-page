import { defineConfig } from 'vite'

const ngrokHosts = ['.ngrok-free.app', '.ngrok.app', '.ngrok.io','happy-kebab-swung.ngrok-free.dev']

export default defineConfig({
  server: {
    allowedHosts: ngrokHosts,
  },
  preview: {
    allowedHosts: ngrokHosts,
  },
})
