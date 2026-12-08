import React, { useCallback, useEffect, useState } from "react";
import { Alert, RefreshControl, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system";
import { Ionicons } from "@expo/vector-icons";
import { api } from "../api";
import { OrderCard } from "../components/OrderCard";
import { useAuth, useCart } from "../context";
import { Badge, Button, Card, Empty, Input, Loading, Screen, SectionTitle, Stat, colors, money } from "../ui";

const categories = ["All", "Medicines & Pharmacy", "Kids & Baby Care", "Women's Health & Wellness", "Cosmetics & Skincare"];

export function ShopScreen({ navigation }) {
  const [products, setProducts] = useState([]);
  const [stores, setStores] = useState([]);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [loading, setLoading] = useState(true);
  const { addItem, replaceWith, cart } = useCart();

  const load = useCallback(async () => {
    try {
      const params = new URLSearchParams({ pincode: "560102" });
      if (query) params.set("q", query);
      if (category !== "All") params.set("category", category);
      const [productData, storeData] = await Promise.all([api(`/api/medicines?${params}`), api("/api/stores?pincode=560102")]);
      setProducts(productData);
      setStores(storeData);
    } catch (error) { Alert.alert("Unable to load", error.message); } finally { setLoading(false); }
  }, [query, category]);

  useEffect(() => { const timer = setTimeout(load, 250); return () => clearTimeout(timer); }, [load]);

  function add(product, offer) {
    if (addItem(product, offer)) Alert.alert("Added to cart", `${product.name} from ${offer.storeName}`);
    else Alert.alert("Switch pharmacy?", `Your cart contains items from ${cart.storeName}. Clear it and order from ${offer.storeName}?`, [{ text: "Keep cart", style: "cancel" }, { text: "Switch", onPress: () => replaceWith(product, offer) }]);
  }

  if (loading) return <Loading />;
  return (
    <Screen>
      <View style={{ backgroundColor: colors.navy, borderRadius: 22, padding: 20, marginBottom: 16 }}><Text style={{ color: "#6EE7B7", fontSize: 11, fontWeight: "800" }}>● VERIFIED LOCAL PHARMACIES</Text><Text style={{ color: "#fff", fontSize: 26, lineHeight: 32, fontWeight: "900", marginTop: 10 }}>Healthcare from stores you trust.</Text><Text style={{ color: "#CBD5E1", fontSize: 12, marginTop: 8 }}>HSR Layout · {stores.length} pharmacies · 28–42 min</Text></View>
      <Input value={query} onChangeText={setQuery} placeholder="Search brand, salt or category" style={{ marginBottom: 12 }} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 15 }}>{categories.map((item) => <TouchableOpacity key={item} onPress={() => setCategory(item)} style={{ paddingHorizontal: 13, paddingVertical: 9, marginRight: 7, borderRadius: 20, backgroundColor: category === item ? colors.navy : "#fff", borderWidth: 1, borderColor: category === item ? colors.navy : colors.border }}><Text style={{ color: category === item ? "#fff" : colors.muted, fontSize: 11, fontWeight: "700" }}>{item === "All" ? "All" : item.replace(" & Wellness", "").replace(" & Pharmacy", "").replace(" & Skincare", "")}</Text></TouchableOpacity>)}</ScrollView>
      <SectionTitle title="Available near you" subtitle={`${products.length} products from local stores`} />
      {products.map((product) => { const offer = product.offers.find((item) => item.stockQty > 0) || product.offers[0]; if (!offer) return null; return <Card key={product.id}><View style={{ flexDirection: "row" }}><View style={{ flex: 1 }}><View style={{ flexDirection: "row", gap: 5 }}>{offer.prescriptionRequired && <Badge tone="red">Rx</Badge>}<Badge tone="slate">{product.packSize}</Badge></View><Text style={{ fontSize: 15, fontWeight: "800", color: colors.navy, marginTop: 8 }}>{product.name}</Text><Text numberOfLines={1} style={{ fontSize: 11, color: colors.muted, marginTop: 4 }}>{product.saltComposition}</Text><Text style={{ fontSize: 10, color: colors.muted, marginTop: 3 }}>{product.manufacturer}</Text></View><View style={{ alignItems: "flex-end" }}><Text style={{ fontSize: 18, fontWeight: "900" }}>{money(offer.price)}</Text><Text style={{ fontSize: 10, color: "#94A3B8", textDecorationLine: "line-through" }}>{money(product.mrp)}</Text><Text style={{ fontSize: 10, color: offer.stockQty ? colors.green : colors.red, marginTop: 5 }}>{offer.stockQty ? `${offer.etaMinutes} min` : "Unavailable"}</Text></View></View><View style={{ flexDirection: "row", alignItems: "center", marginTop: 12 }}><Ionicons name="storefront-outline" size={14} color={colors.red} /><Text numberOfLines={1} style={{ flex: 1, marginLeft: 5, fontSize: 10, color: colors.muted }}>{offer.storeName} · ★ {offer.storeRating}</Text><Button small title={offer.stockQty ? "Add" : "Sold out"} disabled={!offer.stockQty} onPress={() => add(product, offer)} icon="add" /></View></Card>; })}
      {!products.length && <Empty icon="search-outline" title="No products found" subtitle="Try another medicine, salt or category." />}
    </Screen>
  );
}

export function CartScreen({ navigation }) {
  const { cart, subtotal, update, clear } = useCart();
  const { user } = useAuth();
  const [form, setForm] = useState({ name: user?.fullName || "", phone: user?.phone || "", addressLine: "", city: "Bengaluru", state: "Karnataka", pincode: "560102", note: "" });
  const [prescription, setPrescription] = useState(null);
  const [busy, setBusy] = useState(false);
  const rxRequired = cart.items.some((item) => item.prescriptionRequired);
  const deliveryFee = subtotal >= 499 || subtotal === 0 ? 0 : Number(cart.items[0]?.deliveryFee || 29);
  const updateForm = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  async function pickPrescription() {
    try {
      const result = await DocumentPicker.getDocumentAsync({ type: ["image/*", "application/pdf"], copyToCacheDirectory: true });
      if (result.canceled) return;
      const file = result.assets[0];
      if (file.size > 2 * 1024 * 1024) return Alert.alert("File too large", "Choose a prescription smaller than 2 MB.");
      const base64 = await FileSystem.readAsStringAsync(file.uri, { encoding: FileSystem.EncodingType.Base64 });
      setPrescription({ name: file.name, url: `data:${file.mimeType || "application/octet-stream"};base64,${base64}` });
      Alert.alert("Prescription attached", file.name);
    } catch { Alert.alert("Unable to attach", "Please try another file or paste a reference link."); }
  }

  async function checkout() {
    if (!form.name || form.phone.length !== 10 || form.addressLine.length < 8 || form.pincode.length !== 6) return Alert.alert("Check delivery details", "Enter your name, 10-digit mobile, complete address and 6-digit pincode.");
    if (rxRequired && !prescription) return Alert.alert("Prescription required", "Attach a prescription for the Rx medicines in your cart.");
    setBusy(true);
    try {
      const order = await api("/api/orders", { method: "POST", body: JSON.stringify({ storeId: cart.storeId, items: cart.items.map((item) => ({ inventoryId: item.inventoryId, quantity: item.quantity })), delivery: form, prescriptionUrl: prescription?.url || null, customerNote: form.note, paymentMethod: "COD" }) });
      clear();
      setPrescription(null);
      Alert.alert("Order confirmed", `${order.orderCode} has been sent to ${order.store.name}.`, [{ text: "Track order", onPress: () => navigation.navigate("Orders") }]);
    } catch (error) { Alert.alert("Checkout failed", error.message); } finally { setBusy(false); }
  }

  if (!cart.items.length) return <Screen><Empty icon="cart-outline" title="Your cart is empty" subtitle="Add products from a verified neighbourhood pharmacy." /><Button title="Browse products" onPress={() => navigation.navigate("Shop")} /></Screen>;
  return (
    <Screen>
      <SectionTitle title="Your cart" subtitle={`Fulfilled by ${cart.storeName}`} />
      {cart.items.map((item) => <Card key={item.inventoryId} style={{ flexDirection: "row", alignItems: "center" }}><View style={{ flex: 1 }}><Text style={{ fontWeight: "800", color: colors.navy }}>{item.name}</Text><Text style={{ fontSize: 11, color: colors.muted, marginTop: 3 }}>{money(item.price)} each{item.prescriptionRequired ? " · Rx" : ""}</Text></View><View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}><TouchableOpacity onPress={() => update(item.inventoryId, item.quantity - 1)}><Ionicons name="remove-circle-outline" size={25} color={colors.red} /></TouchableOpacity><Text style={{ fontWeight: "800" }}>{item.quantity}</Text><TouchableOpacity onPress={() => update(item.inventoryId, item.quantity + 1)}><Ionicons name="add-circle-outline" size={25} color={colors.green} /></TouchableOpacity></View></Card>)}
      <Card><Text style={{ fontWeight: "800", marginBottom: 10 }}>Prescription {rxRequired && <Text style={{ color: colors.red }}>· Required</Text>}</Text><Button title={prescription ? `Attached: ${prescription.name}` : "Choose JPG, PNG or PDF (max 2 MB)"} variant="secondary" icon="document-attach-outline" onPress={pickPrescription} /></Card>
      <Card><Text style={{ fontWeight: "800", marginBottom: 12 }}>Delivery address</Text><Input placeholder="Full name" value={form.name} onChangeText={(value) => updateForm("name", value)} style={{ marginBottom: 8 }} /><Input placeholder="10-digit mobile" value={form.phone} onChangeText={(value) => updateForm("phone", value)} keyboardType="phone-pad" style={{ marginBottom: 8 }} /><Input placeholder="House, street and area" value={form.addressLine} onChangeText={(value) => updateForm("addressLine", value)} style={{ marginBottom: 8 }} /><View style={{ flexDirection: "row", gap: 8 }}><Input placeholder="City" value={form.city} onChangeText={(value) => updateForm("city", value)} style={{ flex: 1 }} /><Input placeholder="Pincode" value={form.pincode} onChangeText={(value) => updateForm("pincode", value)} keyboardType="number-pad" style={{ flex: 1 }} /></View></Card>
      <Card><View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 7 }}><Text style={{ color: colors.muted }}>Item total</Text><Text>{money(subtotal)}</Text></View><View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 7 }}><Text style={{ color: colors.muted }}>Delivery</Text><Text style={{ color: deliveryFee ? colors.navy : colors.green }}>{deliveryFee ? money(deliveryFee) : "FREE"}</Text></View><View style={{ flexDirection: "row", justifyContent: "space-between", borderTopWidth: 1, borderColor: colors.border, paddingTop: 10 }}><Text style={{ fontWeight: "900" }}>To pay · COD</Text><Text style={{ fontWeight: "900", fontSize: 18 }}>{money(subtotal + deliveryFee)}</Text></View></Card>
      <Button title={busy ? "Placing order…" : "Place order securely"} onPress={checkout} disabled={busy || (rxRequired && !prescription)} icon="shield-checkmark-outline" />
    </Screen>
  );
}

export function OrdersScreen() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const load = useCallback(async () => { try { setOrders(await api("/api/orders")); } catch (error) { Alert.alert("Orders", error.message); } finally { setLoading(false); } }, []);
  useFocusEffect(useCallback(() => { load(); const timer = setInterval(load, 15000); return () => clearInterval(timer); }, [load]));
  async function action(actionName, order, reason) { try { await api(`/api/orders/${order.id}/advance`, { method: "PATCH", body: JSON.stringify({ action: actionName, reason }) }); await load(); } catch (error) { Alert.alert("Update failed", error.message); } }
  if (loading) return <Loading />;
  const active = orders.filter((order) => !["DELIVERED", "REJECTED", "CANCELLED"].includes(order.status));
  return <Screen refreshControl={<RefreshControl refreshing={false} onRefresh={load} />}><SectionTitle title="Your orders" subtitle="Live status refreshes every 15 seconds" /><View style={{ flexDirection: "row", gap: 8, marginBottom: 12 }}><Stat label="Active" value={active.length} icon="time-outline" color={colors.amber} /><Stat label="Delivered" value={orders.filter((order) => order.status === "DELIVERED").length} icon="checkmark-done-outline" color={colors.green} /></View>{orders.length ? orders.map((order) => <OrderCard key={order.id} order={order} role="ROLE_CUSTOMER" onAction={action} />) : <Empty icon="receipt-outline" title="No orders yet" subtitle="Your current and past orders will appear here." />}</Screen>;
}

export function AccountScreen() {
  const { user, logout } = useAuth();
  return <Screen><SectionTitle title="My account" /><Card><Text style={{ fontSize: 20, fontWeight: "900", color: colors.navy }}>{user.fullName}</Text><Text style={{ marginTop: 5, color: colors.muted }}>{user.email}</Text><Text style={{ marginTop: 3, color: colors.muted }}>{user.phone}</Text><View style={{ marginTop: 12 }}><Badge tone="green">{user.role.replace("ROLE_", "")}</Badge></View></Card><Card><Text style={{ fontWeight: "800", marginBottom: 8 }}>Delivery pincode</Text><Text style={{ color: colors.muted }}>HSR Layout · Bengaluru · 560102</Text></Card><Button title="Sign out" variant="secondary" icon="log-out-outline" onPress={logout} /></Screen>;
}
