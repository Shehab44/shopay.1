"use client";

import { ExternalLink } from "lucide-react";
import ProductImage from "@/components/ui/ProductImage";
import {
  FacebookIcon,
  InstagramIcon,
  TikTokIcon,
} from "@/components/layout/SocialIcons";
import { useStoreSettings } from "@/components/providers/StoreSettingsProvider";
import {
  OFFICIAL_FACEBOOK_URL,
  OFFICIAL_INSTAGRAM_URL,
  OFFICIAL_TIKTOK_URL,
  normalizeExternalUrl,
} from "@/lib/social-links";

export interface SocialGalleryPost {
  id: number;
  imageUrl: string;
  postUrl: string | null;
  handle: string;
  caption: string | null;
}

interface SocialGallerySectionProps {
  socialPosts: SocialGalleryPost[];
}

export default function SocialGallerySection({
  socialPosts,
}: SocialGallerySectionProps) {
  const { instagramUrl, tiktokUrl, facebookUrl } = useStoreSettings();

  const igHref = normalizeExternalUrl(instagramUrl, OFFICIAL_INSTAGRAM_URL);
  const ttHref = normalizeExternalUrl(tiktokUrl, OFFICIAL_TIKTOK_URL);
  const fbHref = normalizeExternalUrl(facebookUrl, OFFICIAL_FACEBOOK_URL);

  const visiblePosts = socialPosts.slice(0, 12);

  return (
    <section
      aria-label="نحن على السوشيال ميديا"
      className="max-w-7xl mx-auto px-4 mt-14"
    >
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#5C4033]">
            نحن على السوشيال ميديا
          </h2>
          <span
            dir="ltr"
            className="inline-flex items-center px-3 py-1 rounded-full bg-[#FAF6F2] border border-[#E7E0D8] text-xs font-extrabold text-[#B87333]"
          >
            @alnoor.lb
          </span>
        </div>

        <div className="flex items-center gap-2">
          <a
            href={igHref}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="إنستغرام متجر النور"
            className="w-9 h-9 rounded-full bg-[#FAF6F2] hover:bg-[#5C4033] text-[#5C4033] hover:text-white border border-[#E7E0D8] inline-flex items-center justify-center transition-colors duration-150"
          >
            <InstagramIcon className="w-4 h-4" />
          </a>
          <a
            href={ttHref}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="تيك توك متجر النور"
            className="w-9 h-9 rounded-full bg-[#FAF6F2] hover:bg-[#5C4033] text-[#5C4033] hover:text-white border border-[#E7E0D8] inline-flex items-center justify-center transition-colors duration-150"
          >
            <TikTokIcon className="w-4 h-4" />
          </a>
          <a
            href={fbHref}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="فيسبوك متجر النور"
            className="w-9 h-9 rounded-full bg-[#FAF6F2] hover:bg-[#5C4033] text-[#5C4033] hover:text-white border border-[#E7E0D8] inline-flex items-center justify-center transition-colors duration-150"
          >
            <FacebookIcon className="w-4 h-4" />
          </a>
        </div>
      </div>

      {visiblePosts.length > 0 ? (
        /* 6-Column Social Posts Grid */
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
          {visiblePosts.map((post) => {
            const href = post.postUrl?.trim() || igHref;
            return (
              <a
                key={post.id}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="aspect-square rounded-2xl overflow-hidden relative group bg-[#FAF6F2] border border-[#E7E0D8] block"
              >
                <ProductImage
                  databaseImageUrl={post.imageUrl}
                  alt={post.caption || post.handle}
                  fill
                  sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 17vw"
                  className="object-cover transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.05] motion-reduce:transform-none"
                />

                {/* Hover Overlay */}
                <div className="absolute inset-0 bg-[#5C4033]/55 opacity-0 group-hover:opacity-100 transition-opacity duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none p-3 flex flex-col justify-between text-white">
                  <div className="flex items-center justify-between gap-1">
                    <span
                      dir="ltr"
                      className="text-[11px] font-bold truncate text-white/95"
                    >
                      {post.handle}
                    </span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                  </div>

                  {post.caption && (
                    <p className="text-[11px] leading-snug line-clamp-3 text-white/95">
                      {post.caption}
                    </p>
                  )}
                </div>
              </a>
            );
          })}
        </div>
      ) : (
        /* Zero-Media Graceful Fallback: 3 Polished Platform Cards */
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {(
            [
              {
                name: "Instagram",
                handle: "@alnoor.lb",
                desc: "شاهد أحدث الواردات وجولات يومية من داخل صالة العرض.",
                href: igHref,
                cta: "تابعنا على إنستغرام",
                Icon: InstagramIcon,
              },
              {
                name: "TikTok",
                handle: "@alnoor.lb",
                desc: "فيديوهات سريعة لتجربة المنتجات وأفكار عملية لمنزلك.",
                href: ttHref,
                cta: "تابعنا على تيك توك",
                Icon: TikTokIcon,
              },
              {
                name: "Facebook",
                handle: "متجر النور",
                desc: "عروضنا الأسبوعية وتحديثات المعرض أولاً بأول.",
                href: fbHref,
                cta: "تابعنا على فيسبوك",
                Icon: FacebookIcon,
              },
            ] as const
          ).map((platform) => {
            const Icon = platform.Icon;
            return (
              <a
                key={platform.name}
                href={platform.href}
                target="_blank"
                rel="noopener noreferrer"
                className="group rounded-2xl bg-[#FAF6F2] border border-[#E7E0D8] hover:border-[#B87333]/60 p-5 flex flex-col justify-between gap-4 transition-colors duration-150"
              >
                <div className="flex items-start gap-3.5">
                  <span className="w-11 h-11 rounded-2xl bg-white border border-[#E7E0D8] text-[#B87333] group-hover:bg-[#5C4033] group-hover:text-white inline-flex items-center justify-center shrink-0 transition-colors duration-150">
                    <Icon className="w-5 h-5" />
                  </span>
                  <div className="min-w-0 text-right">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-sm font-extrabold text-[#5C4033]">
                        {platform.name}
                      </h3>
                      <span
                        dir="ltr"
                        className="text-xs font-bold text-[#B87333]"
                      >
                        {platform.handle}
                      </span>
                    </div>
                    <p className="text-xs text-[#5C4033]/75 mt-1 leading-relaxed">
                      {platform.desc}
                    </p>
                  </div>
                </div>

                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#5C4033] group-hover:text-[#B87333] transition-colors">
                  <span>{platform.cta}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </span>
              </a>
            );
          })}
        </div>
      )}
    </section>
  );
}
