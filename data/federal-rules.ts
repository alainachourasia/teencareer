// Federal youth employment rules (Fair Labor Standards Act, non-farm jobs).
// Copied from U.S. Department of Labor Fact Sheet #43 (revised December 2016).
// These apply in every state. Where a state's rule is stricter, the state's
// rule wins. Re-check the source before changing anything here.

import type { HourRule, Source } from "./rule-types";

export const FEDERAL_LAST_CHECKED = "December 6, 2026";

export const FEDERAL_SOURCES: Source[] = [
  {
    label: "Fact Sheet #43: Child Labor Provisions of the FLSA (U.S. Department of Labor)",
    url: "https://www.dol.gov/agencies/whd/fact-sheets/43-child-labor-non-agriculture",
  },
];

export const FEDERAL_INTRO =
  "Federal law sets the minimum for the whole country. Many states add stricter limits or require work permits. When state and federal rules differ, the stricter one applies.";

export const FEDERAL_HOURS_15: HourRule[] = [
  {
    title: "Hours for ages 14 and 15",
    items: [
      "Only outside school hours",
      "No more than 3 hours on a school day, including Fridays",
      "No more than 18 hours in a week when school is in session",
      "No more than 8 hours on a non-school day",
      "No more than 40 hours in a week when school is not in session",
      "Only between 7 a.m. and 7 p.m. (until 9 p.m. from June 1 through Labor Day)",
    ],
  },
  {
    title: "Exception",
    items: [
      "Students 14 and 15 in approved work experience and career exploration programs may work during school hours, up to 3 hours on a school day and 23 hours in a school week.",
    ],
  },
];

export const FEDERAL_HOURS_16_17 =
  "Federal law puts no limit on the hours or times of day that 16- and 17-year-olds can work, except in jobs declared hazardous. Many states do set limits, so check yours.";

export const FEDERAL_PERMIT_NOTE =
  "Federal law does not require work permits (also called working papers), but many states do.";

export const FEDERAL_AGE_NOTES: string[] = [
  "16 is the basic minimum age for most jobs. 16- and 17-year-olds may work in any job that is not declared hazardous.",
  "14- and 15-year-olds may work in many non-manufacturing, non-hazardous jobs, outside school hours.",
  "Children of any age may generally work for a business owned entirely by their parents, except in mining, manufacturing, or hazardous jobs.",
  "Babysitting and minor chores around a private home are not covered by these youth rules.",
];

export const FEDERAL_BANNED_UNDER_18: string[] = [
  "Driving a motor vehicle on public roads or working as an outside helper on a vehicle (very limited exceptions for 17-year-olds)",
  "Operating forklifts and other power-driven hoisting equipment, such as scissor lifts, cranes, and skid-steers",
  "Operating power-driven meat slicers, saws, and choppers, or cleaning them, wherever they are used, including restaurants and delis",
  "Most jobs in meat and poultry slaughtering, processing, and packing",
  "Operating power-driven bakery machines, such as dough mixers and rollers (limited exceptions for small countertop equipment at 16 and 17)",
  "Operating power-driven woodworking machines, including chain saws, nailing machines, and sanders",
  "Operating circular saws, band saws, guillotine shears, wood chippers, and abrasive cutting discs",
  "Operating power-driven metal-forming, punching, and shearing machines",
  "Operating balers, compactors, and certain power-driven paper-products machines",
  "Roofing and any work on or about a roof",
  "Trenching and excavation, including working in a trench deeper than 4 feet",
  "Wrecking, demolition, and ship-breaking",
  "Logging, sawmills, forest fire fighting, and timber tract work",
  "Mining, including coal mining",
  "Manufacturing or storing explosives",
  "Work where you are exposed to radioactive materials",
  "Manufacturing brick, tile, and similar products",
];

export const FEDERAL_BANNED_UNDER_16_EXTRA: string[] = [
  "Most jobs in transportation, construction, warehousing, communications, and public utilities",
  "Working in processing, mining, or any workroom where goods are manufactured or processed",
  "Working in freezers or meat coolers",
  "Operating or tending any power-driven machinery, except office machines",
  "Baking",
  "Working from ladders or scaffolds",
  "Youth peddling, sign waving, and door-to-door sales",
  "Catching or cooping poultry",
  "Most cooking. Limited cooking is allowed: electric or gas grills without an open flame, and deep fryers that automatically lower and raise the basket",
  "Cleaning cooking equipment, or handling grease, hotter than 100 degrees Fahrenheit",
];

export const FEDERAL_ALLOWED_14_15: string[] = [
  "Office jobs, retail, and food service",
  "Bagging groceries, stocking shelves, and cashiering",
  "Creative work such as teacher, musician, artist, and performer",
  "Limited kitchen work preparing food and drinks",
  "Lifeguard or swim instructor at a traditional pool or water park (15-year-olds only, with proper certification). Lifeguards at lakes, rivers, and ocean beaches must be 16.",
];

export const FEDERAL_AGE_18_NOTE =
  "Once you turn 18, you are no longer subject to the federal youth employment rules. Some states and employers still have age rules for specific jobs, such as serving alcohol, so check your state.";
