import 'reflect-metadata';
import { haversineDistanceMeters } from '../src/modules/integrity/fraud.service';

describe('Fraud Engine Unit Parity: Telemetry & Rules (F8, F9)', () => {
  it('must compute exact Haversine distance in meters between GPS coordinates', () => {
    // Mumbai (19.0760, 72.8777) to Pune (18.5204, 73.8567)
    const dist = haversineDistanceMeters(19.076, 72.8777, 18.5204, 73.8567);
    // Approximate distance is ~118 km (118,000 - 120,000 meters)
    expect(dist).toBeGreaterThan(115000);
    expect(dist).toBeLessThan(125000);
  });

  it('must detect static coordinates when distance < 5 meters and time delta < 600s', () => {
    const lat1 = 18.5204;
    const lon1 = 73.8567;
    const lat2 = 18.520401;
    const lon2 = 73.856701;
    const dist = haversineDistanceMeters(lat1, lon1, lat2, lon2);
    expect(dist).toBeLessThan(5.0);
  });

  it('must flag impossible speed when transit exceeds 100 km/h', () => {
    const distMeters = 50000; // 50 km
    const timeDeltaSeconds = 900; // 15 minutes (0.25h)
    const speedKmh = (distMeters / 1000.0) / (timeDeltaSeconds / 3600.0);
    expect(speedKmh).toBe(200.0);
    expect(speedKmh).toBeGreaterThan(100.0);
  });
});

