import React from "react";
import { Linking, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Badge, Button, Card, money, statusText } from "../ui";

const toneFor = (status) => status === "DELIVERED" ? "green" : ["REJECTED", "CANCELLED"].includes(status) ? "red" : ["PLACED", "ACCEPTED"].includes(status) ? "amber" : "slate";

export function OrderCard({ order, role, onAction, onAssign }) {
  const needsRx = order.items.some((item) => item.prescriptionRequired);
  return (
    <Card>
      <View style={{ flexDirection: "row", alignItems: "flex-start" }}><View style={{ flex: 1 }}><Text style={{ fontSize: 16, fontWeight: "900", color: "#0F172A" }}>{order.orderCode}</Text><Text style={{ fontSize: 10, color: "#64748B", marginTop: 3 }}>{new Date(order.placedAt).toLocaleString("en-IN")}</Text></View><Badge tone={toneFor(order.status)}>{statusText(order.status)}</Badge></View>
      <View style={{ marginTop: 13, paddingTop: 12, borderTopWidth: 1, borderColor: "#F1F5F9" }}>
        {order.items.map((item) => <View key={item.id} style={{ flexDirection: "row", marginBottom: 6 }}><Text style={{ flex: 1, color: "#334155", fontSize: 12 }}>{item.medicineName} × {item.quantity}{item.prescriptionRequired ? " · Rx" : ""}</Text><Text style={{ fontWeight: "700", fontSize: 12 }}>{money(item.lineTotal)}</Text></View>)}
        <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 7 }}><Text style={{ color: "#64748B", fontSize: 12 }}>Total · {order.paymentMethod === "COD" ? "Cash" : "UPI"}</Text><Text style={{ fontSize: 16, fontWeight: "900" }}>{money(order.totalAmount)}</Text></View>
      </View>
      <View style={{ marginTop: 11, backgroundColor: "#F8FAFC", borderRadius: 11, padding: 11 }}>
        {role !== "ROLE_PHARMACIST" && <Text style={{ fontSize: 11, color: "#475569", marginBottom: 5 }}>🏪 {order.store.name} · {order.store.phone}</Text>}
        {role !== "ROLE_CUSTOMER" && <Text style={{ fontSize: 11, color: "#475569", marginBottom: 5 }}>👤 {order.customer.fullName} · {order.customer.phone}</Text>}
        <Text style={{ fontSize: 11, color: "#475569", lineHeight: 17 }}>📍 {order.deliveryAddressLine}, {order.deliveryCity} – {order.deliveryPincode}</Text>
        {order.rider && <Text style={{ fontSize: 11, color: "#475569", marginTop: 5 }}>🛵 {order.rider.fullName} · {order.rider.phone}</Text>}
      </View>
      {needsRx && order.prescriptionUrl && role !== "ROLE_CUSTOMER" && <View style={{ marginTop: 9, padding: 10, backgroundColor: order.prescriptionVerified ? "#ECFDF5" : "#FFFBEB", borderRadius: 10 }}><Text style={{ fontSize: 11, color: order.prescriptionVerified ? "#047857" : "#B45309", fontWeight: "700" }}>Prescription {order.prescriptionVerified ? "verified" : "awaiting review"}</Text><View style={{ flexDirection: "row", gap: 7, marginTop: 8 }}><Button small title="View Rx" variant="secondary" icon="document-text-outline" onPress={() => Linking.openURL(order.prescriptionUrl)} />{role === "ROLE_PHARMACIST" && !order.prescriptionVerified && <Button small title="Verify Rx" variant="green" onPress={() => onAction("VERIFY_PRESCRIPTION", order)} />}</View></View>}
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 7, marginTop: 12 }}>
        {role === "ROLE_CUSTOMER" && order.status === "PLACED" && <Button small title="Cancel order" variant="secondary" onPress={() => onAction("CANCEL", order, "Cancelled from mobile app")} />}
        {role === "ROLE_PHARMACIST" && order.status === "PLACED" && <><Button small title="Accept" variant="green" disabled={needsRx && !order.prescriptionVerified} onPress={() => onAction("ACCEPT", order)} /><Button small title="Reject" variant="secondary" onPress={() => onAction("REJECT", order, "Stock unavailable")} /></>}
        {role === "ROLE_PHARMACIST" && ["ACCEPTED", "PACKED"].includes(order.status) && !order.riderId && <Button small title="Assign rider" variant="secondary" icon="bicycle-outline" onPress={() => onAssign(order)} />}
        {role === "ROLE_PHARMACIST" && order.status === "ACCEPTED" && <Button small title="Mark packed" onPress={() => onAction("PACK", order)} />}
        {role === "ROLE_RIDER" && order.status === "PACKED" && <Button small title="Confirm pickup" onPress={() => onAction("PICKUP", order)} />}
        {role === "ROLE_RIDER" && order.status === "OUT_FOR_DELIVERY" && <Button small title="Mark delivered" variant="green" onPress={() => onAction("DELIVER", order)} />}
        {role === "ROLE_RIDER" && <Button small title="Navigate" variant="secondary" icon="navigate-outline" onPress={() => Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${order.deliveryAddressLine} ${order.deliveryCity}`)}`)} />}
        <TouchableOpacity style={{ marginLeft: "auto", alignSelf: "center" }} onPress={() => Linking.openURL(`tel:${role === "ROLE_PHARMACIST" ? order.customer.phone : order.store.phone}`)}><Ionicons name="call-outline" size={20} color="#DC2626" /></TouchableOpacity>
      </View>
    </Card>
  );
}
