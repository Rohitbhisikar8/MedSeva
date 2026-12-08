"use client";

import { useState } from "react";
import {
  ArrowRight,
  Building2,
  LockKeyhole,
  Mail,
  Phone,
  ShieldCheck,
  User,
  X,
} from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import { useToast } from "@/components/providers/toast-provider";
import type { Role } from "@/lib/types";

const demoAccounts = [
  {
    label: "Customer",
    email: "customer@medseva.in",
    role: "Shop & track orders",
  },
  {
    label: "Pharmacist",
    email: "pharmacist@medseva.in",
    role: "Manage store & orders",
  },
  {
    label: "Rider",
    email: "rider@medseva.in",
    role: "Deliver assigned orders",
  },
  { label: "Admin", email: "admin@medseva.in", role: "Platform controls" },
];

export function AuthDialog() {
  const { authOpen, closeAuth, login, register } = useAuth();
  const { notify } = useToast();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [role, setRole] = useState<Role>("ROLE_CUSTOMER");
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    password: "",
    storeName: "",
    licenseNumber: "",
    addressLine: "",
    pincode: "",
    city: "Bengaluru",
    state: "Karnataka",
  });

  if (!authOpen) return null;
  const update = (key: string, value: string) =>
    setForm((current) => ({ ...current, [key]: value }));

  async function handleLogin(email = form.email, password = form.password) {
    setBusy(true);
    setError("");
    try {
      await login(email, password);
      notify("Welcome back to Med Seva!");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to sign in.");
    } finally {
      setBusy(false);
    }
  }

  async function handleRegister(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await register({ ...form, role });
      notify(
        role === "ROLE_CUSTOMER"
          ? "Your account is ready!"
          : "Registration submitted for verification.",
      );
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Unable to register.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[90] grid place-items-center bg-slate-950/55 p-4 backdrop-blur-sm">
      <div className="max-h-[94vh] w-full max-w-4xl overflow-hidden rounded-3xl bg-white shadow-2xl">
        <div className="grid md:grid-cols-[0.85fr_1.15fr]">
          <aside className="relative hidden overflow-hidden bg-slate-950 p-8 text-white md:block">
            <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-red-600/30 blur-3xl" />
            <div className="absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-emerald-500/20 blur-3xl" />
            <div className="relative">
              <div className="flex items-center gap-2 text-xl font-bold">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-red-600">
                  ✚
                </span>
                Med Seva
              </div>
              <h2 className="mt-12 text-3xl font-semibold leading-tight">
                Healthcare from people you trust.
              </h2>
              <p className="mt-4 text-sm leading-6 text-slate-300">
                Order from verified neighbourhood pharmacies and follow every
                step to your doorstep.
              </p>
              <div className="mt-10 space-y-4 text-sm">
                <div className="flex gap-3">
                  <ShieldCheck className="h-5 w-5 text-emerald-400" />
                  <span>Verified stores & genuine products</span>
                </div>
                <div className="flex gap-3">
                  <ShieldCheck className="h-5 w-5 text-emerald-400" />
                  <span>Secure prescription handling</span>
                </div>
                <div className="flex gap-3">
                  <ShieldCheck className="h-5 w-5 text-emerald-400" />
                  <span>Live, transparent order tracking</span>
                </div>
              </div>
            </div>
          </aside>
          <section className="overflow-y-auto p-6 sm:p-8">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-red-600">
                  Your health partner
                </p>
                <h2 className="mt-1 text-2xl font-bold text-slate-950">
                  {mode === "login" ? "Welcome back" : "Create your account"}
                </h2>
              </div>
              <button
                onClick={closeAuth}
                className="rounded-full p-2 text-slate-500 hover:bg-slate-100"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-6 grid grid-cols-2 rounded-xl bg-slate-100 p-1 text-sm font-medium">
              <button
                onClick={() => {
                  setMode("login");
                  setError("");
                }}
                className={`rounded-lg py-2 ${mode === "login" ? "bg-white text-slate-950 shadow-sm" : "text-slate-500"}`}
              >
                Sign in
              </button>
              <button
                onClick={() => {
                  setMode("register");
                  setError("");
                }}
                className={`rounded-lg py-2 ${mode === "register" ? "bg-white text-slate-950 shadow-sm" : "text-slate-500"}`}
              >
                Register
              </button>
            </div>

            {error && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </div>
            )}

            {mode === "login" ? (
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  void handleLogin();
                }}
                className="mt-6 space-y-4"
              >
                <label className="block">
                  <span className="label">Email address</span>
                  <div className="relative">
                    <Mail className="input-icon" />
                    <input
                      className="input pl-10"
                      type="email"
                      required
                      value={form.email}
                      onChange={(event) => update("email", event.target.value)}
                      placeholder="you@example.com"
                    />
                  </div>
                </label>
                <label className="block">
                  <span className="label">Password</span>
                  <div className="relative">
                    <LockKeyhole className="input-icon" />
                    <input
                      className="input pl-10"
                      type="password"
                      required
                      value={form.password}
                      onChange={(event) =>
                        update("password", event.target.value)
                      }
                      placeholder="Enter your password"
                    />
                  </div>
                </label>
                <button
                  disabled={busy}
                  className="btn-primary w-full justify-center"
                >
                  {busy ? "Signing in…" : "Sign in securely"}
                  <ArrowRight className="h-4 w-4" />
                </button>
                <div className="pt-3">
                  <p className="text-center text-xs font-medium uppercase tracking-wider text-slate-400">
                    Explore with a demo account
                  </p>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    {demoAccounts.map((account) => (
                      <button
                        type="button"
                        key={account.email}
                        disabled={busy}
                        onClick={() =>
                          void handleLogin(account.email, "password123")
                        }
                        className="rounded-xl border border-slate-200 p-3 text-left transition hover:border-red-200 hover:bg-red-50"
                      >
                        <span className="block text-sm font-semibold text-slate-800">
                          {account.label}
                        </span>
                        <span className="mt-0.5 block text-[11px] text-slate-500">
                          {account.role}
                        </span>
                      </button>
                    ))}
                  </div>
                  <p className="mt-2 text-center text-[11px] text-slate-400">
                    Demo password: password123
                  </p>
                </div>
              </form>
            ) : (
              <form onSubmit={handleRegister} className="mt-5 space-y-3">
                <div className="grid grid-cols-3 gap-2">
                  {(
                    ["ROLE_CUSTOMER", "ROLE_PHARMACIST", "ROLE_RIDER"] as Role[]
                  ).map((item) => (
                    <button
                      type="button"
                      key={item}
                      onClick={() => setRole(item)}
                      className={`rounded-xl border px-2 py-2.5 text-xs font-semibold ${role === item ? "border-red-500 bg-red-50 text-red-700" : "border-slate-200 text-slate-600"}`}
                    >
                      {item === "ROLE_CUSTOMER"
                        ? "Customer"
                        : item === "ROLE_PHARMACIST"
                          ? "Pharmacy"
                          : "Rider"}
                    </button>
                  ))}
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label>
                    <span className="label">Full name</span>
                    <div className="relative">
                      <User className="input-icon" />
                      <input
                        className="input pl-10"
                        required
                        minLength={2}
                        value={form.fullName}
                        onChange={(event) =>
                          update("fullName", event.target.value)
                        }
                      />
                    </div>
                  </label>
                  <label>
                    <span className="label">Mobile number</span>
                    <div className="relative">
                      <Phone className="input-icon" />
                      <input
                        className="input pl-10"
                        required
                        pattern="[6-9][0-9]{9}"
                        value={form.phone}
                        onChange={(event) =>
                          update("phone", event.target.value)
                        }
                      />
                    </div>
                  </label>
                </div>
                <label>
                  <span className="label">Email address</span>
                  <input
                    className="input"
                    type="email"
                    required
                    value={form.email}
                    onChange={(event) => update("email", event.target.value)}
                  />
                </label>
                <label>
                  <span className="label">Password</span>
                  <input
                    className="input"
                    type="password"
                    required
                    minLength={8}
                    value={form.password}
                    onChange={(event) => update("password", event.target.value)}
                    placeholder="At least 8 characters"
                  />
                </label>
                {role === "ROLE_PHARMACIST" && (
                  <div className="space-y-3 rounded-xl bg-slate-50 p-3">
                    <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
                      <Building2 className="h-4 w-4" />
                      Pharmacy verification details
                    </div>
                    <input
                      className="input"
                      required
                      placeholder="Pharmacy name"
                      value={form.storeName}
                      onChange={(event) =>
                        update("storeName", event.target.value)
                      }
                    />
                    <input
                      className="input"
                      required
                      placeholder="Drug license number"
                      value={form.licenseNumber}
                      onChange={(event) =>
                        update("licenseNumber", event.target.value)
                      }
                    />
                    <input
                      className="input"
                      required
                      placeholder="Shop address"
                      value={form.addressLine}
                      onChange={(event) =>
                        update("addressLine", event.target.value)
                      }
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        className="input"
                        required
                        pattern="[0-9]{6}"
                        placeholder="Pincode"
                        value={form.pincode}
                        onChange={(event) =>
                          update("pincode", event.target.value)
                        }
                      />
                      <input
                        className="input"
                        placeholder="City"
                        value={form.city}
                        onChange={(event) => update("city", event.target.value)}
                      />
                    </div>
                  </div>
                )}
                <button
                  disabled={busy}
                  className="btn-primary w-full justify-center"
                >
                  {busy ? "Creating account…" : "Create account"}
                  <ArrowRight className="h-4 w-4" />
                </button>
                {role !== "ROLE_CUSTOMER" && (
                  <p className="text-center text-xs text-slate-500">
                    Your profile will be reviewed by Med Seva admin before
                    activation.
                  </p>
                )}
              </form>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
