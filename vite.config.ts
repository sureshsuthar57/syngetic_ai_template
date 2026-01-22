import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  // Load env file based on `mode` in the current working directory.
  const env = loadEnv(mode, process.cwd(), '');

  return {
    server: {
      host: "::",
      port: 8080,
      allowedHosts:["abdiel-heliotypic-norah.ngrok-free.dev","*","192.168.0.24","0.0.0.0"]
    },
    plugins: [
      react(),
      mode === 'development' &&
      componentTagger(),
    ].filter(Boolean),
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
    },
    define: {
      'process.env': {},
    },
    // Expose environment variables to the client
    envPrefix: 'VITE_',
    build: {
      rollupOptions: {
        output: {
          manualChunks: {
            vendor: ['react', 'react-dom'],
            ui: ['@radix-ui/react-dialog', '@radix-ui/react-dropdown-menu', '@radix-ui/react-tabs', '@radix-ui/react-select'],
            charts: ['recharts'],
            flow: ['@xyflow/react'],
            utils: ['axios', 'clsx', 'tailwind-merge', 'class-variance-authority'],
            redux: ['@reduxjs/toolkit', 'react-redux', 'redux-persist'],
            routing: ['react-router-dom'],
            forms: ['react-hook-form', '@hookform/resolvers', 'zod']
          }
        }
      }
    }
  };
});
