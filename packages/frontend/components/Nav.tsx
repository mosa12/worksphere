"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { clearSession, getAccess } from "@/lib/auth";
import { useEffect, useState } from "react";

export function Nav() {
  const router = useRouter();
  const [authed, setAuthed] = useState(false);
  useEffect(() => setAuthed(!!getAccess()), []);
  return (
    <nav className="flex items-center justify-between px-6 py-3 border-b bg-white">
      <div className="flex gap-4 items-center">
        <Link href="/" className="font-bold">WorkSphere</Link>
        {authed && (
          <>
            <Link href="/dashboard" className="hover:underline">Dashboard</Link>
            <Link href="/projects" className="hover:underline">Projects</Link>
          </>
        )}
      </div>
      {authed ? (
        <button
          className="text-sm text-red-600"
          onClick={() => { clearSession(); router.push("/login"); }}
        >Logout</button>
      ) : (
        <Link href="/login" className="text-sm text-blue-600">Login</Link>
      )}
    </nav>
  );
}