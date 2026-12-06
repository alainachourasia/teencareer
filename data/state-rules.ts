import { MASSACHUSETTS_RULES } from "./massachusetts-rules";
import type { StateRuleSet } from "./rule-types";
import type { StateCode } from "./us-states";

/**
 * States with verified, detailed rules. Every other state shows the federal
 * rules plus links to the state's labor office. To add a state, read its
 * official pages, build a StateRuleSet like massachusetts-rules.ts, and
 * register it here.
 */
export const STATE_RULES: Partial<Record<StateCode, StateRuleSet>> = {
  MA: MASSACHUSETTS_RULES,
};
