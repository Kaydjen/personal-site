import { defineConfig, fontProviders } from 'astro/config';

export default defineConfig({
  output: 'static',
  fonts: [
    {
      provider: fontProviders.google(),
      name: 'Source Code Pro',
      cssVariable: '--font-source-code-pro',
      weights: ['400 700'],
      styles: ['normal'],
    },
  ],
});
