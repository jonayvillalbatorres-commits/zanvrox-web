// Technical error reporting for www.zanvrox.com.
//
// Sends JavaScript errors and failed form submissions to the ZANVROX
// monitoring intake (Supabase Edge Function `client-error-intake`), where
// they appear in the support panel under the "Commercial website" platform.
//
// Only technical facts are sent: error name, message, page path (no query
// string), the form stage and the HTTP status or error code. Never form
// contents, e-mail addresses, names, phone numbers or cookies. Errors from
// third-party scripts (for example the Meta Pixel) are ignored, and so is the
// missing-chunk error that the reload after a deploy is already fixing.

import { isStaleChunkReloadInProgress } from "./staleChunkRecovery";

const DEFAULT_INTAKE_URL =
  "https://tytvtctzgiinszjudtsy.supabase.co/functions/v1/client-error-intake";
const MAX_REPORTS_PER_PAGE_LOAD = 10;

let sent = 0;
const seen = new Set();

const intakeUrl = () =>
  String(import.meta.env.VITE_ERROR_INTAKE_URL || DEFAULT_INTAKE_URL).trim();

const newEventId = () =>
  typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : undefined;

export function reportWebError({
  kind = "window_error",
  name = "Error",
  message = "",
  stage = null,
}) {
  if (typeof window === "undefined" || import.meta.env.DEV) return;
  const text = String(message || name).slice(0, 500);
  if (isStaleChunkReloadInProgress(text)) return;
  const key = `${kind}|${name}|${text}`;
  if (!text || seen.has(key) || sent >= MAX_REPORTS_PER_PAGE_LOAD) return;
  seen.add(key);
  sent += 1;

  try {
    fetch(intakeUrl(), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      keepalive: true,
      body: JSON.stringify({
        surface: "web",
        kind,
        error_name: String(name).slice(0, 120),
        message: text,
        stage,
        route: window.location.pathname,
        client_event_id: newEventId(),
        online: typeof navigator !== "undefined" ? navigator.onLine : null,
        occurred_at: new Date().toISOString(),
      }),
    }).catch(() => {});
  } catch {
    // Reporting must never break the page.
  }
}

// A failed lead submission. `error` comes from submitContactLead /
// submitBetaLead; validation errors are the visitor's to fix and are skipped.
export function reportFormFailure(stage, error, status = null) {
  if (error?.code === "INVALID_LEAD_PAYLOAD") return;
  const offline =
    typeof navigator !== "undefined" && navigator.onLine === false;
  const code = String(error?.code || error?.name || "Error").slice(0, 60);
  reportWebError({
    kind: "backend_error",
    name: "FormSubmissionFailed",
    message: `${stage} failed: ${code}${status ? ` (HTTP ${status})` : ""}${offline ? " while offline" : ""}`,
    stage,
  });
}

const isOwnScript = (filename) => {
  if (!filename) return false;
  try {
    return (
      new URL(filename, window.location.href).origin === window.location.origin
    );
  } catch {
    return false;
  }
};

export function installErrorReporting() {
  if (typeof window === "undefined") return;
  window.addEventListener("error", (event) => {
    // "Script error." and errors from other origins carry no usable detail.
    if (!isOwnScript(event.filename)) return;
    reportWebError({
      kind: "window_error",
      name: event.error?.name || "Error",
      message: event.error?.message || event.message,
    });
  });
  window.addEventListener("unhandledrejection", (event) => {
    const reason = event.reason;
    reportWebError({
      kind: "unhandled_rejection",
      name: reason?.name || "UnhandledRejection",
      message: reason?.message || String(reason ?? ""),
    });
  });
}

export function __resetErrorReportingForTests() {
  sent = 0;
  seen.clear();
}
