"use client";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import Link from "next/link";

type Org = { id: string; name: string; slug: string; role: string };

export default function Dashboard() {
  const { data, isLoading } = useQuery({
    queryKey: ["orgs"],
    queryFn: () => api<{ data: Org[] }>("/orgs"),
  });
  if (isLoading) return <p>Loading…</p>;
  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-bold">Your organizations</h1>
      {(!data?.data.length) && <p className="text-slate-600">No organizations yet. Create one below.</p>}
      <ul className="grid gap-3">
        {data?.data.map((o) => (
          <li key={o.id} className="bg-white p-4 rounded shadow flex justify-between">
            <div>
              <p className="font-medium">{o.name}</p>
              <p className="text-xs text-slate-500">/{o.slug} · role: {o.role}</p>
            </div>
            <Link href={`/projects?org=${o.id}`} className="text-blue-600 text-sm self-center">Open</Link>
          </li>
        ))}
      </ul>
      <CreateOrg />
    </section>
  );
}

function CreateOrg() {
  async function create(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    await api("/orgs", {
      method: "POST",
      body: JSON.stringify({
        name: String(f.get("name") || ""),
        slug: String(f.get("slug") || "").toLowerCase(),
      }),
    });
    location.reload();
  }
  return (
    <form onSubmit={create} className="bg-white p-4 rounded shadow space-y-2">
      <h2 className="font-medium">Create organization</h2>
      <input name="name" required placeholder="Name" className="border rounded px-3 py-2 w-full" />
      <input name="slug" required pattern="[a-z0-9-]{3,}" placeholder="slug (a-z, 0-9, -)" className="border rounded px-3 py-2 w-full" />
      <button className="bg-blue-600 text-white px-4 py-2 rounded">Create</button>
    </form>
  );
}