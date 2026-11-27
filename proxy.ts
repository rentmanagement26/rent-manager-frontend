import { backendUrl } from "@/lib/env";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import {
  SESSION_COOKIE_NAME,
  SESSION_COOKIE_OPTIONS,
  createSession,
  getSessionUser,
} from "@/lib/session";

// Refresh a little before actual expiry so a request never races it.
const REFRESH_BUFFER_MS = 60_000;

// Pages that show one record by its number in the address: a tenant's request, a landlord's property and a unit.
// The portals' loading screens make a page stream, and a streamed page always answers 200 even when it says "not found".
// So the check is made here, before anything streams, and a missing or foreign record gets a real 404.
const TENANT_REQUEST_PATH = /^\/tenant\/requests\/([^/]+)\/?$/;
// /landlord/properties/<id>, .../edit, .../units/new, .../units/<unitId>, .../units/<unitId>/edit
const LANDLORD_PROPERTY_PATH = /^\/landlord\/properties\/([^/]+)(?:\/edit|\/units\/([^/]+)(?:\/edit)?)?\/?$/;

// A number taken from the address and the backend call that answers 404 when that record is missing or not the person's.
interface RecordCheck {
  id: string;
  backendPath: string;
}

// The records the address points at ("new" is a form, not a record).
function recordsInPath(pathname: string): RecordCheck[] {
  const checks: RecordCheck[] = [];
  const request = TENANT_REQUEST_PATH.exec(pathname)?.[1];
  if (request && request !== "new") checks.push({ id: request, backendPath: `/api/v1/tenants/me/maintenance-requests/${request}` });

  const property = LANDLORD_PROPERTY_PATH.exec(pathname);
  if (property && property[1] !== "new") checks.push({ id: property[1], backendPath: `/api/v1/properties/${property[1]}` });
  if (property?.[2] && property[2] !== "new") checks.push({ id: property[2], backendPath: `/api/v1/properties/units/${property[2]}` });
  return checks;
}

// Gives a real 404 by showing a page that does not exist (Next.js draws its not-found page with status 404).
function realNotFound(request: NextRequest) {
  return NextResponse.rewrite(new URL("/page-not-found", request.url), { status: 404 });
}

// True when a record in the address is not a number, or the backend says it is not theirs or does not exist.
// Any other answer (a hiccup, an expired token) is left to the page itself, which handles those.
async function isMissingRecord(pathname: string, backendToken?: string): Promise<boolean> {
  const checks = recordsInPath(pathname);
  if (checks.some((check) => !/^\d+$/.test(check.id))) return true;
  if (!backendToken) return false;

  const answers = await Promise.all(
    checks.map((check) =>
      fetch(`${backendUrl()}${check.backendPath}`, {
        headers: { Authorization: `Bearer ${backendToken}` },
        signal: AbortSignal.timeout(10_000),
      }).catch(() => null),
    ),
  );
  return answers.some((answer) => answer?.status === 404);
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!token) {
    // Signed out: the page sends them to login. Only an address that can never be a record is answered here.
    if (await isMissingRecord(pathname)) return realNotFound(request);
    return NextResponse.next();
  }

  const session = await getSessionUser(token);
  if (!session?.backendToken || !session.backendTokenExpiresAt || !session.refreshToken) {
    return NextResponse.next();
  }

  const expiresAt = new Date(session.backendTokenExpiresAt).getTime();
  if (Date.now() < expiresAt - REFRESH_BUFFER_MS) {
    if (await isMissingRecord(pathname, session.backendToken)) return realNotFound(request);
    return NextResponse.next();
  }

  const refreshResponse = await fetch(`${backendUrl()}/api/v1/auth/refresh`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ RefreshToken: session.refreshToken }),
  });

  if (!refreshResponse.ok) {
    // Don't force logout here - a failure can be a harmless race (e.g. two
    // near-simultaneous requests both reading the same pre-refresh cookie),
    // not just a genuinely dead refresh token. Pass through with the
    // existing token; a losing race self-heals on the next request once the
    // winning request's refreshed cookie has propagated.
    return NextResponse.next();
  }

  const data = await refreshResponse.json();
  const newSessionToken = await createSession({
    ...session,
    backendToken: data.token,
    backendTokenExpiresAt: data.expiresAt,
    refreshToken: data.refreshToken,
    refreshTokenExpiresAt: data.refreshTokenExpiresAt,
  });

  // The token was just refreshed, so check with the new one.
  const response = (await isMissingRecord(pathname, data.token)) ? realNotFound(request) : NextResponse.next();
  response.cookies.set({ name: SESSION_COOKIE_NAME, value: newSessionToken, ...SESSION_COOKIE_OPTIONS });
  return response;
}

export const config = {
  matcher: [
    "/landlord/:path*",
    "/tenant/:path*",
    "/contractor/:path*",
    "/admin/:path*",
    // Bell polling hits these while a page sits open, so they need the same token refresh.
    "/api/notifications/:path*",
    // The lease viewer and downloads call this while a page sits open.
    "/api/documents/:path*",
  ],
};