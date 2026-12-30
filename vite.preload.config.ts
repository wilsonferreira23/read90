import { defineConfig } from 'vite'

// Preload em sandbox só aceita CommonJS.
export default defineConfig({
  build: {
    ssr: 'src/preload/index.ts',
    outDir: 'out/preload',
    emptyOutDir: true,
    rollupOptions: { external: ['electron'], output: { format: 'cjs', entryFileNames: 'index.cjs' } },
  },
  ssr: { noExternal: true },
})
