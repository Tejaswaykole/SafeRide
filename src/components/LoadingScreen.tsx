import { useProgress } from '@react-three/drei';
import { ShieldCheck } from 'lucide-react';

export function hasWebGLSupport(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl')),
    );
  } catch {
    return false;
  }
}

export function SceneLoadingOverlay() {
  const { progress, active } = useProgress();
  if (!active && progress >= 100) return null;

  return (
    <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#cfe0e3]/95 backdrop-blur-sm transition-opacity duration-500">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#b9d3d7] bg-[#062f3d] text-[#4ad0d2] shadow-sr-card">
        <ShieldCheck className="h-6 w-6" />
      </div>
      <div className="mt-4 text-sm font-bold tracking-tight text-[#062f3d]">
        Loading SafeRide 3D Vehicle Experience
      </div>
      <div className="mt-2 h-1.5 w-52 overflow-hidden rounded-full bg-[#b9d3d7]">
        <div
          className="h-full rounded-full bg-[#087d80] transition-all duration-200"
          style={{ width: `${Math.max(8, Math.round(progress))}%` }}
        />
      </div>
      <div className="mt-1.5 font-mono text-[11px] font-semibold text-[#55737c]">
        {Math.round(progress)}%
      </div>
    </div>
  );
}
