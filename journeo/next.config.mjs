/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  // output: 'export', // Outputs a Single-Page Application (SPA).
  // distDir: './dist', // Changes the build output directory to `./dist/`.
  images: {
        // Photos come from Wikimedia's CDN already sized (640-960 px), so the
        // browser loads them directly instead of every app server fetching
        // and resizing them, which costs CPU and trips Wikimedia rate limits.
        unoptimized: true,
        remotePatterns: [
            {
                protocol: "https",
                hostname: "**",
                //pathname: "/**",
            },
        ],
    },
}
 
export default nextConfig
