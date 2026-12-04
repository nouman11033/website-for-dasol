import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // This folder sits beside other projects; keep Turbopack to this one.
  // The API token is deliberately not listed under `env`: server code reads it
  // at request time, so it is never baked into a bundle.
  turbopack: { root: __dirname },
};

export default nextConfig;
