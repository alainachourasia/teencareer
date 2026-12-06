import type { Metadata } from "next";
import PostingForm from "@/components/postings/PostingForm";

export const metadata: Metadata = {
  title: "Post a Job | TeenCareer",
  description: "Employers: post a job or internship for teens ages 14 to 18.",
};

export default function PostPage() {
  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-10">
      <h1 className="text-3xl font-bold">Post a job or internship</h1>
      <p className="mb-6 mt-2 text-neutral-600">
        Hiring teens? Tell us about the job. We review every posting before it appears, and we
        never show it to teens until it&apos;s approved.
      </p>
      <PostingForm />
    </div>
  );
}
