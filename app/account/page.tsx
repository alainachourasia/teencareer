import type { Metadata } from "next";
import AccountPanel from "@/components/auth/AccountPanel";

export const metadata: Metadata = {
  title: "Your Account | TeenCareer",
  robots: { index: false },
};

export default function AccountPage() {
  return (
    <div className="mx-auto w-full max-w-md px-4 py-10">
      <h1 className="mb-6 text-3xl font-bold">Your account</h1>
      <AccountPanel />
    </div>
  );
}
