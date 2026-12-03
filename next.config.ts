import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Site estático (out/): sem código de servidor; o navegador fala direto com o Supabase.
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  // .map gerados para o deploy enviar ao Sentry; o workflow apaga do out/ antes de publicar.
  productionBrowserSourceMaps: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
