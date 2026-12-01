import * as THREE from 'three';

/**
 * Generates a soft radial glow texture so Three.js Points render as warm
 * luminous dust motes instead of sharp squares.
 */
export function createSoftGlowTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const half = size / 2;
    const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
    grad.addColorStop(0, 'rgba(255, 246, 232, 1)');
    grad.addColorStop(0.28, 'rgba(244, 215, 185, 0.72)');
    grad.addColorStop(0.6, 'rgba(200, 40, 63, 0.24)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

/**
 * Generates an illustrated vintage parchment half texture with subtle ink
 * topography, surveyor grid, compass markings, and an aged border.
 */
export function createParchmentHalfTexture(side: 'left' | 'right'): THREE.CanvasTexture {
  const width = 512;
  const height = 640;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    // Warm aged parchment base
    const bgGrad = ctx.createLinearGradient(0, 0, width, height);
    bgGrad.addColorStop(0, '#efe2c7');
    bgGrad.addColorStop(0.5, '#e7d5b2');
    bgGrad.addColorStop(1, '#d8be92');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // Subtle edge vignette
    const vig = ctx.createRadialGradient(
      width * 0.5,
      height * 0.5,
      width * 0.25,
      width * 0.5,
      height * 0.5,
      width * 0.85
    );
    vig.addColorStop(0, 'rgba(92, 62, 34, 0)');
    vig.addColorStop(1, 'rgba(66, 42, 22, 0.34)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, width, height);

    // Surveyor grid lines
    ctx.strokeStyle = 'rgba(72, 48, 30, 0.14)';
    ctx.lineWidth = 1;
    for (let x = 48; x < width; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 28);
      ctx.lineTo(x, height - 28);
      ctx.stroke();
    }
    for (let y = 48; y < height; y += 64) {
      ctx.beginPath();
      ctx.moveTo(28, y);
      ctx.lineTo(width - 28, y);
      ctx.stroke();
    }

    // Double cartographic frame (open along the torn center seam)
    ctx.strokeStyle = 'rgba(78, 45, 32, 0.42)';
    ctx.lineWidth = 2;
    ctx.strokeRect(20, 20, width - 40, height - 40);

    // Topographic contour arcs
    ctx.strokeStyle = 'rgba(84, 52, 34, 0.28)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      const offset = i * 32;
      if (side === 'left') {
        ctx.moveTo(60, 180 + offset);
        ctx.bezierCurveTo(190, 120 + offset, 310, 260 + offset, width - 26, 210 + offset * 0.8);
      } else {
        ctx.moveTo(26, 210 + offset * 0.8);
        ctx.bezierCurveTo(190, 175 + offset, 320, 310 + offset, width - 60, 240 + offset * 0.6);
      }
      ctx.stroke();
    }

    if (side === 'left') {
      // Compass rose on left half (Navigator)
      const cx = 148;
      const cy = 160;
      ctx.strokeStyle = 'rgba(130, 30, 44, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx, cy, 46, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, 34, 0, Math.PI * 2);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(cx, cy - 56);
      ctx.lineTo(cx, cy + 56);
      ctx.moveTo(cx - 56, cy);
      ctx.lineTo(cx + 56, cy);
      ctx.stroke();

      // Unnamed landmark pins
      const markers = [
        [240, 290],
        [340, 250],
        [320, 430],
      ];
      for (const [mx, my] of markers) {
        ctx.fillStyle = 'rgba(42, 31, 29, 0.72)';
        ctx.beginPath();
        ctx.arc(mx, my, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(200, 40, 63, 0.75)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(mx, my, 13, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Label stamp
      ctx.fillStyle = 'rgba(42, 31, 29, 0.62)';
      ctx.font = '600 18px Georgia, serif';
      ctx.fillText('HALF I · NAVIGATOR', 48, height - 52);
    } else {
      // Hidden dashed paths & cipher arcs on right half (Codebreaker)
      ctx.save();
      ctx.setLineDash([8, 8]);
      ctx.strokeStyle = 'rgba(168, 32, 52, 0.65)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(28, 310);
      ctx.quadraticCurveTo(180, 260, 340, 420);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(140, 140);
      ctx.quadraticCurveTo(210, 310, 120, 500);
      ctx.stroke();
      ctx.restore();

      // Cipher ring
      const cx = 345;
      const cy = 175;
      ctx.strokeStyle = 'rgba(42, 31, 29, 0.48)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(cx, cy, 48, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = 'rgba(168, 32, 52, 0.72)';
      ctx.font = '600 18px Georgia, serif';
      ctx.fillText('HALF II · CODEBREAKER', width - 275, height - 52);
    }

    // Subtle torn/burnished seam shadow
    const seamX = side === 'left' ? width - 22 : 0;
    const seamGrad = ctx.createLinearGradient(seamX, 0, seamX + 22, 0);
    if (side === 'left') {
      seamGrad.addColorStop(0, 'rgba(60, 35, 20, 0)');
      seamGrad.addColorStop(1, 'rgba(42, 24, 14, 0.42)');
    } else {
      seamGrad.addColorStop(0, 'rgba(42, 24, 14, 0.42)');
      seamGrad.addColorStop(1, 'rgba(60, 35, 20, 0)');
    }
    ctx.fillStyle = seamGrad;
    ctx.fillRect(seamX, 0, 22, height);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}
