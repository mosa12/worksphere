"use client";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import Link from "next/link";
import { useState } from "react";

type Org = { id: string; name: string; slug: string; role: string };

export default function Dashboard() {
  const { data, isLoading } = useQuery({
    queryKey: ["orgs"],
    queryFn: () => api<{ data: Org[] }>("/orgs"),
  });

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="mt-1 text-slate-600">Manage your organizations and jump into work.</p>
      </header>

      {isLoading ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {[1, 2].map((i) => (
            <div key={i} className="card p-5 animate-pulse">
              <div className="h-5 w-32 bg-slate-100 rounded" />
              <div className="mt-2 h-3 w-20 bg-slate-100 rounded" />
            </div>
          ))}
        </div>
      ) : !data?.data.length ? (
        <div className="card p-12 text-center">
          <div className="mx-auto h-12 w-12 rounded-full bg-indigo-50 flex items-center justify-center text-indigo-600">
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
          </div>
          <h3 className="mt-4 text-lg font-semibold">Create your first organization</h3>
          <p className="mt-1 text-sm text-slate-500">Organizations group your projects, teams, and reports.</p>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {data.data.map((o) => (
            <Link
              key={o.id}
              href={`/projects?org=${o.id}`}
              className="card p-5 hover:border-indigo-200 hover:shadow-md transition group"
            >
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-semibold text-slate-900 group-hover:text-indigo-600">{o.name}</h3>
                  <p className="mt-1 text-xs text-slate-500">/{o.slug}</p>
                </div>
                <span className="badge bg-slate-100 text-slate-600 capitalize">{o.role}</span>
              </div>
            </Link>
          ))}
        </div>
      )}

      <CreateOrg />
    </div>
  );
}

function CreateOrg() {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function create(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErr(null);
    setBusy(true);
    const form = e.currentTarget;
    const f = new FormData(form);
    try {
      await api("/orgs", {
        method: "POST",
        body: JSON.stringify({
          name: String(f.get("name") || ""),
          slug: String(f.get("slug") || "").toLowerCase(),
        }),
      });
      form.reset();
      window.location.reload();
    } catch (e: any) {
      setErr(e.message || "Failed to create organization");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card p-6">
      <h2 className="text-lg font-semibold tracking-tight">Create organization</h2>
      <p className="mt-1 text-sm text-slate-500">Every project, task, and report lives inside an organization.</p>
      <form onSubmit={create} className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
        <div>
          <label className="label">Name</label>
          <input name="name" required className="input" placeholder="Acme Inc." />
        </div>
        <div>
          <label className="label">Slug</label>
          <input name="slug" required pattern="[a-z0-9-]{3,}" className="input" placeholder="acme" />
        </div>
        <div className="flex items-end">
          <button disabled={busy} className="btn-primary w-full">
            {busy ? "Creating…" : "Create"}
          </button>
        </div>
      </form>
      {err && <div role="alert" className="mt-3 rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-sm text-rose-700">{err}</div>}
    </section>
  );
}