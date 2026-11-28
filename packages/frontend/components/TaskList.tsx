"use client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useState } from "react";

type Task = { id: string; title: string; status: string; version: number };

export function TaskList({ orgId, projectId }: { orgId: string; projectId: string }) {
  const qc = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const { data, isLoading } = useQuery({
    queryKey: ["tasks", orgId, projectId],
    queryFn: () => api<{ data: Task[] }>(`/orgs/${orgId}/projects/${projectId}/tasks`),
  });

  const update = useMutation({
    mutationFn: ({ task, status }: { task: Task; status: string }) =>
      api(`/orgs/${orgId}/tasks/${task.id}`, {
        method: "PATCH",
        body: JSON.stringify({ expectedVersion: task.version, status }),
      }),
    onSuccess: () => { setError(null); qc.invalidateQueries({ queryKey: ["tasks", orgId, projectId] }); },
    onError: (e: any) => setError(e?.status === 409 ? "Someone else updated this task. Reloading…" : e.message),
  });

  if (isLoading) return <p>Loading tasks…</p>;
  if (!data?.data.length) return <p className="text-slate-500">No tasks yet.</p>;

  return (
    <div>
      {error && <div role="alert" className="mb-3 p-2 bg-red-50 text-red-700 text-sm">{error}</div>}
      <ul className="space-y-2">
        {data.data.map((t) => (
          <li key={t.id} className="flex justify-between items-center border rounded p-3 bg-white">
            <span>{t.title} <span className="text-xs text-slate-500">v{t.version}</span></span>
            <select
              value={t.status}
              onChange={(e) => update.mutate({ task: t, status: e.target.value })}
              className="border rounded px-2 py-1 text-sm"
            >
              <option value="todo">To do</option>
              <option value="in_progress">In progress</option>
              <option value="review">Review</option>
              <option value="done">Done</option>
            </select>
          </li>
        ))}
      </ul>
    </div>
  );
}