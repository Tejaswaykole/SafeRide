import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { SensorComponentSpec } from '../data/experienceStages';

export type SimScenario = 'normal' | 'warning' | 'critical';
export type ConnectivityState = 'CONNECTED' | 'SYNCING';

export interface SimHistoryPoint {
  id: number;
  alcoholAdc: number;
  motionScore: number;
  tempC: number;
}

export interface SafeRideSimulationState {
  scenario: SimScenario;
  autoCycle: boolean;
  setScenario: (s: SimScenario, disableAuto?: boolean) => void;
  setAutoCycle: (v: boolean) => void;
  alcoholAdc: number;
  accelG: number;
  gyroDps: number;
  jerkPct: number;
  tempC: number;
  humidityPct: number;
  speedKmh: number;
  gpsProgress: number;
  latitude: number;
  longitude: number;
  connectivity: ConnectivityState;
  alertTitle: string;
  alertDetail: string;
  history: SimHistoryPoint[];
  activeSensorId: SensorComponentSpec['id'];
  setActiveSensorId: (id: SensorComponentSpec['id']) => void;
  activeNavId: string;
  setActiveNavId: (id: string) => void;
  scrollToExperienceFraction: (fraction: number) => void;
}

const SimulationContext = createContext<SafeRideSimulationState | null>(null);

const BASE_LAT = 18.5204;
const BASE_LON = 73.8567;

export function SimulationProvider({ children }: { children: ReactNode }) {
  const [scenario, setScenarioState] = useState<SimScenario>('normal');
  const [autoCycle, setAutoCycle] = useState<boolean>(true);
  const [activeSensorId, setActiveSensorId] = useState<SensorComponentSpec['id']>('mq3');
  const [activeNavId, setActiveNavId] = useState<string>('home');

  const [telemetry, setTelemetry] = useState(() => ({
    alcoholAdc: 318,
    accelG: 0.14,
    gyroDps: 4.5,
    jerkPct: 6,
    tempC: 28.2,
    humidityPct: 49,
    speedKmh: 44,
    gpsProgress: 0.18,
    connectivity: 'CONNECTED' as ConnectivityState,
    history: [
      { id: 1, alcoholAdc: 310, motionScore: 16, tempC: 28.1 },
      { id: 2, alcoholAdc: 314, motionScore: 18, tempC: 28.1 },
      { id: 3, alcoholAdc: 319, motionScore: 17, tempC: 28.2 },
      { id: 4, alcoholAdc: 316, motionScore: 20, tempC: 28.2 },
      { id: 5, alcoholAdc: 322, motionScore: 19, tempC: 28.2 },
      { id: 6, alcoholAdc: 318, motionScore: 17, tempC: 28.2 },
      { id: 7, alcoholAdc: 320, motionScore: 18, tempC: 28.3 },
      { id: 8, alcoholAdc: 318, motionScore: 16, tempC: 28.2 },
    ],
  }));

  const tickRef = useRef(0);

  const setScenario = useCallback((s: SimScenario, disableAuto = true) => {
    setScenarioState(s);
    if (disableAuto) {
      setAutoCycle(false);
    }
  }, []);

  // Predictable scenario cycling (paused automatically when tab is hidden)
  useEffect(() => {
    if (!autoCycle) return;
    const order: SimScenario[] = ['normal', 'warning', 'critical'];
    const id = window.setInterval(() => {
      if (document.hidden) return;
      setScenarioState((prev) => order[(order.indexOf(prev) + 1) % order.length]);
    }, 6500);
    return () => window.clearInterval(id);
  }, [autoCycle]);

  // Coherent real-time telemetry engine (650ms tick, pauses when tab is inactive)
  useEffect(() => {
    const id = window.setInterval(() => {
      if (document.hidden) return;
      tickRef.current += 1;
      const step = tickRef.current;

      setTelemetry((prev) => {
        const targetAlc = scenario === 'normal' ? 320 : scenario === 'warning' ? 785 : 1120;
        const targetAccel = scenario === 'normal' ? 0.16 : scenario === 'warning' ? 1.75 : 2.35;
        const targetGyro = scenario === 'normal' ? 5.2 : scenario === 'warning' ? 142 : 188;
        const targetSpeed = scenario === 'critical' ? 0 : scenario === 'warning' ? 56 : 46;

        const wave = Math.sin(step * 0.65);
        const nextAlc = Math.round(prev.alcoholAdc + (targetAlc - prev.alcoholAdc) * 0.28 + wave * 8);
        const nextAccel = Number(
          Math.max(0.05, prev.accelG + (targetAccel - prev.accelG) * 0.3 + wave * 0.04).toFixed(2),
        );
        const nextGyro = Number(
          Math.max(1.0, prev.gyroDps + (targetGyro - prev.gyroDps) * 0.3 + wave * 3.5).toFixed(1),
        );
        const nextJerk =
          scenario === 'normal'
            ? Math.max(2, Math.min(14, Math.round(6 + wave * 3)))
            : scenario === 'warning'
              ? Math.round(54 + wave * 8)
              : Math.round(86 + wave * 6);

        const nextTemp = Number((28.2 + Math.sin(step * 0.18) * 0.4).toFixed(1));
        const nextHum = Math.round(50 + Math.cos(step * 0.15) * 2);
        const nextSpeed = Math.max(
          0,
          Math.round(prev.speedKmh + (targetSpeed - prev.speedKmh) * 0.25 + (scenario === 'critical' ? 0 : wave * 2)),
        );

        const nextGpsProgress =
          scenario === 'critical' ? prev.gpsProgress : (prev.gpsProgress + 0.025) % 1;

        const motionScore =
          scenario === 'normal'
            ? Math.round(18 + wave * 4)
            : scenario === 'warning'
              ? Math.round(58 + wave * 6)
              : Math.round(90 + wave * 5);

        const nextConnectivity: ConnectivityState = step % 9 === 0 ? 'SYNCING' : 'CONNECTED';

        const nextHistory = [
          ...prev.history.slice(-11),
          {
            id: Date.now() + step,
            alcoholAdc: nextAlc,
            motionScore: Math.max(5, Math.min(100, motionScore)),
            tempC: nextTemp,
          },
        ];

        return {
          alcoholAdc: nextAlc,
          accelG: nextAccel,
          gyroDps: nextGyro,
          jerkPct: nextJerk,
          tempC: nextTemp,
          humidityPct: nextHum,
          speedKmh: nextSpeed,
          gpsProgress: nextGpsProgress,
          connectivity: nextConnectivity,
          history: nextHistory,
        };
      });
    }, 650);
    return () => window.clearInterval(id);
  }, [scenario]);

  // Smoothly scroll to a normalized fraction (0..1) inside #experience-3d
  const scrollToExperienceFraction = useCallback((fraction: number) => {
    const el = document.querySelector('#experience-3d');
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const top = rect.top + window.scrollY - 64;
    const span = Math.max(0, rect.height - window.innerHeight + 64);
    window.scrollTo({
      top: Math.round(top + span * Math.max(0, Math.min(1, fraction))),
      behavior: 'smooth',
    });
  }, []);

  const value = useMemo<SafeRideSimulationState>(() => {
    const latitude = Number((BASE_LAT + telemetry.gpsProgress * 0.014).toFixed(5));
    const longitude = Number((BASE_LON + telemetry.gpsProgress * 0.018).toFixed(5));

    const alertTitle =
      scenario === 'normal'
        ? 'Simulated Baseline: All Systems Normal'
        : scenario === 'warning'
          ? 'Simulated Warning: Elevated Alcohol / Motion Jerk'
          : 'Simulated Critical: Safety Threshold Exceeded';

    const alertDetail =
      scenario === 'normal'
        ? 'MQ-3, MPU6050, DHT11, and NEO-6M are operating within nominal demonstration parameters.'
        : scenario === 'warning'
          ? 'Computerized chip flagged elevated sensor values and transmitted a warning alert.'
          : 'Critical demonstration threshold crossed; dashboard and vehicle status synchronized.';

    return {
      scenario,
      autoCycle,
      setScenario,
      setAutoCycle,
      alcoholAdc: telemetry.alcoholAdc,
      accelG: telemetry.accelG,
      gyroDps: telemetry.gyroDps,
      jerkPct: telemetry.jerkPct,
      tempC: telemetry.tempC,
      humidityPct: telemetry.humidityPct,
      speedKmh: telemetry.speedKmh,
      gpsProgress: telemetry.gpsProgress,
      latitude,
      longitude,
      connectivity: telemetry.connectivity,
      alertTitle,
      alertDetail,
      history: telemetry.history,
      activeSensorId,
      setActiveSensorId,
      activeNavId,
      setActiveNavId,
      scrollToExperienceFraction,
    };
  }, [
    scenario,
    autoCycle,
    setScenario,
    telemetry,
    activeSensorId,
    activeNavId,
    scrollToExperienceFraction,
  ]);

  return <SimulationContext.Provider value={value}>{children}</SimulationContext.Provider>;
}

export function useSafeRideSimulation(): SafeRideSimulationState {
  const ctx = useContext(SimulationContext);
  if (!ctx) {
    throw new Error('useSafeRideSimulation must be used inside SimulationProvider');
  }
  return ctx;
}
