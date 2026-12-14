"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

interface PerspectiveFlipHeadlineProps {
  text: string;
  className?: string;
}

export function PerspectiveFlipHeadline({
  text,
  className = "",
}: PerspectiveFlipHeadlineProps) {
  const containerRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const chars = el.querySelectorAll(".flip-char");
    const ctx = gsap.context(() => {
      gsap.fromTo(
        chars,
        {
          rotateX: -90,
          opacity: 0,
          y: 20,
          transformOrigin: "50% 50% -18px",
        },
        {
          rotateX: 0,
          opacity: 1,
          y: 0,
          duration: 0.7,
          stagger: 0.025,
          ease: "back.out(1.6)",
          scrollTrigger: {
            trigger: el,
            start: "top 88%",
            once: true,
          },
        }
      );
    }, containerRef);

    return () => ctx.revert();
  }, [text]);

  return (
    <h2
      ref={containerRef}
      className={`font-display font-bold tracking-tight ${className}`}
      style={{ perspective: "800px" }}
      aria-label={text}
    >
      {text.split(" ").map((word, wIdx) => (
        <span key={`${word}-${wIdx}`} className="inline-block whitespace-nowrap mr-[0.28em]">
          {word.split("").map((char, cIdx) => (
            <span
              key={`${char}-${cIdx}`}
              className="flip-char inline-block"
              style={{ transformStyle: "preserve-3d" }}
            >
              {char}
            </span>
          ))}
        </span>
      ))}
    </h2>
  );
}

interface RibbonMarquee3DProps {
  text?: string;
}

export function RibbonMarquee3D({
  text = "FRESH DAILY • TANDOOR-FIRED • DELIVERED HOT • DELHI'S FINEST •",
}: RibbonMarquee3DProps) {
  return (
    <div
      className="relative my-10 overflow-hidden py-5"
      style={{ perspective: "900px" }}
    >
      <div
        className="flex w-max items-center border-y border-[#FF5500]/40 bg-gradient-to-r from-[#FF5500]/15 via-[#FF5500]/25 to-[#FF5500]/15 py-3 shadow-[0_0_40px_rgba(255,85,0,0.18)]"
        style={{
          transform: "rotateX(14deg) rotateZ(-1.2deg)",
          transformStyle: "preserve-3d",
        }}
      >
        <div className="flex animate-marquee whitespace-nowrap">
          {Array.from({ length: 6 }).map((_, i) => (
            <span
              key={i}
              className="mx-4 font-display text-sm font-extrabold uppercase tracking-[0.24em] text-amber-300 sm:text-base"
            >
              {text}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

