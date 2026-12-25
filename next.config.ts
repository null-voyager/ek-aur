import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The browser may only contact this app.
  async headers() {
    return [{ source: "/:path*", headers: [{ key: "Content-Security-Policy", value: "connect-src 'self' data: blob:" }] }];
  },
};
export default nextConfig;
