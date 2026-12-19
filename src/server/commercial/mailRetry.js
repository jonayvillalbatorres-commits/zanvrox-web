// Shared email delivery helpers for the commercial backend (quotes, demos).
// A transient failure (network, timeout, 429, 5xx) is retried once right
// away; everything else waits for the scheduled retry. Each message carries
// a Resend Idempotency-Key, so overlapping retries never send twice.
export const isRetryableEmailError = (error) => {
  const status = Number(error?.status);
  return !status || status === 429 || status >= 500;
};

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export async function sendWithQuickRetry(mailer, message, { delayMs = 800, sleep = wait } = {}) {
  try {
    return await mailer.send(message);
  } catch (error) {
    if (!isRetryableEmailError(error)) throw error;
    await sleep(delayMs);
    return mailer.send(message);
  }
}
