"use client";

import { useState, type ReactNode } from "react";
import Image, { ImageProps } from "next/image";
import { Package } from "lucide-react";

interface ProductImageProps extends Omit<ImageProps, "src"> {
  matCode?: string;
  alt: string;
  databaseImageUrl?: string | null;
  fallbackIcon?: ReactNode;
}

export default function ProductImage({
  alt,
  databaseImageUrl,
  fallbackIcon,
  className,
  unoptimized,
  ...props
}: ProductImageProps) {
  const src = (databaseImageUrl || "").trim();
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);

  const hasError = !src || failedSrc === src;
  const isLoading = Boolean(src) && !hasError && loadedSrc !== src;
  const shouldBypassOptimization = unoptimized ?? /^(data|blob):/i.test(src);

  if (hasError) {
    return (
      <div
        className={`flex items-center justify-center bg-[#F7F3EF] text-stone-300 w-full h-full ${
          className || ""
        }`}
      >
        {fallbackIcon ?? <Package className="w-8 h-8" />}
      </div>
    );
  }

  return (
    <>
      {isLoading && (
        <div className="absolute inset-0 bg-[#F7F3EF] animate-pulse" />
      )}
      <Image
        src={src}
        alt={alt}
        onError={() => setFailedSrc(src)}
        onLoad={() => setLoadedSrc(src)}
        unoptimized={shouldBypassOptimization}
        className={`${className || ""} ${
          isLoading ? "opacity-0" : "opacity-100"
        } transition-opacity duration-300`}
        {...props}
      />
    </>
  );
}
