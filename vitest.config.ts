import { getViteConfig } from 'astro/config';

// Unit tests import the production modules directly (DX-02).
export default getViteConfig({
  test: {
    include: ['tests/unit/**/*.test.ts'],
    environment: 'node',
  },
});
