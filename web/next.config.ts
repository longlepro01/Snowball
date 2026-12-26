import type { NextConfig } from "next";

// Static export: `npm run build` writes plain files to out/,
// which any static host (or Dokploy, Netlify, GitHub Pages) can serve.
const nextConfig: NextConfig = {
  output: "export",
};

export default nextConfig;
