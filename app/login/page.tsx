import type { Metadata } from "next";
import LoginForm from "@/components/auth/LoginForm";

export const metadata: Metadata = {
  title: "Log In | TeenCareer",
  description: "Log in to see the work rules for your state.",
};

export default function LoginPage() {
  return (
    <div className="mx-auto w-full max-w-md px-4 py-10">
      <h1 className="text-3xl font-bold">Log in</h1>
      <p className="mb-6 mt-2 text-neutral-600">Log in to see the work rules for your state.</p>
      <LoginForm />
    </div>
  );
}
