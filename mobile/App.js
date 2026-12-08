import React from "react";
import { NavigationContainer, DefaultTheme } from "@react-navigation/native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { Ionicons } from "@expo/vector-icons";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AppProviders, useAuth } from "./src/context";
import { Loading, colors } from "./src/ui";
import { LoginScreen, RegisterScreen } from "./src/screens/AuthScreens";
import { AccountScreen, CartScreen, OrdersScreen, ShopScreen } from "./src/screens/CustomerScreens";
import { AdminOrdersScreen, AdminOverviewScreen, InventoryScreen, PharmacyOrdersScreen, PharmacyStoreScreen, RiderDeliveriesScreen } from "./src/screens/OperationsScreens";

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();
const theme = { ...DefaultTheme, colors: { ...DefaultTheme.colors, background: colors.background, primary: colors.red } };
const icons = { Shop: ["storefront", "storefront-outline"], Cart: ["cart", "cart-outline"], Orders: ["receipt", "receipt-outline"], Account: ["person", "person-outline"], Incoming: ["file-tray-full", "file-tray-full-outline"], Inventory: ["cube", "cube-outline"], Store: ["business", "business-outline"], Deliveries: ["bicycle", "bicycle-outline"], Overview: ["grid", "grid-outline"], AdminOrders: ["list", "list-outline"] };

function tabOptions(name) {
  return {
    tabBarIcon: ({ color, focused, size }) => <Ionicons name={(icons[name] || icons.Account)[focused ? 0 : 1]} size={size} color={color} />,
  };
}

function RoleTabs() {
  const { user } = useAuth();
  return (
    <Tab.Navigator screenOptions={{ headerStyle: { backgroundColor: "#fff" }, headerTintColor: colors.navy, headerTitleStyle: { fontWeight: "800" }, tabBarActiveTintColor: colors.red, tabBarInactiveTintColor: "#94A3B8", tabBarStyle: { height: 62, paddingBottom: 8, paddingTop: 5 }, headerShadowVisible: false }}>
      {user.role === "ROLE_CUSTOMER" && <><Tab.Screen name="Shop" component={ShopScreen} options={{ title: "Med Seva", ...tabOptions("Shop") }} /><Tab.Screen name="Cart" component={CartScreen} options={tabOptions("Cart")} /><Tab.Screen name="Orders" component={OrdersScreen} options={tabOptions("Orders")} /><Tab.Screen name="Account" component={AccountScreen} options={tabOptions("Account")} /></>}
      {user.role === "ROLE_PHARMACIST" && <><Tab.Screen name="Incoming" component={PharmacyOrdersScreen} options={{ title: "Incoming orders", ...tabOptions("Incoming") }} /><Tab.Screen name="Inventory" component={InventoryScreen} options={tabOptions("Inventory")} /><Tab.Screen name="Store" component={PharmacyStoreScreen} options={{ title: "Store profile", ...tabOptions("Store") }} /></>}
      {user.role === "ROLE_RIDER" && <><Tab.Screen name="Deliveries" component={RiderDeliveriesScreen} options={tabOptions("Deliveries")} /><Tab.Screen name="Account" component={AccountScreen} options={tabOptions("Account")} /></>}
      {user.role === "ROLE_ADMIN" && <><Tab.Screen name="Overview" component={AdminOverviewScreen} options={tabOptions("Overview")} /><Tab.Screen name="AdminOrders" component={AdminOrdersScreen} options={{ title: "All orders", ...tabOptions("AdminOrders") }} /><Tab.Screen name="Account" component={AccountScreen} options={tabOptions("Account")} /></>}
    </Tab.Navigator>
  );
}

function RootNavigator() {
  const { user, loading } = useAuth();
  if (loading) return <Loading />;
  return <NavigationContainer theme={theme}>{user ? <RoleTabs /> : <Stack.Navigator screenOptions={{ headerShown: false }}><Stack.Screen name="Login" component={LoginScreen} /><Stack.Screen name="Register" component={RegisterScreen} /></Stack.Navigator>}</NavigationContainer>;
}

export default function App() {
  return <SafeAreaProvider><AppProviders><StatusBar style="dark" /><RootNavigator /></AppProviders></SafeAreaProvider>;
}
