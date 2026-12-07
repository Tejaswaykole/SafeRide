# SafeRide — Cinematic 3D Scroll Experience Simulator

An independent, scroll-controlled 3D interactive landing experience for **SafeRide** (an IoT vehicle safety monitoring platform). This workspace is completely isolated from the main SafeRide application and runs purely on local demonstration data.

## Overview

A single unified scroll-controlled 3D stage drives the entire vehicle story:
1. **Hero Arrival** — Cinematic front three-quarter 3D vehicle studio reveal with headline and CTAs.
2. **Exploded 3D Vehicle Assembly** — Real GLB vehicle (`ferrari.glb`) disassembled into chassis, four wheels/brakes, cabin interior/steering wheel, sculpted bodywork, glass, and lighting optics that assemble smoothly as you scroll.
3. **Cockpit & Experimental Infotainment** — Camera glides inside the cabin to wake a factory-bezel SafeRide infotainment screen (gated by `FEATURE_FLAGS.ENABLE_INFOTAINMENT_DEMO` and toggleable).
4. **Steering-Wheel MQ-3 & Conceptual Sensor Integration** — Camera pans to the 3D steering wheel to reveal the conceptual factory-molded MQ-3 alcohol intake, followed by a cutaway overview highlighting **MQ-3**, **MPU6050**, **DHT11**, **NEO-6M**, and **ESP32** with animated data connections.
5. **Living Connected Timeline (`DETECT -> PROCESS -> CONNECT -> MONITOR`)** — Connects the vehicle's sensors and ESP32 directly to the backend and dashboard story.
6. **Connected Monitoring Dashboard Preview** — Interactive `Safe / Warning / Critical` simulated telemetry console floating alongside the finished vehicle.
7. **Final CTA & Footer** — Closing call to action (`Stay connected. Stay aware.`).

## Installation & Run Instructions

```bash
cd SafeRide-Landing-Experience-Simulator
npm install
npm run dev
```

Build and lint verification:

```bash
npm run lint
npm run build
```

## Folder Structure

```text
SafeRide-Landing-Experience-Simulator/
├── index.html
├── package.json
├── tailwind.config.js
├── postcss.config.js
├── public/
│   ├── models/ferrari.glb
│   ├── draco/gltf/*
│   └── images/hero-car.jpg
└── src/
    ├── App.tsx
    ├── index.css
    ├── config/features.ts
    ├── data/experienceStages.ts
    └── components/
        ├── AmbientBackground.tsx
        ├── Navbar.tsx
        ├── LoadingScreen.tsx
        ├── SafeRideVehicle3D.tsx
        ├── ConnectedTimelineOverlay.tsx
        ├── ConnectedDashboardPanel.tsx
        ├── CinematicExperience.tsx
        └── Footer.tsx
```

## Libraries Used

- **React 19** + **TypeScript** + **Vite**
- **Tailwind CSS v3** (`#cfe0e3` / `#062f3d` / `#e2eff0` / `#087d80` SafeRide palette)
- **Framer Motion** (`useScroll`, `useTransform`, `MotionConfig reducedMotion="user"`)
- **Three.js**, **@react-three/fiber**, **@react-three/drei** (`useGLTF` with local Draco decoder, `Environment` `<Lightformer>` studio reflections, `ContactShadows`)
- **Lucide React**

## Animation Implementation Details

- **Unified Scroll Controller**: `CinematicExperience.tsx` binds `useScroll` to the pinned stage; `SafeRideVehicle3D.tsx` reads `scrollProgress.get()` directly inside `useFrame()` for 60fps 3D assembly and camera interpolation without React re-render overhead.
- **Lazy Loading & Fallbacks**: `SafeRideVehicle3D` is lazy-loaded via `React.lazy` with `SceneLoadingOverlay` (`useProgress()`), includes a WebGL availability fallback, and adapts shadow/DPR settings on mobile.
- **Reduced Motion**: Honors OS `prefers-reduced-motion` via `<MotionConfig reducedMotion="user">`.

## Asset Information & Licensing

- `public/models/ferrari.glb`: Sourced from the official Three.js examples repository (`examples/models/gltf/ferrari.glb`, originally by `vicent091036` on Sketchfab, Creative Commons Attribution license). Customized in-memory at runtime with SafeRide metallic teal clearcoat material (`#2c7482`).
- `public/draco/*`: Local Draco geometry decoder from Three.js (`MIT` license).

## Known Limitations

- All sensor placements inside the vehicle are **conceptual integration illustrations** (not production-installed hardware).
- All dashboard telemetry, alerts, and GPS coordinates are **simulated local demonstration data** with no connection to the original SafeRide backend or database.
