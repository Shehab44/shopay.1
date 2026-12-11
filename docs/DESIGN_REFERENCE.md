# ALNOOR STORE (`shopay`) — Visual & UX Reference Blueprint
Source: Approved Reference Recording (`Screen Recording 2026-12-10 190844.mp4`)
Direction: Arabic `RTL` | Font: `Cairo` | Currency: USD (`$`)

## 1. Color Mapping (Reference Structure → ALNOOR Palette)
- **Main Page Canvas:** `#FFFFFF`
- **Spotlight Sections / Countdown / Showroom Banner:** `#FAF6F2`
- **Pill Search Bar / Category Circle Backdrops / Filter Chips:** `#F3EFEA`
- **Primary Brand Dark (Top Bar, Primary Buttons, Active Tabs, Headings):** `#5C4033`
- **Brand Copper Accent (Discount Badges `-40%`, `Under $10` Nav Link, Sale Prices):** `#B87333`
- **In-Stock Dot Indicator:** `#2E7D32`

## 2. Header & Dual-Column Mega-Menu (`00:00 - 00:16`)
- **Top Announcement Bar (`36px`):** Full-width `#5C4033` bar with centered white pill badge (`rounded-full`) + social icons on the left edge.
- **Main Header Row:** Brand logo (right), wide pill search input (`rounded-full bg-[#F3EFEA]`) in center, Store Location link + Account icon + Cart icon with badge (left).
- **Navigation Row:** Centered horizontal links (`الرئيسية`, `جميع الأقسام ⌄`, `الأكثر مبيعاً`, `أقل من $10` highlighted in `#B87333`, `من نحن`, `تواصل معنا`, `الأسئلة الشائعة`).
- **Interactive Mega-Menu (`00:04 - 00:12`):** Full-width dropdown split into:
  - Right sidebar (`260px`): Vertical list of parent categories with `<` chevron; hovering/clicking switches the left panel immediately.
  - Left grid (`4 cols × 2 rows`): 8 visual cards (`aspect-[16/10] rounded-xl`) displaying featured items/sub-groups of the hovered category.

## 3. Extended Homepage Modules (`00:00 - 02:00` & `03:32 - 03:40`)
1. **Category Circles Strip (`00:00`):** Horizontal scrollable row of circular items (`96px`, `rounded-full bg-[#F3EFEA]`) with clean product cutout and 2-line centered category title below.
2. **Hero Banner Carousel (`00:14 - 00:20`):** Wide `rounded-2xl` container, subtle center scrim for white headline + subtitle + white pill CTA (`rounded-full`), plus fixed floating WhatsApp circle button (`bottom-5 left-5 z-50`).
3. **Tabbed Product Showcase (`00:22 - 00:28`):** Section title on right, underline tabs on left (`الأكثر طلباً`, `وصل حديثاً`, `عروض التوفير`). 5-column desktop grid (`lg:grid-cols-5`) with bottom thin progress bar (`2px`) + circular `<` `>` arrows.
4. **Split Spotlight Carousel (`00:48 - 00:56`):** Right column (`35%`) with badge, two-tone headline (`#5C4033` + `#B87333`), 3 icon bullet perks, and solid pill CTA; Left column (`65%`) with tall `aspect-[4/5] rounded-2xl` product cards showing title/price at top and pill CTA at bottom.
5. **Mid Countdown Banner (`00:58`):** Wide `rounded-2xl bg-[#FAF6F2]` banner with title on right, live digital countdown (`أيام : ساعات : دقائق : ثوانٍ`) in center, and pill CTA on left.
6. **4-Column Lifestyle Cards with Embedded Product Chip (`01:00 - 01:04`):** `grid-cols-4` tall `aspect-[3/4] rounded-2xl` cards; bottom overlay contains category title + mini horizontal product chip (`40x40px` thumb + product title + price + white pill `تسوّق` button).
7. **Under $10 Compact Grid (`01:30 - 01:34`):** `3 × 2` grid of horizontal compact cards (`rounded-xl border-[#E7E0D8]`): `64x64px` image on right, 1-line title + USD price in middle, circular `<` arrow button on left.
8. **Asymmetric 3-Card Bento Grid (`01:36 - 01:40`):** 12-column grid (7-col main feature card + 5-col two stacked cards) with white title and white pill `تسوّق الآن` button.
9. **Popular Searches Pill Strip (`01:46 - 01:50`):** Horizontal clickable pill chips (`✓ ...`) triggering instant search queries.
10. **Showroom Collage Banner (`01:52 - 01:54`):** `#FAF6F2` banner framed by 4 slightly tilted photo cards (`-rotate-6` / `rotate-6`) inviting customers to the Anjar showroom.
11. **Interactive Featured Collections Split (`01:54 - 02:00`):** Right column lists 3–4 large category titles; hovering/clicking activates a category, revealing 3 mini product thumbnails + description + CTA underneath while swapping the large showcase photo on the left.

## 4. Product Card Hover, Quick View Modal & Sticky Bar (`00:24 - 01:28`)
- **Product Card (`1:1`):** `rounded-2xl` image, top-right pill discount badge (`-40%` in `#B87333`), top-left circular Quick View eye/search icon button on hover, and slide-up white pill `أضف إلى السلة` button at bottom of image on hover.
- **Quick View Modal (`00:30 - 00:44`):** Vertical thumbnails + main image arrows, title, price, 3 trust badges, green in-stock dot, 3 pill tabs (`الوصف` / `المواصفات` / `طريقة الاستخدام`), `- 1 +` quantity stepper, `أضف إلى السلة` + `اشترِ الآن` buttons, and full details link.
- **Product Detail Page (`01:06 - 01:28`):** Stock progress bar, pickup/delivery info cards, **Sticky Bottom Bar** appearing on scroll with thumb + title + price + qty + CTAs, scrolling **Trust Marquee** above footer, and 4-column visual product comparison table.

## 5. Category Page, Sidebar Filters & `Ctrl + Scroll` Grid ↔ List (`02:02 - 03:28`)
- **View Density Engine (`Ctrl + Scroll` + Toolbar Toggle):**
  - Captures `Ctrl + Wheel` over product grids (with `e.preventDefault()` to block browser zoom) + visible toolbar toggle buttons for touch/mobile, persisted in `localStorage`.
  - **Storefront levels:** Large Grid (`2 cols`) ↔ Standard Grid (`4 cols`) ↔ Dense Grid (`6 cols`) ↔ Detailed Horizontal **List View**.
  - **Admin `/admin/products` levels:** Management Table ↔ Photo Grid (`3 / 4 / 6 cols`).
- **Category Sidebar Filters:** Live availability counts (`متوفر` / `غير متوفر`), price range, and sub-category checkboxes with real item counts; dark `نفدت الكمية` badge on zero-stock cards.
