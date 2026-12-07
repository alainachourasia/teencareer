"use client";

import Link from "next/link";
import { useState } from "react";
import {
  FEDERAL_AGE_18_NOTE,
  FEDERAL_ALLOWED_14_15,
  FEDERAL_BANNED_UNDER_16_EXTRA,
  FEDERAL_BANNED_UNDER_18,
  FEDERAL_HOURS_15,
  FEDERAL_HOURS_16_17,
  FEDERAL_INTRO,
  FEDERAL_LAST_CHECKED,
  FEDERAL_PERMIT_NOTE,
  FEDERAL_SOURCES,
} from "@/data/federal-rules";
import { AGE_BANDS, type AgeBand, type StateRuleSet } from "@/data/rule-types";
import { STATE_RULES } from "@/data/state-rules";
import { DOL_STATE_TABLE_URL, stateLaborOfficeUrl, stateName, type StateCode } from "@/data/us-states";
import { authConfigured } from "@/lib/auth/supabase";
import { useAuth } from "@/lib/auth/useAuth";
import { useMyLocation } from "@/lib/location/useMyLocation";

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-neutral-200 bg-white p-5">
      <h2 className="text-lg font-semibold">{title}</h2>
      <div className="mt-3 space-y-3 text-sm text-neutral-700">{children}</div>
    </section>
  );
}

function List({ items }: { items: string[] }) {
  return (
    <ul className="list-disc space-y-1 pl-5">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}

function ExternalLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} className="text-blue-700 underline" target="_blank" rel="noreferrer">
      {children}
    </a>
  );
}

function StateSections({ rules, age }: { rules: StateRuleSet; age: Exclude<AgeBand, "18"> }) {
  const isYounger = age === "14-15";
  return (
    <>
      <Card title={`${rules.name}: when you can work`}>
        {rules.hours[age].map((group) => (
          <div key={group.title}>
            <h3 className="font-medium text-neutral-900">{group.title}</h3>
            <List items={group.items} />
          </div>
        ))}
        {rules.supervisionNote && (
          <p className="rounded-lg bg-amber-50 p-3 text-amber-900">{rules.supervisionNote}</p>
        )}
      </Card>

      {rules.permit && (
        <Card title={`${rules.name}: work permit`}>
          <p>{rules.permit.summary}</p>
          <div>
            <h3 className="font-medium text-neutral-900">What you need</h3>
            <List
              items={
                isYounger
                  ? rules.permit.needs
                  : rules.permit.needs.filter((n) => !n.startsWith("If you are 15 or younger"))
              }
            />
          </div>
          <div>
            <h3 className="font-medium text-neutral-900">How to get it</h3>
            <ol className="list-decimal space-y-1 pl-5">
              {(isYounger
                ? rules.permit.steps
                : rules.permit.steps.filter((s) => !s.startsWith("If you are 15 or younger"))
              ).map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </div>
          <p>{rules.permit.validity}</p>
        </Card>
      )}

      <Card title={`${rules.name}: jobs you can't do`}>
        <div>
          <h3 className="font-medium text-neutral-900">Banned for everyone under 18</h3>
          <List items={rules.bannedUnder18} />
        </div>
        {isYounger && (
          <div>
            <h3 className="font-medium text-neutral-900">Also banned under 16</h3>
            <List items={rules.bannedUnder16Extra} />
          </div>
        )}
        {rules.notes?.map((note) => <p key={note}>{note}</p>)}
      </Card>
    </>
  );
}

function FederalSections({ age }: { age: Exclude<AgeBand, "18"> }) {
  const isYounger = age === "14-15";
  return (
    <>
      <Card title="Federal rules (every state)">
        <p>{FEDERAL_INTRO}</p>
        {isYounger ? (
          FEDERAL_HOURS_15.map((group) => (
            <div key={group.title}>
              <h3 className="font-medium text-neutral-900">{group.title}</h3>
              <List items={group.items} />
            </div>
          ))
        ) : (
          <p>{FEDERAL_HOURS_16_17}</p>
        )}
        <p>{FEDERAL_PERMIT_NOTE}</p>
      </Card>

      {isYounger && (
        <Card title="Jobs 14 and 15-year-olds can generally do">
          <List items={FEDERAL_ALLOWED_14_15} />
        </Card>
      )}

      <Card title="Federal job bans">
        <div>
          <h3 className="font-medium text-neutral-900">Banned for everyone under 18</h3>
          <List items={FEDERAL_BANNED_UNDER_18} />
        </div>
        {isYounger && (
          <div>
            <h3 className="font-medium text-neutral-900">Also banned under 16</h3>
            <List items={FEDERAL_BANNED_UNDER_16_EXTRA} />
          </div>
        )}
      </Card>
    </>
  );
}

function NoStateRules({ code }: { code: StateCode }) {
  const name = stateName(code);
  return (
    <Card title={`${name}: we haven't added its rules yet`}>
      <p>
        {name} may have stricter hour limits, banned jobs, or a work permit. Where state and
        federal rules differ, the stricter one applies. Until we add {name}, check these official
        sources:
      </p>
      <ul className="list-disc space-y-1 pl-5">
        <li>
          <ExternalLink href={stateLaborOfficeUrl(code)}>{name} labor office</ExternalLink> (U.S.
          Department of Labor directory)
        </li>
        <li>
          <ExternalLink href={DOL_STATE_TABLE_URL}>State child labor standards by state</ExternalLink>{" "}
          (U.S. Department of Labor)
        </li>
      </ul>
    </Card>
  );
}

export default function AgeGuide() {
  const [age, setAge] = useState<AgeBand>("14-15");
  const { state, source, loading } = useMyLocation();
  const auth = useAuth();
  const rules = state ? STATE_RULES[state] : undefined;
  const askToLogIn = authConfigured && auth.status === "signedOut";
  const askToSetState = authConfigured && auth.status === "signedIn" && !auth.state;

  return (
    <div>
      <div role="group" aria-label="Pick your age" className="flex flex-wrap gap-2">
        {AGE_BANDS.map((band) => (
          <button
            key={band.id}
            type="button"
            onClick={() => setAge(band.id)}
            aria-pressed={age === band.id}
            className={`rounded-full px-4 py-2 text-sm font-medium ${
              age === band.id
                ? "bg-blue-600 text-white"
                : "bg-neutral-200 text-neutral-700 hover:bg-neutral-300"
            }`}
          >
            {band.label}
          </button>
        ))}
      </div>

      {!loading && (
        <p className="mt-4 rounded-xl bg-blue-50 p-4 text-sm text-blue-900">
          {source === "account" && state
            ? rules
              ? `Showing ${stateName(state)} rules, from your account.`
              : `Your account is set to ${stateName(state)}. We haven't added ${stateName(state)}'s rules yet, so below are the federal rules and links to official sources.`
            : state && rules
              ? `Showing ${stateName(state)} rules, based on where your connection appears to be. This is only a guess.`
              : state
                ? `Your connection appears to be in ${stateName(state)} (only a guess). We haven't added ${stateName(state)}'s rules yet, so below are the federal rules and links to official sources.`
                : "We couldn't tell which state you're in, so you're seeing the federal rules. Your state may add stricter ones."}
          {source === "account" && (
            <>
              {" "}
              <Link href="/account" className="underline">
                Change your state
              </Link>
              .
            </>
          )}
        </p>
      )}

      {!loading && askToLogIn && (
        <div className="mt-3 rounded-xl border border-neutral-200 bg-white p-4 text-sm text-neutral-700">
          <p className="font-medium text-neutral-900">Want the rules for your own state?</p>
          <p className="mt-1">
            Log in or make a free account. We&apos;ll use your ZIP code once to find your state and
            save only the state.
          </p>
          <div className="mt-3 flex gap-2">
            <Link
              href="/login"
              className="rounded-lg bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700"
            >
              Log in
            </Link>
            <Link
              href="/signup"
              className="rounded-lg border border-neutral-300 px-4 py-2 font-medium text-neutral-800 hover:bg-neutral-50"
            >
              Create account
            </Link>
          </div>
        </div>
      )}

      {!loading && askToSetState && (
        <p className="mt-3 rounded-xl border border-neutral-200 bg-white p-4 text-sm text-neutral-700">
          Your account doesn&apos;t have a state yet.{" "}
          <Link href="/account" className="text-blue-700 underline">
            Add your ZIP code
          </Link>{" "}
          to see your state&apos;s rules.
        </p>
      )}

      <div className="mt-6 space-y-5">
        {age === "18" ? (
          <Card title="At 18, the federal youth rules end">
            <p>{FEDERAL_AGE_18_NOTE}</p>
            <p>Normal wage and workplace laws still protect you at any age.</p>
          </Card>
        ) : (
          <>
            {rules && <StateSections rules={rules} age={age} />}
            {state && !rules && <NoStateRules code={state} />}
            <FederalSections age={age} />
          </>
        )}
      </div>

      <section className="mt-10 rounded-2xl bg-neutral-100 p-5 text-sm text-neutral-700">
        <h2 className="font-semibold text-neutral-900">Questions or a problem at work?</h2>
        <p className="mt-1">
          {rules?.hotline
            ? `Call the ${rules.hotline.label} at ${rules.hotline.phone} (${rules.hotline.hours}). `
            : "Contact your state's labor department. "}
          Never pay an employer for a job, training, or equipment.
        </p>
        <h2 className="mt-4 font-semibold text-neutral-900">Sources</h2>
        <ul className="mt-1 list-disc space-y-1 pl-5">
          {[...(rules?.sources ?? []), ...FEDERAL_SOURCES].map((s) => (
            <li key={s.url}>
              <ExternalLink href={s.url}>{s.label}</ExternalLink>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-neutral-500">
          Federal rules last checked {FEDERAL_LAST_CHECKED}.
          {rules && ` ${rules.name} rules last checked ${rules.lastChecked}.`} This is a summary,
          not legal advice, and laws change. Check the sources above for the latest.
        </p>
      </section>
    </div>
  );
}
