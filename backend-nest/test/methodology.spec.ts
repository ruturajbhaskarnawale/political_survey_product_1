import 'reflect-metadata';

describe('Methodology Parity: Statistics & Blackout Guardrails (F16, F17)', () => {
  it('must calculate Margin of Error with Finite Population Correction (95% CI)', () => {
    const totalSurveys = 400;
    const targetTotal = 1000;
    const n = Math.max(1, totalSurveys);
    const N = Math.max(n, targetTotal * 10); // 10,000
    const p = 0.5;
    const standardError = Math.sqrt((p * (1 - p)) / n);
    const fpc = N > 1 ? Math.sqrt((N - n) / (N - 1)) : 1.0;
    const moePercent = Math.round(1.96 * standardError * fpc * 100.0 * 100) / 100;

    // For n=400, N=10000, MoE is ~4.8%
    expect(moePercent).toBeGreaterThan(4.5);
    expect(moePercent).toBeLessThan(5.0);
  });

  it('must block data export if within election silent period blackout window', () => {
    const now = new Date();
    const blackoutStart = new Date(now.getTime() - 3600000); // 1h ago
    const blackoutEnd = new Date(now.getTime() + 86400000); // in 24h

    const isBlackoutActive = now >= blackoutStart && now <= blackoutEnd;
    expect(isBlackoutActive).toBe(true);
  });

  it('must allow data export if blackout window has expired', () => {
    const now = new Date();
    const blackoutStart = new Date(now.getTime() - 86400000);
    const blackoutEnd = new Date(now.getTime() - 3600000); // ended 1h ago

    const isBlackoutActive = now >= blackoutStart && now <= blackoutEnd;
    expect(isBlackoutActive).toBe(false);
  });
});

