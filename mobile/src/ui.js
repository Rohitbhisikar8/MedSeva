import React from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

export const colors = { red: "#DC2626", green: "#059669", navy: "#0F172A", muted: "#64748B", border: "#E2E8F0", background: "#F8FAFC", white: "#FFFFFF", amber: "#D97706" };

export const money = (value) => `₹${Number(value || 0).toFixed(2)}`;
export const statusText = (status) => status?.replaceAll("_", " ").toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase());

export function Button({ title, onPress, variant = "primary", disabled = false, icon, small = false }) {
  const background = variant === "primary" ? colors.red : variant === "green" ? colors.green : variant === "dark" ? colors.navy : colors.white;
  return (
    <TouchableOpacity onPress={onPress} disabled={disabled} style={[styles.button, small && styles.buttonSmall, { backgroundColor: background }, variant === "secondary" && styles.secondaryButton, disabled && { opacity: 0.55 }]}>
      {icon && <Ionicons name={icon} size={small ? 15 : 18} color={variant === "secondary" ? colors.navy : "#fff"} />}
      <Text style={[styles.buttonText, small && { fontSize: 12 }, variant === "secondary" && { color: colors.navy }]}>{title}</Text>
    </TouchableOpacity>
  );
}

export function Input(props) {
  return <TextInput placeholderTextColor="#94A3B8" {...props} style={[styles.input, props.style]} />;
}

export function Card({ children, style }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Badge({ children, tone = "slate" }) {
  const toneStyle = tone === "green" ? styles.badgeGreen : tone === "red" ? styles.badgeRed : tone === "amber" ? styles.badgeAmber : styles.badgeSlate;
  return <View style={[styles.badge, toneStyle]}><Text style={[styles.badgeText, tone === "green" && { color: "#047857" }, tone === "red" && { color: "#B91C1C" }, tone === "amber" && { color: "#B45309" }]}>{children}</Text></View>;
}

export function Empty({ icon = "file-tray-outline", title, subtitle }) {
  return <View style={styles.empty}><Ionicons name={icon} size={46} color="#CBD5E1" /><Text style={styles.emptyTitle}>{title}</Text>{subtitle && <Text style={styles.emptySubtitle}>{subtitle}</Text>}</View>;
}

export function Loading() {
  return <View style={styles.loading}><ActivityIndicator size="large" color={colors.red} /></View>;
}

export function Screen({ children, scroll = true, refreshControl }) {
  if (!scroll) return <View style={styles.screen}>{children}</View>;
  return <ScrollView style={styles.screen} contentContainerStyle={{ padding: 16, paddingBottom: 40 }} refreshControl={refreshControl}>{children}</ScrollView>;
}

export function SectionTitle({ title, subtitle, action }) {
  return <View style={styles.sectionHeader}><View style={{ flex: 1 }}><Text style={styles.sectionTitle}>{title}</Text>{subtitle && <Text style={styles.sectionSubtitle}>{subtitle}</Text>}</View>{action}</View>;
}

export function Stat({ label, value, icon, color = colors.red }) {
  return <Card style={styles.stat}><Ionicons name={icon} size={21} color={color} /><Text style={styles.statValue}>{value}</Text><Text style={styles.statLabel}>{label}</Text></Card>;
}

export const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  button: { minHeight: 46, borderRadius: 13, paddingHorizontal: 16, alignItems: "center", justifyContent: "center", flexDirection: "row", gap: 7 },
  buttonSmall: { minHeight: 35, paddingHorizontal: 11, borderRadius: 10 },
  buttonText: { color: "#fff", fontWeight: "700", fontSize: 14 },
  secondaryButton: { borderWidth: 1, borderColor: colors.border },
  input: { minHeight: 46, borderWidth: 1, borderColor: colors.border, borderRadius: 12, paddingHorizontal: 13, color: colors.navy, backgroundColor: "#fff", fontSize: 14 },
  card: { backgroundColor: "#fff", borderRadius: 17, borderWidth: 1, borderColor: "#E8EDF2", padding: 15, marginBottom: 12, shadowColor: "#0F172A", shadowOpacity: 0.04, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 1 },
  badge: { alignSelf: "flex-start", borderRadius: 20, paddingHorizontal: 9, paddingVertical: 5 },
  badgeText: { fontSize: 10, fontWeight: "800" },
  badgeGreen: { backgroundColor: "#D1FAE5" }, badgeRed: { backgroundColor: "#FEE2E2" }, badgeAmber: { backgroundColor: "#FEF3C7" }, badgeSlate: { backgroundColor: "#F1F5F9" },
  empty: { alignItems: "center", justifyContent: "center", paddingVertical: 55, paddingHorizontal: 30 },
  emptyTitle: { marginTop: 12, fontSize: 17, fontWeight: "800", color: colors.navy },
  emptySubtitle: { marginTop: 6, fontSize: 13, color: colors.muted, textAlign: "center", lineHeight: 19 },
  loading: { flex: 1, alignItems: "center", justifyContent: "center", padding: 50 },
  sectionHeader: { flexDirection: "row", alignItems: "center", marginBottom: 13, gap: 10 },
  sectionTitle: { fontSize: 22, fontWeight: "800", color: colors.navy },
  sectionSubtitle: { marginTop: 3, color: colors.muted, fontSize: 12 },
  stat: { width: "48%", marginBottom: 10 },
  statValue: { marginTop: 10, fontSize: 23, fontWeight: "800", color: colors.navy },
  statLabel: { marginTop: 2, fontSize: 11, color: colors.muted },
});
