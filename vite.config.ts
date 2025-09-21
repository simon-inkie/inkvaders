import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    port: 3000,
    host: true // Allow external connections for Pi testing
  },
  build: {
    outDir: 'dist',
    sourcemap: true
  },
  define: {
    'process.env': {
      VITE_API_BASE: "http://localhost:3001",
      VITE_BUILD_VERSION: "0.1",
      VITE_ORIENTATION: "landscape",
      VITE_MOUSE_CONTROLS: "false"
    }
  },
  publicDir: 'public'
});
