import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:4000',
        changeOrigin: true,
      },
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/test/setup.js',
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html', 'json-summary'],
      include: ['src/**/*.{js,jsx}'],
      exclude: [
        'src/main.jsx',
        'src/test/**',
        'src/components/PanelSolicitudes.jsx',
        'src/components/CandidatosRecientes.jsx',
        'src/components/EncabezadoRegistro.jsx',
        'src/components/ComprobantePostulacion.jsx',
        'src/components/BannerEstadoBackend.jsx',
        'src/utils/columnasTabla.js',
      ],
    },
  },
})
