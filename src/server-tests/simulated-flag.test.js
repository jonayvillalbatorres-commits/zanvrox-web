// Local in-memory mode must be distinguishable from the real service, so the browser never measures a
// simulated quote or demo request as a real submission (src/utils/tagManager.js events).
import { describe, expect, test } from 'vitest';
import { markSimulated } from '../server/quote/quoteRuntime.js';

describe('markSimulated', () => {
  test('local mode answers are flagged', () => {
    expect(markSimulated({ mode: 'local' }, { ok: true, status: 'accepted' })).toEqual({ ok: true, status: 'accepted', simulated: true });
  });
  test('live answers are returned unchanged', () => {
    const answer = { ok: true, status: 'accepted' };
    expect(markSimulated({ mode: 'live' }, answer)).toBe(answer);
  });
});
