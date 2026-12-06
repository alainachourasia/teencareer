"use client";

import Link from "next/link";
import { useIsAdmin } from "@/lib/admin/useIsAdmin";
import { authConfigured } from "@/lib/auth/supabase";
import { useAuth } from "@/lib/auth/useAuth";

/** Log in / Sign up, or Account once logged in (plus Admin for admins). Hidden until accounts are set up. */
export default function AuthNav() {
  const auth = useAuth();
  const admin = useIsAdmin();
  if (!authConfigured || auth.status === "loading") return null;

  if (auth.status === "signedIn") {
    return (
      <>
        {admin === "admin" && (
          <Link href="/admin" className="hover:underline">
            Admin
          </Link>
        )}
        <Link href="/account" className="hover:underline">
          Account
        </Link>
      </>
    );
  }
  return (
    <>
      <Link href="/login" className="hover:underline">
        Log in
      </Link>
      <Link
        href="/signup"
        className="rounded-md bg-blue-600 px-3 py-1 text-white hover:bg-blue-700"
      >
        Sign up
      </Link>
    </>
  );
}
