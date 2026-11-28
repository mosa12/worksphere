"use client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useParams, useSearchParams } from "next/navigation";
import { TaskList } from "@/components/TaskList";
import { Suspense } from "react";

function ProjectDetail() {
  const { id } = useParams<{ id: string }>();
  const sp = useSearchParams();
  const orgId = sp.get("org") || "";
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["project", orgId, id],
    queryFn: () => api<{ project: { name: string; description?: string }; analytics: any }>(`/orgs/${orgId}/projects/${id}`),
    enabled: !!(orgId && id),
  });

  const createTask = useMutation({
    mutationFn: (title: string) =>
      api(`/orgs/${orgId}/projects/${id}/tasks`, { method: "POST", body: JSON.stringify({ title }) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["tasks", orgId, id] }),
  });

  if (isLoading) return <p>Loading…</p>;
  if (!data) return <p>Not found</p>;

  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-bold">{data.project.name}</h1>
      {data.project.description && <p className="text-slate-600">{data.project.description}</p>}

      <div className="bg-white rounded shadow p-4">
        <h2 className="font-medium mb-2">Analytics</h2>
        <pre className="text-xs bg-slate-50 p-2 rounded">{JSON.stringify(data.analytics, null, 2)}</pre>
      </div>

      <form onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        createTask.mutate(String(fd.get("title") || ""));
        (e.currentTarget as HTMLFormElement).reset();
      }} className="flex gap-2">
        <input name="title" required placeholder="New task title" className="border rounded px-3 py-2 flex-1" />
        <button className="bg-blue-600 text-white px-4 rounded">Add task</button>
      </form>

      <TaskList orgId={orgId} projectId={id} />
    </section>
  );
}

export default function Page() {
  return <Suspense><ProjectDetail /></Suspense>;
}