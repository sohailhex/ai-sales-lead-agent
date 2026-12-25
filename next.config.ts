import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // PGlite loads WebAssembly files from disk, so Next.js must not bundle it.
  serverExternalPackages: ['@electric-sql/pglite', '@electric-sql/pglite-pgvector'],
  // Make sure the sample documents and SQL schema are included when deployed.
  outputFileTracingIncludes: { '/**': ['./data/docs/**', './supabase/schema.sql'] },
};

export default nextConfig;
