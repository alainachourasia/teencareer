"use client";

import Link from "next/link";
import { authConfigured } from "@/lib/auth/supabase";
import { useAuth } from "@/lib/auth/useAuth";

/** Log in / Sign up, or Account once logged in. Hidden until accounts are set up. */
export default function AuthNav() {
  const auth = useAuth();
  if (!authConfigured || auth.status === "loading") return null;

  if (auth.status === "signedIn") {
    return (
      <Link href="/account" className="hover:underline">
        Account
      </Link>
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
