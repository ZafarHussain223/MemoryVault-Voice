import React, { useRef, useEffect, useCallback } from 'react';

export default function Waveform({ isActive, audioStream }) {
  const canvasRef = useRef(null);
  const animationRef = useRef(null);
  const analyserRef = useRef(null);
  const audioCtxRef = useRef(null);

  const drawIdleBars = useCallback((ctx, width, height) => {
    const barCount = 30;
    const barWidth = width / barCount - 2;
    ctx.clearRect(0, 0, width, height);

    for (let i = 0; i < barCount; i++) {
      const barHeight = 4 + Math.random() * 3;
      const x = i * (barWidth + 2);
      const y = (height - barHeight) / 2;

      const gradient = ctx.createLinearGradient(x, y, x, y + barHeight);
      gradient.addColorStop(0, 'rgba(99, 102, 241, 0.3)');
      gradient.addColorStop(1, 'rgba(129, 140, 248, 0.2)');
      ctx.fillStyle = gradient;
      ctx.fillRect(x, y, barWidth, barHeight);
    }
  }, []);

  const drawSimulatedBars = useCallback((ctx, width, height, time) => {
    const barCount = 30;
    const barWidth = width / barCount - 2;
    ctx.clearRect(0, 0, width, height);

    for (let i = 0; i < barCount; i++) {
      const offset = i * 0.3 + time * 3;
      const amplitude = 0.4 + 0.6 * Math.abs(Math.sin(offset)) * Math.abs(Math.cos(offset * 0.7));
      const barHeight = 6 + amplitude * (height * 0.7);
      const x = i * (barWidth + 2);
      const y = (height - barHeight) / 2;

      const gradient = ctx.createLinearGradient(x, y, x, y + barHeight);
      gradient.addColorStop(0, '#6366f1');
      gradient.addColorStop(1, '#818cf8');
      ctx.fillStyle = gradient;
      ctx.roundRect?.(x, y, barWidth, barHeight, 2);
      ctx.fillRect(x, y, barWidth, barHeight);
    }
  }, []);

  const drawRealBars = useCallback((ctx, width, height, analyser) => {
    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    analyser.getByteFrequencyData(dataArray);

    const barCount = 30;
    const barWidth = width / barCount - 2;
    ctx.clearRect(0, 0, width, height);

    const step = Math.floor(bufferLength / barCount);
    for (let i = 0; i < barCount; i++) {
      const value = dataArray[i * step] / 255;
      const barHeight = Math.max(4, value * height * 0.85);
      const x = i * (barWidth + 2);
      const y = (height - barHeight) / 2;

      const gradient = ctx.createLinearGradient(x, y, x, y + barHeight);
      gradient.addColorStop(0, '#6366f1');
      gradient.addColorStop(1, '#818cf8');
      ctx.fillStyle = gradient;
      ctx.fillRect(x, y, barWidth, barHeight);
    }
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const width = canvas.width;
    const height = canvas.height;

    // Setup real audio analyser if we have a stream
    if (isActive && audioStream) {
      try {
        const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        const source = audioCtx.createMediaStreamSource(audioStream);
        const analyser = audioCtx.createAnalyser();
        analyser.fftSize = 128;
        source.connect(analyser);
        audioCtxRef.current = audioCtx;
        analyserRef.current = analyser;
      } catch (err) {
        console.warn('AudioContext setup failed:', err);
      }
    }

    let startTime = performance.now();
    const animate = () => {
      const time = (performance.now() - startTime) / 1000;

      if (!isActive) {
        drawIdleBars(ctx, width, height);
      } else if (analyserRef.current) {
        drawRealBars(ctx, width, height, analyserRef.current);
      } else {
        drawSimulatedBars(ctx, width, height, time);
      }

      animationRef.current = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
      if (audioCtxRef.current) {
        try { audioCtxRef.current.close(); } catch {}
        audioCtxRef.current = null;
        analyserRef.current = null;
      }
    };
  }, [isActive, audioStream, drawIdleBars, drawSimulatedBars, drawRealBars]);

  return <canvas ref={canvasRef} className="waveform-canvas" width={280} height={60} />;
}
