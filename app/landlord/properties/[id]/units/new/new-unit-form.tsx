"use client";

import { useActionState, useState } from "react";
import { typeLabel } from "@/lib/type-labels";
import { createUnitAction } from "@/app/landlord/properties/actions";
import { PageHeader } from "@/components/page-header";
import { PlanLimitNotice, RefusalMessage } from "@/components/plan-limit-notice";
import type { LimitUsage } from "@/lib/plan-limits";
import type { UnitType } from "@/lib/types";
import Link from "next/link";

// `usage` is how much of the plan's unit limit is used (null when unknown). A refusal is shown on the form and what was typed stays.
export function NewUnitForm({ propertyId, unitTypes, usage }: { propertyId: number; unitTypes: UnitType[]; usage: LimitUsage | null }) {
  const [refusal, formAction, pending] = useActionState(createUnitAction, null);
  const [unitTypeId, setUnitTypeId] = useState(unitTypes[0]?.id ?? 0);
  const [label, setLabel] = useState("");
  const [bedrooms, setBedrooms] = useState("");
  const [bathrooms, setBathrooms] = useState("");
  const [squareFeet, setSquareFeet] = useState("");
  const [askingRent, setAskingRent] = useState("");

  const inputClass =
    "rounded-lg border border-default px-3 py-2.5 text-sm text-heading placeholder:text-muted focus:outline-none focus:border-accent";
  const labelClass = "text-sm font-medium text-heading";

  return (
    <div>

      <PageHeader title="Add unit" description="Enter the unit's basic details." />


      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px] gap-6 items-start">
        <div className="bg-white rounded-2xl border border-default shadow-sm p-6">
          <PlanLimitNotice usage={usage} nouns="units" />
          {refusal && <RefusalMessage message={refusal.message} limitReached={refusal.limitReached} />}

          <form action={formAction} className="flex flex-col gap-4">
   <input type="hidden" name="propertyId" value={propertyId} />
                   <div className="flex flex-col gap-1.5">
              <label htmlFor="unitTypeId" className={labelClass}>Unit type</label>
              <select
                id="unitTypeId"
                name="unitTypeId"
                value={unitTypeId}
                onChange={(e) => setUnitTypeId(Number(e.target.value))}
                className={inputClass}
              >
                {unitTypes.map((t) => (
                  <option key={t.id} value={t.id}>{typeLabel(t.name)}</option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="label" className={labelClass}>Label</label>
              <input
                id="label"
                name="label"
                placeholder="Label for the unit (e.g., 1A, 2B, etc.)"
                required
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                className={inputClass}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="bedrooms" className={labelClass}>Bedrooms</label>
              <input
                id="bedrooms"
                name="bedrooms"
                placeholder="Number of bedrooms"
                className={inputClass}
                value={bedrooms}
                required
                onChange={(e) => setBedrooms(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="bathrooms" className={labelClass}>Bathrooms</label>
                <input
                  id="bathrooms"
                  name="bathrooms"
                  placeholder="Number of bathrooms"
                  required
                  value={bathrooms}
                  onChange={(e) => setBathrooms(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="squareFeet" className={labelClass}>Square Feet</label>
                <input
                  id="squareFeet"
                  name="squareFeet"
                  placeholder="1000"
                  required
                  value={squareFeet}
                  onChange={(e) => setSquareFeet(e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="askingRent" className={labelClass}>Asking Rent</label>
                <input
                  id="askingRent"
                  name="askingRent"
                  placeholder="1000"
                  required
                  value={askingRent}
                  onChange={(e) => setAskingRent(e.target.value)}
                  className={inputClass}
                />
              </div>
              </div>
                <div className="mt-2 pt-4 border-t border-default flex justify-end gap-3">
              <Link
                href="/landlord/properties"
                className="rounded-lg border border-default px-4 py-2.5 text-sm font-medium text-heading hover:bg-subtle"
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={pending || usage?.full}
                className="rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent-dark disabled:cursor-not-allowed disabled:opacity-50"
              >
                {pending ? "Adding…" : "Add unit"}
              </button>
            </div>
              </form>
        </div>
      </div>
    </div>
  );
}