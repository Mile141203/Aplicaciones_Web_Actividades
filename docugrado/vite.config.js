import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// base: './' hace que los archivos se busquen con rutas relativas.

export default defineConfig({
  plugins: [vue()],
  base: './'
})
