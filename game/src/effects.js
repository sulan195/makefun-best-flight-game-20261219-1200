// Juice: particles, score popups, screen shake, rain streaks, ember trail.
export class Effects {
  constructor() { this.particles = []; this.popups = []; this.shake = 0; }
  burst(x, y, color, n = 26, speed = 130) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.4;
      this.particles.push({
        x, y, vx: Math.cos(a) * speed * (0.4 + Math.random() * 0.8),
        vy: Math.sin(a) * speed * 0.7 - 30, life: 0.9, max: 0.9, color, r: 2 + Math.random() * 3,
      });
    }
  }
  trail(x, y, color) {
    this.particles.push({ x: x + (Math.random() - 0.5) * 8, y, vx: (Math.random() - 0.5) * 22, vy: 26 + Math.random() * 22, life: 0.65, max: 0.65, color, r: 2.4 });
    if (this.particles.length > 420) this.particles.splice(0, this.particles.length - 420);
  }
  popup(text, color = '#ffd166') {
    this.popups.push({ text, color, life: 1.7, y: 0 });
    if (this.popups.length > 5) this.popups.shift();
  }
  kick(amount) { this.shake = Math.max(this.shake, amount); }
  step(dt) {
    for (const p of this.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 190 * dt; p.life -= dt; }
    this.particles = this.particles.filter(p => p.life > 0);
    for (const p of this.popups) { p.life -= dt; p.y += dt * 34; }
    this.popups = this.popups.filter(p => p.life > 0);
    this.shake = Math.max(0, this.shake - dt * 2.4);
  }
  draw(ctx, w, h, rain = 0, t = 0) {
    for (const p of this.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (rain > 0.04) {
      ctx.strokeStyle = `rgba(190,225,255,${0.16 + rain * 0.3})`;
      ctx.lineWidth = 1.4; ctx.beginPath();
      const n = Math.floor(rain * 150);
      for (let i = 0; i < n; i++) {
        const x = ((i * 173 + t * 620) % (w + 120)) - 60;
        const y = ((i * 271 + t * 980) % (h + 80)) - 40;
        ctx.moveTo(x, y); ctx.lineTo(x - 9, y + 24);
      }
      ctx.stroke();
    }
    ctx.textAlign = 'center';
    this.popups.forEach((p, i) => {
      ctx.globalAlpha = Math.min(1, p.life);
      ctx.font = '800 30px Georgia, serif';
      ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(10,14,28,0.85)';
      const y = h * 0.3 - p.y - i * 6;
      ctx.strokeText(p.text, w / 2, y);
      ctx.fillStyle = p.color; ctx.fillText(p.text, w / 2, y);
    });
    ctx.globalAlpha = 1;
  }
}
