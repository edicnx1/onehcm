/** @type {import('next').NextConfig} */
const nextConfig = {
  // Disable telemetry
  env: {
    NEXT_TELEMETRY_DISABLED: '1',
  },
  
  // Configure images for external domains
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'ui-avatars.com',
      },
      {
        protocol: 'https',
        hostname: 'api.dicebear.com',
      },
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
    ],
  },
  
  // Configure webpack for better Docker compatibility
  webpack: (config, { isServer, dev }) => {
    // Increase timeout for chunk loading in development
    if (dev) {
      config.watchOptions = {
        ...config.watchOptions,
        poll: 1000, // Check for changes every second
        aggregateTimeout: 300, // Delay before rebuilding
      };
      config.cache = false;
    }
    
    // Fix for clipboard error
    if (!isServer) {
      // Provide a fallback for clipboard API
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        net: false,
        tls: false,
        child_process: false,
      };
    }
    
    return config;
  },
  
  // Increase timeout for static generation
  staticPageGenerationTimeout: 120,
  
  // Configure output for better Docker support
  output: 'standalone',
  
  experimental: {
    optimizeCss: false,
  },

  // Proxy API requests to bypass CORS and Cookie issues in development
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: 'https://seeg-backend.onrender.com/:path*',
      },
    ];
  },
}

module.exports = nextConfig