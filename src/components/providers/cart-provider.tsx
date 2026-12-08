"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";

export type CartLine = {
  inventoryId: string;
  medicineId: string;
  name: string;
  category: string;
  storeId: string;
  storeName: string;
  price: number;
  mrp: number;
  quantity: number;
  stockQty: number;
  prescriptionRequired: boolean;
  deliveryFee: number;
  packSize: string;
};

type CartState = {
  storeId: string | null;
  storeName: string | null;
  items: CartLine[];
};

type CartContextValue = {
  cart: CartState;
  itemCount: number;
  subtotal: number;
  deliveryFee: number;
  total: number;
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  addItem: (
    line: Omit<CartLine, "quantity">,
    quantity?: number,
    replace?: boolean,
  ) => "added" | "different-store";
  updateQuantity: (inventoryId: string, quantity: number) => void;
  removeItem: (inventoryId: string) => void;
  clearCart: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);
const emptyCart: CartState = { storeId: null, storeName: null, items: [] };

function getInitialCart(): CartState {
  if (typeof window === "undefined") return emptyCart;
  try {
    const stored = window.localStorage.getItem("medseva_cart");
    if (!stored) return emptyCart;
    const parsed = JSON.parse(stored) as CartState;
    if (!parsed || !Array.isArray(parsed.items)) return emptyCart;
    return {
      storeId: parsed.storeId ?? null,
      storeName: parsed.storeName ?? null,
      items: parsed.items,
    };
  } catch {
    try {
      window.localStorage.removeItem("medseva_cart");
    } catch {
      // Ignore storage cleanup errors
    }
    return emptyCart;
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<CartState>(getInitialCart);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem("medseva_cart", JSON.stringify(cart));
    } catch {
      // Ignore storage write errors
    }
  }, [cart]);

  const value = useMemo<CartContextValue>(() => {
    const subtotal = cart.items.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0,
    );
    const baseDeliveryFee = cart.items[0]?.deliveryFee ?? 0;
    const deliveryFee = subtotal === 0 || subtotal >= 499 ? 0 : baseDeliveryFee;
    return {
      cart,
      itemCount: cart.items.reduce((sum, item) => sum + item.quantity, 0),
      subtotal,
      deliveryFee,
      total: subtotal + deliveryFee,
      drawerOpen,
      setDrawerOpen,
      addItem: (line, quantity = 1, replace = false) => {
        if (cart.storeId && cart.storeId !== line.storeId && !replace)
          return "different-store";
        setCart((current) => {
          const base =
            replace || (current.storeId && current.storeId !== line.storeId)
              ? { storeId: line.storeId, storeName: line.storeName, items: [] }
              : current.storeId
                ? current
                : {
                    storeId: line.storeId,
                    storeName: line.storeName,
                    items: [],
                  };
          const existing = base.items.find(
            (item) => item.inventoryId === line.inventoryId,
          );
          if (existing) {
            return {
              ...base,
              items: base.items.map((item) =>
                item.inventoryId === line.inventoryId
                  ? {
                      ...item,
                      quantity: Math.min(
                        item.quantity + quantity,
                        item.stockQty,
                      ),
                    }
                  : item,
              ),
            };
          }
          return {
            ...base,
            storeId: line.storeId,
            storeName: line.storeName,
            items: [
              ...base.items,
              { ...line, quantity: Math.min(quantity, line.stockQty) },
            ],
          };
        });
        return "added";
      },
      updateQuantity: (inventoryId, quantity) => {
        setCart((current) => ({
          ...current,
          items: current.items
            .map((item) =>
              item.inventoryId === inventoryId
                ? {
                    ...item,
                    quantity: Math.min(Math.max(quantity, 0), item.stockQty),
                  }
                : item,
            )
            .filter((item) => item.quantity > 0),
        }));
      },
      removeItem: (inventoryId) => {
        setCart((current) => {
          const items = current.items.filter(
            (item) => item.inventoryId !== inventoryId,
          );
          return items.length ? { ...current, items } : emptyCart;
        });
      },
      clearCart: () => setCart(emptyCart),
    };
  }, [cart, drawerOpen]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart must be used within CartProvider");
  return context;
}