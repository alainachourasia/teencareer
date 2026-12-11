import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy | TeenCareer",
  description: "What TeenCareer collects, what it doesn't, and how to delete your account.",
};

// Set NEXT_PUBLIC_CONTACT_EMAIL in .env.local to show a contact address here.
const contactEmail = process.env.NEXT_PUBLIC_CONTACT_EMAIL;

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-8">
      <h2 className="text-xl font-semibold">{title}</h2>
      <div className="mt-2 space-y-3 text-neutral-700">{children}</div>
    </section>
  );
}

export default function PrivacyPage() {
  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-10">
      <h1 className="text-3xl font-bold">Privacy policy</h1>
      <p className="mt-2 text-neutral-600">
        TeenCareer is for teens ages 14 to 18. We collect as little as we can. Here is exactly what
        that means.
      </p>

      <Section title="If you don't make an account">
        <p>
          We don&apos;t collect anything about you. Your resume is saved only in your own browser and
          is never sent to us.
        </p>
        <p>
          The work rules page guesses your state from your internet connection so it can show the
          right rules. Our server looks at that guess for the moment it takes to answer, and we
          don&apos;t save it.
        </p>
      </Section>

      <Section title="If you make an account">
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <strong>Your email and password.</strong> They are stored by our account provider,
            Supabase, which keeps passwords in a protected form that we can&apos;t read.
          </li>
          <li>
            <strong>Your state.</strong> When you sign up you type a ZIP code. Your browser turns
            it into a state, and only the state is saved. Your ZIP code is not sent to us or saved
            anywhere.
          </li>
        </ul>
        <p>That&apos;s all. We don&apos;t ask for your name, birthday, address, or phone number.</p>
        <p>
          We also keep the date you signed up and the last time you logged in. The few people who
          run TeenCareer can see your email, your state, and those two dates, so they can run the
          site and help you. They can&apos;t see your password.
        </p>
      </Section>

      <Section title="If you post a job">
        <p>
          You need an account to post. We save what you type into the form (job details and the
          apply link or instructions). We also link the posting to your account so we can limit
          spam. The account link is never shown to the public. After we approve a posting, its job
          details are shown to teens. Please don&apos;t put personal phone numbers or home
          addresses in it.
        </p>
      </Section>

      <Section title="Jobs we find on the web">
        <p>
          Each day we search the web for jobs and internships open to teens. We save a short summary
          and a link to the original page, and a person reviews each one before it appears. Federal
          student internships come from the USAJOBS website, run by the U.S. Office of Personnel
          Management. TeenCareer is not operated or endorsed by the government. If you own a posting
          and want it changed or removed from TeenCareer, contact us.
        </p>
      </Section>

      <Section title="What we don't do">
        <ul className="list-disc space-y-1 pl-5">
          <li>We don&apos;t show ads.</li>
          <li>We don&apos;t use tracking or advertising cookies.</li>
          <li>We don&apos;t sell or share your information for marketing.</li>
        </ul>
        <p>
          Like any website, our hosting company may keep basic technical logs of visits, such as the
          time and the page requested.
        </p>
      </Section>

      <Section title="Who can use TeenCareer">
        <p>
          You must be at least 14 to make an account. If you are younger, please don&apos;t sign up.
          If we learn that an account belongs to someone younger than 14, we will delete it.
        </p>
      </Section>

      <Section title="Delete your account">
        <p>
          Log in, go to <strong>Account</strong>, and choose <strong>Delete my account</strong>. That
          removes your login and saved state.
          {contactEmail ? (
            <>
              {" "}
              You can also email us at{" "}
              <a href={`mailto:${contactEmail}`} className="text-blue-700 underline">
                {contactEmail}
              </a>{" "}
              and we will delete it for you.
            </>
          ) : null}
        </p>
      </Section>

      <Section title="Information may be wrong">
        <p>
          Work rules are summaries from official sources and can change. Your state guess can be
          wrong, especially on a VPN or phone network. This site is not legal advice. Check the
          official links on each page.
        </p>
      </Section>

      <Section title="Credits">
        <p>
          ZIP code data from{" "}
          <a
            href="https://www.geonames.org"
            className="text-blue-700 underline"
            target="_blank"
            rel="noreferrer"
          >
            GeoNames
          </a>
          , used under the{" "}
          <a
            href="https://creativecommons.org/licenses/by/4.0/"
            className="text-blue-700 underline"
            target="_blank"
            rel="noreferrer"
          >
            Creative Commons Attribution 4.0 license
          </a>
          .
        </p>
      </Section>
    </div>
  );
}
