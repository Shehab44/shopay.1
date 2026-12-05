import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type CartItem = {
  productId: number;
  nameAr: string;
  matCode: string;
  price: number;
  mainImageUrl: string;
  quantity: number;
  stockQuantity?: number;
  allowOutOfStockOrder?: boolean;
};

export type CartActionResult = {
  ok: boolean;
  error?: string;
};

interface CartState {
  items: CartItem[];
  addItem: (item: CartItem) => CartActionResult;
  removeItem: (productId: number) => void;
  updateQuantity: (productId: number, quantity: number) => CartActionResult;
  clearCart: () => void;
  getTotalItems: () => number;
  getTotalPrice: () => number;
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],

      addItem: (newItem) => {
        if (!Number.isFinite(newItem.price) || newItem.price <= 0) {
          return { ok: false, error: 'لا يمكن إضافة هذا المنتج للسلة لأن سعره غير محدد.' };
        }

        const allowOverride = Boolean(newItem.allowOutOfStockOrder);
        const maxStock = newItem.stockQuantity;

        if (!allowOverride && maxStock !== undefined && maxStock <= 0) {
          return { ok: false, error: 'عذراً، هذا المنتج نفد من المخزون حالياً.' };
        }

        const existingItem = get().items.find((item) => item.productId === newItem.productId);
        const targetQty = (existingItem ? existingItem.quantity : 0) + newItem.quantity;

        if (!allowOverride && maxStock !== undefined && targetQty > maxStock) {
          return {
            ok: false,
            error: `الكمية المطلوبة تتجاوز المتوفر في المخزون (${maxStock} قطعة متاحة).`,
          };
        }

        set((state) => {
          const exists = state.items.find((item) => item.productId === newItem.productId);
          if (exists) {
            return {
              items: state.items.map((item) =>
                item.productId === newItem.productId
                  ? {
                      ...item,
                      quantity: item.quantity + newItem.quantity,
                      stockQuantity: newItem.stockQuantity ?? item.stockQuantity,
                      allowOutOfStockOrder: newItem.allowOutOfStockOrder ?? item.allowOutOfStockOrder,
                    }
                  : item
              ),
            };
          }
          return { items: [...state.items, newItem] };
        });

        return { ok: true };
      },

      removeItem: (productId) => {
        set((state) => ({
          items: state.items.filter((item) => item.productId !== productId),
        }));
      },

      updateQuantity: (productId, quantity) => {
        if (quantity <= 0) {
          get().removeItem(productId);
          return { ok: true };
        }

        const existing = get().items.find((item) => item.productId === productId);
        if (!existing) return { ok: false, error: 'المنتج غير موجود في السلة.' };

        const allowOverride = Boolean(existing.allowOutOfStockOrder);
        if (!allowOverride && existing.stockQuantity !== undefined) {
          if (existing.stockQuantity <= 0) {
            return { ok: false, error: 'عذراً، هذا المنتج نفد من المخزون حالياً.' };
          }
          if (quantity > existing.stockQuantity) {
            return {
              ok: false,
              error: `لا يمكن تجاوز الكمية المتوفرة في المخزون (${existing.stockQuantity} قطعة).`,
            };
          }
        }

        set((state) => ({
          items: state.items.map((item) =>
            item.productId === productId ? { ...item, quantity } : item
          ),
        }));

        return { ok: true };
      },

      clearCart: () => set({ items: [] }),

      getTotalItems: () => {
        return get().items.reduce((total, item) => total + item.quantity, 0);
      },

      getTotalPrice: () => {
        return get().items.reduce((total, item) => total + item.price * item.quantity, 0);
      },
    }),
    {
      name: 'shopay-cart-storage',
    }
  )
);
