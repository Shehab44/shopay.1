import type { NextConfig } from "next";

type RemotePattern = NonNullable<
  NonNullable<NextConfig["images"]>["remotePatterns"]
>[number];

function buildImageRemotePatterns(): RemotePattern[] {
  const patterns: RemotePattern[] = [
    {
      protocol: "https",
      hostname: "res.cloudinary.com",
    },
  ];

  const rawR2Url = process.env.R2_PUBLIC_URL?.trim();
  if (rawR2Url) {
    try {
      const parsed = new URL(rawR2Url);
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
    } catch {
      console.warn(
        `[next.config.ts] Ignoring invalid R2_PUBLIC_URL value: "${rawR2Url}"`
      );
    }
  }

  return patterns;
}

const nextConfig: NextConfig = {
  images: {
    remotePatterns: buildImageRemotePatterns(),
  },
};

export default nextConfig;
