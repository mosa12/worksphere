"use client";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

export default function AdminPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["me"],
    queryFn: () => api<{ user: any }>("/auth/me"),
  });
  if (isLoading) return <p>Loading…</p>;
  const isAdmin = data?.user?.isAdmin;
  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-bold">Platform Admin</h1>
      {!isAdmin && <p className="text-red-600">You must be a platform administrator.</p>}
      {isAdmin && <p>Cross-tenant operations would appear here.</p>}
    </section>
  );
}