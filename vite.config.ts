import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {defineConfig, Plugin} from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function copyRootVanillaAssets(): Plugin {
  return {
    name: 'copy-root-vanilla-assets',
    writeBundle(options) {
      const outDir = options.dir || path.resolve(__dirname, 'dist');
      const rootDir = __dirname;
      const staticFiles = ['sound.js', 'voice.js', 'cards.js', 'vfx.js', 'ai.js', 'game.js', 'tournament.js', 'style.css', 'firebase-applet-config.json'];

      for (const file of staticFiles) {
        const srcPath = path.join(rootDir, file);
        if (fs.existsSync(srcPath)) {
          fs.copyFileSync(srcPath, path.join(outDir, file));
        }
      }

      for (const entry of fs.readdirSync(rootDir)) {
        if (/\.(jpg|jpeg|png|webp|gif|svg)$/i.test(entry)) {
          fs.copyFileSync(path.join(rootDir, entry), path.join(outDir, entry));
        }
      }
    },
  };
}

export default defineConfig(() => {
  return {
    root: '.',
    plugins: [copyRootVanillaAssets()],
    server: {
      port: 3000,
      host: '0.0.0.0',
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
