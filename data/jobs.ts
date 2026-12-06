// Job and internship listings.
//
// Entries marked sample: true are SAMPLE data and are not real openings.
// Replace them with employers you have contacted and confirmed. For a real
// listing set sample: false, verified: true, and keep lastConfirmed current.
// Listings not confirmed in the last 60 days are hidden automatically.
//
// SEASONAL PROGRAMS (seasonal: true) work differently. They appear only while
// applications are open, and they switch on and off by themselves:
//   opens    first day applications are open (YYYY-MM-DD)
//   deadline last day applications are open (YYYY-MM-DD)
// With no dates, a seasonal program stays hidden. Each year, copy the dates
// from the program's official page, update lastConfirmed, and set
// verified: true. After the deadline passes it hides again with no changes.

import type { ListingCity } from "./massachusetts-cities";
import type { StateCode } from "./us-states";

export type ListingType = "job" | "internship" | "seasonal" | "gig" | "program";

/** What kind of work it is, so teens can browse by interest. */
export const JOB_CATEGORIES = [
  { id: "arts", label: "Art, music & creative" },
  { id: "sports", label: "Sports & recreation" },
  { id: "food", label: "Food & restaurants" },
  { id: "retail", label: "Retail & customer service" },
  { id: "kids", label: "Kids, school & childcare" },
  { id: "animals", label: "Animals & outdoors" },
  { id: "tech", label: "Computers, science & tech" },
  { id: "health", label: "Health & community" },
  { id: "office", label: "Office & business" },
] as const;

export type JobCategory = (typeof JOB_CATEGORIES)[number]["id"];

export function categoryLabel(id: JobCategory): string {
  return JOB_CATEGORIES.find((c) => c.id === id)?.label ?? id;
}

export const LISTING_TYPE_LABELS: Record<ListingType, string> = {
  job: "Job",
  internship: "Internship",
  seasonal: "Seasonal / summer",
  gig: "Gig",
  program: "Youth program",
};

type ListingBase = {
  id: string;
  category: JobCategory;
  title: string;
  employer: string;
  type: ListingType;
  description: string;
  /** Youngest age the employer will hire. Must be 14 or higher. */
  minAge: number;
  paid: boolean;
  pay?: string;
  hours: string;
  applyUrl?: string;
  /** Shown when there is no applyUrl, e.g. "Ask for the manager in person". */
  applyNote?: string;
  /** YYYY-MM-DD. Listing is hidden before this date. */
  opens?: string;
  /** YYYY-MM-DD. Last day to apply. Listing is hidden after this date. */
  deadline?: string;
  /** Show only between `opens` and `deadline`. Hidden if either is missing. */
  seasonal?: boolean;
  /** True only after you have confirmed the employer exists and hires teens. */
  verified: boolean;
  /** YYYY-MM-DD of the last time you confirmed this listing is still open. */
  lastConfirmed: string;
  sample?: boolean;
  /** Where a real posting came from. Used to credit the source on the card. */
  source?: "submission" | "usajobs" | "web_search";
  /** Link to the original posting. */
  sourceUrl?: string;
  /** YYYY-MM-DD the data was last pulled from its source. */
  retrievedAt?: string;
};

/**
 * Where the job is. `state` is the USPS code. For Massachusetts, `city` must
 * match the spelling in data/massachusetts-cities.ts (a typo is a compile
 * error). For other states, `city` is free text. Use "Remote" for work from
 * home within that state and "Multiple cities" for programs in several towns.
 */
type ListingPlace =
  | { state: "MA"; city: ListingCity }
  | { state: Exclude<StateCode, "MA">; city: string };

export type Listing = ListingBase & ListingPlace;

export const listings: Listing[] = [
  {
    id: "sample-1",
    category: "food",
    title: "Cashier and Counter Help",
    employer: "Sample Bakery",
    type: "job",
    description: "Greet customers, ring up orders, and keep the counter tidy. No experience needed.",
    minAge: 15,
    state: "MA",
    city: "Worcester",
    paid: true,
    pay: "Minimum wage plus tips",
    hours: "Weekends and after school, up to 15 hours a week",
    applyNote: "Sample listing, not a real opening.",
    verified: false,
    lastConfirmed: "2026-11-20",
    sample: true,
  },
  {
    id: "sample-2",
    category: "health",
    title: "Library Page",
    employer: "Sample Public Library",
    type: "job",
    description: "Shelve books, help patrons find materials, and assist at the front desk.",
    minAge: 15,
    state: "MA",
    city: "Springfield",
    paid: true,
    pay: "Hourly, set by the town",
    hours: "6 to 10 hours a week after school",
    applyNote: "Sample listing, not a real opening.",
    verified: false,
    lastConfirmed: "2026-11-20",
    sample: true,
  },
  {
    id: "sample-3",
    category: "kids",
    title: "Junior Counselor",
    employer: "Sample Day Camp",
    type: "seasonal",
    description: "Help lead games and activities for younger campers under adult supervision.",
    minAge: 15,
    state: "MA",
    city: "Lowell",
    paid: true,
    pay: "Weekly stipend",
    hours: "Weekdays, June to August",
    applyNote: "Sample listing, not a real opening.",
    deadline: "2027-05-01",
    verified: false,
    lastConfirmed: "2026-11-20",
    sample: true,
  },
  {
    id: "sample-4",
    category: "health",
    title: "Hospital Summer Internship",
    employer: "Sample Community Hospital",
    type: "internship",
    description:
      "Shadow staff in different departments and complete a small project. Application needs a teacher recommendation.",
    minAge: 16,
    state: "MA",
    city: "Boston",
    paid: false,
    hours: "Full days for 6 weeks in summer",
    applyNote: "Sample listing, not a real opening.",
    deadline: "2027-03-15",
    verified: false,
    lastConfirmed: "2026-11-20",
    sample: true,
  },
  {
    id: "sample-5",
    category: "office",
    title: "Office Assistant Intern",
    employer: "Sample Nonprofit",
    type: "internship",
    description: "Answer phones, enter data, and help plan community events.",
    minAge: 16,
    state: "MA",
    city: "Cambridge",
    paid: true,
    pay: "Hourly stipend",
    hours: "10 to 15 hours a week",
    applyNote: "Sample listing, not a real opening.",
    deadline: "2027-02-28",
    verified: false,
    lastConfirmed: "2026-11-20",
    sample: true,
  },
  {
    id: "sample-6",
    category: "tech",
    title: "Social Media Helper",
    employer: "Sample Small Business",
    type: "job",
    description: "Take photos and post updates for a local shop. Work from home with check-ins.",
    minAge: 16,
    state: "MA",
    city: "Remote",
    paid: true,
    pay: "Hourly",
    hours: "5 hours a week, flexible",
    applyNote: "Sample listing, not a real opening.",
    verified: false,
    lastConfirmed: "2026-11-20",
    sample: true,
  },
  {
    id: "sample-7",
    category: "kids",
    title: "Babysitter for Neighborhood Families",
    employer: "Sample Family",
    type: "gig",
    description: "Occasional evening and weekend babysitting. Parents will meet you first.",
    minAge: 15,
    state: "MA",
    city: "Worcester",
    paid: true,
    pay: "Set with the family",
    hours: "A few evenings a month",
    applyNote: "Sample listing, not a real opening.",
    verified: false,
    lastConfirmed: "2026-11-20",
    sample: true,
  },
  {
    id: "sample-8",
    category: "retail",
    title: "Retail Associate",
    employer: "Sample Clothing Store",
    type: "job",
    description: "Stock shelves, fold clothes, and help customers in the store.",
    minAge: 16,
    state: "MA",
    city: "Boston",
    paid: true,
    pay: "Hourly",
    hours: "Weekends and some weeknights until 8 p.m.",
    applyNote: "Sample listing, not a real opening.",
    verified: false,
    lastConfirmed: "2026-11-20",
    sample: true,
  },
  {
    id: "sample-9",
    category: "tech",
    title: "Research Lab Intern",
    employer: "Sample University",
    type: "internship",
    description: "Support a research team with data entry and lab upkeep. For rising seniors.",
    minAge: 17,
    state: "MA",
    city: "Cambridge",
    paid: true,
    pay: "Stipend",
    hours: "Full-time for 8 weeks in summer",
    applyNote: "Sample listing, not a real opening.",
    deadline: "2027-02-01",
    verified: false,
    lastConfirmed: "2026-11-20",
    sample: true,
  },
  {
    id: "sample-10",
    category: "arts",
    title: "Art Class Assistant",
    employer: "Sample Community Art Center",
    type: "job",
    description: "Set up supplies, help kids with projects, and clean up after classes.",
    minAge: 15,
    state: "MA",
    city: "Cambridge",
    paid: true,
    pay: "Hourly",
    hours: "Weekday afternoons and Saturday mornings",
    applyNote: "Sample listing, not a real opening.",
    verified: false,
    lastConfirmed: "2026-12-06",
    sample: true,
  },
  {
    id: "sample-11",
    category: "sports",
    title: "Youth Soccer Referee",
    employer: "Sample Parks and Recreation",
    type: "seasonal",
    description: "Referee games for younger players after a short training course.",
    minAge: 15,
    state: "MA",
    city: "Springfield",
    paid: true,
    pay: "Per game",
    hours: "Weekends in fall and spring",
    applyNote: "Sample listing, not a real opening.",
    verified: false,
    lastConfirmed: "2026-12-06",
    sample: true,
  },
  {
    id: "sample-12",
    category: "animals",
    title: "Dog Walker",
    employer: "Sample Neighborhood Pet Care",
    type: "gig",
    description: "Walk dogs for neighbors on set routes, with the owners' agreement.",
    minAge: 15,
    state: "MA",
    city: "Worcester",
    paid: true,
    pay: "Per walk",
    hours: "After school, a few days a week",
    applyNote: "Sample listing, not a real opening.",
    verified: false,
    lastConfirmed: "2026-12-06",
    sample: true,
  },
  {
    id: "sample-13",
    category: "retail",
    title: "Grocery Bagger and Cart Helper",
    employer: "Sample Neighborhood Market",
    type: "job",
    description: "Bag groceries, gather carts, and help customers carry bags to their cars.",
    minAge: 14,
    state: "MA",
    city: "Springfield",
    paid: true,
    pay: "Hourly",
    hours: "After school and weekends, within the legal limit for 14-year-olds",
    applyNote: "Sample listing, not a real opening.",
    verified: false,
    lastConfirmed: "2026-12-06",
    sample: true,
  },
];
