#!/usr/bin/env node
/**
 * Read-only check: compares the fee rules compiled into this app with the live
 * public AlongXide configuration endpoint. Never writes to that API. Exits 0 even
 * when it cannot reach the endpoint (the committed snapshot is the fallback), so
 * a network blip never fails an Amplify Hosting build.
 */
import { readFileSync } from 'node:fs';

const SOURCE = 'https://api.sparrko.com/api/config';
const snapshot = JSON.parse(readFileSync(new URL('../docs/alongxide-public-config.json', import.meta.url), 'utf8'));

const compiled = {
  requesterFeePct: 1.5,
  runnerFeePct: 2,
  minRunnerRewardNgn: 500,
  campusMinRunnerRewardNgn: 300,
};

try {
  const res = await fetch(SOURCE, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const live = await res.json();
  const liveRules = {
    requesterFeePct: live?.fees?.requester_fee_pct,
    runnerFeePct: live?.fees?.runner_fee_pct,
    minRunnerRewardNgn: live?.min_runner_reward_ngn,
    campusMinRunnerRewardNgn: live?.campus_min_runner_reward_ngn,
  };
  const drift = Object.entries(compiled).filter(([k, v]) => liveRules[k] !== v);
  if (drift.length) {
    console.warn('[check-public-config] WARNING: live rules differ from amplify/shared/fee-rules.ts:');
    for (const [k, v] of drift) console.warn(`  ${k}: compiled ${v}, live ${liveRules[k]}`);
    console.warn('  Update amplify/shared/fee-rules.ts and docs/alongxide-public-config.json.');
  } else {
    console.log(`[check-public-config] OK: live rules match (snapshot ${snapshot._fetchedAt}).`);
  }
} catch (err) {
  console.warn(`[check-public-config] Could not reach ${SOURCE} (${err.message}); using the committed snapshot from ${snapshot._fetchedAt}.`);
}
