import type { HomeSectionConfig, HomeSectionType } from "@/lib/home-sections";

export interface HomeProductGalleryImage {
  url: string;
  type?: string | null;
  sortOrder?: number | null;
}

export interface HomeProductItem {
  id: number;
  matCode: string;
  nameAr: string;
  price: number;
  compareAtPrice: number | null;
  mainImageUrl: string | null;
  stockQuantity: number;
  allowOutOfStockOrder: boolean;
  images?: HomeProductGalleryImage[];
  category?: {
    id: number;
    codePrefix: string;
    nameAr: string;
  } | null;
}

export interface HomeUnderPriceItem {
  id: number;
  slug: string;
  matCode: string;
  nameAr: string;
  price: number;
  compareAtPrice: number | null;
  mainImageUrl: string | null;
  stockQuantity: number;
}

export interface ProductTabDefinition {
  id: string;
  label: string;
  href: string;
  products: HomeProductItem[];
}

export interface HomeBannerData {
  id: number;
  placement: string;
  title: string | null;
  subtitle: string | null;
  ctaText: string | null;
  imageUrl: string;
  mobileImageUrl: string | null;
  linkUrl: string | null;
  countdownEndsAt: string | null;
  collageImages: string[];
  displayOrder: number;
}

export interface HomeSectionData {
  id: number;
  type: HomeSectionType;
  titleAr: string | null;
  subtitleAr: string | null;
  isActive: boolean;
  displayOrder: number;
  config: HomeSectionConfig;
}

export interface HomeCategoryNode {
  id: number;
  codePrefix: string;
  nameAr: string;
  nameEn: string | null;
  imageUrl: string | null;
  bannerImageUrl: string | null;
  previewImageUrl: string | null;
  productCount: number;
  featuredProducts: Array<{
    id: number;
    slug: string;
    matCode: string;
    nameAr: string;
    price: number;
    compareAtPrice: number | null;
    mainImageUrl: string | null;
    stockQuantity: number;
  }>;
}
