import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The browser may only contact this app. This also blocks usage logging built into the pose library.
  async headers() {
    return [{ source: "/:path*", headers: [{ key: "Content-Security-Policy", value: "connect-src 'self' data: blob:" }] }];
  },
};
export default nextConfig;
