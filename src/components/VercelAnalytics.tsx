"use client";

import { Analytics } from "@vercel/analytics/next";

/** A friend's location and name travel after "#": no address may be sent with it. */
export function VercelAnalytics() {
  return <Analytics beforeSend={(e) => ({ ...e, url: e.url.split("#")[0] })} />;
}
