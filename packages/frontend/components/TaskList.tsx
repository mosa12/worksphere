"use client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useEffect, useState } from "react";

type Task = { id: string; title: string; status: string; version: number };
const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

const STATUS_STYLES: Record<string, string> = {
  todo: "bg-slate-100 text-slate-700",
  in_progress: "bg-blue-100 text-blue-700",
  review: "bg-amber-100 text-amber-700",
  done: "bg-emerald-100 text-emerald-700",
};

const STATUS_LABEL: Record<string, string> = {
  todo: "To do",
  in_progress: "In progress",
  review: "In review",
  done: "Done",
};

export function TaskList({ orgId, projectId }: { orgId: string; projectId: string }) {
  const qc = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const [live, setLive] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["tasks", orgId, projectId],
    queryFn: () => api<{ data: Task[] }>(`/orgs/${orgId}/projects/${projectId}/tasks`),
  });

  useEffect(() => {
    if (!orgId) return;
    const token = typeof window !== "undefined" ? localStorage.getItem("ws_access") : null;
    if (!token) return;
    const url = `${API_BASE}/api/v1/orgs/${orgId}/events?token=${encodeURIComponent(token)}`;
    const es = new EventSource(url);
    es.addEventListener("task_activity", () => {
      qc.invalidateQueries({ queryKey: ["tasks", orgId, projectId] });
    });
    es.onopen = () => setLive(true);
    es.onerror = () => setLive(false);
    return () => es.close();
  }, [orgId, projectId, qc]);

  const update = useMutation({
    mutationFn: ({ task, status }: { task: Task; status: string }) =>
      api(`/orgs/${orgId}/tasks/${task.id}`, {
        method: "PATCH",
        body: JSON.stringify({ expectedVersion: task.version, status }),
      }),
    onSuccess: () => {
      setError(null);
      qc.invalidateQueries({ queryKey: ["tasks", orgId, projectId] });
    },
    onError: (e: any) =>
      setError(e?.status === 409 ? "Someone else updated this task. Refreshing…" : e.message),
  });

  if (isLoading) {
    return (
      <div className="card p-4 space-y-2">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-14 animate-pulse rounded-lg bg-slate-100" />
        ))}
      </div>
    );
  }

  return (
    <div className="card overflow-hidden">
      <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3">
        <div className="flex items-center gap-2">
          <h3 className="font-semibold text-slate-900">Tasks</h3>
          <span className="badge bg-slate-100 text-slate-600">{data?.data.length || 0}</span>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <span className={`inline-block h-2 w-2 rounded-full ${live ? "bg-emerald-500" : "bg-slate-300"}`} />
          {live ? "Live" : "Offline"}
        </div>
      </div>

      {error && (
        <div role="alert" className="border-b border-rose-200 bg-rose-50 px-5 py-2 text-sm text-rose-700">
          {error}
        </div>
      )}

      {!data?.data.length ? (
        <div className="px-5 py-12 text-center text-slate-500">
          <p className="text-sm">No tasks yet. Add your first one above.</p>
        </div>
      ) : (
        <ul className="divide-y divide-slate-200">
          {data.data.map((t) => (
            <li key={t.id} className="flex items-center justify-between gap-4 px-5 py-3 hover:bg-slate-50/50">
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <span className={`badge ${STATUS_STYLES[t.status]}`}>{STATUS_LABEL[t.status]}</span>
                <span className="truncate font-medium text-slate-900">{t.title}</span>
                <span className="hidden sm:inline text-xs text-slate-400">v{t.version}</span>
              </div>
              <select
                value={t.status}
                onChange={(e) => update.mutate({ task: t, status: e.target.value })}
                className="input !w-auto !py-1.5 text-sm"
              >
                <option value="todo">To do</option>
                <option value="in_progress">In progress</option>
                <option value="review">In review</option>
                <option value="done">Done</option>
              </select>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}