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
  images: {
    remotePatterns,
    formats: ["image/webp"],
    qualities: [65, 75],
    minimumCacheTTL: 86400,
  },
};

export default nextConfig;
