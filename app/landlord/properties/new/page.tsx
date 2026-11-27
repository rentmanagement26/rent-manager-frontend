import { requireBackendToken } from "@/lib/auth-guard";
import { PROPERTIES_LIMIT, getLimitUsage } from "@/lib/plan-limits";
import { getPropertyTypes } from "@/lib/property-types";
import { NewPropertyForm } from "./new-property-form";

// The form is told how much of the plan's property limit is used, so it can warn and disable Add before the limit is hit.
export default async function NewPropertyPage() {
  const session = await requireBackendToken(["Admin", "Landlord"]);
  const [propertyTypes, usage] = await Promise.all([getPropertyTypes(session.backendToken), getLimitUsage(session.backendToken, PROPERTIES_LIMIT)]);

  return <NewPropertyForm propertyTypes={propertyTypes} usage={usage} />;
}
