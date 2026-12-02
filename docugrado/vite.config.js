import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// base: './' hace que los archivos se busquen con rutas relativas.
// Así el proyecto funciona igual en Vercel, Netlify o GitHub Pages (aunque esté en una subcarpeta).
export default defineConfig({
  plugins: [vue()],
  base: './'
})
