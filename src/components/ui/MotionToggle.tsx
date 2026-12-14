"use client";

import { requestGyroPermission, startGyroInput } from "@/lib/input";
import { useStore } from "@/lib/store";

/** iPhone/iPad only: tilt needs a tap + permission before the character can follow it. */
export function MotionToggle() {
  const gyro = useStore((s) => s.gyro);
  const set = useStore((s) => s.set);
  const no3d = useStore((s) => s.no3d);
  if (gyro !== "needs-permission" || no3d) return null;

  const enable = async () => {
    try {
      if (await requestGyroPermission()) {
        startGyroInput(() => set({ gyro: "on" }));
        return;
      }
    } catch {}
    set({ gyro: "unavailable" });
  };

  return (
    <button
      type="button"
      onClick={enable}
      className="absolute bottom-2 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-full border border-line bg-surface/95 px-4 py-2 text-xs text-muted md:hidden"
    >
      Tilt your phone to look around
    </button>
  );
}
