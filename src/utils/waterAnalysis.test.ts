import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INITIAL_FILTRATION_STAGES,
  calculateTurbidityEfficiency,
  classifyPh,
  detectAnomalies,
  generateCsvExport,
  runRuleBasedAnalysis,
} from './waterAnalysis';
import type { NotificationPreferences, SensorSnapshot } from '../types/water';

const defaultPrefs: NotificationPreferences = {
  highOutletTurbidityThresholdNtu: 5.0,
  lowPhThreshold: 6.5,
  highPhThreshold: 8.5,
  highTdsThresholdPpm: 500,
  lowFlowRateThresholdLpm: 1.5,
  enableRealTimeAlerts: true,
  enableAnomalySounds: false,
};

function makeSnapshot(overrides: Partial<SensorSnapshot> = {}): SensorSnapshot {
  return {
    id: 'test-snap',
    timestamp: '2026-12-05T12:00:00.000Z',
    inlet: { turbidityNtu: 20, ph: 7.1, tdsPpm: 300, temperatureC: 26.2 },
    outlet: { turbidityNtu: 2, ph: 7.2, tdsPpm: 285, temperatureC: 26.3 },
    flowRateLpm: 3.4,
    pressureKpa: 27.0,
    pumpRunning: true,
    pumpCommanded: true,
    controlMode: 'automatic',
    source: 'simulation',
    sensorHealth: {
      turbidity: 'simulated',
      ph: 'simulated',
      tds: 'simulated',
      temperature: 'simulated',
    },
    ...overrides,
  };
}

test('calculateTurbidityEfficiency computes percentage correctly and handles edge cases', () => {
  assert.equal(calculateTurbidityEfficiency(20, 2), 90);
  assert.equal(calculateTurbidityEfficiency(15.5, 1.55), 90);
  assert.equal(calculateTurbidityEfficiency(0, 1), 0);
  assert.equal(calculateTurbidityEfficiency(10, 12), 0);
});

test('classifyPh identifies asam, netral, and basa windows', () => {
  assert.equal(classifyPh(5.9).label, 'Asam');
  assert.equal(classifyPh(7.2).label, 'Netral');
  assert.equal(classifyPh(8.9).label, 'Basa');
});

test('detectAnomalies flags pump command mismatch and elevated outlet turbidity', () => {
  const snap = makeSnapshot({
    pumpCommanded: true,
    pumpRunning: false,
    outlet: { turbidityNtu: 7.4, ph: 7.2, tdsPpm: 290, temperatureC: 26.0 },
  });
  const anomalies = detectAnomalies(snap, [], INITIAL_FILTRATION_STAGES, defaultPrefs);
  const codes = anomalies.map((a) => a.code);
  assert.ok(codes.includes('PUMP_STATE_MISMATCH'));
  assert.ok(codes.includes('OUTLET_TURBIDITY_ELEVATED'));
});

test('runRuleBasedAnalysis preserves origin label and includes scientific caveats', () => {
  const snap = makeSnapshot({ source: 'live' });
  const result = runRuleBasedAnalysis(snap, INITIAL_FILTRATION_STAGES, [], defaultPrefs, 'rule-based');
  assert.equal(result.origin, 'rule-based');
  assert.equal(result.filtrationPerformance.turbidityEfficiencyPct, 90);
  assert.ok(result.scientificNotes.some((n) => n.toLowerCase().includes('bakteri')));
});

test('generateCsvExport produces valid header and escaped data rows', () => {
  const csv = generateCsvExport([
    {
      id: '1',
      timestamp: '2026-12-05T12:00:00.000Z',
      inletTurbidity: 18.4,
      outletTurbidity: 1.4,
      inletPh: 7.1,
      outletPh: 7.2,
      inletTds: 295,
      outletTds: 280,
      temperatureC: 26.5,
      flowRateLpm: 3.4,
      efficiencyPct: 92.4,
      pumpRunning: true,
      source: 'simulation',
    },
  ]);
  const lines = csv.split('\n');
  assert.equal(lines.length, 2);
  assert.ok(lines[0].includes('Efisiensi Kekeruhan (%)'));
  assert.ok(lines[1].includes('SIMULATION'));
  assert.ok(lines[1].includes('92.4'));
});
