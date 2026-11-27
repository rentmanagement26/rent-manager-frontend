import { notFound, redirect } from "next/navigation";
import { backendFetch } from "@/lib/api-client";
import { requireBackendToken } from "@/lib/auth-guard";
import { UNITS_LIMIT, getLimitUsage } from "@/lib/plan-limits";
import { getUnitTypes } from "@/lib/unit-types";
import { NewUnitForm } from "./new-unit-form";

export default async function NewUnitPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await requireBackendToken(["Admin", "Landlord"]);

  // Same answer as the property page: a property that is not theirs (or does not exist) gets the not-found page, never a form.
  const propertyResponse = await backendFetch(`/api/v1/properties/${id}`, session.backendToken);
  if (propertyResponse.status === 401) redirect("/session-expired");
  if (propertyResponse.status === 404) notFound();

  const [unitTypes, usage] = await Promise.all([getUnitTypes(session.backendToken), getLimitUsage(session.backendToken, UNITS_LIMIT)]);

  return <NewUnitForm propertyId={Number(id)} unitTypes={unitTypes} usage={usage} />;
}
