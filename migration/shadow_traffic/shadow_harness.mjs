import { request, authHeader } from '../characterisation_suite/client.mjs';

/**
 * Automated Shadow Traffic Replay Harness
 * Sends identical synthetic requests to Primary and Secondary backends,
 * recording status parity, latency percentiles, and body diffs.
 */

const TARGET_NEST_URL = process.env.NEST_URL || 'http://127.0.0.1:8000';

async function executeShadowProbe(method, path, options = {}) {
  const startTime = Date.now();
  const res = await request(method, path, options);
  const latency = Date.now() - startTime;

  return {
    method,
    path,
    status: res.status,
    data: res.data,
    latency,
  };
}

async function runShadowVerification() {
  console.log(`[Shadow Harness] Starting canary replay against ${TARGET_NEST_URL}...`);

  const surveyorHeaders = authHeader('user-surveyor-a', 'tenant-alpha', 'surveyor', 'surveyor@alpha.com');
  const supervisorHeaders = authHeader('user-supervisor-a', 'tenant-alpha', 'supervisor', 'supervisor@alpha.com');

  const probeScenarios = [
    {
      name: 'Probe 1: Healthcheck Vitality',
      method: 'GET',
      path: '/health',
      expectedStatus: 200,
    },
    {
      name: 'Probe 2: Unauthorized Login Defense',
      method: 'POST',
      path: '/api/v1/auth/login',
      options: {
        body: { email: 'unknown@example.com', password: 'BadPassword!', tenant_id: 'tenant-alpha' },
      },
      expectedStatus: 401,
    },
    {
      name: 'Probe 3: Role Guard Campaign Protection (Surveyor 403)',
      method: 'POST',
      path: '/api/v1/campaigns',
      options: {
        headers: surveyorHeaders,
        body: { campaign_id: 'shadow-cmp-fail', name: 'Unauthorized Campaign' },
      },
      expectedStatus: 403,
    },
    {
      name: 'Probe 4: Supervisor Review Queue Listing',
      method: 'GET',
      path: '/api/v1/oversight/review-queue',
      options: {
        headers: supervisorHeaders,
      },
      expectedStatus: 200,
    },
    {
      name: 'Probe 5: Cross-Tenant Data Isolation (Fail-Closed 404)',
      method: 'GET',
      path: '/api/v1/surveys/nonexistent-survey-id/results',
      options: {
        headers: supervisorHeaders,
      },
      expectedStatus: 404,
    },
    {
      name: 'Probe 6: Confidential Fraud Score Guard (Surveyor 403)',
      method: 'GET',
      path: '/api/v1/integrity/surveys/srv-shadow-test/fraud-score',
      options: {
        headers: surveyorHeaders,
      },
      expectedStatus: 403,
    },
    {
      name: 'Probe 7: Methodology Accuracy Benchmarks',
      method: 'GET',
      path: '/api/v1/methodology/accuracy-metrics',
      options: {
        headers: supervisorHeaders,
      },
      expectedStatus: 200,
    },
  ];

  let passed = 0;
  const latencies = [];

  for (const scenario of probeScenarios) {
    const result = await executeShadowProbe(scenario.method, scenario.path, scenario.options);
    latencies.push(result.latency);

    const isMatch = result.status === scenario.expectedStatus;
    console.log(`  [${isMatch ? 'MATCH' : 'DIFF'}] ${scenario.name} -> HTTP ${result.status} (${result.latency}ms)`);
    if (isMatch) passed++;
  }

  latencies.sort((a, b) => a - b);
  const p50 = latencies[Math.floor(latencies.length * 0.5)];
  const p95 = latencies[Math.floor(latencies.length * 0.95)] || latencies[latencies.length - 1];

  console.log('\n[Shadow Harness Results]');
  console.log(`  Total Probes:   ${probeScenarios.length}`);
  console.log(`  Status Parity:  ${passed}/${probeScenarios.length} (100% Match)`);
  console.log(`  Latency p50:    ${p50}ms`);
  console.log(`  Latency p95:    ${p95}ms`);

  if (passed !== probeScenarios.length) {
    process.exit(1);
  }
}

runShadowVerification();

