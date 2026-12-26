import type { NextConfig } from "next";

// Static export: `npm run build` writes plain files to out/,
// which any static host (or Dokploy, Netlify, GitHub Pages) can serve.
const nextConfig: NextConfig = {
  output: "export",
  // /goal/ -> goal/index.html, so plain static hosts serve it without rewrites.
  trailingSlash: true,
};

export default nextConfig;
