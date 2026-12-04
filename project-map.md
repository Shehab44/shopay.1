# خريطة المشروع (Project Map) — SHOPAY

> تم توليد هذا الملف من الملفات الفعلية لمشروع `shopay` مع استثناء `node_modules` و`.git` و`.next`.

---

## 1. شجرة المجلدات والملفات

```text
shopay/
├── .agents/
│   └── skills/
│       ├── prisma-cli/
│       │   ├── references/
│       │   │   ├── agent-safety.md
│       │   │   ├── complete.md
│       │   │   ├── db-execute.md
│       │   │   ├── db-pull.md
│       │   │   ├── db-push.md
│       │   │   ├── db-seed.md
│       │   │   ├── debug.md
│       │   │   ├── dev.md
│       │   │   ├── format.md
│       │   │   ├── generate.md
│       │   │   ├── init.md
│       │   │   ├── mcp.md
│       │   │   ├── migrate-deploy.md
│       │   │   ├── migrate-dev.md
│       │   │   ├── migrate-diff.md
│       │   │   ├── migrate-reset.md
│       │   │   ├── migrate-resolve.md
│       │   │   ├── migrate-status.md
│       │   │   ├── studio.md
│       │   │   └── validate.md
│       │   └── SKILL.md
│       ├── prisma-client-api/
│       │   ├── references/
│       │   │   ├── client-methods.md
│       │   │   ├── constructor.md
│       │   │   ├── filters.md
│       │   │   ├── model-queries.md
│       │   │   ├── query-options.md
│       │   │   ├── raw-queries.md
│       │   │   ├── relations.md
│       │   │   └── transactions.md
│       │   └── SKILL.md
│       ├── prisma-compute/
│       │   ├── references/
│       │   │   ├── app-deploy-cli.md
│       │   │   ├── compute-config.md
│       │   │   ├── create-prisma.md
│       │   │   ├── frameworks.md
│       │   │   ├── sdk-api.md
│       │   │   └── troubleshooting.md
│       │   └── SKILL.md
│       ├── prisma-database-setup/
│       │   ├── references/
│       │   │   ├── cockroachdb.md
│       │   │   ├── mongodb.md
│       │   │   ├── mysql.md
│       │   │   ├── postgresql.md
│       │   │   ├── prisma-client-setup.md
│       │   │   ├── prisma-postgres.md
│       │   │   ├── sqlite.md
│       │   │   └── sqlserver.md
│       │   └── SKILL.md
│       ├── prisma-driver-adapter-implementation/
│       │   └── SKILL.md
│       ├── prisma-mongodb-upgrade/
│       │   ├── references/
│       │   │   ├── client-api-mapping.md
│       │   │   ├── decision-stay-or-migrate.md
│       │   │   ├── migrations-mapping.md
│       │   │   ├── schema-contract-mapping.md
│       │   │   └── verify-cutover-checklist.md
│       │   └── SKILL.md
│       ├── prisma-postgres/
│       │   ├── references/
│       │   │   ├── console-and-connections.md
│       │   │   ├── create-db-cli.md
│       │   │   ├── management-api-sdk.md
│       │   │   └── management-api.md
│       │   └── SKILL.md
│       ├── prisma-postgres-setup/
│       │   ├── references/
│       │   │   ├── api-basics.md
│       │   │   ├── auth.md
│       │   │   ├── endpoints.md
│       │   │   └── prisma7-client.md
│       │   └── SKILL.md
│       └── prisma-upgrade-v7/
│           ├── references/
│           │   ├── accelerate-users.md
│           │   ├── driver-adapters.md
│           │   ├── env-variables.md
│           │   ├── esm-support.md
│           │   ├── prisma-config.md
│           │   ├── removed-features.md
│           │   └── schema-changes.md
│           └── SKILL.md
├── .vercel/
│   ├── project.json
│   └── README.txt
├── prisma/
│   ├── dev.db
│   ├── schema.prisma
│   └── seed.ts
├── public/
│   ├── file.svg
│   ├── globe.svg
│   ├── next.svg
│   ├── vercel.svg
│   └── window.svg
├── scripts/
│   └── dev-tools/
│       ├── analyze-subcategories.ts
│       ├── apply-report.txt
│       ├── apply-subcategories.ts
│       ├── check-admin.mjs
│       ├── check-cat.mjs
│       ├── check-codes.mjs
│       ├── check-misbaha.ts
│       ├── check-names.mjs
│       ├── check-product.mjs
│       ├── create-test-excel.mjs
│       ├── delete-cat.mjs
│       ├── fix-use-client.mjs
│       ├── remove-misbaha.ts
│       ├── revert-subcategories.ts
│       ├── test-admin-product-edit.ts
│       ├── test-admin-rbac.ts
│       ├── test-apply-subcategories.ts
│       ├── test-cloudinary-error.mjs
│       ├── test-endpoints.mjs
│       ├── test-env-security.ts
│       ├── test-excel-upload.mjs
│       ├── test-full-import.mjs
│       ├── test-guest-api.mjs
│       ├── test-guest.mjs
│       ├── test-import-rollback.ts
│       ├── test-integration.mjs
│       ├── test-login-limit.mjs
│       ├── test-login.mjs
│       ├── test-merge.mjs
│       ├── test-order-price-tampering.ts
│       ├── test-price-hack.mjs
│       ├── test-quantity-hack.mjs
│       ├── test-rate-limit.mjs
│       ├── test-require-admin.mjs
│       ├── test-storefront-subcategories.ts
│       ├── test-subcategories-schema.ts
│       ├── test-upload.xlsx
│       └── verify-subcategories-db.ts
├── src/
│   ├── app/
│   │   ├── (auth)/
│   │   │   ├── login/
│   │   │   │   └── page.tsx
│   │   │   └── register/
│   │   │       └── page.tsx
│   │   ├── (storefront)/
│   │   │   ├── about/
│   │   │   │   └── page.tsx
│   │   │   ├── account/
│   │   │   │   ├── orders/
│   │   │   │   │   └── page.tsx
│   │   │   │   ├── settings/
│   │   │   │   │   └── page.tsx
│   │   │   │   ├── wishlist/
│   │   │   │   │   └── page.tsx
│   │   │   │   ├── layout.tsx
│   │   │   │   └── page.tsx
│   │   │   ├── cart/
│   │   │   │   └── page.tsx
│   │   │   ├── category/
│   │   │   │   └── [slug]/
│   │   │   │       └── page.tsx
│   │   │   ├── checkout/
│   │   │   │   └── page.tsx
│   │   │   ├── contact/
│   │   │   │   └── page.tsx
│   │   │   ├── faq/
│   │   │   │   └── page.tsx
│   │   │   ├── privacy-policy/
│   │   │   │   └── page.tsx
│   │   │   ├── product/
│   │   │   │   └── [id]/
│   │   │   │       └── page.tsx
│   │   │   ├── return-policy/
│   │   │   │   └── page.tsx
│   │   │   ├── search/
│   │   │   │   └── page.tsx
│   │   │   ├── terms/
│   │   │   │   └── page.tsx
│   │   │   ├── HomeClient.tsx
│   │   │   ├── layout.tsx
│   │   │   └── page.tsx
│   │   ├── actions/
│   │   │   ├── contact.ts
│   │   │   └── searchActions.ts
│   │   ├── admin/
│   │   │   ├── banners/
│   │   │   │   ├── BannersClient.tsx
│   │   │   │   └── page.tsx
│   │   │   ├── categories/
│   │   │   │   ├── CategoriesClient.tsx
│   │   │   │   └── page.tsx
│   │   │   ├── import/
│   │   │   │   └── page.tsx
│   │   │   ├── orders/
│   │   │   │   ├── [id]/
│   │   │   │   │   └── page.tsx
│   │   │   │   └── page.tsx
│   │   │   ├── products/
│   │   │   │   ├── [id]/
│   │   │   │   │   └── edit/
│   │   │   │   │       ├── EditProductClient.tsx
│   │   │   │   │       └── page.tsx
│   │   │   │   ├── actions.ts
│   │   │   │   ├── NoImageFilter.tsx
│   │   │   │   ├── page.tsx
│   │   │   │   ├── ProductImageUpload.tsx
│   │   │   │   └── ProductListClient.tsx
│   │   │   ├── layout.tsx
│   │   │   └── page.tsx
│   │   ├── api/
│   │   │   ├── auth/
│   │   │   │   ├── [...nextauth]/
│   │   │   │   │   └── route.ts
│   │   │   │   └── register/
│   │   │   │       └── route.ts
│   │   │   ├── search/
│   │   │   │   └── suggestions/
│   │   │   │       └── route.ts
│   │   │   └── v1/
│   │   │       ├── account/
│   │   │       │   └── settings/
│   │   │       │       └── route.ts
│   │   │       ├── admin/
│   │   │       │   ├── banners/
│   │   │       │   │   ├── [id]/
│   │   │       │   │   │   └── route.ts
│   │   │       │   │   └── route.ts
│   │   │       │   ├── categories/
│   │   │       │   │   └── [id]/
│   │   │       │   │       └── route.ts
│   │   │       │   ├── import/
│   │   │       │   │   ├── commit/
│   │   │       │   │   │   └── route.ts
│   │   │       │   │   └── preview/
│   │   │       │   │       └── route.ts
│   │   │       │   ├── orders/
│   │   │       │   │   └── [id]/
│   │   │       │   │       └── route.ts
│   │   │       │   └── products/
│   │   │       │       └── [id]/
│   │   │       │           ├── image/
│   │   │       │           │   └── route.ts
│   │   │       │           └── route.ts
│   │   │       ├── orders/
│   │   │       │   └── route.ts
│   │   │       └── upload/
│   │   │           └── route.ts
│   │   ├── favicon.ico
│   │   ├── globals.css
│   │   └── layout.tsx
│   ├── components/
│   │   ├── account/
│   │   │   └── AccountSidebar.tsx
│   │   ├── admin/
│   │   │   └── OrderStatusSelect.tsx
│   │   ├── category/
│   │   │   ├── CategoryFilters.tsx
│   │   │   └── SubCategoryChips.tsx
│   │   ├── contact/
│   │   │   └── ContactForm.tsx
│   │   ├── faq/
│   │   │   └── Accordion.tsx
│   │   ├── layout/
│   │   │   ├── CartIcon.tsx
│   │   │   ├── Footer.tsx
│   │   │   ├── FooterActions.tsx
│   │   │   ├── Header.tsx
│   │   │   ├── MobileMenu.tsx
│   │   │   ├── Navbar.tsx
│   │   │   ├── SearchBar.tsx
│   │   │   └── SplashScreen.tsx
│   │   ├── product/
│   │   │   ├── AddToCartButton.tsx
│   │   │   ├── InfiniteProductGrid.tsx
│   │   │   ├── ProductCard.tsx
│   │   │   └── ProductClient.tsx
│   │   ├── providers/
│   │   │   └── AuthProvider.tsx
│   │   └── ui/
│   │       ├── Modal.tsx
│   │       ├── Pagination.tsx
│   │       └── ProductImage.tsx
│   ├── lib/
│   │   ├── store/
│   │   │   └── cartStore.ts
│   │   ├── adminAuth.ts
│   │   ├── auth-guard.ts
│   │   ├── constants.ts
│   │   ├── db.ts
│   │   ├── env.ts
│   │   └── rateLimit.ts
│   └── middleware.ts
├── .env
├── .env.example
├── .gitignore
├── AGENTS.md
├── append_actions.txt
├── audit_result.json
├── check-stock.js
├── dev.db
├── dev_backup.db
├── Dropshipping_Supplier_Architecture.md
├── eslint.config.mjs
├── fix-import.js
├── fix-stock.js
├── next-env.d.ts
├── next.config.ts
├── package-lock.json
├── package.json
├── postcss.config.mjs
├── qa_audit_report.md
├── README.md
├── repomix-output.xml
├── shopay-source.txt
├── skills-lock.json
├── test-db.js
├── test-scroll.mjs
├── test-upload.mjs
├── test-xss.mjs
├── test.js
├── tsconfig.json
└── tsconfig.tsbuildinfo
```

---

## 2. محتوى ملف `package.json`

```json
{
  "name": "shopay",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "eslint"
  },
  "dependencies": {
    "@prisma/client": "^5.22.0",
    "bcrypt": "^6.0.0",
    "cloudinary": "^2.10.1",
    "csv-parse": "^7.0.2",
    "exceljs": "^4.4.0",
    "framer-motion": "^13.1.0",
    "input-otp": "^1.5.0",
    "lru-cache": "^11.5.2",
    "lucide-react": "^1.33.0",
    "next": "16.3.1",
    "next-auth": "^4.24.15",
    "node-fetch": "^2.7.0",
    "react": "19.2.8",
    "react-dom": "19.2.8",
    "sonner": "^2.0.8",
    "ts-morph": "^28.0.0",
    "zustand": "^5.0.15"
  },
  "devDependencies": {
    "@tailwindcss/postcss": "^4",
    "@types/bcrypt": "^6.0.0",
    "@types/node": "^20.19.43",
    "@types/react": "^19",
    "@types/react-dom": "^19",
    "eslint": "^9",
    "eslint-config-next": "16.3.1",
    "prisma": "^5.22.0",
    "tailwindcss": "^4",
    "ts-node": "^10.9.2",
    "typescript": "^5"
  },
  "prisma": {
    "seed": "ts-node --compiler-options {\"module\":\"CommonJS\"} prisma/seed.ts"
  }
}
```

---

## 3. محتوى مخطط قاعدة البيانات (`prisma/schema.prisma`)

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "sqlite"
  url      = env("DATABASE_URL")
}

model Category {
  id           Int       @id @default(autoincrement())
  codePrefix   String    @unique @map("code_prefix")
  nameAr       String    @map("name_ar")
  nameEn       String?   @map("name_en")
  imageUrl     String?   @map("image_url")
  displayOrder Int       @default(0) @map("display_order")
  products     Product[]

  @@map("categories")
}

model Banner {
  id           Int       @id @default(autoincrement())
  imageUrl     String    @map("image_url")
  linkUrl      String?   @map("link_url")
  isActive     Boolean   @default(true) @map("is_active")
  displayOrder Int       @default(0) @map("display_order")
  createdAt    DateTime  @default(now()) @map("created_at")

  @@map("banners")
}

model Product {
  id             Int         @id @default(autoincrement())
  matCode        String      @unique @map("mat_code")
  nameAr         String      @map("name_ar")
  categoryId     Int?        @map("category_id")
  subCategoryLabel String?   @map("sub_category_label")
  description    String?
  mainImageUrl   String?     @map("main_image_url")
  price          Float       @default(0)
  costPrice      Float       @default(0) @map("cost_price")
  stockQuantity  Int         @default(0) @map("stock_quantity")
  isActive       Boolean     @default(true) @map("is_active")
  isFeatured     Boolean     @default(false) @map("is_featured")
  createdAt      DateTime    @default(now()) @map("created_at")
  updatedAt      DateTime    @updatedAt @map("updated_at")
  order_items    OrderItem[]
  category       Category?   @relation(fields: [categoryId], references: [id])
  reviews        Review[]
  wishlistedBy   Wishlist[]
  images         ProductImage[]

  @@map("products")
}

model User {
  id           Int        @id @default(autoincrement())
  fullName     String     @map("full_name")
  phone        String     @unique
  email        String?    @unique
  passwordHash String     @map("password_hash")
  role         String     @default("customer")
  createdAt    DateTime   @default(now()) @map("created_at")
  addresses    Address[]
  orders       Order[]
  reviews      Review[]
  wishlist     Wishlist[]

  @@map("users")
}

model Address {
  id          Int     @id @default(autoincrement())
  userId      Int?    @map("user_id")
  label       String?
  city        String?
  area        String?
  fullAddress String? @map("full_address")
  isDefault   Boolean @default(false) @map("is_default")
  user        User?   @relation(fields: [userId], references: [id], onDelete: Cascade)
  orders      Order[]

  @@map("addresses")
}

model Order {
  id            Int         @id @default(autoincrement())
  userId        Int?        @map("user_id")
  addressId     Int?        @map("address_id")
  status        String      @default("pending")
  paymentMethod String?     @map("payment_method")
  subtotal      Float?
  shippingFee   Float?      @map("shipping_fee")
  total         Float?
  notes         String?
  createdAt     DateTime    @default(now()) @map("created_at")
  items         OrderItem[]
  address       Address?    @relation(fields: [addressId], references: [id])
  user          User?       @relation(fields: [userId], references: [id])

  @@map("orders")
}

model OrderItem {
  id               Int      @id @default(autoincrement())
  orderId          Int?     @map("order_id")
  productId        Int?     @map("product_id")
  quantity         Int
  unitPriceAtOrder Float    @map("unit_price_at_order")
  product          Product? @relation(fields: [productId], references: [id])
  order            Order?   @relation(fields: [orderId], references: [id], onDelete: Cascade)

  @@map("order_items")
}

model Wishlist {
  userId    Int     @map("user_id")
  productId Int     @map("product_id")
  product   Product @relation(fields: [productId], references: [id], onDelete: Cascade)
  user      User    @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@id([userId, productId])
  @@map("wishlist")
}

model Review {
  id        Int      @id @default(autoincrement())
  productId Int?     @map("product_id")
  userId    Int?     @map("user_id")
  rating    Int
  comment   String?
  createdAt DateTime @default(now()) @map("created_at")
  user      User?    @relation(fields: [userId], references: [id], onDelete: Cascade)
  product   Product? @relation(fields: [productId], references: [id], onDelete: Cascade)

  @@map("reviews")
}

model OtpCode {
  id        Int      @id @default(autoincrement())
  phone     String
  code      String
  expiresAt DateTime @map("expires_at")
  createdAt DateTime @default(now()) @map("created_at")

  @@index([phone])
  @@map("otp_codes")
}

model ProductImage {
  id           String   @id @default(cuid())
  url          String
  displayOrder Int      @default(0)
  productId    Int      @map("product_id")
  product      Product  @relation(fields: [productId], references: [id], onDelete: Cascade)
  createdAt    DateTime @default(now()) @map("created_at")

  @@index([productId])
  @@map("product_images")
}
```

---

## 4. قائمة مسارات الـ API الموجودة حالياً (14 مساراً)

| المسار (Endpoint) | الطرق (Methods) | الوظيفة |
| :--- | :--- | :--- |
| `/api/auth/[...nextauth]` | `GET`, `POST` | إدارة المصادقة وجلسات تسجيل الدخول (JWT) عبر NextAuth باستخدام رقم الهاتف وكلمة المرور. |
| `/api/auth/register` | `POST` | تسجيل حساب مستخدم جديد عبر طلب رمز التحقق (OTP) وتوثيقه مع تحديد معدل الطلبات (Rate Limiting). |
| `/api/search/suggestions` | `GET` | إرجاع اقتراحات بحث سريعة (حتى 5 منتجات) بناءً على الاسم أو رمز المادة أو الوصف. |
| `/api/v1/account/settings` | `PUT` | تحديث الاسم الكامل لحساب المستخدم المسجل دخوله حالياً. |
| `/api/v1/orders` | `POST` | إنشاء طلب شراء جديد بحساب الأسعار والإجمالي على الخادم وخصم الكميات من المخزون ضمن معاملة ذرية. |
| `/api/v1/upload` | `POST` | رفع صورة عامة (للأقسام أو البانرات) إلى Cloudinary بعد التحقق من صلاحية الأدمن والنوع والحجم. |
| `/api/v1/admin/banners` | `POST` | إضافة بانر إعلاني جديد للمتجر (للأدمن فقط). |
| `/api/v1/admin/banners/[id]` | `DELETE` | حذف بانر إعلاني محدد عبر معرّفه (للأدمن فقط). |
| `/api/v1/admin/categories/[id]` | `PATCH` | تحديث رابط صورة قسم معين عبر معرّفه (للأدمن فقط). |
| `/api/v1/admin/import/preview` | `POST` | تحليل ملف Excel ومعاينة عدد الصفوف والمنتجات الجديدة والمحدّثة والأخطاء قبل الحفظ (للأدمن فقط). |
| `/api/v1/admin/import/commit` | `POST` | اعتماد استيراد ملف Excel وحفظ أو تحديث الأقسام والمنتجات في قاعدة البيانات ضمن معاملة واحدة (للأدمن فقط). |
| `/api/v1/admin/orders/[id]` | `PATCH` | تحديث حالة طلب محدد (`pending` أو `completed` أو `cancelled`) (للأدمن فقط). |
| `/api/v1/admin/products/[id]` | `GET`, `PUT`, `PATCH`, `DELETE` | جلب أو تعديل أو حذف منتج محدد وبياناته وقسمه وتفرعه (للأدمن فقط). |
| `/api/v1/admin/products/[id]/image` | `POST`, `DELETE` | رفع صورة جديدة لمنتج إلى Cloudinary وحفظها بالمعرض، أو حذفها مع تحديث الصورة الرئيسية (للأدمن فقط). |

