import Link from "next/link";
import { ApplyArt, HeroArt, JobsArt, ResumeArt, RulesArt } from "@/components/home/Art";
import { authConfigured } from "@/lib/auth/supabase";

const primaryLink =
  "rounded-lg bg-blue-600 px-6 py-3 font-medium text-white transition-colors hover:bg-blue-700";
const secondaryLink =
  "rounded-lg border border-neutral-300 bg-white px-6 py-3 font-medium text-neutral-800 transition-colors hover:bg-neutral-50";

const steps = [
  {
    art: <ResumeArt />,
    title: "Build your first resume",
    body: "Answer a few questions and turn school, clubs, chores, and volunteering into a clean one-page resume. No job experience needed.",
    href: "/resume",
    cta: "Start my resume",
  },
  {
    art: <RulesArt />,
    title: "Know the rules",
    body: "See how many hours you can work, which jobs are off limits, and whether you need a work permit, for your age and your state.",
    href: "/jobs-guide",
    cta: "Read the work rules",
  },
  {
    art: <JobsArt />,
    title: "Find jobs and internships",
    body: "Filter by what interests you, your age, and your state. Federal student internships come from the official USAJOBS site, and a person reviews every other posting.",
    href: "/jobs",
    cta: "Browse jobs",
  },
  {
    art: <ApplyArt />,
    title: "Apply with confidence",
    body: "Use the apply link or instructions on each posting, and keep your resume ready to send. You should never have to pay for a job, training, or equipment.",
    href: "/jobs",
    cta: "See openings",
  },
];

const ages = [
  {
    label: "Ages 14 and 15",
    body: "You can work outside school hours in many retail, office, and food service jobs, with limits: up to 3 hours on a school day and 18 hours in a school week.",
  },
  {
    label: "Ages 16 and 17",
    body: "Federal law sets no hour limits, but some dangerous jobs are banned for everyone under 18. Many states add their own limits and a work permit.",
  },
  {
    label: "Age 18",
    body: "The federal youth work rules no longer apply. Normal workplace laws still protect you.",
  },
];

const promises = [
  {
    title: "Free and private",
    body: "No ads and no tracking. Your resume stays in your own browser, and an account is optional.",
  },
  {
    title: "Postings that get checked",
    body: "Postings from employers and the web are reviewed by a person before you see them. Federal internships come straight from USAJOBS.",
  },
  {
    title: "Built around the law",
    body: "Our work rules come from the U.S. Department of Labor and state agencies, and every page links to its sources.",
  },
];

export default function Home() {
  return (
    <div>
      <section className="mx-auto grid w-full max-w-6xl items-center gap-10 px-4 py-12 md:grid-cols-2 md:py-20">
        <div>
          <p className="inline-block rounded-full bg-blue-100 px-3 py-1 text-sm font-medium text-blue-800">
            For teens ages 14 to 18
          </p>
          <h1 className="mt-4 text-4xl font-bold tracking-tight sm:text-5xl">
            Your first job starts here.
          </h1>
          <p className="mt-3 text-xl font-semibold text-blue-700 sm:text-2xl">
            Fuel up. Lift off. Get hired.
          </p>
          <p className="mt-4 max-w-xl text-lg text-neutral-600">
            Build a resume with no experience, learn the work rules for your age and state, and find
            jobs and internships made for teens.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/resume" className={primaryLink}>
              Build my resume
            </Link>
            <Link href="/jobs" className={secondaryLink}>
              Browse jobs
            </Link>
          </div>
          <div className="mt-5 max-w-xl space-y-2 text-sm text-neutral-600">
            <p>
              <strong className="font-semibold text-neutral-900">Free, and no account needed to start.</strong>{" "}
              Build a resume, read the work rules, and browse jobs without signing up. Your resume
              stays in your browser.
            </p>
            {authConfigured && (
              <p>
                <strong className="font-semibold text-neutral-900">With a free account</strong> you can
                save your state, so the work rules and job listings start with your state. Employers
                also need an account to post a job.
              </p>
            )}
          </div>
        </div>
        <div className="mx-auto w-full max-w-md md:max-w-none">
          <HeroArt />
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-4 py-12">
        <h2 className="text-3xl font-bold">How it works</h2>
        <p className="mt-2 max-w-2xl text-neutral-600">
          Four steps from &quot;I have no experience&quot; to a real application.
        </p>
        <ol className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((step, i) => (
            <li
              key={step.title}
              className="flex flex-col rounded-2xl border border-neutral-200 bg-white p-5"
            >
              <div className="mx-auto w-full max-w-[200px]">{step.art}</div>
              <div className="mt-4 flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-blue-600 text-sm font-medium text-white">
                  {i + 1}
                </span>
                <h3 className="text-lg font-semibold">{step.title}</h3>
              </div>
              <p className="mt-2 flex-1 text-sm text-neutral-600">{step.body}</p>
              <Link href={step.href} className="mt-4 text-sm font-medium text-blue-700 hover:underline">
                {step.cta} →
              </Link>
            </li>
          ))}
        </ol>
      </section>

      <section className="mx-auto w-full max-w-6xl px-4 py-12">
        <h2 className="text-3xl font-bold">What can I do at my age?</h2>
        <p className="mt-2 max-w-2xl text-neutral-600">
          The rules change as you get older. Here&apos;s the short version of the federal rules.
        </p>
        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {ages.map((age) => (
            <div key={age.label} className="rounded-2xl border border-neutral-200 bg-white p-5">
              <h3 className="text-lg font-semibold text-blue-700">{age.label}</h3>
              <p className="mt-2 text-sm text-neutral-600">{age.body}</p>
            </div>
          ))}
        </div>
        <p className="mt-5 text-sm text-neutral-600">
          Your state may be stricter than federal law.{" "}
          <Link href="/jobs-guide" className="font-medium text-blue-700 hover:underline">
            See the rules for your age and state →
          </Link>
        </p>
      </section>

      <section className="mx-auto w-full max-w-6xl px-4 py-12">
        <h2 className="text-3xl font-bold">Why teens and parents trust it</h2>
        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {promises.map((p) => (
            <div key={p.title} className="rounded-2xl border border-neutral-200 bg-white p-5">
              <span
                aria-hidden="true"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-100 text-lg font-bold text-blue-700"
              >
                ✓
              </span>
              <h3 className="mt-3 text-lg font-semibold">{p.title}</h3>
              <p className="mt-1 text-sm text-neutral-600">{p.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-4 pb-20 pt-4">
        <div className="rounded-3xl bg-blue-700 px-6 py-10 text-center text-white sm:px-12">
          <h2 className="text-3xl font-bold text-white">Ready to get started?</h2>
          <p className="mx-auto mt-2 max-w-xl text-blue-100">
            Your resume takes a few minutes, it&apos;s free, and you can print it or save it as a PDF
            when you&apos;re done.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/resume"
              className="rounded-lg bg-white px-6 py-3 font-medium text-blue-800 transition-colors hover:bg-blue-50"
            >
              Build my resume
            </Link>
            <Link
              href="/jobs"
              className="rounded-lg border border-blue-300 px-6 py-3 font-medium text-white transition-colors hover:bg-blue-600"
            >
              Browse jobs
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
