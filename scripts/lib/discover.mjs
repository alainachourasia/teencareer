// Daily search for teen job and internship postings in one state, using Claude's
// server-side web search tool.
//
// Two steps keep it reliable:
//   1. SEARCH: Claude searches the web and writes plain research notes.
//   2. EXTRACT: a separate call turns those notes into a strict JSON list.
// Everything found is only a CANDIDATE. It is saved as "pending" and never shown
// to teens until a person approves it.

import { z } from "zod";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { CATEGORY_IDS, STATE_CODES, TYPE_IDS } from "./postings.mjs";

export const DEFAULT_MODEL = "claude-opus-5-5";
const MAX_PAUSES = 6;

const CandidateList = z.object({
  candidates: z.array(
    z.object({
      title: z.string(),
      employer: z.string(),
      category: z.enum(CATEGORY_IDS),
      type: z.enum(TYPE_IDS),
      description: z.string(),
      minAge: z.number().nullable(),
      state: z.enum(STATE_CODES),
      city: z.string(),
      paid: z.boolean().nullable(),
      pay: z.string().nullable(),
      hours: z.string().nullable(),
      sourceUrl: z.string(),
      applyUrl: z.string().nullable(),
      deadline: z.string().nullable(),
    }),
  ),
});

export function searchPrompt({ stateName, today }) {
  return `Today is ${today}. Find real, currently open job, internship, or summer-job postings in ${stateName} that a teenager aged 14 to 18 could apply for.

Where to look:
- Prefer small and medium businesses that post openings on their OWN website (restaurants, shops, camps, libraries, parks and recreation departments, community centers, farms, nonprofits, local government, summer programs).
- Also use free job listing sites and youth employment program pages, but only to find postings. Do not copy long text from any page.

Rules:
- Only include a posting if you opened or saw the page and it clearly says the job is open now and the employer hires people under 18 (or states a minimum age of 14 to 17, or says "no experience needed, students welcome").
- Skip anything that asks the applicant to pay money, jobs that need a driver's license or a car, alcohol service, heavy machinery, roofing or construction, and anything that looks like a scam or a staffing agency collecting resumes.
- For each posting note: title, employer, city, state, whether it is a job, internship, summer/seasonal job, or one-off gig, pay if stated, hours if stated, the minimum age if stated, the application deadline if stated, a one or two sentence summary in your own words, and the exact web address (https) of the posting page.
- Quality over quantity. Up to 12 postings is plenty. If you find none that meet these rules, say so.`;
}

/** Runs the web search, resuming when the server pauses a long turn. Returns the notes. */
export async function searchState(client, { stateName, today, model, effort, maxSearches }) {
  const messages = [{ role: "user", content: searchPrompt({ stateName, today }) }];
  let response;

  for (let turn = 0; turn <= MAX_PAUSES; turn++) {
    response = await client.messages.create({
      model,
      max_tokens: 16000,
      output_config: { effort },
      tools: [
        {
          type: "web_search_20260209",
          name: "web_search",
          max_uses: maxSearches,
          user_location: { type: "approximate", region: stateName, country: "US" },
        },
      ],
      messages,
    });

    if (response.stop_reason === "refusal") {
      throw new Error(`the model declined this request (${response.stop_details?.category ?? "no category"})`);
    }
    // A long server-side turn can pause. Send it back so the server continues.
    if (response.stop_reason === "pause_turn") {
      messages.push({ role: "assistant", content: response.content });
      continue;
    }
    break;
  }

  if (response.stop_reason === "pause_turn") throw new Error("search kept pausing; giving up for this state");

  const notes = response.content
    .filter((block) => block.type === "text")
    .map((block) => block.text)
    .join("\n")
    .trim();

  return { notes, usage: response.usage };
}

/** Turns the research notes into validated candidate objects. */
export async function extractCandidates(client, { notes, stateName, stateCode, model, effort }) {
  if (!notes) return [];
  const response = await client.messages.parse({
    model,
    max_tokens: 16000,
    output_config: { effort, format: zodOutputFormat(CandidateList) },
    messages: [
      {
        role: "user",
        content: `Turn these research notes about teen job postings in ${stateName} into structured data.
Use only facts stated in the notes. Use null when something is not stated. Use state code ${stateCode} for every posting.
Categories: ${CATEGORY_IDS.join(", ")}. Types: ${TYPE_IDS.join(", ")}.
If the notes say no postings were found, return an empty list.

<notes>
${notes}
</notes>`,
      },
    ],
  });

  if (response.stop_reason === "refusal") return [];
  return response.parsed_output?.candidates ?? [];
}

export async function discoverForState(client, options) {
  const { notes, usage } = await searchState(client, options);
  const candidates = await extractCandidates(client, { ...options, notes });
  return { candidates, usage, notesLength: notes.length };
}
