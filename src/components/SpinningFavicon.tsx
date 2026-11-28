"use client";

import { useEffect } from "react";

export default function SpinningFavicon() {
  useEffect(() => {
    const size = 32;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let link = document.querySelector<HTMLLinkElement>("link[rel~='icon']");
    if (!link) {
      link = document.createElement("link");
      link.rel = "icon";
      document.head.appendChild(link);
    }

    let angle = 0;
    const drawFrame = () => {
      if (document.hidden) return;
      ctx.clearRect(0, 0, size, size);
      ctx.save();
      ctx.translate(size / 2, size / 2);
      ctx.rotate(angle);

      // Outer rubber tyre body
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.fillStyle = "#0f172a";
      ctx.fill();

      // OTR tread lugs around circumference (10 lugs)
      const lugs = 10;
      ctx.fillStyle = "#f59e0b";
      for (let i = 0; i < lugs; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI * 2) / lugs);
        ctx.fillRect(-1.6, -15.5, 3.2, 3.2);
        ctx.restore();
      }

      // Sidewall ring
      ctx.beginPath();
      ctx.arc(0, 0, 11.5, 0, Math.PI * 2);
      ctx.strokeStyle = "#334155";
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Rim (amber mining rim)
      ctx.beginPath();
      ctx.arc(0, 0, 6.8, 0, Math.PI * 2);
      ctx.fillStyle = "#f59e0b";
      ctx.fill();

      // 4 spokes / lug nuts so rotation is clearly visible
      ctx.fillStyle = "#0f172a";
      for (let i = 0; i < 4; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI) / 2);
        ctx.beginPath();
        ctx.arc(0, -4.2, 1.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Center hub
      ctx.beginPath();
      ctx.arc(0, 0, 2.3, 0, Math.PI * 2);
      ctx.fillStyle = "#0f172a";
      ctx.fill();

      ctx.restore();

      if (link) {
        link.type = "image/png";
        link.href = canvas.toDataURL("image/png");
      }

      angle = (angle + Math.PI / 8) % (Math.PI * 2);
    };

    drawFrame();
    const timer = window.setInterval(drawFrame, 100);
    return () => window.clearInterval(timer);
  }, []);

  return null;
}
