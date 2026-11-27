// Catch-all for any /api/... address that has no route of its own: answers JSON 404 instead of a full HTML page.
// Real routes (notifications, documents) are more specific, so Next.js picks them first.
import { NextResponse } from "next/server";

const notFound = () => NextResponse.json({ error: "Not found" }, { status: 404 });

export const GET = notFound;
export const POST = notFound;
export const PUT = notFound;
export const PATCH = notFound;
export const DELETE = notFound;
export const OPTIONS = notFound;
