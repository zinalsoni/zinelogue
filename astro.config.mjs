import { defineConfig } from 'astro/config';

// The publishing workflow passes the live address in. Locally these are empty.
export default defineConfig({
  site: process.env.SITE_URL || undefined,
  base: process.env.BASE_PATH || '/',
  devToolbar: { enabled: false },
});
