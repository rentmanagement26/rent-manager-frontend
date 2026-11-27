// How much of a plan limit a landlord has used (for example "properties.max"), so a form can warn before the limit is hit.
import { getMySubscription } from "@/lib/billing-api";

export const PROPERTIES_LIMIT = "properties.max";
export const UNITS_LIMIT = "units.max";

export interface LimitUsage {
  used: number;
  limit: number;
  // True when no more can be added.
  full: boolean;
}

// Usage for one limit key, or null when it cannot be read (the form then simply does not warn; the API still enforces the limit).
export async function getLimitUsage(token: string, key: string): Promise<LimitUsage | null> {
  try {
    const subscription = await getMySubscription(token);
    const found = subscription.limits.find((limit) => limit.key === key);
    if (!found) return null;
    return { used: found.used, limit: found.limit, full: found.limit > 0 && found.used >= found.limit };
  } catch {
    return null;
  }
}
