import { MediaAspect, VisualSceneId, detectAspectRatio, detectVisualScene, extractShortTitle } from './mediaIntent';

export interface RenderedPhoto {
  id: string;
  title: string;
  scene: VisualSceneId;
  sceneLabel: string;
  aspect: MediaAspect;
  width: number;
  height: number;
  dataUrl: string;
}

const SCENE_LABELS: Record<VisualSceneId, string> = {
  glacial: 'Glacial Es & Aurora',
  sunset: 'Senja Sinematik',
  ocean: 'Laut & Cakrawala',
  city: 'Kota Malam',
  forest: 'Hutan & Pegunungan',
  space: 'Galaksi & Nebula',
  cyber: 'Neon Synthwave',
  anime: 'Langit Anime',
};

function getCanvasSize(aspect: MediaAspect): { width: number; height: number } {
  if (aspect === '9:16') return { width: 720, height: 1280 };
  if (aspect === '1:1') return { width: 960, height: 960 };
  return { width: 1280, height: 720 };
}

function seededRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function drawMountains(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  baseY: number,
  amp: number,
  color: string,
  rand: () => number,
  peaks = 7
) {
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, baseY);
  const step = w / peaks;
  for (let i = 0; i <= peaks; i++) {
    const x = i * step;
    const ridgeY = baseY - (0.3 + rand() * 0.7) * amp;
    ctx.lineTo(x, ridgeY);
    if (i < peaks) {
      ctx.lineTo(x + step * 0.5, baseY - rand() * amp * 0.45);
    }
  }
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

export function renderPhotoFromPrompt(
  prompt: string,
  options?: { scene?: VisualSceneId; aspect?: MediaAspect; seed?: number; showCaption?: boolean }
): RenderedPhoto {
  const scene = options?.scene ?? detectVisualScene(prompt);
  const aspect = options?.aspect ?? detectAspectRatio(prompt);
  const { width: w, height: h } = getCanvasSize(aspect);
  const seed = options?.seed ?? Math.floor(Date.now() % 100000);
  const rand = seededRand(seed);
  const title = extractShortTitle(prompt, SCENE_LABELS[scene]);

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D tidak tersedia pada perangkat ini.');
  }

  // 1. Atmospheric Sky Gradient per scene
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  switch (scene) {
    case 'glacial':
      sky.addColorStop(0, '#071426');
      sky.addColorStop(0.42, '#0d3152');
      sky.addColorStop(0.75, '#2b7ba3');
      sky.addColorStop(1, '#c8f1ff');
      break;
    case 'sunset':
      sky.addColorStop(0, '#1e1038');
      sky.addColorStop(0.36, '#6d235d');
      sky.addColorStop(0.68, '#e36451');
      sky.addColorStop(1, '#ffd085');
      break;
    case 'ocean':
      sky.addColorStop(0, '#092244');
      sky.addColorStop(0.45, '#1767a3');
      sky.addColorStop(0.72, '#4bc0d9');
      sky.addColorStop(1, '#082742');
      break;
    case 'city':
      sky.addColorStop(0, '#090b1d');
      sky.addColorStop(0.5, '#1a1f4a');
      sky.addColorStop(0.82, '#3b2458');
      sky.addColorStop(1, '#120f24');
      break;
    case 'forest':
      sky.addColorStop(0, '#0d1f26');
      sky.addColorStop(0.42, '#1f4e4d');
      sky.addColorStop(0.75, '#599180');
      sky.addColorStop(1, '#b6d6c3');
      break;
    case 'space':
      sky.addColorStop(0, '#05040d');
      sky.addColorStop(0.45, '#121036');
      sky.addColorStop(0.8, '#2b1957');
      sky.addColorStop(1, '#070617');
      break;
    case 'cyber':
      sky.addColorStop(0, '#090418');
      sky.addColorStop(0.45, '#260b47');
      sky.addColorStop(0.76, '#a01872');
      sky.addColorStop(1, '#120724');
      break;
    case 'anime':
      sky.addColorStop(0, '#1f53a6');
      sky.addColorStop(0.45, '#589be6');
      sky.addColorStop(0.78, '#c5e2ff');
      sky.addColorStop(1, '#fff3e8');
      break;
  }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // 2. Stars / atmospheric dust / bokeh
  if (scene === 'space' || scene === 'glacial' || scene === 'city' || scene === 'cyber') {
    const count = scene === 'space' ? 220 : 90;
    for (let i = 0; i < count; i++) {
      const sx = rand() * w;
      const sy = rand() * h * 0.72;
      const sr = 0.7 + rand() * (scene === 'space' ? 2.4 : 1.6);
      ctx.fillStyle = `rgba(255,255,255,${0.25 + rand() * 0.72})`;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 3. Celestial body (sun / moon / planet)
  if (scene === 'sunset' || scene === 'cyber' || scene === 'ocean' || scene === 'anime') {
    const cx = w * (0.42 + rand() * 0.16);
    const cy = h * (scene === 'cyber' ? 0.56 : 0.46);
    const r = Math.min(w, h) * (scene === 'cyber' ? 0.19 : 0.14);

    const glow = ctx.createRadialGradient(cx, cy, r * 0.3, cx, cy, r * 2.8);
    glow.addColorStop(
      0,
      scene === 'cyber' ? 'rgba(255, 84, 178, 0.75)' : 'rgba(255, 224, 148, 0.85)'
    );
    glow.addColorStop(1, 'rgba(255, 160, 120, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 2.8, 0, Math.PI * 2);
    ctx.fill();

    const sunGrad = ctx.createLinearGradient(cx, cy - r, cx, cy + r);
    if (scene === 'cyber') {
      sunGrad.addColorStop(0, '#ffe66d');
      sunGrad.addColorStop(1, '#ff2e93');
    } else {
      sunGrad.addColorStop(0, '#fff7d6');
      sunGrad.addColorStop(1, '#ff9c5e');
    }
    ctx.fillStyle = sunGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  } else if (scene === 'glacial' || scene === 'space') {
    // Aurora ribbons or nebula glow
    const aurora = ctx.createRadialGradient(w * 0.52, h * 0.28, 30, w * 0.52, h * 0.3, w * 0.6);
    aurora.addColorStop(0, scene === 'glacial' ? 'rgba(94, 242, 206, 0.42)' : 'rgba(182, 92, 255, 0.45)');
    aurora.addColorStop(0.5, scene === 'glacial' ? 'rgba(72, 184, 255, 0.2)' : 'rgba(56, 189, 248, 0.2)');
    aurora.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = aurora;
    ctx.fillRect(0, 0, w, h);

    if (scene === 'space') {
      const px = w * 0.62;
      const py = h * 0.44;
      const pr = Math.min(w, h) * 0.16;
      const pGrad = ctx.createRadialGradient(px - pr * 0.35, py - pr * 0.3, pr * 0.1, px, py, pr);
      pGrad.addColorStop(0, '#fde68a');
      pGrad.addColorStop(0.45, '#a855f7');
      pGrad.addColorStop(1, '#1e1b4b');
      ctx.fillStyle = pGrad;
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(-0.22);
      ctx.strokeStyle = 'rgba(226, 232, 255, 0.55)';
      ctx.lineWidth = pr * 0.1;
      ctx.beginPath();
      ctx.ellipse(0, 0, pr * 1.65, pr * 0.32, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  // 4. Foreground Composition per scene
  if (scene === 'city') {
    const horizon = h * 0.78;
    const buildingCount = Math.floor(w / 46);
    for (let i = 0; i < buildingCount; i++) {
      const bw = 28 + rand() * 44;
      const bx = (i / buildingCount) * w - 6;
      const bh = h * (0.14 + rand() * 0.42);
      ctx.fillStyle = i % 2 === 0 ? '#0f132e' : '#181c3f';
      ctx.fillRect(bx, horizon - bh, bw, h - (horizon - bh));

      // Lit windows
      for (let wy = horizon - bh + 12; wy < horizon - 12; wy += 16) {
        for (let wx = bx + 6; wx < bx + bw - 8; wx += 11) {
          if (rand() > 0.52) {
            ctx.fillStyle = rand() > 0.35 ? 'rgba(255, 226, 138, 0.85)' : 'rgba(94, 234, 212, 0.75)';
            ctx.fillRect(wx, wy, 5, 7);
          }
        }
      }
    }
    const groundGrad = ctx.createLinearGradient(0, horizon, 0, h);
    groundGrad.addColorStop(0, '#141736');
    groundGrad.addColorStop(1, '#070812');
    ctx.fillStyle = groundGrad;
    ctx.fillRect(0, horizon, w, h - horizon);
  } else if (scene === 'cyber') {
    // Perspective synthwave grid
    const horizon = h * 0.64;
    ctx.fillStyle = '#120624';
    ctx.fillRect(0, horizon, w, h - horizon);
    ctx.strokeStyle = 'rgba(255, 74, 198, 0.55)';
    ctx.lineWidth = 1.6;
    for (let i = 1; i <= 14; i++) {
      const t = i / 14;
      const y = horizon + t * t * (h - horizon);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    for (let i = -8; i <= 8; i++) {
      ctx.beginPath();
      ctx.moveTo(w / 2 + i * 28, horizon);
      ctx.lineTo(w / 2 + i * (w * 0.24), h);
      ctx.stroke();
    }
    drawMountains(ctx, w, h, horizon, h * 0.14, '#1b0732', rand, 9);
  } else if (scene === 'ocean') {
    const horizon = h * 0.58;
    const sea = ctx.createLinearGradient(0, horizon, 0, h);
    sea.addColorStop(0, '#1875a8');
    sea.addColorStop(0.5, '#0b416b');
    sea.addColorStop(1, '#051a2e');
    ctx.fillStyle = sea;
    ctx.fillRect(0, horizon, w, h - horizon);
    // Shimmering sunlight reflection strips
    for (let i = 0; i < 28; i++) {
      const y = horizon + 8 + (i / 28) * (h - horizon - 16);
      const sw = 40 + i * 8 + rand() * 50;
      ctx.fillStyle = `rgba(255, 240, 196, ${0.42 - (i / 28) * 0.3})`;
      ctx.fillRect(w * 0.5 - sw / 2 + (rand() - 0.5) * 40, y, sw, 2.5);
    }
  } else if (scene === 'anime') {
    // Fluffy sunlit clouds
    for (let c = 0; c < 6; c++) {
      const cx = (c / 5) * w;
      const cy = h * (0.48 + (c % 2) * 0.08);
      for (let b = 0; b < 5; b++) {
        ctx.fillStyle = b === 0 ? 'rgba(255,255,255,0.92)' : 'rgba(232,244,255,0.82)';
        ctx.beginPath();
        ctx.arc(cx + (b - 2) * 42, cy + (rand() - 0.5) * 26, 48 + rand() * 34, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    drawMountains(ctx, w, h, h * 0.78, h * 0.2, '#2d5a8c', rand, 6);
    drawMountains(ctx, w, h, h * 0.88, h * 0.12, '#1d3c63', rand, 5);
  } else {
    // Layered mountains for glacial, sunset, forest
    const palette =
      scene === 'glacial'
        ? ['#235d85', '#154266', '#0c2b47']
        : scene === 'sunset'
        ? ['#6e2b54', '#3f193c', '#1f0d24']
        : ['#2c6055', '#1a423b', '#0d2623'];

    drawMountains(ctx, w, h, h * 0.64, h * 0.2, palette[0], rand, 8);
    drawMountains(ctx, w, h, h * 0.76, h * 0.17, palette[1], rand, 7);
    drawMountains(ctx, w, h, h * 0.87, h * 0.13, palette[2], rand, 6);

    if (scene === 'glacial') {
      // Falling snow particles
      for (let i = 0; i < 65; i++) {
        ctx.fillStyle = `rgba(224,247,255,${0.35 + rand() * 0.55})`;
        ctx.beginPath();
        ctx.arc(rand() * w, rand() * h, 1.2 + rand() * 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // 5. Optional subtle caption watermark at bottom
  if (options?.showCaption !== false) {
    const scrim = ctx.createLinearGradient(0, h * 0.72, 0, h);
    scrim.addColorStop(0, 'rgba(0,0,0,0)');
    scrim.addColorStop(1, 'rgba(0,0,0,0.68)');
    ctx.fillStyle = scrim;
    ctx.fillRect(0, h * 0.72, w, h * 0.28);

    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.font = `600 ${Math.round(Math.min(w, h) * 0.048)}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.fillText(title, w * 0.055, h * 0.9);

    ctx.fillStyle = 'rgba(226,232,240,0.75)';
    ctx.font = `500 ${Math.round(Math.min(w, h) * 0.025)}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.fillText(`${SCENE_LABELS[scene]} · ${aspect}`, w * 0.055, h * 0.945);
  }

  return {
    id: `img-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title,
    scene,
    sceneLabel: SCENE_LABELS[scene],
    aspect,
    width: w,
    height: h,
    dataUrl: canvas.toDataURL('image/png'),
  };
}
