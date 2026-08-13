import type { NextConfig } from "next";

// A conservative, low-risk header set — safe to ship without the kind of
// page-by-page testing a strict Content-Security-Policy would need (Next.js
// injects its own inline hydration scripts, so a real CSP needs a
// nonce threaded through middleware + every <Script>, which is a larger,
// separate change). These headers don't touch what the app is allowed to
// load, only how browsers are allowed to embed/interpret it.
const securityHeaders = [
  // Financial pages (login, withdraw, admin approvals) must never render
  // inside another site's <iframe> — that's the whole clickjacking setup.
  { key: "X-Frame-Options", value: "DENY" },
  // Stops a browser from executing/rendering a response as a different
  // content type than what the server declared (MIME-sniffing attacks).
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Don't leak the full referring URL (which can contain tokens/ids in the
  // path) to third-party origins when a link on this site is followed out.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // This app doesn't use any of these browser features; say so explicitly.
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  // No-op over plain HTTP (browsers ignore it), enforces HTTPS once deployed there.
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
];

const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
