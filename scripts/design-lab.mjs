import { dev } from 'astro';

process.env.DEUTSCHKURS_DESIGN_LAB = 'true';
process.env.DEUTSCHKURS_GITHUB_PAGES = 'false';
process.env.ASTRO_TELEMETRY_DISABLED = '1';

const host = '127.0.0.1';
const port = Number(process.env.DEUTSCHKURS_DESIGN_PORT ?? 4390);
const server = await dev({
  server: { host, port },
  vite: { server: { strictPort: true } },
});

if (server.address.port !== port) {
  await server.stop();
  throw new Error(`Design Lab requires port ${port}.`);
}

console.log(`Design Lab: http://${host}:${port}/design-lab/`);
console.log(`Design System: http://${host}:${port}/design-system/`);
