import { requireBackendToken } from "@/lib/auth-guard";
import { getPropertyTypes } from "@/lib/property-types";
import { NewPropertyForm } from "./new-property-form";

// `error` is set when the backend refused the last attempt (e.g. plan limit reached); the form shows it.
export default async function NewPropertyPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const session = await requireBackendToken(["Admin", "Landlord"]);
  const propertyTypes = await getPropertyTypes(session.backendToken);

  return <NewPropertyForm propertyTypes={propertyTypes} error={error} />;
}
