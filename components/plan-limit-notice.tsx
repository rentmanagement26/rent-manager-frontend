// The plan-limit messages shown on the Properties page and the Add property / Add unit forms: how much is used, and an Upgrade link.
import Link from "next/link";
import type { LimitUsage } from "@/lib/plan-limits";

// The link to the plans, used by the notice and by a refusal message.
export function UpgradeLink() {
  return (
    <Link href="/landlord/billing" className="font-semibold underline hover:no-underline">
      Upgrade your plan
    </Link>
  );
}

// "1 of 1 properties used", with an Upgrade link once the limit is reached. `nouns` is the plural, e.g. "properties".
export function PlanLimitNotice({ usage, nouns }: { usage: LimitUsage | null; nouns: string }) {
  if (!usage) return null;
  return (
    <p className={`mb-4 rounded-lg px-3 py-2.5 text-sm font-medium ${usage.full ? "bg-amber-50 text-amber-900" : "bg-accent-tint text-accent-dark"}`}>
      {usage.used} of {usage.limit} {nouns} used.{" "}
      {usage.full && (
        <>
          You cannot add more on this plan. <UpgradeLink /> to add more.
        </>
      )}
    </p>
  );
}

// What came back when the API refused: the message, with the Upgrade link when it was the plan limit.
export function RefusalMessage({ message, limitReached }: { message: string; limitReached: boolean }) {
  return (
    <p role="alert" className="mb-4 rounded-lg bg-red-50 px-3 py-2.5 text-sm font-medium text-red-700">
      {message} {limitReached && <UpgradeLink />}
    </p>
  );
}
