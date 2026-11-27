import { notFound, redirect } from "next/navigation";
import { backendFetch } from "@/lib/api-client";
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

  // Same answer as the property page: a property that is not theirs (or does not exist) gets the not-found page, never a form.
  const propertyResponse = await backendFetch(`/api/v1/properties/${id}`, session.backendToken);
  if (propertyResponse.status === 401) redirect("/session-expired");
  if (propertyResponse.status === 404) notFound();

  const unitTypes = await getUnitTypes(session.backendToken);

  return <NewUnitForm propertyId={Number(id)} unitTypes={unitTypes} error={error} />;
}
