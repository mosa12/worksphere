"use client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useParams, useSearchParams } from "next/navigation";
import { TaskList } from "@/components/TaskList";
import { Suspense, useState } from "react";
import Link from "next/link";

function ProjectDetail() {
  const { id } = useParams<{ id: string }>();
  const sp = useSearchParams();
  const orgId = sp.get("org") || "";
  const qc = useQueryClient();
  const [err, setErr] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["project", orgId, id],
    queryFn: () =>
      api<{ project: { name: string; description?: string }; analytics: any }>(
        `/orgs/${orgId}/projects/${id}`
      ),
    enabled: !!(orgId && id),
  });

  const createTask = useMutation({
    mutationFn: (title: string) =>
      api(`/orgs/${orgId}/projects/${id}/tasks`, {
        method: "POST",
        body: JSON.stringify({ title }),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["tasks", orgId, id] }),
    onError: (e: any) => setErr(e.message),
  });

  if (isLoading) {
    return <div className="card p-8 animate-pulse"><div className="h-8 w-64 bg-slate-100 rounded" /></div>;
  }
  if (!data) return <div className="card p-8 text-slate-500">Project not found.</div>;

  return (
    <div className="space-y-8">
      <nav className="text-sm text-slate-500 flex items-center gap-2">
        <Link href={`/projects?org=${orgId}`} className="hover:text-slate-900">Projects</Link>
        <span>/</span>
        <span className="text-slate-900 font-medium">{data.project.name}</span>
      </nav>

      <header>
        <h1 className="text-3xl font-bold tracking-tight">{data.project.name}</h1>
        {data.project.description && (
          <p className="mt-1 text-slate-600">{data.project.description}</p>
        )}
      </header>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          createTask.mutate(String(fd.get("title") || ""));
          (e.currentTarget as HTMLFormElement).reset();
        }}
        className="card p-4 flex gap-2"
      >
        <input name="title" required className="input flex-1" placeholder="Add a task…" />
        <button disabled={createTask.isPending} className="btn-primary">
          {createTask.isPending ? "Adding…" : "Add task"}
        </button>
      </form>

      {err && <div role="alert" className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-sm text-rose-700">{err}</div>}

      <TaskList orgId={orgId} projectId={id} />

      <section className="card p-5">
        <h3 className="text-sm font-semibold text-slate-900">Analytics</h3>
        <pre className="mt-3 rounded-lg bg-slate-50 p-3 text-xs text-slate-600 overflow-auto">
          {JSON.stringify(data.analytics, null, 2)}
        </pre>
      </section>
    </div>
  );
}

export default function Page() {
  return (
    <Suspense>
      <ProjectDetail />
    </Suspense>
  );
}