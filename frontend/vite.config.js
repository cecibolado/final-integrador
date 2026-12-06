import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  test: {
    // Simula un navegador (DOM) dentro de Node para renderizar componentes
    environment: 'jsdom',
    // Permite usar describe, it, expect sin importarlos (igual que en Jest)
    globals: true,
    // Archivo que se ejecuta antes de cada archivo de prueba
    setupFiles: './src/setupTests.js',
  },
})
