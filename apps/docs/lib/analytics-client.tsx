"use client";

import { Suspense, useEffect, useSyncExternalStore } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { Analytics } from "@vercel/analytics/next";
import posthog from "posthog-js";

import { readConsent, subscribeConsent, type ConsentStatus } from "@/lib/consent";

let started = false;

function ensure(): boolean {
  const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
  if (!key) return false;
  if (started) return true;
  posthog.init(key, {
    api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST || "/ingest",
    ui_host: "https://eu.posthog.com",
    persistence: "memory",
    cookieless_mode: "always",
    disable_session_recording: true,
    autocapture: false,
    capture_pageview: false,
    capture_pageleave: false,
    disable_surveys: true,
    advanced_disable_feature_flags: true,
    person_profiles: "identified_only",
  });
  started = true;
  return true;
}

/** The visitor's analytics choice. The server and the first client render say "pending", so nothing loads before it is read. */
export function useConsentStatus(): ConsentStatus {
  return useSyncExternalStore(subscribeConsent, readConsent, () => "pending");
}

// Docs page views are the first step of the sales funnel. The same project receives /pro.
function PageViews() {
  const pathname = usePathname();
  const search = useSearchParams();
  useEffect(() => {
    if (!ensure()) return;
    if (posthog.has_opted_out_capturing()) posthog.opt_in_capturing();
    posthog.capture("$pageview", { $current_url: window.location.href });
  }, [pathname, search]);
  return null;
}

/**
 * Both analytics tools run only after the visitor opted in. Withdrawing consent unmounts them and stops PostHog, which
 * keeps nothing in the browser, so there is nothing to clear.
 */
export function DocsAnalytics() {
  const status = useConsentStatus();
  useEffect(() => {
    if (status !== "granted" && started) posthog.opt_out_capturing();
  }, [status]);
  if (status !== "granted") return null;
  return (
    <>
      <Analytics />
      <Suspense fallback={null}>
        <PageViews />
      </Suspense>
    </>
  );
}
