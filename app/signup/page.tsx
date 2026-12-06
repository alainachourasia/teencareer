import type { Metadata } from "next";
import SignupForm from "@/components/auth/SignupForm";

export const metadata: Metadata = {
  title: "Create an Account | TeenCareer",
  description: "Create a free account to see the work rules for your state.",
};

export default function SignupPage() {
  return (
    <div className="mx-auto w-full max-w-md px-4 py-10">
      <h1 className="text-3xl font-bold">Create an account</h1>
      <p className="mb-6 mt-2 text-neutral-600">
        An account shows you the work rules for your own state. It&apos;s free.
      </p>
      <SignupForm />
    </div>
  );
}
