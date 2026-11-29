import { defineConfig } from 'astro/config';

const githubPages = process.env.DEUTSCHKURS_GITHUB_PAGES === 'true';
const designLab = process.env.DEUTSCHKURS_DESIGN_LAB === 'true';

export default defineConfig({
  output: 'static',
  trailingSlash: 'always',
  ...(designLab && { devToolbar: { enabled: false } }),
  integrations: designLab ? [{
    name: 'deutschkurs-design-lab',
    hooks: {
      'astro:config:setup': ({ command, injectRoute }) => {
        if (command === 'dev') {
          injectRoute({ pattern: '/design-lab', entrypoint: './src/design-lab/DesignLab.astro' });
          injectRoute({ pattern: '/design-system', entrypoint: './src/design-system/Playground.astro' });
        }
      },
    },
  }] : [],
  ...(githubPages && {
    site: 'https://kirillpokazhet-commits.github.io',
    base: '/deutsch',
  }),
});
