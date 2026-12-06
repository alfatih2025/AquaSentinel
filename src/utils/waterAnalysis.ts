import type {
  AnalysisOrigin,
  AnalysisResult,
  AnomalyFinding,
  ControlMode,
  FiltrationStage,
  HistoricalRecord,
  NotificationPreferences,
  OperationMode,
  SensorSnapshot,
} from '../types/water';

export function roundTo(value: number, decimals = 2): number {
  const factor = Math.pow(10, decimals);
  return Math.round(value * factor) / factor;
}

/**
 * Menghitung efisiensi penurunan kekeruhan (%):
 * Efficiency (%) = ((Turbidity Inlet - Turbidity Outlet) / Turbidity Inlet) * 100
 */
export function calculateTurbidityEfficiency(inletNtu: number, outletNtu: number): number {
  if (!Number.isFinite(inletNtu) || !Number.isFinite(outletNtu) || inletNtu <= 0) {
    return 0;
  }
  const raw = ((inletNtu - outletNtu) / inletNtu) * 100;
  return roundTo(Math.max(0, Math.min(100, raw)), 1);
}

export function classifyPh(ph: number): {
  label: 'Asam' | 'Netral' | 'Basa';
  tone: 'warning' | 'nominal' | 'critical';
  note: string;
} {
  if (ph < 6.5) {
    return {
      label: 'Asam',
      tone: ph < 5.5 ? 'critical' : 'warning',
      note: 'Di bawah ambang netral pH 6,5; pantau potensi korosi dan keseimbangan mineral.',
    };
  }
  if (ph > 8.5) {
    return {
      label: 'Basa',
      tone: ph > 9.5 ? 'critical' : 'warning',
      note: 'Alkalinitas meningkat di atas pH 8,5; evaluasi kapasitas penyangga karbon.',
    };
  }
  return {
    label: 'Netral',
    tone: 'nominal',
    note: 'Berada dalam rentang pemantauan netral yang umum (6,5–8,5 pH).',
  };
}

export function classifyTurbidity(ntu: number): {
  label: 'Jernih' | 'Rendah' | 'Sedang' | 'Tinggi';
  tone: 'nominal' | 'warning' | 'critical';
  note: string;
} {
  if (ntu <= 1.0) {
    return {
      label: 'Jernih',
      tone: 'nominal',
      note: 'Hamburan optik sangat rendah; belum membuktikan keamanan mikrobiologis secara langsung.',
    };
  }
  if (ntu <= 5.0) {
    return {
      label: 'Rendah',
      tone: 'nominal',
      note: 'Konsentrasi padatan tersuspensi rendah setelah filtrasi multi-tahap.',
    };
  }
  if (ntu <= 15.0) {
    return {
      label: 'Sedang',
      tone: 'warning',
      note: 'Beban partikel terdeteksi cukup tinggi; periksa beda tekanan antar tahap.',
    };
  }
  return {
    label: 'Tinggi',
    tone: 'critical',
    note: 'Partikel tersuspensi tinggi; beban pada pre-filter dan pasir silika meningkat.',
  };
}

export function classifyTds(ppm: number): {
  label: 'Mineral Rendah' | 'Normal' | 'Meningkat' | 'Tinggi';
  tone: 'nominal' | 'warning' | 'critical';
  note: string;
} {
  if (ppm < 150) {
    return {
      label: 'Mineral Rendah',
      tone: 'nominal',
      note: 'Diestimasi dari konduktivitas listrik; tidak mengidentifikasi jenis ion terlarut tertentu.',
    };
  }
  if (ppm <= 500) {
    return {
      label: 'Normal',
      tone: 'nominal',
      note: 'Estimasi padatan terlarut berbasis EC berada pada rentang sedang; bukan uji kontaminan menyeluruh.',
    };
  }
  if (ppm <= 900) {
    return {
      label: 'Meningkat',
      tone: 'warning',
      note: 'Padatan terlarut berbasis konduktivitas meningkat; media mekanis/GAC tidak menyaring semua garam terlarut.',
    };
  }
  return {
    label: 'Tinggi',
    tone: 'critical',
    note: 'Beban ion terlarut tinggi; diperlukan proses membran/RO untuk menurunkan kadar garam.',
  };
}

export function detectAnomalies(
  snapshot: SensorSnapshot,
  recentHistory: HistoricalRecord[],
  stages: FiltrationStage[],
  prefs: NotificationPreferences,
  lastReadingAgeMs = 0
): AnomalyFinding[] {
  const anomalies: AnomalyFinding[] = [];
  const now = snapshot.timestamp;

  const offlineSensors = Object.entries(snapshot.sensorHealth)
    .filter(([, state]) => state === 'offline')
    .map(([key]) => key);

  if (offlineSensors.length > 0 || lastReadingAgeMs > 30000) {
    anomalies.push({
      id: 'anom-sensor-offline',
      severity: 'critical',
      code: 'SENSOR_LINK_STALE',
      title: 'Gangguan Telemetri Sensor Terdeteksi',
      description:
        offlineSensors.length > 0
          ? `Kanal sensor berstatus offline: ${offlineSensors.join(', ')}. Periksa koneksi kabel ESP32 dan jalur I2C/ADC.`
          : `Tidak ada paket data sensor baru dalam ${Math.round(lastReadingAgeMs / 1000)} detik terakhir.`,
      detectedAt: now,
    });
  }

  if (
    snapshot.inlet.ph < 2 ||
    snapshot.inlet.ph > 13 ||
    snapshot.outlet.ph < 2 ||
    snapshot.outlet.ph > 13 ||
    snapshot.inlet.turbidityNtu < 0 ||
    snapshot.outlet.turbidityNtu < 0 ||
    snapshot.outlet.temperatureC < -5 ||
    snapshot.outlet.temperatureC > 65
  ) {
    anomalies.push({
      id: 'anom-sensor-range',
      severity: 'critical',
      code: 'OUT_OF_RANGE_SIGNAL',
      title: 'Sinyal Sensor Tidak Wajar di Luar Batas Kalibrasi',
      description:
        'Satu atau lebih pembacaan berada di luar rentang fisik wajar pemantauan air ambien. Disarankan kalibrasi ulang probe atau pemeriksaan ADC.',
      detectedAt: now,
    });
  }

  if (snapshot.pumpCommanded && !snapshot.pumpRunning) {
    anomalies.push({
      id: 'anom-pump-mismatch-off',
      severity: 'critical',
      code: 'PUMP_STATE_MISMATCH',
      title: 'Aktuator Pompa Tidak Merespons Perintah',
      description:
        'Pompa air DC diperintahkan AKTIF, tetapi umpan balik aktuator masih berhenti. Periksa driver relay/MOSFET dan catu daya 12V.',
      detectedAt: now,
    });
  } else if (snapshot.pumpRunning && snapshot.flowRateLpm < prefs.lowFlowRateThresholdLpm) {
    anomalies.push({
      id: 'anom-low-flow',
      severity: 'warning',
      code: 'FLOW_RATE_DROP',
      title: 'Penurunan Debit Aliran Air Saat Pompa Aktif',
      description: `Debit terukur ${snapshot.flowRateLpm.toFixed(2)} L/menit (di bawah ambang ${prefs.lowFlowRateThresholdLpm.toFixed(1)} L/menit). Kemungkinan terjadi penyumbatan sedimen atau gelembung udara di saluran hisap.`,
      detectedAt: now,
    });
  }

  if (snapshot.outlet.turbidityNtu > prefs.highOutletTurbidityThresholdNtu) {
    anomalies.push({
      id: 'anom-outlet-turbidity',
      severity: 'warning',
      code: 'OUTLET_TURBIDITY_ELEVATED',
      title: 'Kekeruhan Outlet Melebihi Ambang Batas Target',
      description: `Kekeruhan outlet tercatat ${snapshot.outlet.turbidityNtu.toFixed(2)} NTU (ambang ${prefs.highOutletTurbidityThresholdNtu.toFixed(1)} NTU). Evaluasi media Tahap 2 Pasir Silika dan Tahap 3 Kartrid Sedimen.`,
      detectedAt: now,
    });
  } else if (recentHistory.length >= 6) {
    const olderSlice = recentHistory.slice(-6, -3);
    const newerSlice = recentHistory.slice(-3);
    const olderAvg =
      olderSlice.reduce((acc, r) => acc + r.outletTurbidity, 0) / olderSlice.length;
    const newerAvg =
      newerSlice.reduce((acc, r) => acc + r.outletTurbidity, 0) / newerSlice.length;
    if (newerAvg - olderAvg > 0.8) {
      anomalies.push({
        id: 'anom-turbidity-drift',
        severity: 'warning',
        code: 'OUTLET_TURBIDITY_DRIFT',
        title: 'Tren Kenaikan Kekeruhan Outlet Teramati',
        description: `Rata-rata kekeruhan outlet naik dari ${olderAvg.toFixed(2)} NTU menjadi ${newerAvg.toFixed(2)} NTU pada beberapa interval berurutan.`,
        detectedAt: now,
      });
    }
  }

  if (
    snapshot.outlet.ph < prefs.lowPhThreshold ||
    snapshot.outlet.ph > prefs.highPhThreshold
  ) {
    anomalies.push({
      id: 'anom-ph-bound',
      severity: 'warning',
      code: 'PH_THRESHOLD_EXCURSION',
      title: 'pH Outlet di Luar Batas Konfigurasi',
      description: `Nilai pH outlet adalah ${snapshot.outlet.ph.toFixed(2)} (rentang konfigurasi ${prefs.lowPhThreshold.toFixed(1)}–${prefs.highPhThreshold.toFixed(1)}).`,
      detectedAt: now,
    });
  }

  if (snapshot.outlet.tdsPpm > prefs.highTdsThresholdPpm) {
    anomalies.push({
      id: 'anom-tds-high',
      severity: 'warning',
      code: 'TDS_ELEVATED',
      title: 'Estimasi TDS Berbasis Konduktivitas Meningkat',
      description: `TDS outlet terukur ${Math.round(snapshot.outlet.tdsPpm)} ppm (ambang ${prefs.highTdsThresholdPpm} ppm). Media mekanis dan karbon aktif terutama menurunkan kekeruhan dan senyawa organik, bukan garam terlarut.`,
      detectedAt: now,
    });
  }

  const degradedStage = stages.find((s) => s.conditionPct < 55);
  if (degradedStage) {
    anomalies.push({
      id: `anom-stage-${degradedStage.id}`,
      severity: 'warning',
      code: 'FILTER_MEDIA_FATIGUE',
      title: `Kondisi Media Tahap ${degradedStage.stageNumber} (${degradedStage.shortTitle}) Menurun`,
      description: `Indeks kondisi operasional berada di ${degradedStage.conditionPct}% setelah ${degradedStage.estimatedUsageHours} jam pemakaian. Jadwalkan inspeksi media atau backwash.`,
      detectedAt: now,
    });
  }

  return anomalies;
}

export function runRuleBasedAnalysis(
  snapshot: SensorSnapshot,
  stages: FiltrationStage[],
  recentHistory: HistoricalRecord[],
  prefs: NotificationPreferences,
  origin: AnalysisOrigin = snapshot.source === 'simulation' ? 'simulated' : 'rule-based'
): AnalysisResult {
  const efficiency = calculateTurbidityEfficiency(
    snapshot.inlet.turbidityNtu,
    snapshot.outlet.turbidityNtu
  );
  const deltaTurbidity = roundTo(snapshot.inlet.turbidityNtu - snapshot.outlet.turbidityNtu, 2);
  const deltaPh = roundTo(snapshot.outlet.ph - snapshot.inlet.ph, 2);
  const deltaTds = roundTo(snapshot.outlet.tdsPpm - snapshot.inlet.tdsPpm, 0);
  const deltaTemp = roundTo(snapshot.outlet.temperatureC - snapshot.inlet.temperatureC, 1);

  const phClass = classifyPh(snapshot.outlet.ph);
  const inletTurbClass = classifyTurbidity(snapshot.inlet.turbidityNtu);
  const outletTurbClass = classifyTurbidity(snapshot.outlet.turbidityNtu);
  const tdsClass = classifyTds(snapshot.outlet.tdsPpm);

  const anomalies = detectAnomalies(snapshot, recentHistory, stages, prefs);
  const lowestStage = [...stages].sort((a, b) => a.conditionPct - b.conditionPct)[0];

  const modeContext =
    origin === 'simulated'
      ? 'Berdasarkan evaluasi aturan deterministik terhadap telemetri simulasi'
      : 'Berdasarkan evaluasi aturan deterministik terhadap telemetri sensor aktual';

  const overallAnalysis = `${modeContext}: rangkaian filtrasi empat tahap menurunkan kekeruhan dari ${snapshot.inlet.turbidityNtu.toFixed(2)} NTU (${inletTurbClass.label}) menjadi ${snapshot.outlet.turbidityNtu.toFixed(2)} NTU (${outletTurbClass.label}), menghasilkan penurunan partikulat sebesar ${efficiency.toFixed(1)}%. pH outlet tercatat ${snapshot.outlet.ph.toFixed(2)} (${phClass.label}) dan estimasi TDS berbasis EC sebesar ${Math.round(snapshot.outlet.tdsPpm)} ppm (${tdsClass.label}) pada suhu ${snapshot.outlet.temperatureC.toFixed(1)} °C.`;

  const waterQualityObservations = [
    `Perubahan kekeruhan: ${deltaTurbidity >= 0 ? '-' : '+'}${Math.abs(deltaTurbidity).toFixed(2)} NTU (${efficiency.toFixed(1)}% klarifikasi fisik melalui tahap Pre-Filter, Pasir Silika, Sedimen, dan GAC).`,
    `Pergeseran pH: ${deltaPh >= 0 ? '+' : ''}${deltaPh.toFixed(2)} unit pH (Inlet ${snapshot.inlet.ph.toFixed(2)} -> Outlet ${snapshot.outlet.ph.toFixed(2)}, kondisi saat ini ${phClass.label}).`,
    `Perubahan TDS (estimasi EC): ${deltaTds >= 0 ? '+' : ''}${deltaTds} ppm (Inlet ${Math.round(snapshot.inlet.tdsPpm)} ppm -> Outlet ${Math.round(snapshot.outlet.tdsPpm)} ppm). Catatan: sensor konduktivitas hanya mengestimasi total ion terlarut dan tidak mengidentifikasi senyawa kimia spesifik.`,
    `Stabilitas termal: ${deltaTemp >= 0 ? '+' : ''}${deltaTemp.toFixed(1)} °C antara inlet dan outlet (${snapshot.outlet.temperatureC.toFixed(1)} °C terukur melalui DS18B20).`,
  ];

  const outletTrendAssessment =
    recentHistory.length >= 4
      ? `Rata-rata kekeruhan outlet pada ${Math.min(recentHistory.length, 10)} interval terakhir adalah ${roundTo(
          recentHistory
            .slice(-10)
            .reduce((sum, item) => sum + item.outletTurbidity, 0) /
            Math.min(recentHistory.length, 10),
          2
        ).toFixed(2)} NTU.`
      : 'Buffer riwayat belum mencukupi untuk analisis pergeseran kekeruhan outlet multi-interval.';

  const flowAndDurationNote = snapshot.pumpRunning
    ? `Pompa DC aktif pada debit ${snapshot.flowRateLpm.toFixed(2)} L/menit dan tekanan jalur ${snapshot.pressureKpa.toFixed(1)} kPa; indeks kondisi tahap terendah saat ini adalah ${lowestStage.shortTitle} (${lowestStage.conditionPct}% setelah ${lowestStage.estimatedUsageHours} jam).`
    : `Pompa DC sedang berhenti (0,00 L/menit). Metrik tekanan aliran dan klarifikasi aktif mencerminkan siklus stabil terakhir.`;

  const filterPerformanceAnalysis = stages.map(
    (s) =>
      `Tahap ${s.stageNumber} (${s.shortTitle} — ${s.media.join(' + ')}): status ${s.status.toUpperCase()} dengan indeks kondisi ${s.conditionPct}%, ΔP ${s.differentialPressureKpa.toFixed(1)} kPa, durasi pakai ${s.estimatedUsageHours} jam.`
  );

  const recommendations: string[] = [];
  if (!snapshot.pumpRunning) {
    recommendations.push(
      'Aktifkan pompa sirkulasi DC pada Mode Manual atau Otomatis untuk melanjutkan filtrasi multi-tahap dan memperoleh pembacaan aliran outlet terbaru.'
    );
  }
  if (snapshot.outlet.turbidityNtu > prefs.highOutletTurbidityThresholdNtu) {
    recommendations.push(
      'Periksa Spons Kasar Tahap 1 dan lakukan pembilasan (backwash) Pasir Silika Tahap 2 untuk mengembalikan kekeruhan outlet di bawah ambang batas.'
    );
  }
  if (lowestStage.conditionPct < 70) {
    recommendations.push(
      `Rencanakan inspeksi atau perawatan pada Tahap ${lowestStage.stageNumber} (${lowestStage.shortTitle}) karena indeks kondisinya berada di angka ${lowestStage.conditionPct}%.`
    );
  }
  if (anomalies.length === 0) {
    recommendations.push(
      'Parameter fisik saat ini berada dalam batas operasional yang dikonfigurasi. Lanjutkan kalibrasi sensor berkala (larutan buffer pH 4,01/7,00 dan standar formazin kekeruhan).'
    );
  }
  recommendations.push(
    'Jika air hasil filtrasi ditujukan untuk konsumsi manusia, lakukan pengujian laboratorium mikrobiologi dan kimia terakreditasi; nilai kekeruhan dan TDS saja tidak membuktikan kelayakan minum.'
  );

  return {
    id: `analysis-${Date.now()}`,
    generatedAt: new Date().toISOString(),
    origin,
    modelLabel:
      origin === 'simulated'
        ? 'Mesin Aturan Simulasi (Deterministik)'
        : 'Mesin Diagnostik Berbasis Aturan',
    overallAnalysis,
    waterQualityObservations,
    filtrationPerformance: {
      summary: `Rangkaian filtrasi mekanis + adsorpsi empat tahap beroperasi pada efisiensi penurunan kekeruhan ${efficiency.toFixed(1)}%.`,
      turbidityEfficiencyPct: efficiency,
      outletTrendAssessment,
      flowAndDurationNote,
    },
    filterPerformanceAnalysis,
    anomalies,
    recommendations,
    scientificNotes: [
      'Kekeruhan outlet yang rendah menunjukkan penurunan partikel tersuspensi dan TIDAK membuktikan tidak adanya bakteri, virus, atau protozoa.',
      'Nilai TDS diestimasi dari konduktivitas listrik (EC) dan tidak dapat mengidentifikasi seluruh jenis kontaminan seperti logam berat, nitrat, atau mikropolutan organik.',
      'Karbon Aktif Granular (GAC) mengadsorpsi senyawa organik tertentu yang memengaruhi bau dan warna, tetapi tidak menghilangkan semua zat berbahaya terlarut.',
      'Persentase kondisi filter dan estimasi waktu pakai merupakan indikator operasional dan bukan prediksi umur berbasis machine learning tanpa data historis jangka panjang.',
    ],
  };
}

export const INITIAL_FILTRATION_STAGES: FiltrationStage[] = [
  {
    id: 'stage-1',
    stageNumber: 1,
    name: 'TAHAP 1 — PRE-FILTER',
    shortTitle: 'Pre-Filter',
    media: ['Spons Kasar', 'Kerikil (Gravel)'],
    functionDescription: 'Menahan sampah, partikel besar, dan material tersuspensi berukuran kasar.',
    status: 'optimal',
    conditionPct: 92,
    estimatedUsageHours: 48,
    maxRecommendedHours: 360,
    differentialPressureKpa: 4.2,
    turbidityContributionPct: 38,
  },
  {
    id: 'stage-2',
    stageNumber: 2,
    name: 'TAHAP 2 — FILTER UTAMA',
    shortTitle: 'Filter Utama',
    media: ['Pasir Silika'],
    functionDescription: 'Menyaring partikel tersuspensi yang menjadi penyebab utama kekeruhan air.',
    status: 'optimal',
    conditionPct: 87,
    estimatedUsageHours: 48,
    maxRecommendedHours: 480,
    differentialPressureKpa: 7.6,
    turbidityContributionPct: 36,
  },
  {
    id: 'stage-3',
    stageNumber: 3,
    name: 'TAHAP 3 — FILTER SEDIMEN',
    shortTitle: 'Filter Sedimen',
    media: ['Kartrid Sedimen Polipropilena'],
    functionDescription: 'Menangkap partikel halus berukuran mikron yang masih lolos dari tahap sebelumnya.',
    status: 'optimal',
    conditionPct: 84,
    estimatedUsageHours: 48,
    maxRecommendedHours: 300,
    differentialPressureKpa: 9.1,
    turbidityContributionPct: 18,
  },
  {
    id: 'stage-4',
    stageNumber: 4,
    name: 'TAHAP 4 — KARBON AKTIF',
    shortTitle: 'Karbon Aktif',
    media: ['Granular Activated Carbon (GAC)'],
    functionDescription:
      'Mengadsorpsi senyawa organik tertentu yang dapat memengaruhi bau dan warna air.',
    status: 'optimal',
    conditionPct: 89,
    estimatedUsageHours: 48,
    maxRecommendedHours: 400,
    differentialPressureKpa: 5.4,
    turbidityContributionPct: 8,
  },
];

export function generateInitialHistory(days = 30): HistoricalRecord[] {
  const records: HistoricalRecord[] = [];
  const now = Date.now();
  const totalPoints = days <= 1 ? 24 : 120;
  const spanMs = days * 24 * 60 * 60 * 1000;
  const stepMs = spanMs / totalPoints;

  for (let i = 0; i < totalPoints; i++) {
    const ts = new Date(now - (totalPoints - 1 - i) * stepMs);
    const wave = Math.sin(i * 0.35);
    const micro = Math.cos(i * 0.72);
    const inletTurb = roundTo(14.5 + wave * 3.8 + micro * 1.4, 2);
    const outletTurb = roundTo(Math.max(0.65, 1.35 + wave * 0.32 + micro * 0.18), 2);
    const inletPh = roundTo(7.05 + Math.sin(i * 0.2) * 0.28, 2);
    const outletPh = roundTo(inletPh + 0.14 + Math.cos(i * 0.15) * 0.05, 2);
    const inletTds = Math.round(288 + Math.sin(i * 0.25) * 24 + micro * 8);
    const outletTds = Math.round(inletTds - 12 + wave * 4);
    const temperatureC = roundTo(26.4 + Math.sin(i * 0.26) * 1.3, 1);
    const flowRateLpm = roundTo(3.45 + Math.cos(i * 0.3) * 0.22, 2);

    records.push({
      id: `hist-${i}`,
      timestamp: ts.toISOString(),
      inletTurbidity: inletTurb,
      outletTurbidity: outletTurb,
      inletPh,
      outletPh,
      inletTds,
      outletTds,
      temperatureC,
      flowRateLpm,
      efficiencyPct: calculateTurbidityEfficiency(inletTurb, outletTurb),
      pumpRunning: true,
      source: 'simulation',
    });
  }

  return records;
}

export function generateNextSimulatedReading(
  prev: SensorSnapshot,
  pumpRunning: boolean,
  controlMode: ControlMode,
  stages: FiltrationStage[],
  surgeActive = false
): SensorSnapshot {
  const avgCondition =
    stages.reduce((sum, s) => sum + s.conditionPct, 0) / Math.max(1, stages.length);
  const conditionPenalty = (100 - avgCondition) * 0.035;

  const jitter = (amplitude: number) => (Math.random() - 0.5) * 2 * amplitude;

  const targetInletTurb = surgeActive
    ? 28.5 + jitter(2.5)
    : Math.max(6.5, Math.min(26, prev.inlet.turbidityNtu + jitter(1.1)));

  const baseReductionRatio = pumpRunning ? 0.095 + conditionPenalty * 0.015 : 0.16;
  const targetOutletTurb = pumpRunning
    ? Math.max(0.55, targetInletTurb * baseReductionRatio + jitter(0.14))
    : Math.max(0.7, prev.outlet.turbidityNtu + jitter(0.04));

  const inletPh = roundTo(Math.max(5.8, Math.min(8.6, prev.inlet.ph + jitter(0.06))), 2);
  const outletPh = roundTo(
    Math.max(6.0, Math.min(8.6, inletPh + 0.12 + jitter(0.03))),
    2
  );

  const inletTds = Math.round(Math.max(180, Math.min(480, prev.inlet.tdsPpm + jitter(5))));
  const outletTds = Math.round(Math.max(160, inletTds - 11 + jitter(3)));

  const inletTemp = roundTo(
    Math.max(21, Math.min(34, prev.inlet.temperatureC + jitter(0.15))),
    1
  );
  const outletTemp = roundTo(inletTemp + 0.1, 1);

  const flowRateLpm = pumpRunning
    ? roundTo(Math.max(1.2, 3.45 - (100 - avgCondition) * 0.02 + jitter(0.12)), 2)
    : 0;
  const pressureKpa = pumpRunning
    ? roundTo(26.5 + (100 - avgCondition) * 0.28 + jitter(0.8), 1)
    : 0;

  return {
    id: `snap-${Date.now()}`,
    timestamp: new Date().toISOString(),
    inlet: {
      turbidityNtu: roundTo(targetInletTurb, 2),
      ph: inletPh,
      tdsPpm: inletTds,
      temperatureC: inletTemp,
    },
    outlet: {
      turbidityNtu: roundTo(targetOutletTurb, 2),
      ph: outletPh,
      tdsPpm: outletTds,
      temperatureC: outletTemp,
    },
    flowRateLpm,
    pressureKpa,
    pumpRunning,
    pumpCommanded: pumpRunning,
    controlMode,
    source: 'simulation' as OperationMode,
    sensorHealth: {
      turbidity: 'simulated',
      ph: 'simulated',
      tds: 'simulated',
      temperature: 'simulated',
    },
  };
}

export function generateCsvExport(records: HistoricalRecord[]): string {
  const headers = [
    'Waktu (ISO)',
    'Mode Data',
    'Kekeruhan Inlet (NTU)',
    'Kekeruhan Outlet (NTU)',
    'Efisiensi Kekeruhan (%)',
    'pH Inlet',
    'pH Outlet',
    'TDS Inlet (ppm)',
    'TDS Outlet (ppm)',
    'Suhu (C)',
    'Debit Aliran (L/menit)',
    'Status Pompa',
  ];

  const escapeCell = (val: string | number | boolean) => {
    const str = String(val);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = records.map((r) =>
    [
      r.timestamp,
      r.source.toUpperCase(),
      r.inletTurbidity.toFixed(2),
      r.outletTurbidity.toFixed(2),
      r.efficiencyPct.toFixed(1),
      r.inletPh.toFixed(2),
      r.outletPh.toFixed(2),
      r.inletTds,
      r.outletTds,
      r.temperatureC.toFixed(1),
      r.flowRateLpm.toFixed(2),
      r.pumpRunning ? 'Berjalan' : 'Berhenti',
    ]
      .map(escapeCell)
      .join(',')
  );

  return [headers.join(','), ...rows].join('\n');
}
