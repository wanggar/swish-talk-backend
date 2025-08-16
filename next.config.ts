import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // Handle large file uploads
    serverComponentsExternalPackages: []
  },
  // Increase body size limit for video uploads
  api: {
    bodyParser: {
      sizeLimit: '2gb',
    },
    responseLimit: false,
  },
  serverRuntimeConfig: {
    // Increase max request size
    maxRequestSize: '2gb',
  },
  // Handle large uploads in production
  webpack: (config: any) => {
    return config;
  },
};

export default nextConfig;
