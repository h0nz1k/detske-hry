// Canvas drawing helpers — room, structures, home, coins, bonuses, tutorial

// ───── Room background ─────
export function drawBackground(ctx, w, h, hudH) {
  // Wall (upper 38%)
  const floorY = hudH + (h - hudH) * 0.38;
  const wallGrad = ctx.createLinearGradient(0, hudH, 0, floorY);
  wallGrad.addColorStop(0, '#FFE8E0');
  wallGrad.addColorStop(1, '#FFDDD4');
  ctx.fillStyle = wallGrad;
  ctx.fillRect(0, hudH, w, floorY - hudH);

  // Floor (lower 62%)
  const floorGrad = ctx.createLinearGradient(0, floorY, 0, h);
  floorGrad.addColorStop(0, '#E8C99A');
  floorGrad.addColorStop(1, '#D4B07A');
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, floorY, w, h - floorY);

  // Baseboard
  ctx.fillStyle = '#C8A870';
  ctx.fillRect(0, floorY - 10, w, 10);

  // Floor planks
  ctx.strokeStyle = 'rgba(150,100,50,0.2)';
  ctx.lineWidth = 1;
  const plankH = 36;
  for (let y = floorY + plankH/2; y < h; y += plankH) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
  }
  // Vertical plank seams (staggered)
  const plankW = 120;
  let row = 0;
  for (let y = floorY; y < h; y += plankH, row++) {
    const offset = row % 2 === 0 ? 0 : plankW / 2;
    for (let x = offset; x < w; x += plankW) {
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + plankH); ctx.stroke();
    }
  }

  // Rug (round, centre of floor area)
  const rugCX = w * 0.42, rugCY = floorY + (h - floorY) * 0.52;
  const rugRX = Math.min(w * 0.3, 180), rugRY = rugRX * 0.55;
  ctx.beginPath(); ctx.ellipse(rugCX, rugCY, rugRX, rugRY, 0, 0, Math.PI*2);
  ctx.fillStyle = '#F0C8D8'; ctx.fill();
  ctx.beginPath(); ctx.ellipse(rugCX, rugCY, rugRX*0.72, rugRY*0.72, 0, 0, Math.PI*2);
  ctx.fillStyle = '#E8A8C4'; ctx.fill();
  ctx.beginPath(); ctx.ellipse(rugCX, rugCY, rugRX*0.44, rugRY*0.44, 0, 0, Math.PI*2);
  ctx.fillStyle = '#F4D0E0'; ctx.fill();

  // Simple window on wall
  const winX = w * 0.15, winY = hudH + (floorY - hudH) * 0.1;
  const winW = Math.min(90, w*0.14), winH = winW * 1.3;
  ctx.fillStyle = '#D0EEFF';
  _roundRect(ctx, winX, winY, winW, winH, 6); ctx.fill();
  ctx.strokeStyle = '#C8B890'; ctx.lineWidth = 4;
  _roundRect(ctx, winX, winY, winW, winH, 6); ctx.stroke();
  // Cross
  ctx.beginPath();
  ctx.moveTo(winX + winW/2, winY); ctx.lineTo(winX + winW/2, winY + winH);
  ctx.moveTo(winX, winY + winH/2); ctx.lineTo(winX + winW, winY + winH/2);
  ctx.strokeStyle = '#C8B890'; ctx.lineWidth = 3; ctx.stroke();
}

// ───── Structures ─────
export function drawStructure(ctx, s, t) {
  switch (s.type) {
    case 'tube':   _drawTube(ctx, s, t);   break;
    case 'house':  _drawHouse(ctx, s, t);  break;
    case 'wheel':  _drawWheel(ctx, s, t);  break;
    case 'bridge': _drawBridge(ctx, s);    break;
  }
}

function _drawTube(ctx, s, t) {
  const dx = s.px2 - s.px1, dy = s.py2 - s.py1;
  const angle = Math.atan2(dy, dx);
  const len = s.length;
  const cr = 14; // tube half-height

  ctx.save();
  ctx.translate(s.px1, s.py1);
  ctx.rotate(angle);

  // Tube body — orange/brown corrugated look
  ctx.fillStyle = '#D4884A';
  _roundRect(ctx, 0, -cr, len, cr*2, cr); ctx.fill();
  ctx.strokeStyle = '#B86630'; ctx.lineWidth = 2;
  _roundRect(ctx, 0, -cr, len, cr*2, cr); ctx.stroke();

  // Corrugation rings
  ctx.strokeStyle = 'rgba(100,40,0,0.25)'; ctx.lineWidth = 3;
  for (let x = 24; x < len - 10; x += 20) {
    ctx.beginPath(); ctx.moveTo(x, -cr); ctx.lineTo(x, cr); ctx.stroke();
  }

  // End openings
  for (const ex of [0, len]) {
    ctx.beginPath(); ctx.arc(ex, 0, cr, 0, Math.PI*2);
    ctx.fillStyle = '#8B3A1A'; ctx.fill();
    ctx.beginPath(); ctx.arc(ex, 0, cr*0.7, 0, Math.PI*2);
    ctx.fillStyle = '#3D1A08'; ctx.fill();
  }

  ctx.restore();
}

function _drawHouse(ctx, s, t) {
  const px = s.px, py = s.py;
  const hw = 46, hh = 38;
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  ctx.beginPath(); ctx.ellipse(px, py+hh+4, hw*0.9, 8, 0, 0, Math.PI*2); ctx.fill();
  // walls
  ctx.fillStyle = '#E8D0B0';
  _roundRect(ctx, px-hw, py-hh*0.1, hw*2, hh+6, 6); ctx.fill();
  ctx.strokeStyle = '#C0A878'; ctx.lineWidth = 2;
  _roundRect(ctx, px-hw, py-hh*0.1, hw*2, hh+6, 6); ctx.stroke();
  // roof
  ctx.fillStyle = '#CC6644';
  ctx.beginPath(); ctx.moveTo(px-hw-6, py-hh*0.1); ctx.lineTo(px, py-hh-14); ctx.lineTo(px+hw+6, py-hh*0.1); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#AA4422'; ctx.lineWidth = 2; ctx.stroke();
  // door
  ctx.fillStyle = '#8B5A2B';
  _roundRect(ctx, px-13, py+hh*0.5, 26, hh*0.56+2, 10); ctx.fill();
  // door knob
  ctx.beginPath(); ctx.arc(px+8, py+hh*0.72, 3, 0, Math.PI*2);
  ctx.fillStyle = '#FFD700'; ctx.fill();
  // window
  ctx.fillStyle = '#C8E8FF';
  _roundRect(ctx, px-32, py-hh*0.2, 20, 18, 3); ctx.fill();
  ctx.strokeStyle = '#90A8C0'; ctx.lineWidth = 1.5;
  _roundRect(ctx, px-32, py-hh*0.2, 20, 18, 3); ctx.stroke();
}

function _drawWheel(ctx, s, t) {
  const px = s.px, py = s.py, R = s.r;
  const spin = t * 2.5;

  // Stand
  ctx.fillStyle = '#A0784A';
  ctx.fillRect(px - 6, py + R*0.5, 12, R*0.6);
  ctx.fillRect(px - R*0.65, py + R*0.9, R*1.3, 10);

  // Outer rim
  ctx.beginPath(); ctx.arc(px, py, R, 0, Math.PI*2);
  ctx.strokeStyle = '#8B5A2B'; ctx.lineWidth = 7; ctx.stroke();
  // Inner rim
  ctx.beginPath(); ctx.arc(px, py, R*0.75, 0, Math.PI*2);
  ctx.strokeStyle = '#C08040'; ctx.lineWidth = 4; ctx.stroke();

  // Spokes (rotating)
  ctx.save(); ctx.translate(px, py); ctx.rotate(spin);
  ctx.strokeStyle = '#A07040'; ctx.lineWidth = 3;
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a)*R, Math.sin(a)*R); ctx.stroke();
  }
  ctx.restore();

  // Hub
  ctx.beginPath(); ctx.arc(px, py, R*0.1, 0, Math.PI*2);
  ctx.fillStyle = '#5A3010'; ctx.fill();
}

function _drawBridge(ctx, s) {
  const { px, py, pw } = s;
  const bh = 10;
  // Posts
  for (const ex of [px, px + pw]) {
    ctx.fillStyle = '#B08040';
    ctx.fillRect(ex - 5, py - 20, 10, 32);
  }
  // Rope
  ctx.strokeStyle = '#805020'; ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(px, py - 20);
  ctx.quadraticCurveTo(px + pw*0.5, py + 8, px + pw, py - 20);
  ctx.stroke();
  // Planks
  ctx.fillStyle = '#D4A860'; ctx.strokeStyle = '#B07838'; ctx.lineWidth = 1;
  for (let x = px + 8; x < px + pw - 8; x += 16) {
    ctx.fillRect(x, py - bh/2, 12, bh); ctx.strokeRect(x, py - bh/2, 12, bh);
  }
}

// ───── Home (terrarium / aquarium) ─────
export function drawHome(ctx, home, homeType, lidOpen) {
  const { x, y, w, h } = home;
  const isAqua = homeType === 'aquarium';

  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  ctx.beginPath(); ctx.ellipse(x + w/2, y + h + 6, w*0.5, 8, 0, 0, Math.PI*2); ctx.fill();

  // Glass body
  const glassGrad = ctx.createLinearGradient(x, y, x+w, y+h);
  if (isAqua) {
    glassGrad.addColorStop(0, 'rgba(180,220,255,0.75)');
    glassGrad.addColorStop(1, 'rgba(140,200,255,0.65)');
  } else {
    glassGrad.addColorStop(0, 'rgba(200,240,200,0.75)');
    glassGrad.addColorStop(1, 'rgba(160,210,160,0.65)');
  }
  _roundRect(ctx, x, y, w, h, 8); ctx.fillStyle = glassGrad; ctx.fill();
  ctx.strokeStyle = isAqua ? '#70A8D8' : '#70A870'; ctx.lineWidth = 3;
  _roundRect(ctx, x, y, w, h, 8); ctx.stroke();

  // Bedding inside
  const bedCol = isAqua ? '#90C4E8' : '#90B860';
  ctx.fillStyle = bedCol;
  _roundRect(ctx, x+4, y+h-14, w-8, 14, 4); ctx.fill();

  // Drop-zone highlight (pulsing ring)
  const pulse = 0.5 + 0.5 * Math.sin(Date.now() * 0.004);
  ctx.strokeStyle = isAqua ? `rgba(60,160,255,${0.4+pulse*0.3})` : `rgba(60,180,60,${0.4+pulse*0.3})`;
  ctx.lineWidth = 2 + pulse * 1.5;
  _roundRect(ctx, x-3, y-3, w+6, h+6, 10); ctx.stroke();

  // Lid
  if (lidOpen !== undefined) {
    const lidH = 8;
    if (lidOpen) {
      // Lid open — angled
      ctx.save(); ctx.translate(x, y);
      ctx.rotate(-0.35);
      ctx.fillStyle = '#B0D8B0';
      _roundRect(ctx, 0, -lidH, w, lidH, 3); ctx.fill();
      ctx.strokeStyle = '#70A870'; ctx.lineWidth = 2;
      _roundRect(ctx, 0, -lidH, w, lidH, 3); ctx.stroke();
      ctx.restore();
    } else {
      ctx.fillStyle = isAqua ? '#90B8E0' : '#90B060';
      _roundRect(ctx, x, y-lidH, w, lidH, 3); ctx.fill();
      ctx.strokeStyle = isAqua ? '#70A8D8' : '#70A870'; ctx.lineWidth = 2;
      _roundRect(ctx, x, y-lidH, w, lidH, 3); ctx.stroke();
    }
  }

  // Label
  ctx.fillStyle = isAqua ? '#3080B0' : '#387038';
  ctx.font = `bold ${Math.max(11,w*0.14)}px system-ui`;
  ctx.textAlign = 'center';
  ctx.fillText(isAqua ? '🏠 Domov' : '🏠 Domov', x + w/2, y + 16);
}

// ───── Coins ─────
export function drawCoin(ctx, coin) {
  const { x, y, lifetime } = coin;
  const alpha = Math.min(1, lifetime * 0.5);
  const scale = 1 + 0.08 * Math.sin(Date.now() * 0.006 + x);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y); ctx.scale(scale, scale);
  // Coin circle
  ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI*2);
  const cg = ctx.createRadialGradient(-3,-3,2,0,0,14);
  cg.addColorStop(0,'#FFE840'); cg.addColorStop(1,'#F0A010');
  ctx.fillStyle = cg; ctx.fill();
  ctx.strokeStyle = '#C07800'; ctx.lineWidth = 2; ctx.stroke();
  // Seed icon
  ctx.font = '14px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('🌻', 0, 1);
  ctx.restore();
}

// ───── Bonuses ─────
const BONUS_ICONS = { bait:'🌻', slowmo:'🐌', magnet:'🧲', freeze:'❄️' };
export function drawBonus(ctx, bonus) {
  const { x, y, type, lifetime } = bonus;
  const alpha = Math.min(1, lifetime * 0.4);
  const bob = Math.sin(Date.now() * 0.005 + x) * 4;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y + bob);
  // Glow
  ctx.beginPath(); ctx.arc(0, 0, 20, 0, Math.PI*2);
  ctx.fillStyle = 'rgba(255,220,100,0.3)'; ctx.fill();
  ctx.font = '24px serif'; ctx.textAlign='center'; ctx.textBaseline='middle';
  ctx.fillText(BONUS_ICONS[type] || '✨', 0, 0);
  ctx.restore();
}

// ───── Tutorial arrow ─────
export function drawTutorialArrow(ctx, hx, hy, tx, ty) {
  const dx = tx - hx, dy = ty - hy;
  const len = Math.sqrt(dx*dx+dy*dy);
  const ux = dx/len, uy = dy/len;
  // Animated progress
  const prog = (Date.now() % 1200) / 1200;
  const mx = hx + ux * len * prog, my = hy + uy * len * prog;

  ctx.save();
  ctx.strokeStyle = 'rgba(255,100,160,0.8)';
  ctx.lineWidth = 4;
  ctx.setLineDash([12, 8]);
  ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(tx, ty); ctx.stroke();
  ctx.setLineDash([]);

  // Moving dot
  ctx.beginPath(); ctx.arc(mx, my, 7, 0, Math.PI*2);
  ctx.fillStyle = 'rgba(255,80,140,0.9)'; ctx.fill();

  // Arrowhead at target
  ctx.save(); ctx.translate(tx, ty); ctx.rotate(Math.atan2(dy, dx));
  ctx.fillStyle = 'rgba(255,80,140,0.9)';
  ctx.beginPath(); ctx.moveTo(16,0); ctx.lineTo(0,-9); ctx.lineTo(0,9); ctx.closePath(); ctx.fill();
  ctx.restore();

  ctx.restore();
}

// ───── Power-up glow overlay ─────
export function drawPowerUpGlow(ctx, type, w, h) {
  const cols = { slowmo:'rgba(100,180,255,0.07)', freeze:'rgba(200,240,255,0.1)', bait:'rgba(255,220,80,0.08)', magnet:'rgba(255,100,220,0.07)' };
  if (cols[type]) {
    ctx.fillStyle = cols[type];
    ctx.fillRect(0, 0, w, h);
  }
}

// ───── Utility ─────
function _roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x+r, y);
  ctx.arcTo(x+w, y, x+w, y+h, r);
  ctx.arcTo(x+w, y+h, x, y+h, r);
  ctx.arcTo(x, y+h, x, y, r);
  ctx.arcTo(x, y, x+w, y, r);
  ctx.closePath();
}
