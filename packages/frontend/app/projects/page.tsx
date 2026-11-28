"use client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Suspense, useState } from "react";

type Project = { id: string; name: string };

function Projects() {
  const sp = useSearchParams();
  const orgId = sp.get("org") || "";
  const qc = useQueryClient();
  const [err, setErr] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["projects", orgId],
    queryFn: () => api<{ data: Project[] }>(`/orgs/${orgId}/projects`),
    enabled: !!orgId,
  });

  const create = useMutation({
    mutationFn: (name: string) =>
      api(`/orgs/${orgId}/projects`, { method: "POST", body: JSON.stringify({ name }) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["projects", orgId] }),
    onError: (e: any) => setErr(e.message || "Failed to create project"),
  });

  if (!orgId) {
    return (
      <div className="card p-12 text-center">
        <p className="text-slate-600">Select an organization from your dashboard to view projects.</p>
        <Link href="/dashboard" className="btn-primary mt-4 inline-block">Back to dashboard</Link>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-3xl font-bold tracking-tight">Projects</h1>
        <p className="mt-1 text-slate-600">Track work across your organization.</p>
      </header>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          create.mutate(String(fd.get("name") || ""));
          (e.currentTarget as HTMLFormElement).reset();
        }}
        className="card p-4 flex gap-2"
      >
        <input name="name" required className="input flex-1" placeholder="New project name…" />
        <button disabled={create.isPending} className="btn-primary">
          {create.isPending ? "Adding…" : "Add project"}
        </button>
      </form>

      {err && <div role="alert" className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-sm text-rose-700">{err}</div>}

      {isLoading ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {[1, 2].map((i) => (
            <div key={i} className="card p-5 animate-pulse">
              <div className="h-5 w-40 bg-slate-100 rounded" />
            </div>
          ))}
        </div>
      ) : !data?.data.length ? (
        <div className="card p-12 text-center text-slate-500">
          <p>No projects yet. Create your first one above.</p>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {data.data.map((p) => (
            <Link
              key={p.id}
              href={`/projects/${p.id}?org=${orgId}`}
              className="card p-5 hover:border-indigo-200 hover:shadow-md transition group"
            >
              <h3 className="font-semibold text-slate-900 group-hover:text-indigo-600">{p.name}</h3>
              <p className="mt-1 text-xs text-slate-500">Open project →</p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export default function Page() {
  return (
    <Suspense>
      <Projects />
    </Suspense>
  );
}