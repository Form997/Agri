'use strict';
/* =========================================================
   MẠNG NƠ-RON NHIỀU LỚP (MLP) TỰ VIẾT – không thư viện
   - Lớp ẩn: ReLU hoặc tanh · Lớp ra: softmax
   - Hàm mất mát: cross-entropy · Tối ưu: Adam + L2
   - Trọng số W[l] lưu dạng hàng = nơ-ron ra, cột = đầu vào
   ========================================================= */

function gaussian(rng) {
  let u = 0;
  while (u === 0) u = rng();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rng());
}

function softmax(z) {
  let m = -Infinity;
  for (const v of z) if (v > m) m = v;
  const out = new Float64Array(z.length);
  let s = 0;
  for (let i = 0; i < z.length; i++) { out[i] = Math.exp(z[i] - m); s += out[i]; }
  for (let i = 0; i < z.length; i++) out[i] /= s;
  return out;
}

function argmax(a) {
  let bi = 0;
  for (let i = 1; i < a.length; i++) if (a[i] > a[bi]) bi = i;
  return bi;
}

class MLP {
  constructor(sizes, opts = {}) {
    this.sizes = sizes.slice();
    this.act = opts.act || 'relu';
    const rng = mulberry32(opts.seed ?? 42);
    this.W = []; this.b = [];
    for (let l = 0; l < sizes.length - 1; l++) {
      const nin = sizes[l], nout = sizes[l + 1];
      const std = this.act === 'tanh' ? Math.sqrt(1 / nin) : Math.sqrt(2 / nin); // Xavier / He
      const W = new Float64Array(nout * nin);
      for (let i = 0; i < W.length; i++) W[i] = gaussian(rng) * std;
      this.W.push(W);
      this.b.push(new Float64Array(nout));
    }
    this.resetOptimizer();
  }

  get L() { return this.W.length; }

  paramCount() { return this.W.reduce((s, w) => s + w.length, 0) + this.b.reduce((s, b) => s + b.length, 0); }

  resetOptimizer() {
    this.t = 0;
    this.mW = this.W.map(w => new Float64Array(w.length));
    this.vW = this.W.map(w => new Float64Array(w.length));
    this.mb = this.b.map(b => new Float64Array(b.length));
    this.vb = this.b.map(b => new Float64Array(b.length));
  }

  _act(z) { return this.act === 'tanh' ? Math.tanh(z) : (z > 0 ? z : 0); }
  _dact(z, a) { return this.act === 'tanh' ? 1 - a * a : (z > 0 ? 1 : 0); }

  forward(x) {
    const as = [x], zs = [];
    let a = x;
    for (let l = 0; l < this.L; l++) {
      const nin = this.sizes[l], nout = this.sizes[l + 1], W = this.W[l], b = this.b[l];
      const z = new Float64Array(nout);
      for (let j = 0; j < nout; j++) {
        let s = b[j];
        const off = j * nin;
        for (let i = 0; i < nin; i++) s += W[off + i] * a[i];
        z[j] = s;
      }
      zs.push(z);
      if (l < this.L - 1) {
        const h = new Float64Array(nout);
        for (let j = 0; j < nout; j++) h[j] = this._act(z[j]);
        a = h;
      } else {
        a = softmax(z);
      }
      as.push(a);
    }
    return { zs, as };
  }

  predict(x) { return this.forward(x).as[this.L]; }

  /* Lan truyền ngược delta qua lớp l về đầu vào của lớp đó */
  _backLayer(l, delta, zs, as) {
    const nin = this.sizes[l], nout = this.sizes[l + 1], W = this.W[l];
    const prev = new Float64Array(nin);
    for (let j = 0; j < nout; j++) {
      const d = delta[j];
      if (d === 0) continue;
      const off = j * nin;
      for (let i = 0; i < nin; i++) prev[i] += W[off + i] * d;
    }
    if (l > 0) {
      const zp = zs[l - 1], ap = as[l];
      for (let i = 0; i < nin; i++) prev[i] *= this._dact(zp[i], ap[i]);
    }
    return prev;
  }

  /* Huấn luyện 1 mini-batch, trả về loss trung bình */
  trainBatch(xs, ys, lr, l2 = 0) {
    const gW = this.W.map(w => new Float64Array(w.length));
    const gb = this.b.map(b => new Float64Array(b.length));
    let loss = 0;
    for (let n = 0; n < xs.length; n++) {
      const { zs, as } = this.forward(xs[n]);
      const out = as[this.L];
      loss -= Math.log(Math.max(out[ys[n]], 1e-12));
      let delta = Float64Array.from(out);
      delta[ys[n]] -= 1; // đạo hàm softmax + cross-entropy
      for (let l = this.L - 1; l >= 0; l--) {
        const nin = this.sizes[l], nout = this.sizes[l + 1], a = as[l], g = gW[l], gbl = gb[l];
        for (let j = 0; j < nout; j++) {
          const d = delta[j];
          if (d === 0) continue;
          gbl[j] += d;
          const off = j * nin;
          for (let i = 0; i < nin; i++) g[off + i] += d * a[i];
        }
        if (l > 0) delta = this._backLayer(l, delta, zs, as);
      }
    }
    this.t++;
    const m = xs.length;
    for (let l = 0; l < this.L; l++) {
      this._adam(this.W[l], gW[l], this.mW[l], this.vW[l], m, lr, l2);
      this._adam(this.b[l], gb[l], this.mb[l], this.vb[l], m, lr, 0);
    }
    return loss / m;
  }

  _adam(p, g, mo, ve, m, lr, l2) {
    const b1 = 0.9, b2 = 0.999, eps = 1e-8;
    const bc1 = 1 - Math.pow(b1, this.t), bc2 = 1 - Math.pow(b2, this.t);
    for (let i = 0; i < p.length; i++) {
      const gi = g[i] / m + l2 * p[i];
      mo[i] = b1 * mo[i] + (1 - b1) * gi;
      ve[i] = b2 * ve[i] + (1 - b2) * gi * gi;
      p[i] -= lr * (mo[i] / bc1) / (Math.sqrt(ve[i] / bc2) + eps);
    }
  }

  /* Đạo hàm của logit lớp c theo từng đầu vào (dùng để giải thích) */
  inputGradient(x, c) {
    const { zs, as } = this.forward(x);
    let delta = new Float64Array(this.sizes[this.L]);
    delta[c] = 1;
    for (let l = this.L - 1; l >= 0; l--) delta = this._backLayer(l, delta, zs, as);
    return delta;
  }

  /* Tích các ma trận trọng số: ảnh hưởng xấp xỉ tuyến tính đầu vào -> lớp ra */
  effectiveMatrix() {
    let M = this.W[0], rows = this.sizes[1];
    const nin = this.sizes[0];
    for (let l = 1; l < this.L; l++) {
      const nout = this.sizes[l + 1], k = this.sizes[l], W = this.W[l];
      const R = new Float64Array(nout * nin);
      for (let j = 0; j < nout; j++)
        for (let h = 0; h < k; h++) {
          const w = W[j * k + h];
          if (w === 0) continue;
          for (let i = 0; i < nin; i++) R[j * nin + i] += w * M[h * nin + i];
        }
      M = R; rows = nout;
    }
    return { M, rows, cols: nin };
  }

  evaluate(X, Y) {
    const K = this.sizes[this.L];
    const conf = Array.from({ length: K }, () => new Array(K).fill(0));
    let loss = 0, correct = 0;
    for (let n = 0; n < X.length; n++) {
      const p = this.predict(X[n]);
      loss -= Math.log(Math.max(p[Y[n]], 1e-12));
      const k = argmax(p);
      if (k === Y[n]) correct++;
      conf[Y[n]][k]++;
    }
    const n = Math.max(1, X.length);
    return { loss: loss / n, acc: correct / n, conf };
  }

  toJSON(meta = {}) {
    return {
      format: 'nong-ai-mlp-v1',
      sizes: this.sizes, act: this.act,
      W: this.W.map(w => Array.from(w, v => +v.toFixed(6))),
      b: this.b.map(b => Array.from(b, v => +v.toFixed(6))),
      meta,
    };
  }

  static fromJSON(j) {
    const m = new MLP(j.sizes, { act: j.act });
    j.W.forEach((w, l) => {
      if (w.length !== m.W[l].length) throw new Error('Kích thước trọng số lớp ' + (l + 1) + ' không khớp');
      m.W[l] = Float64Array.from(w);
    });
    j.b.forEach((b, l) => { m.b[l] = Float64Array.from(b); });
    m.resetOptimizer();
    return m;
  }
}
