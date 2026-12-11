"use client";

import { useState, useMemo } from "react";
import { WhatsAppIcon } from "@/components/layout/SocialIcons";
import { parseProductSpecifications } from "@/lib/home-sections";

type ProductTabId = "description" | "specs" | "usage";

interface ProductInfoTabsProps {
  nameAr: string;
  sku: string;
  categoryName: string | null;
  subCategoryLabel?: string | null;
  unit?: string | null;
  isOutOfStock: boolean;
  stockQuantity: number;
  description: string | null;
  specificationsJson: string | null;
  usageInstructions: string | null;
  whatsappInquiryUrl: string;
}

export default function ProductInfoTabs({
  nameAr,
  sku,
  categoryName,
  subCategoryLabel,
  unit,
  isOutOfStock,
  stockQuantity,
  description,
  specificationsJson,
  usageInstructions,
  whatsappInquiryUrl,
}: ProductInfoTabsProps) {
  const [activeTab, setActiveTab] = useState<ProductTabId>("description");

  const specsList = useMemo(() => {
    const custom = parseProductSpecifications(specificationsJson);
    if (custom.length > 0) return custom;

    const fallback: Array<{ label: string; value: string }> = [];
    if (categoryName) {
      fallback.push({ label: "القسم", value: categoryName });
    }
    if (subCategoryLabel) {
      fallback.push({ label: "التصنيف الفرعي", value: subCategoryLabel });
    }
    fallback.push({ label: "رمز الصنف (SKU)", value: sku });
    if (unit) {
      fallback.push({ label: "الوحدة", value: unit });
    }
    fallback.push({
      label: "حالة التوفر",
      value: isOutOfStock
        ? "نفدت الكمية حالياً"
        : stockQuantity > 0
          ? "متوفر في المخزون"
          : "متوفر للطلب",
    });
    return fallback;
  }, [
    specificationsJson,
    categoryName,
    subCategoryLabel,
    sku,
    unit,
    isOutOfStock,
    stockQuantity,
  ]);

  return (
    <div className="rounded-2xl bg-white border border-[#E7E0D8] p-5 sm:p-6 space-y-4">
      {/* 3 Pill Tabs */}
      <div
        role="tablist"
        aria-label="معلومات الصنف التفصيلية"
        className="grid grid-cols-3 bg-[#F3EFEA] p-1 rounded-full gap-1"
      >
        {(
          [
            { id: "description", label: "الوصف" },
            { id: "specs", label: "المواصفات" },
            { id: "usage", label: "طريقة الاستخدام" },
          ] as const
        ).map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.id)}
              className={`py-2 px-3 rounded-full text-xs sm:text-sm font-bold transition-colors duration-150 cursor-pointer ${
                isActive
                  ? "bg-[#5C4033] text-white shadow-xs"
                  : "text-[#5C4033]/75 hover:text-[#5C4033]"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab Body */}
      <div className="min-h-[110px] text-sm text-[#5C4033]/85 leading-relaxed">
        {activeTab === "description" && (
          <p className="whitespace-pre-line">
            {description?.trim() ||
              `${nameAr} — صنف مختار بعناية ضمن تشكيلة متجر النور بجودة عملية وسعر واضح مناسب للاستخدام اليومي.`}
          </p>
        )}

        {activeTab === "specs" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {specsList.map((spec, idx) => (
              <div
                key={`${spec.label}-${idx}`}
                className="rounded-xl bg-[#FAF6F2] border border-[#E7E0D8]/80 p-3"
              >
                <div className="text-[11px] font-semibold text-[#5C4033]/65">
                  {spec.label}
                </div>
                <div className="text-xs sm:text-sm font-bold text-[#5C4033] mt-0.5 break-words">
                  {spec.value}
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === "usage" && (
          <div className="space-y-3">
            {usageInstructions?.trim() ? (
              <p className="whitespace-pre-line">{usageInstructions.trim()}</p>
            ) : (
              <div className="space-y-2">
                <p>
                  يُوصى بحفظ الصنف في مكان جاف ونظيف واستخدامه وفق الغرض المخصّص له للحفاظ على جودته وعمره الافتراضي. في حال وجود أي استفسار حول المقاسات أو طريقة العناية والتشغيل، فريق متجر النور جاهز لمساعدتك مباشرة.
                </p>
              </div>
            )}

            <div className="pt-1">
              <a
                href={whatsappInquiryUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-[#FAF6F2] hover:bg-[#5C4033] text-[#5C4033] hover:text-white border border-[#E7E0D8] px-4 py-2 text-xs font-bold transition-colors duration-150"
              >
                <WhatsAppIcon className="w-4 h-4 text-[#B87333]" />
                <span>استفسر سريعاً عبر واتساب عن هذا الصنف</span>
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
