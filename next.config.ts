import type { NextConfig } from "next";

type RemotePattern = NonNullable<
  NonNullable<NextConfig["images"]>["remotePatterns"]
>[number];

function parseR2PublicUrl(): URL | null {
  const rawR2Url = process.env.R2_PUBLIC_URL?.trim();
  if (!rawR2Url) return null;
  try {
    return new URL(rawR2Url);
  } catch {
    console.warn(
      `[next.config.ts] Ignoring invalid R2_PUBLIC_URL value: "${rawR2Url}"`
    );
    return null;
  }
}

function buildImageRemotePatterns(): RemotePattern[] {
  const patterns: RemotePattern[] = [
    {
      protocol: "https",
      hostname: "res.cloudinary.com",
    },
  ];

  const parsed = parseR2PublicUrl();
  if (parsed) {
    const protocol: "http" | "https" =
      parsed.protocol === "http:" ? "http" : "https";
    const hostname = parsed.hostname;
    const port = parsed.port || undefined;
    const basePath = parsed.pathname.replace(/\/+$/, "");
    const pathname = basePath ? `${basePath}/**` : "/**";

    const alreadyIncluded = patterns.some(
      (pattern) =>
        !(pattern instanceof URL) &&
        pattern.hostname === hostname &&
        pattern.protocol === protocol &&
        (pattern.port ?? undefined) === port
    );

    if (hostname && !alreadyIncluded) {
      patterns.push({
        protocol,
        hostname,
        ...(port ? { port } : {}),
        pathname,
      });
    }
  }

  return patterns;
}

function buildContentSecurityPolicy(): string {
  const isProd = process.env.NODE_ENV === "production";
  const r2Url = parseR2PublicUrl();
  const r2Origin = r2Url ? r2Url.origin : "";

  const imgSources = [
    "'self'",
    "data:",
    "blob:",
    "https://res.cloudinary.com",
    ...(r2Origin ? [r2Origin] : []),
  ].join(" ");

  const connectSources = [
    "'self'",
    ...(r2Origin ? [r2Origin] : []),
  ].join(" ");

  const scriptSources = isProd
    ? "'self' 'unsafe-inline'"
    : "'self' 'unsafe-inline' 'unsafe-eval'";

  const directives = [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "frame-ancestors 'none'",
    "form-action 'self'",
    `script-src ${scriptSources}`,
    "style-src 'self' 'unsafe-inline'",
    "font-src 'self' data:",
    `img-src ${imgSources}`,
    `connect-src ${connectSources}`,
    "media-src 'self' blob:",
  ];

  return directives.join("; ");
}

const nextConfig: NextConfig = {
  images: {
    remotePatterns: buildImageRemotePatterns(),
  },
  async headers() {
    const isProd = process.env.NODE_ENV === "production";
    const securityHeaders = [
      {
        key: "X-Frame-Options",
        value: "DENY",
      },
      {
        key: "X-Content-Type-Options",
        value: "nosniff",
      },
      {
        key: "Referrer-Policy",
        value: "strict-origin-when-cross-origin",
      },
      {
        key: "Permissions-Policy",
        value: "camera=(self), microphone=(), geolocation=()",
      },
      {
        key: "Content-Security-Policy",
        value: buildContentSecurityPolicy(),
      },
      ...(isProd
        ? [
            {
              key: "Strict-Transport-Security",
              value: "max-age=31536000; includeSubDomains",
            },
          ]
        : []),
    ];

    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
