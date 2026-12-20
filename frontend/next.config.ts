import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  eslint: {
    // ESLint runs in CI/editor, not during production build.
    // This avoids lint-only failures (no-explicit-any, unescaped apostrophes) blocking deployments.
    ignoreDuringBuilds: true,
  },
};

export default nextConfig;
