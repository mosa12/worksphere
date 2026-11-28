"use client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Suspense } from "react";

type Project = { id: string; name: string };

function Projects() {
  const sp = useSearchParams();
  const orgId = sp.get("org") || "";
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["projects", orgId],
    queryFn: () => api<{ data: Project[] }>(`/orgs/${orgId}/projects`),
    enabled: !!orgId,
  });

  const create = useMutation({
    mutationFn: (name: string) =>
      api(`/orgs/${orgId}/projects`, { method: "POST", body: JSON.stringify({ name }) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["projects", orgId] }),
  });

  if (!orgId) return <p>Missing org. <Link href="/dashboard" className="text-blue-600">Go to dashboard</Link></p>;
  if (isLoading) return <p>Loading…</p>;

  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-bold">Projects</h1>
      <form onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        create.mutate(String(fd.get("name") || ""));
        (e.currentTarget as HTMLFormElement).reset();
      }} className="flex gap-2">
        <input name="name" required placeholder="New project name" className="border rounded px-3 py-2 flex-1" />
        <button className="bg-blue-600 text-white px-4 rounded">Create</button>
      </form>
      <ul className="grid gap-3">
        {data?.data.map((p) => (
          <li key={p.id} className="bg-white p-4 rounded shadow flex justify-between">
            <span>{p.name}</span>
            <Link href={`/projects/${p.id}?org=${orgId}`} className="text-blue-600 text-sm">Open</Link>
          </li>
        ))}
        {!data?.data.length && <li className="text-slate-600">No projects yet.</li>}
      </ul>
    </section>
  );
}

export default function Page() {
  return <Suspense><Projects /></Suspense>;
}