import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import { api, setAccessToken } from "./api";

const AuthContext = createContext(null);
const CartContext = createContext(null);
const TOKEN_KEY = "medseva_access_token";

export function AppProviders({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cart, setCart] = useState({ storeId: null, storeName: null, items: [] });

  useEffect(() => {
    (async () => {
      try {
        const token = await SecureStore.getItemAsync(TOKEN_KEY);
        if (token) {
          setAccessToken(token);
          setUser(await api("/api/auth/me"));
        }
        const storedCart = await AsyncStorage.getItem("medseva_mobile_cart");
        if (storedCart) setCart(JSON.parse(storedCart));
      } catch {
        await SecureStore.deleteItemAsync(TOKEN_KEY);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    AsyncStorage.setItem("medseva_mobile_cart", JSON.stringify(cart));
  }, [cart]);

  const auth = useMemo(() => ({
    user,
    loading,
    login: async (email, password) => {
      const result = await api("/api/auth/login", { method: "POST", body: JSON.stringify({ email, password }) });
      await SecureStore.setItemAsync(TOKEN_KEY, result.token);
      setAccessToken(result.token);
      setUser(result);
      return result;
    },
    logout: async () => {
      await SecureStore.deleteItemAsync(TOKEN_KEY);
      setAccessToken(null);
      setUser(null);
    },
  }), [user, loading]);

  const cartValue = useMemo(() => ({
    cart,
    addItem: (product, offer) => {
      if (cart.storeId && cart.storeId !== offer.storeId) return false;
      setCart((current) => {
        const existing = current.items.find((item) => item.inventoryId === offer.inventoryId);
        const items = existing
          ? current.items.map((item) => item.inventoryId === offer.inventoryId ? { ...item, quantity: Math.min(item.quantity + 1, offer.stockQty) } : item)
          : [...current.items, { inventoryId: offer.inventoryId, medicineId: product.id, name: product.name, quantity: 1, price: Number(offer.price), stockQty: offer.stockQty, prescriptionRequired: offer.prescriptionRequired, deliveryFee: Number(offer.deliveryFee) }];
        return { storeId: offer.storeId, storeName: offer.storeName, items };
      });
      return true;
    },
    replaceWith: (product, offer) => {
      setCart({ storeId: offer.storeId, storeName: offer.storeName, items: [{ inventoryId: offer.inventoryId, medicineId: product.id, name: product.name, quantity: 1, price: Number(offer.price), stockQty: offer.stockQty, prescriptionRequired: offer.prescriptionRequired, deliveryFee: Number(offer.deliveryFee) }] });
    },
    update: (inventoryId, quantity) => setCart((current) => ({ ...current, items: current.items.map((item) => item.inventoryId === inventoryId ? { ...item, quantity: Math.max(0, Math.min(quantity, item.stockQty)) } : item).filter((item) => item.quantity > 0) })),
    clear: () => setCart({ storeId: null, storeName: null, items: [] }),
    subtotal: cart.items.reduce((sum, item) => sum + item.price * item.quantity, 0),
  }), [cart]);

  return <AuthContext.Provider value={auth}><CartContext.Provider value={cartValue}>{children}</CartContext.Provider></AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
export const useCart = () => useContext(CartContext);
