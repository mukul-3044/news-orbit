const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;

const remotePatterns = supabaseUrl
  ? [{
      protocol: new URL(supabaseUrl).protocol.replace(":", ""),
      hostname: new URL(supabaseUrl).hostname,
      port: new URL(supabaseUrl).port,
      pathname: "/storage/v1/object/public/**",
    }]
  : [];

const nextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
      ],
    }, {
      source: "/admin/:path*",
      headers: [{ key: "X-Frame-Options", value: "SAMEORIGIN" }],
    }];
  },
  images: {
    remotePatterns,
    formats: ["image/webp"],
    qualities: [65, 75],
    minimumCacheTTL: 86400,
  },
};

export default nextConfig;
