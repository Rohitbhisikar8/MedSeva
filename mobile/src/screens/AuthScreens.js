import React, { useState } from "react";
import { Alert, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { api } from "../api";
import { useAuth } from "../context";
import { Button, Card, Input, Screen, colors, styles } from "../ui";

const demos = [
  ["Customer", "customer@medseva.in", "cart-outline"],
  ["Pharmacist", "pharmacist@medseva.in", "storefront-outline"],
  ["Rider", "rider@medseva.in", "bicycle-outline"],
  ["Admin", "admin@medseva.in", "shield-checkmark-outline"],
];

export function LoginScreen({ navigation }) {
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(loginEmail = email, loginPassword = password) {
    setBusy(true);
    try { await login(loginEmail, loginPassword); } catch (error) { Alert.alert("Sign in failed", error.message); } finally { setBusy(false); }
  }

  return (
    <Screen>
      <View style={{ alignItems: "center", marginVertical: 28 }}>
        <View style={{ width: 68, height: 68, borderRadius: 22, backgroundColor: colors.red, alignItems: "center", justifyContent: "center" }}><Ionicons name="medkit" size={36} color="#fff" /></View>
        <Text style={{ marginTop: 15, fontSize: 30, fontWeight: "900", color: colors.navy }}>Med <Text style={{ color: colors.red }}>Seva</Text></Text>
        <Text style={{ marginTop: 5, color: colors.muted }}>Your neighbourhood pharmacy, delivered</Text>
      </View>
      <Card>
        <Text style={{ fontSize: 21, fontWeight: "800", color: colors.navy }}>Welcome back</Text>
        <Text style={{ marginTop: 4, marginBottom: 18, color: colors.muted, fontSize: 12 }}>Sign in to your secure health account</Text>
        <Input value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" placeholder="Email address" style={{ marginBottom: 10 }} />
        <Input value={password} onChangeText={setPassword} secureTextEntry placeholder="Password" style={{ marginBottom: 14 }} />
        <Button title={busy ? "Signing in…" : "Sign in securely"} onPress={() => submit()} disabled={busy} icon="lock-closed-outline" />
        <TouchableOpacity onPress={() => navigation.navigate("Register")} style={{ marginTop: 17, alignItems: "center" }}><Text style={{ color: colors.muted, fontSize: 13 }}>New to Med Seva? <Text style={{ color: colors.red, fontWeight: "800" }}>Create account</Text></Text></TouchableOpacity>
      </Card>
      <Text style={{ marginVertical: 15, textAlign: "center", color: colors.muted, fontSize: 11, fontWeight: "700", letterSpacing: 1 }}>EXPLORE DEMO ACCOUNTS</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between" }}>
        {demos.map(([label, demoEmail, icon]) => <TouchableOpacity key={label} onPress={() => submit(demoEmail, "password123")} style={{ width: "48%", backgroundColor: "#fff", borderRadius: 14, borderWidth: 1, borderColor: colors.border, padding: 14, marginBottom: 10 }}><Ionicons name={icon} size={22} color={colors.red} /><Text style={{ marginTop: 8, fontWeight: "800", color: colors.navy }}>{label}</Text><Text style={{ marginTop: 3, color: colors.muted, fontSize: 10 }}>One-tap demo login</Text></TouchableOpacity>)}
      </View>
      <Text style={{ textAlign: "center", color: "#94A3B8", fontSize: 10, marginTop: 8 }}>All demo accounts use password: password123</Text>
    </Screen>
  );
}

export function RegisterScreen({ navigation }) {
  const { login } = useAuth();
  const [role, setRole] = useState("ROLE_CUSTOMER");
  const [form, setForm] = useState({ fullName: "", email: "", phone: "", password: "", storeName: "", licenseNumber: "", addressLine: "", pincode: "", city: "Bengaluru", state: "Karnataka" });
  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  async function submit() {
    try {
      const result = await api("/api/auth/register", { method: "POST", body: JSON.stringify({ ...form, role }) });
      await login(form.email, form.password);
      Alert.alert("Account created", role === "ROLE_CUSTOMER" ? "Welcome to Med Seva!" : "Your profile is now awaiting verification.");
      return result;
    } catch (error) { Alert.alert("Registration failed", error.message); }
  }

  return (
    <Screen>
      <Text style={{ fontSize: 25, fontWeight: "900", color: colors.navy, marginBottom: 5 }}>Create account</Text>
      <Text style={{ color: colors.muted, marginBottom: 18 }}>Join as a customer, pharmacy or rider</Text>
      <View style={{ flexDirection: "row", gap: 7, marginBottom: 15 }}>{[["ROLE_CUSTOMER", "Customer"], ["ROLE_PHARMACIST", "Pharmacy"], ["ROLE_RIDER", "Rider"]].map(([value, label]) => <TouchableOpacity key={value} onPress={() => setRole(value)} style={{ flex: 1, padding: 11, borderRadius: 11, alignItems: "center", backgroundColor: role === value ? "#FEE2E2" : "#fff", borderWidth: 1, borderColor: role === value ? colors.red : colors.border }}><Text style={{ fontSize: 11, fontWeight: "800", color: role === value ? colors.red : colors.muted }}>{label}</Text></TouchableOpacity>)}</View>
      <Card>
        <Input placeholder="Full name" value={form.fullName} onChangeText={(value) => update("fullName", value)} style={{ marginBottom: 9 }} />
        <Input placeholder="10-digit mobile" value={form.phone} onChangeText={(value) => update("phone", value)} keyboardType="phone-pad" style={{ marginBottom: 9 }} />
        <Input placeholder="Email address" value={form.email} onChangeText={(value) => update("email", value)} autoCapitalize="none" style={{ marginBottom: 9 }} />
        <Input placeholder="Password (8+ characters)" value={form.password} onChangeText={(value) => update("password", value)} secureTextEntry style={{ marginBottom: 9 }} />
        {role === "ROLE_PHARMACIST" && <><Input placeholder="Pharmacy name" value={form.storeName} onChangeText={(value) => update("storeName", value)} style={{ marginBottom: 9 }} /><Input placeholder="Drug license number" value={form.licenseNumber} onChangeText={(value) => update("licenseNumber", value)} style={{ marginBottom: 9 }} /><Input placeholder="Shop address" value={form.addressLine} onChangeText={(value) => update("addressLine", value)} style={{ marginBottom: 9 }} /><Input placeholder="6-digit pincode" value={form.pincode} onChangeText={(value) => update("pincode", value)} keyboardType="number-pad" style={{ marginBottom: 9 }} /></>}
        <Button title="Create account" onPress={submit} icon="person-add-outline" />
        {role !== "ROLE_CUSTOMER" && <Text style={{ marginTop: 10, color: colors.muted, fontSize: 11, textAlign: "center" }}>Pharmacy and rider accounts require admin verification.</Text>}
      </Card>
      <Button title="Back to sign in" variant="secondary" onPress={() => navigation.goBack()} />
    </Screen>
  );
}
