import { defineConfig } from 'astro/config';

const githubPages = process.env.DEUTSCHKURS_GITHUB_PAGES === 'true';

export default defineConfig({
  output: 'static',
  trailingSlash: 'always',
  ...(githubPages && {
    site: 'https://kirillpokazhet-commits.github.io',
    base: '/deutsch',
  }),
});
