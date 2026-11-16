"use client";

import { useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import posthog from "posthog-js";

let started = false;

function doNotTrack(): boolean {
  if (typeof navigator === "undefined") return true;
  const legacy =
    typeof window === "undefined"
      ? undefined
      : (window as Window & { doNotTrack?: string }).doNotTrack;
  const value = navigator.doNotTrack ?? legacy;
  return value === "1" || value === "yes";
}

function ensure(): boolean {
  const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
  if (!key || started || doNotTrack()) return started && Boolean(key);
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

// Docs page views are the first step of the sales funnel. The same project receives /pro.
export function DocsAnalytics() {
  const pathname = usePathname();
  const search = useSearchParams();
  useEffect(() => {
    if (!ensure()) return;
    posthog.capture("$pageview", { $current_url: window.location.href });
  }, [pathname, search]);
  return null;
}
