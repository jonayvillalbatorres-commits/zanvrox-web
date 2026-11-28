import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  __resetErrorReportingForTests,
  reportFormFailure,
  reportWebError,
} from "./errorReporting";

const sentBodies = () =>
  globalThis.fetch.mock.calls.map(([, init]) => JSON.parse(init.body));

describe("website error reporting", () => {
  beforeEach(() => {
    vi.stubEnv("DEV", false);
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve({ ok: true })),
    );
    __resetErrorReportingForTests();
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("sends technical facts to the intake as the web platform", () => {
    reportWebError({ name: "TypeError", message: "x is undefined" });
    const [url] = globalThis.fetch.mock.calls[0];
    expect(url).toMatch(/\/functions\/v1\/client-error-intake$/);
    expect(sentBodies()[0]).toMatchObject({
      surface: "web",
      kind: "window_error",
      error_name: "TypeError",
      route: "/",
    });
  });

  it("reports a failed form with its code and status, never its contents", () => {
    const error = Object.assign(
      new Error("Server said: jane@example.com is blocked"),
      {
        code: "CONTACT_LEAD_SUBMISSION_FAILED",
        status: 502,
      },
    );
    reportFormFailure("demo_request", error, 502);
    const [body] = sentBodies();
    expect(body).toMatchObject({
      kind: "backend_error",
      stage: "demo_request",
    });
    expect(body.message).toBe(
      "demo_request failed: CONTACT_LEAD_SUBMISSION_FAILED (HTTP 502)",
    );
    expect(JSON.stringify(body)).not.toContain("jane@example.com");
  });

  it("skips validation errors, duplicates and floods", () => {
    reportFormFailure("demo_request", { code: "INVALID_LEAD_PAYLOAD" });
    expect(globalThis.fetch).not.toHaveBeenCalled();
    reportWebError({ message: "same" });
    reportWebError({ message: "same" });
    expect(globalThis.fetch).toHaveBeenCalledTimes(1);
    for (let i = 0; i < 20; i += 1) reportWebError({ message: `error ${i}` });
    expect(globalThis.fetch).toHaveBeenCalledTimes(10);
  });

  it("never throws when the network fails", () => {
    globalThis.fetch.mockImplementation(() =>
      Promise.reject(new TypeError("Failed to fetch")),
    );
    expect(() => reportWebError({ message: "offline" })).not.toThrow();
  });
});
