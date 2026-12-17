import { execFile } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { promisify } from 'node:util';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const execFileAsync = promisify(execFile);

function localCollectorPlugin(): Plugin {
  return {
    name: 'ahnorch-local-collector',
    configureServer(server) {
      server.middlewares.use('/__ahnorch/collect', async (req, res, next) => {
        if (req.method !== 'POST') {
          next();
          return;
        }

        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        try {
          const root = server.config.root;
          const { stdout, stderr } = await execFileAsync('node', ['collector/run.ts'], {
            cwd: root,
            env: process.env,
            timeout: 120_000,
          });
          const raw = await readFile(resolve(root, 'data', 'concerts.json'), 'utf-8');
          const snapshot = JSON.parse(raw);
          res.statusCode = 200;
          res.end(JSON.stringify({ ok: true, snapshot, log: `${stdout}\n${stderr}`.trim() }));
        } catch (err) {
          const message = err instanceof Error ? err.message : String(err);
          res.statusCode = 500;
          res.end(JSON.stringify({ ok: false, error: message }));
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), localCollectorPlugin()],
  // Relative base works for both local preview and https://<user>.github.io/AhnOrch/
  base: './',
});
