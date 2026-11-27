import type { NextConfig } from "next";

// Content Security Policy, REPORT-ONLY for now: the browser logs what it would block (see the console) but blocks nothing.
// Next.js writes small inline scripts and styles, so 'unsafe-inline' is allowed until a nonce-based policy is set up in proxy.ts.
// connect-src and img-src allow https: because the browser uploads photos straight to storage and shows signed storage links.
// Once the console is clean on every page, change the header name to "Content-Security-Policy" to enforce it.
const isDev = process.env.NODE_ENV === "development";
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data: https:",
  "media-src 'self' blob: https:",
  "font-src 'self' data:",
  "connect-src 'self' https:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

// Headers every page gets. The pages are never meant to be framed, so framing is refused, and the browser must trust the declared file type.
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Content-Security-Policy-Report-Only", value: contentSecurityPolicy },
];

const nextConfig: NextConfig = {
  // Do not announce the framework in an "x-powered-by" header.
  poweredByHeader: false,
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // The /api answers depend on who is signed in (the cookie), so no cache or shared proxy may keep a copy.
      { source: "/api/:path*", headers: [{ key: "Cache-Control", value: "private, no-store" }] },
    ];
  },
};

export default nextConfig;
