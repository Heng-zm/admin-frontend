import { defineConfig } from 'vite';

// This project intentionally avoids @vitejs/plugin-react so npm install does not
// need Babel/@babel/parser. Vite/esbuild can compile TSX with React's automatic
// JSX runtime using tsconfig "jsx": "react-jsx".
export default defineConfig({
  server: {
    host: '0.0.0.0',
    port: 5173,
    strictPort: false,
  },
  preview: {
    host: '0.0.0.0',
    port: 4173,
  },
  build: {
    target: 'es2020',
    sourcemap: false,
    chunkSizeWarningLimit: 1200,
  },
});
