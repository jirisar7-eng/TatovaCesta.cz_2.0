import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    build: {
      // Žádné sourcemapy do produkce: zdrojový kód se z prohlížeče
      // nesmí dát zpětně složit.
      sourcemap: false,
      rollupOptions: {
        output: {
          // Neutrální názvy souborů jen z hashe obsahu. Z přímého
          // odkazu na asset nesmí být poznat, co uvnitř je (dřív
          // např. /assets/UserDashboard-<hash>.js prozrazoval
          // strukturu aplikace). Prefix rozlišuje jen druh souboru:
          // a = vstup, c = chunk, f = ostatní asset (CSS, obrázky).
          // Pozn.: prohlížeč si assety stahovat musí, takže odkazy
          // nejdou skrýt úplně — obfuskace názvů jen odstraňuje
          // sémantiku, skutečnou ochranou je autorizace na API.
          entryFileNames: 'assets/a-[hash].js',
          chunkFileNames: 'assets/c-[hash].js',
          assetFileNames: 'assets/f-[hash][extname]',
          manualChunks: (id: string) => {
            if (id.includes('node_modules/@measured/puck')) return 'puck';
            if (id.includes('node_modules/leaflet') || id.includes('node_modules/react-leaflet')) return 'maps';
            if (id.includes('node_modules/react') || id.includes('node_modules/react-dom')) return 'react';
            return undefined;
          },
        },
      },
    },
    server: {
      host: '0.0.0.0',
      allowedHosts: ['tatovacesta.cz', 'dev3.tatovacesta.cz', '.run.app', 'localhost'],
      proxy: {
        '/api': {
          target: 'http://localhost:3000',
          changeOrigin: true,
          secure: false,
        }
      },
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
