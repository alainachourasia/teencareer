import type { Metadata } from "next";
import AgeGuide from "@/components/guide/AgeGuide";

export const metadata: Metadata = {
  title: "Teen Work Rules by State | TeenCareer",
  description:
    "Plain-language guide to work hours, work permits, and banned jobs for teens ages 15 to 18.",
};

export default function JobsGuidePage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8">
      <h1 className="text-3xl font-bold">What jobs can I do?</h1>
      <p className="mb-6 mt-2 text-neutral-600">
        The rules depend on your age and your state. Pick your age to see your hours, work permit
        rules, and jobs that are off limits.
      </p>

      <AgeGuide />
    </div>
  );
}
