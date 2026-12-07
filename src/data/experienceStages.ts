export interface SensorComponentSpec {
  id: 'mq3' | 'mpu6050' | 'dht11' | 'neo6m' | 'esp32';
  name: string;
  shortLabel: string;
  pillLabel: string;
  position3D: [number, number, number];
  intendedPosition: string;
  functionDesc: string;
  saferideRole: string;
  nextStage: string;
  scrollRange: [number, number];
}

export const SAFERIDE_SENSORS: SensorComponentSpec[] = [
  {
    id: 'mq3',
    name: 'MQ-3 Alcohol Sensor',
    shortLabel: 'MQ-3 • Steering Hub',
    pillLabel: 'MQ-3',
    position3D: [-0.346, 0.83, -0.40],
    intendedPosition: 'Conceptual factory-molded upper steering-wheel hub intake',
    functionDesc: 'Samples ambient driver breath vapor non-intrusively without handheld tubes.',
    saferideRole: 'Detects alcohol thresholds (Warn P1/P2 & Critical > 1000 ADC) in real time.',
    nextStage: 'Feeds analog ADC readings to the computerized chip.',
    scrollRange: [0.52, 0.63],
  },
  {
    id: 'mpu6050',
    name: 'MPU6050 6-Axis Motion Sensor',
    shortLabel: 'MPU6050 • Center Tunnel',
    pillLabel: 'MPU6050',
    position3D: [0.0, 0.64, -0.18],
    intendedPosition: 'Conceptual center-tunnel mount near vehicle center of gravity',
    functionDesc: 'Measures 3-axis linear acceleration and 3-axis angular velocity.',
    saferideRole: 'Computes sudden jolt/jerk percentage and rash-driving severity.',
    nextStage: 'Streams motion vectors into the computerized chip safety engine.',
    scrollRange: [0.63, 0.68],
  },
  {
    id: 'dht11',
    name: 'DHT11 Temperature & Humidity',
    shortLabel: 'DHT11 • Cabin Console',
    pillLabel: 'DHT11',
    position3D: [0.24, 0.86, -0.46],
    intendedPosition: 'Conceptual cabin climate-vent sensor bay',
    functionDesc: 'Monitors interior cabin ambient temperature and relative humidity.',
    saferideRole: 'Provides environmental context alongside gas and motion telemetry.',
    nextStage: 'Logs cabin conditions periodically to the computerized chip.',
    scrollRange: [0.68, 0.73],
  },
  {
    id: 'neo6m',
    name: 'NEO-6M GPS Module',
    shortLabel: 'NEO-6M • Roofline Antenna',
    pillLabel: 'NEO-6M',
    position3D: [0.0, 1.14, -0.28],
    intendedPosition: 'Conceptual upper windshield / roofline sky-view antenna zone',
    functionDesc: 'Receives NMEA satellite coordinates, ground speed, and trip distance.',
    saferideRole: 'Enables live route tracking and last-known location fallback.',
    nextStage: 'Sends satellite NMEA coordinates to the computerized chip.',
    scrollRange: [0.73, 0.78],
  },
  {
    id: 'esp32',
    name: 'Computerized Chip',
    shortLabel: 'Computerized Chip • Core',
    pillLabel: 'CHIP',
    position3D: [0.0, 0.74, -0.50],
    intendedPosition: 'Conceptual protected central dashboard avionics bay',
    functionDesc: 'On-board dual-core computerized chip running deterministic safety logic and telemetry.',
    saferideRole: 'Evaluates risk locally in real time and transmits JSON payloads to the backend.',
    nextStage: 'Publishes live telemetry over HTTPS/WebSocket to the SafeRide Dashboard.',
    scrollRange: [0.78, 0.83],
  },
];

export interface AssemblyPhaseLabel {
  id: string;
  title: string;
  subtitle: string;
  range: [number, number];
}

export const ASSEMBLY_PHASES: AssemblyPhaseLabel[] = [
  {
    id: '01',
    title: 'Chassis & Structural Platform',
    subtitle: 'Underbody frame, floorpan, and carbon-reinforced spine lock into alignment.',
    range: [0.0, 0.09],
  },
  {
    id: '02',
    title: 'Suspension, Brakes & Alloy Wheels',
    subtitle: 'All four wheel assemblies, ventilated brake rotors, and calipers seat onto hubs.',
    range: [0.09, 0.18],
  },
  {
    id: '03',
    title: 'Cabin Interior & Steering Column',
    subtitle: 'Seats, carpets, console trim, and steering assembly settle into the monocoque.',
    range: [0.18, 0.26],
  },
  {
    id: '04',
    title: 'Sculpted Exterior Bodywork',
    subtitle: 'Aerodynamic body shell, side panels, and carbon trim align over the platform.',
    range: [0.26, 0.34],
  },
  {
    id: '05',
    title: 'Glass, Grilles & Lighting Optics',
    subtitle: 'Acoustic windshield, mirrors, wipers, headlights, and rear LED bar complete the build.',
    range: [0.34, 0.42],
  },
  {
    id: '06',
    title: 'Cockpit & Infotainment Activation',
    subtitle: 'Experimental concept: factory center display wakes with SafeRide cabin status.',
    range: [0.42, 0.52],
  },
];

export interface TimelineStep {
  key: 'detect' | 'process' | 'connect' | 'monitor';
  num: string;
  title: string;
  summary: string;
  detail: string;
  threshold: number;
}

export const TIMELINE_STEPS: TimelineStep[] = [
  {
    key: 'detect',
    num: '01',
    title: 'DETECT',
    summary: 'Vehicle sensors collect relevant readings.',
    detail: 'MQ-3, MPU6050, DHT11, and NEO-6M capture alcohol, motion, climate, and GPS signals.',
    threshold: 0.83,
  },
  {
    key: 'process',
    num: '02',
    title: 'PROCESS',
    summary: 'Computerized chip processes sensor information.',
    detail: 'On-board logic evaluates safety thresholds and jerk severity deterministically.',
    threshold: 0.86,
  },
  {
    key: 'connect',
    num: '03',
    title: 'CONNECT',
    summary: 'Data is transmitted to the backend.',
    detail: 'Telemetry payloads stream to the FastAPI backend and WebSocket broadcast hub.',
    threshold: 0.89,
  },
  {
    key: 'monitor',
    num: '04',
    title: 'MONITOR',
    summary: 'Users view vehicle information and alerts.',
    detail: 'Owners and drivers track live status, GPS location, and safety events on the dashboard.',
    threshold: 0.915,
  },
];
