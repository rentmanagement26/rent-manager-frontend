import { requireBackendToken } from "@/lib/auth-guard";
import { getUnitTypes } from "@/lib/unit-types";
import { NewUnitForm } from "./new-unit-form";

// `error` is set when the backend refused the last attempt (e.g. property not found); the form shows it.
export default async function NewUnitPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { id } = await params;
  const { error } = await searchParams;
  const session = await requireBackendToken(["Admin", "Landlord"]);
  const unitTypes = await getUnitTypes(session.backendToken);

  return <NewUnitForm propertyId={Number(id)} unitTypes={unitTypes} error={error} />;
}
