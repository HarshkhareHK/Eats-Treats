"use client";

import { useEffect, useState } from "react";

export function useWebGLSupport() {
  const [canRender3D, setCanRender3D] = useState(true);

  useEffect(() => {
    try {
      const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;
      if (reducedMotion) {
        setCanRender3D(false);
        return;
      }

      const canvas = document.createElement("canvas");
      const gl =
        canvas.getContext("webgl2") ||
        canvas.getContext("webgl") ||
        canvas.getContext("experimental-webgl");

      const lowCores =
        typeof navigator.hardwareConcurrency === "number" &&
        navigator.hardwareConcurrency <= 2;

      setCanRender3D(Boolean(gl) && !lowCores);
    } catch {
      setCanRender3D(false);
    }
  }, []);

  return canRender3D;
}

