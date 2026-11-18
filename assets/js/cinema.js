/* ==========================================================
   Hero cinema — a dark corridor of fins drifting towards a warm
   doorway of light. Drawn on <canvas>, no video file needed.
   window.HeroCinema(canvas) -> { setOpen(0..1), setPointer(-.5..+.5), start(), stop(), frame() }
   ========================================================== */
(function () {
  'use strict';

  window.HeroCinema = function (canvas) {
    const ctx = canvas.getContext('2d');
    let w = 0, h = 0, dpr = 1, raf = 0, last = 0, running = false;
    let t = 0;                  // seconds of drift
    let open = 0.18, openTo = 0.18; // how far the door of light is open
    let px = 0, pxTo = 0;       // pointer parallax

    const N = 30;          // fins per side
    const SP = 0.62;       // spacing in depth
    const HALF = 0.95;     // corridor half width
    const FIN = 1.7;       // fin depth (how far it sticks out of the wall)
    const SPEED = 0.16;    // forward drift
    const ZFAR = N * SP + 0.6;

    // fixed pseudo-random height per fin so the skyline is irregular but stable
    const heights = Array.from({ length: N }, (_, i) => 1.1 + 1.9 * (0.5 + 0.5 * Math.sin(i * 1.37) * Math.cos(i * 0.53)));

    function size() {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function draw() {
      const cx = w / 2 + px * w * 0.06;
      const hy = h * 0.74;                          // horizon (eye level)
      const f = Math.max(w * 0.42, h * 0.6);        // focal length
      const P = (x, y, z) => [cx + (x * f) / z, hy + (y * f) / z];

      // background haze
      const bg = ctx.createRadialGradient(cx, hy, 0, cx, hy, Math.max(w, h) * 0.9);
      bg.addColorStop(0, '#4a4642');
      bg.addColorStop(0.3, '#2b2927');
      bg.addColorStop(0.7, '#141312');
      bg.addColorStop(1, '#080808');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);

      // floor
      const fl = ctx.createLinearGradient(0, hy, 0, h);
      fl.addColorStop(0, '#0e0d0c'); fl.addColorStop(1, '#050505');
      ctx.fillStyle = fl; ctx.fillRect(0, hy, w, h - hy);

      // door of light at the far end
      const dz = ZFAR + 0.4;
      const dHalf = 0.06 + open * 0.42;
      const [dl, dt] = P(-dHalf, 0.5 - 1.75, dz);
      const [dr, db] = P(dHalf, 0.5, dz);
      const glowR = (dr - dl) * 6 + h * 0.25 * (0.6 + open);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient((dl + dr) / 2, (dt + db) / 2, 0, (dl + dr) / 2, (dt + db) / 2, glowR);
      g.addColorStop(0, `rgba(255,190,120,${0.55 + open * 0.35})`);
      g.addColorStop(0.25, `rgba(201,150,90,${0.18 + open * 0.2})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      ctx.restore();
      const dg = ctx.createLinearGradient(0, dt, 0, db);
      dg.addColorStop(0, '#fff3dc'); dg.addColorStop(1, '#ffc98a');
      ctx.fillStyle = dg; ctx.fillRect(dl, dt, dr - dl, db - dt);

      // light spill on the floor
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const sp = ctx.createLinearGradient(0, db, 0, h);
      sp.addColorStop(0, `rgba(255,190,120,${0.35 + open * 0.3})`);
      sp.addColorStop(1, 'rgba(255,190,120,0)');
      ctx.fillStyle = sp;
      ctx.beginPath();
      ctx.moveTo(dl, db); ctx.lineTo(dr, db);
      ctx.lineTo(cx + (dr - cx) * 9, h); ctx.lineTo(cx + (dl - cx) * 9, h);
      ctx.closePath(); ctx.fill();
      ctx.restore();

      // fins, far to near
      const fins = [];
      const shift = (t * SPEED) % SP;
      for (let i = 0; i < N; i++) {
        const z = ZFAR - (i * SP + shift);
        if (z < 0.35) continue;
        const k = (i + Math.floor((t * SPEED) / SP)) % N;
        fins.push({ z, H: heights[k] });
      }
      fins.sort((a, b) => b.z - a.z);
      for (const { z, H } of fins) {
        const near = 1 - z / ZFAR;                    // 0 far .. 1 near
        const fog = Math.min(1, z / ZFAR * 1.4);       // far fins melt into haze
        for (const side of [-1, 1]) {
          const xi = side * HALF, xo = side * (HALF + FIN);
          const [ix, iyTop] = P(xi, 0.5 - H, z);
          const [, iyBot] = P(xi, 0.5, z);
          const [ox, oyTop] = P(xo, 0.5 - H * 0.82, z);
          const [, oyBot] = P(xo, 0.5, z);
          // body
          const shade = Math.round(7 + fog * 26);
          const body = ctx.createLinearGradient(ix, 0, ox, 0);
          body.addColorStop(0, `rgb(${shade + 10},${shade + 9},${shade + 7})`);
          body.addColorStop(1, `rgb(${shade},${shade},${shade})`);
          ctx.fillStyle = body;
          ctx.beginPath();
          ctx.moveTo(ix, iyBot); ctx.lineTo(ix, iyTop + (iyBot - iyTop) * 0.04);
          ctx.quadraticCurveTo(ix, iyTop, ix + (ox - ix) * 0.12, iyTop);
          ctx.lineTo(ox, oyTop); ctx.lineTo(ox, oyBot);
          ctx.closePath(); ctx.fill();
          // warm rim on the edge facing the light
          const rim = (0.25 + open * 0.75) * (0.35 + near * 0.65) * (1 - fog * 0.5);
          ctx.strokeStyle = `rgba(255,186,120,${rim})`;
          ctx.lineWidth = Math.max(1, 2.2 * near);
          ctx.beginPath(); ctx.moveTo(ix, iyBot); ctx.lineTo(ix, iyTop + (iyBot - iyTop) * 0.04); ctx.stroke();
        }
      }

      // vignette
      const v = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.75);
      v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.65)');
      ctx.fillStyle = v; ctx.fillRect(0, 0, w, h);
    }

    function loop(now) {
      const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
      t += dt;
      open += (openTo - open) * Math.min(1, dt * 3);
      px += (pxTo - px) * Math.min(1, dt * 2.5);
      draw();
      if (running) raf = requestAnimationFrame(loop);
    }

    size();
    window.addEventListener('resize', () => { size(); if (!running) draw(); });

    return {
      setOpen(v) { openTo = Math.max(0, Math.min(1, v)); },
      setPointer(v) { pxTo = v; },
      start() { if (running) return; running = true; last = 0; raf = requestAnimationFrame(loop); },
      stop() { running = false; cancelAnimationFrame(raf); },
      frame() { open = openTo; draw(); }
    };
  };
})();
