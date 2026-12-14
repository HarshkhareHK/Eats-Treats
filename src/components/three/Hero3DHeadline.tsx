"use client";

import { useState, type MouseEvent } from "react";

interface Hero3DHeadlineProps {
  lines?: string[];
}

export function Hero3DHeadline({
  lines = ["CRAFTED", "OVER FIRE"],
}: Hero3DHeadlineProps) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: -y * 10,
      ry: x * 12,
    });
  };

  const handleMouseLeave = () => {
    setTilt({ rx: 0, ry: 0 });
  };

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="select-none"
      style={{ perspective: "900px" }}
    >
      <h1
        className="font-display text-5xl font-extrabold uppercase leading-[0.92] tracking-tight text-white transition-transform duration-200 ease-out sm:text-6xl lg:text-7xl"
        style={{
          transformStyle: "preserve-3d",
          transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
          textShadow:
            "0 1px 0 #d97706, 0 2px 0 #b45309, 0 3px 0 #9a3412, 0 4px 0 #7c2d12, 0 12px 28px rgba(255, 85, 0, 0.35)",
        }}
      >
        {lines.map((line, idx) => (
          <span
            key={line}
            className={`block ${
              idx === lines.length - 1 ? "text-[#FF5500]" : "text-white"
            }`}
            style={{
              transform: `translateZ(${(idx + 1) * 14}px)`,
            }}
          >
            {line}
          </span>
        ))}
      </h1>
    </div>
  );
}

