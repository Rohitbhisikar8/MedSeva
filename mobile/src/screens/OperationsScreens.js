import React, { useCallback, useEffect, useState } from "react";
import { Alert, RefreshControl, Text, View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { OrderCard } from "../components/OrderCard";
import { useAuth } from "../context";
import { api } from "../api";
import { Badge, Button, Card, Empty, Input, Loading, Screen, SectionTitle, Stat, colors, money, statusText } from "../ui";

function useOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const load = useCallback(async () => { try { setOrders(await api("/api/orders")); } catch (error) { Alert.alert("Orders", error.message); } finally { setLoading(false); } }, []);
  useFocusEffect(useCallback(() => { load(); const timer = setInterval(load, 12000); return () => clearInterval(timer); }, [load]));
  async function action(actionName, order, reason) { try { await api(`/api/orders/${order.id}/advance`, { method: "PATCH", body: JSON.stringify({ action: actionName, reason }) }); await load(); } catch (error) { Alert.alert("Update failed", error.message); } }
  async function assign(order) { try { await api(`/api/orders/${order.id}/assign`, { method: "PATCH", body: JSON.stringify({}) }); await load(); } catch (error) { Alert.alert("Assignment failed", error.message); } }
  return { orders, loading, load, action, assign };
}

export function PharmacyOrdersScreen() {
  const { orders, loading, load, action, assign } = useOrders();
  if (loading) return <Loading />;
  const active = orders.filter((order) => !["DELIVERED", "REJECTED", "CANCELLED"].includes(order.status));
  return <Screen refreshControl={<RefreshControl refreshing={false} onRefresh={load} />}><SectionTitle title="Incoming orders" subtitle="Live orders routed to your pharmacy" /><View style={{ flexDirection: "row", gap: 8, marginBottom: 12 }}><Stat label="Active" value={active.length} icon="receipt-outline" /><Stat label="New" value={orders.filter((order) => order.status === "PLACED").length} icon="notifications-outline" color={colors.amber} /></View>{orders.length ? orders.map((order) => <OrderCard key={order.id} order={order} role="ROLE_PHARMACIST" onAction={action} onAssign={assign} />) : <Empty icon="file-tray-outline" title="No incoming orders" subtitle="New orders will appear here automatically." />}</Screen>;
}

export function InventoryScreen() {
  const [inventory, setInventory] = useState([]);
  const [drafts, setDrafts] = useState({});
  const [loading, setLoading] = useState(true);
  const load = useCallback(async () => { try { const data = await api("/api/stores/inventory"); setInventory(data); setDrafts(Object.fromEntries(data.map((row) => [row.inventory.id, { stockQty: String(row.inventory.stockQty), price: row.inventory.price }]))); } catch (error) { Alert.alert("Inventory", error.message); } finally { setLoading(false); } }, []);
  useEffect(() => {
    let active = true;
    async function fetchInventory() {
      try {
        const data = await api("/api/stores/inventory");
        if (active) {
          setInventory(data);
          setDrafts(Object.fromEntries(data.map((row) => [row.inventory.id, { stockQty: String(row.inventory.stockQty), price: row.inventory.price }])));
        }
      } catch (error) {
        if (active) Alert.alert("Inventory", error.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    void fetchInventory();
    return () => { active = false; };
  }, []);
  async function save(row) { const draft = drafts[row.inventory.id]; try { await api("/api/stores/inventory", { method: "PATCH", body: JSON.stringify({ inventoryId: row.inventory.id, stockQty: Number(draft.stockQty), price: Number(draft.price), prescriptionRequired: row.inventory.prescriptionRequired }) }); Alert.alert("Saved", `${row.medicine.name} updated.`); await load(); } catch (error) { Alert.alert("Save failed", error.message); } }
  if (loading) return <Loading />;
  return <Screen><SectionTitle title="Store inventory" subtitle="Your stock and prices are visible to customers" />{inventory.map((row) => <Card key={row.inventory.id}><View style={{ flexDirection: "row" }}><View style={{ flex: 1 }}><Text style={{ fontWeight: "800", color: colors.navy }}>{row.medicine.name}</Text><Text style={{ fontSize: 10, color: colors.muted, marginTop: 3 }}>{row.medicine.packSize}</Text></View>{row.inventory.prescriptionRequired && <Badge tone="red">Rx</Badge>}</View><View style={{ flexDirection: "row", gap: 8, marginTop: 12, alignItems: "flex-end" }}><View style={{ flex: 1 }}><Text style={{ fontSize: 10, color: colors.muted, marginBottom: 4 }}>Stock qty</Text><Input keyboardType="number-pad" value={drafts[row.inventory.id]?.stockQty} onChangeText={(value) => setDrafts((current) => ({ ...current, [row.inventory.id]: { ...current[row.inventory.id], stockQty: value } }))} /></View><View style={{ flex: 1 }}><Text style={{ fontSize: 10, color: colors.muted, marginBottom: 4 }}>Price ₹</Text><Input keyboardType="decimal-pad" value={drafts[row.inventory.id]?.price} onChangeText={(value) => setDrafts((current) => ({ ...current, [row.inventory.id]: { ...current[row.inventory.id], price: value } }))} /></View><Button small title="Save" onPress={() => save(row)} /></View></Card>)}</Screen>;
}

export function PharmacyStoreScreen() {
  const [store, setStore] = useState(null);
  const { user, logout } = useAuth();
  useEffect(() => {
    let active = true;
    api("/api/stores/me")
      .then((data) => { if (active) setStore(data); })
      .catch((error) => { if (active) Alert.alert("Store", error.message); });
    return () => { active = false; };
  }, []);
  async function toggleOpen() { try { const updated = await api("/api/stores/me", { method: "PATCH", body: JSON.stringify({ isOpen: !store.isOpen }) }); setStore(updated); } catch (error) { Alert.alert("Update failed", error.message); } }
  if (!store) return <Loading />;
  return <Screen><SectionTitle title="Store profile" subtitle={user.fullName} /><Card><View style={{ flexDirection: "row", justifyContent: "space-between" }}><View style={{ flex: 1 }}><Text style={{ fontSize: 19, fontWeight: "900", color: colors.navy }}>{store.name}</Text><Text style={{ color: colors.muted, marginTop: 5, fontSize: 12 }}>{store.addressLine}, {store.city}</Text></View><Badge tone={store.status === "VERIFIED" ? "green" : "amber"}>{store.status}</Badge></View><Text style={{ marginTop: 13, color: colors.muted, fontSize: 12 }}>License: {store.licenseNumber}</Text><Text style={{ marginTop: 5, color: colors.muted, fontSize: 12 }}>Hours: {store.openingTime}–{store.closingTime} · ETA {store.etaMinutes} min</Text><View style={{ marginTop: 15 }}><Button title={store.isOpen ? "Accepting orders · Tap to close" : "Store closed · Tap to open"} variant={store.isOpen ? "green" : "secondary"} onPress={toggleOpen} /></View></Card><Button title="Sign out" variant="secondary" icon="log-out-outline" onPress={logout} /></Screen>;
}

export function RiderDeliveriesScreen() {
  const { orders, loading, load, action } = useOrders();
  const { user } = useAuth();
  const [online, setOnline] = useState(user.isOnline);
  async function toggleDuty() { try { const result = await api("/api/rider/availability", { method: "PATCH", body: JSON.stringify({ isOnline: !online }) }); setOnline(result.isOnline); } catch (error) { Alert.alert("Duty status", error.message); } }
  if (loading) return <Loading />;
  const active = orders.filter((order) => !["DELIVERED", "REJECTED", "CANCELLED"].includes(order.status));
  const delivered = orders.filter((order) => order.status === "DELIVERED");
  return <Screen refreshControl={<RefreshControl refreshing={false} onRefresh={load} />}><SectionTitle title="My deliveries" subtitle={`Hello, ${user.fullName.split(" ")[0]}`} action={<Button small title={online ? "Online" : "Offline"} variant={online ? "green" : "dark"} onPress={toggleDuty} />} /><View style={{ flexDirection: "row", gap: 8, marginBottom: 12 }}><Stat label="Active" value={active.length} icon="bicycle-outline" /><Stat label="Completed" value={delivered.length} icon="checkmark-done-outline" color={colors.green} /></View>{active.length ? active.map((order) => <OrderCard key={order.id} order={order} role="ROLE_RIDER" onAction={action} />) : <Empty icon="bicycle-outline" title="No active deliveries" subtitle={online ? "New assignments will appear automatically." : "Go online to receive deliveries."} />}</Screen>;
}

export function AdminOverviewScreen() {
  const [overview, setOverview] = useState(null);
  const [verifications, setVerifications] = useState(null);
  const load = useCallback(async () => { try { const [overviewData, verificationData] = await Promise.all([api("/api/admin/overview"), api("/api/admin/verifications")]); setOverview(overviewData); setVerifications(verificationData); } catch (error) { Alert.alert("Admin", error.message); } }, []);
  useEffect(() => {
    let active = true;
    async function fetchAdmin() {
      try {
        const [overviewData, verificationData] = await Promise.all([api("/api/admin/overview"), api("/api/admin/verifications")]);
        if (active) {
          setOverview(overviewData);
          setVerifications(verificationData);
        }
      } catch (error) {
        if (active) Alert.alert("Admin", error.message);
      }
    }
    void fetchAdmin();
    return () => { active = false; };
  }, []);
  async function verify(kind, id, status = "VERIFIED") { try { await api("/api/admin/verifications", { method: "PATCH", body: JSON.stringify({ kind, id, status }) }); await load(); } catch (error) { Alert.alert("Verification", error.message); } }
  if (!overview || !verifications) return <Loading />;
  const pendingStores = verifications.stores.filter((entry) => entry.store.status === "PENDING");
  const pendingRiders = verifications.riders.filter((rider) => !rider.isVerified);
  return <Screen><SectionTitle title="Platform overview" subtitle="Marketplace health at a glance" /><View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 12 }}><Stat label="Delivered GMV" value={money(overview.revenue)} icon="cash-outline" color={colors.green} /><Stat label="Active orders" value={overview.activeOrders} icon="receipt-outline" /><Stat label="Pharmacies" value={overview.verifiedStores} icon="storefront-outline" /><Stat label="Users" value={overview.totalUsers} icon="people-outline" color={colors.amber} /></View><SectionTitle title="Verification queue" subtitle={`${pendingStores.length + pendingRiders.length} awaiting review`} />{pendingStores.map(({ store, owner }) => <Card key={store.id}><Text style={{ fontWeight: "800" }}>{store.name}</Text><Text style={{ fontSize: 11, color: colors.muted, marginTop: 4 }}>License {store.licenseNumber} · {owner.fullName}</Text><View style={{ flexDirection: "row", gap: 7, marginTop: 12 }}><Button small title="Verify & publish" variant="green" onPress={() => verify("STORE", store.id)} /><Button small title="Reject" variant="secondary" onPress={() => verify("STORE", store.id, "REJECTED")} /></View></Card>)}{pendingRiders.map((rider) => <Card key={rider.id}><Text style={{ fontWeight: "800" }}>{rider.fullName}</Text><Text style={{ fontSize: 11, color: colors.muted, marginTop: 4 }}>{rider.phone} · {rider.email}</Text><View style={{ flexDirection: "row", gap: 7, marginTop: 12 }}><Button small title="Approve rider" variant="green" onPress={() => verify("RIDER", rider.id)} /><Button small title="Reject" variant="secondary" onPress={() => verify("RIDER", rider.id, "REJECTED")} /></View></Card>)}{!pendingStores.length && !pendingRiders.length && <Empty icon="shield-checkmark-outline" title="Queue is clear" subtitle="No partner applications awaiting review." />}</Screen>;
}

export function AdminOrdersScreen() {
  const { orders, loading, load, action, assign } = useOrders();
  if (loading) return <Loading />;
  return <Screen refreshControl={<RefreshControl refreshing={false} onRefresh={load} />}><SectionTitle title="All platform orders" subtitle={`${orders.length} most recent orders`} />{orders.map((order) => <Card key={order.id}><View style={{ flexDirection: "row" }}><View style={{ flex: 1 }}><Text style={{ fontWeight: "900" }}>{order.orderCode}</Text><Text style={{ fontSize: 10, color: colors.muted, marginTop: 3 }}>{order.customer.fullName} → {order.store.name}</Text></View><Badge tone={["REJECTED", "CANCELLED"].includes(order.status) ? "red" : order.status === "DELIVERED" ? "green" : "amber"}>{statusText(order.status)}</Badge></View><View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 10 }}>{order.status === "PLACED" && <Button small title="Accept" variant="green" onPress={() => action("ACCEPT", order)} />}{order.status === "ACCEPTED" && <Button small title="Pack" onPress={() => action("PACK", order)} />}{["ACCEPTED", "PACKED"].includes(order.status) && !order.riderId && <Button small title="Assign rider" variant="secondary" onPress={() => assign(order)} />}{order.status === "PACKED" && order.riderId && <Button small title="Mark picked up" onPress={() => action("PICKUP", order)} />}{order.status === "OUT_FOR_DELIVERY" && <Button small title="Mark delivered" variant="green" onPress={() => action("DELIVER", order)} />}</View></Card>)}</Screen>;
}