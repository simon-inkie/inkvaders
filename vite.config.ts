import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    port: 5000,
    host: true // Allow external connections for Pi testing
  },
  build: {
    outDir: 'dist',
    sourcemap: true
  },
  define: {
    'process.env': {
      VITE_API_BASE: "http://localhost:3000",
      VITE_API_BASE_PROD: "http://localhost:3000",
      VITE_USE_MOCK_API: "false", // Set to "true" to use mock API
      VITE_BUILD_VERSION: "0.1",
      VITE_ORIENTATION: "landscape",
      VITE_MOUSE_CONTROLS: "false"
    }
  },
  publicDir: 'public'
});
