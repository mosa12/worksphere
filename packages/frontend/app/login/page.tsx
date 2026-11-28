"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { saveSession } from "@/lib/auth";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null); setBusy(true);
    try {
      if (mode === "register") {
        await api("/auth/register", { method: "POST", body: JSON.stringify({ email, password, fullName }) });
      }
      const s = await api<{ access: string; refresh: string }>("/auth/login", {
        method: "POST", body: JSON.stringify({ email, password }),
      });
      saveSession(s.access, s.refresh);
      router.push("/dashboard");
    } catch (e: any) {
      setErr(e.message);
    } finally { setBusy(false); }
  }

  return (
    <form onSubmit={submit} className="max-w-sm mx-auto bg-white p-6 rounded shadow space-y-3">
      <h1 className="text-xl font-semibold">{mode === "login" ? "Sign in" : "Create account"}</h1>
      {mode === "register" && (
        <input required className="w-full border rounded px-3 py-2" placeholder="Full name"
          value={fullName} onChange={(e) => setFullName(e.target.value)} />
      )}
      <input required type="email" className="w-full border rounded px-3 py-2" placeholder="Email"
        value={email} onChange={(e) => setEmail(e.target.value)} />
      <input required type="password" minLength={8} className="w-full border rounded px-3 py-2" placeholder="Password (min 8)"
        value={password} onChange={(e) => setPassword(e.target.value)} />
      {err && <p role="alert" className="text-sm text-red-600">{err}</p>}
      <button disabled={busy} className="w-full bg-blue-600 text-white py-2 rounded disabled:opacity-50">
        {busy ? "Please wait…" : mode === "login" ? "Sign in" : "Register"}
      </button>
      <button type="button" className="text-sm text-blue-600"
        onClick={() => setMode(mode === "login" ? "register" : "login")}>
        {mode === "login" ? "Need an account? Register" : "Have an account? Sign in"}
      </button>
    </form>
  );
}