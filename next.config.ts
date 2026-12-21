import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // Las fotos se suben de a una, hasta 4 MB cada una (ver lib/fotos.ts).
    serverActions: { bodySizeLimit: "5mb" },
  },
  images: {
    // Las fotos que suben ellas viven en Vercel Blob.
    remotePatterns: [
      { protocol: "https", hostname: "*.public.blob.vercel-storage.com" },
    ],
  },
};

export default nextConfig;
