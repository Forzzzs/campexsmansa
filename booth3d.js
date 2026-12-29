// Efek WebGL dari campexpurposes, booth3d.js @ 2ca6997.
// ============================================================
// CAMPUS EXPO — DENAH 3D v3 (WebGL murni, tanpa library)
// Dua deret tenda mengapit lapangan, di antara dua gedung sekolah.
// Klik tenda untuk melihat detail booth.
// ============================================================
(function () {
  'use strict';
 
  // ---------- matematika kecil ----------
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function norm(a) { var l = Math.sqrt(dot(a, a)) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  function perspective(fovy, asp, n, f) {
    var t = 1 / Math.tan(fovy / 2);
    return [t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0];
  }
  function lookAt(e, c, up) {
    var z = norm(sub(e, c)), x = norm(cross(up, z)), y = cross(z, x);
    return { m: [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1], x: x, y: y, z: z };
  }
  function mul(a, b) {
    var o = new Array(16);
    for (var c = 0; c < 4; c++) for (var r = 0; r < 4; r++) {
      var s = 0; for (var k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k];
      o[c * 4 + r] = s;
    }
    return o;
  }
  function hex(h) {
    h = h.replace('#', '');
    return [parseInt(h.substr(0, 2), 16) / 255, parseInt(h.substr(2, 2), 16) / 255, parseInt(h.substr(4, 2), 16) / 255];
  }
  function mulberry(seed) {
    return function () {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function shade(c, k) { return [Math.min(1, c[0] * k), Math.min(1, c[1] * k), Math.min(1, c[2] * k)]; }
  function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function tint(c, k) { return mix(c, [1, 1, 1], Math.min(1, k - 1)); }
 
  // ---------- pembangun geometri ----------
  // v = permukaan (10 angka per titik: posisi, normal, warna, emisi)
  // e = garis tepi, g = garis paving, f = kabel lampu gantung
  function Builder() { this.v = []; this.e = []; this.g = []; this.f = []; this.em = 0; this.x = { tx: 0, tz: 0, c: 1, s: 0 }; }
  Builder.prototype.xf = function (tx, tz, rot) { this.x = { tx: tx, tz: tz, c: Math.cos(rot), s: Math.sin(rot) }; };
  Builder.prototype.P = function (p) {
    var x = this.x;
    return [p[0] * x.c + p[2] * x.s + x.tx, p[1], -p[0] * x.s + p[2] * x.c + x.tz];
  };
  Builder.prototype.tri = function (a, b, c, col, ctr) {
    a = this.P(a); b = this.P(b); c = this.P(c); ctr = this.P(ctr);
    var n = norm(cross(sub(b, a), sub(c, a)));
    var mid = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3];
    if (dot(n, sub(mid, ctr)) < 0) n = [-n[0], -n[1], -n[2]];
    var v = this.v, em = this.em, cols = col.length === 3 && typeof col[0] === 'object' ? col : [col, col, col];
    [a, b, c].forEach(function (p, i) { v.push(p[0], p[1], p[2], n[0], n[1], n[2], cols[i][0], cols[i][1], cols[i][2], em); });
  };
  Builder.prototype.quad = function (a, b, c, d, col, ctr) { this.tri(a, b, c, col, ctr); this.tri(a, c, d, col, ctr); };
  Builder.prototype.gquad = function (a, b, c, d, cols, ctr) { this.tri(a, b, c, [cols[0], cols[1], cols[2]], ctr); this.tri(a, c, d, [cols[0], cols[2], cols[3]], ctr); };
  Builder.prototype.line = function (a, b) { a = this.P(a); b = this.P(b); this.e.push(a[0], a[1], a[2], b[0], b[1], b[2]); };
  Builder.prototype.gline = function (a, b) { a = this.P(a); b = this.P(b); this.g.push(a[0], a[1], a[2], b[0], b[1], b[2]); };
  Builder.prototype.fline = function (a, b) { a = this.P(a); b = this.P(b); this.f.push(a[0], a[1], a[2], b[0], b[1], b[2]); };
  Builder.prototype.box = function (cx, cy, cz, sx, sy, sz, col, edge) {
    var x0 = cx - sx / 2, x1 = cx + sx / 2, y0 = cy - sy / 2, y1 = cy + sy / 2, z0 = cz - sz / 2, z1 = cz + sz / 2, c = [cx, cy, cz], self = this;
    var p = [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]];
    [[0, 1, 2, 3], [5, 4, 7, 6], [4, 0, 3, 7], [1, 5, 6, 2], [3, 2, 6, 7], [4, 5, 1, 0]].forEach(function (f) {
      self.quad(p[f[0]], p[f[1]], p[f[2]], p[f[3]], col, c);
    });
    if (edge) [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]].forEach(function (k) { self.line(p[k[0]], p[k[1]]); });
  };
  // limas terpotong
  Builder.prototype.frustum = function (cx, y0, cz, sx, sz, h, tx, tz, col, edge) {
    var b = [[cx - sx / 2, y0, cz - sz / 2], [cx + sx / 2, y0, cz - sz / 2], [cx + sx / 2, y0, cz + sz / 2], [cx - sx / 2, y0, cz + sz / 2]];
    var t = [[cx - tx / 2, y0 + h, cz - tz / 2], [cx + tx / 2, y0 + h, cz - tz / 2], [cx + tx / 2, y0 + h, cz + tz / 2], [cx - tx / 2, y0 + h, cz + tz / 2]];
    var c = [cx, y0 + h / 2, cz], self = this;
    for (var i = 0; i < 4; i++) {
      var j = (i + 1) % 4, k = (i === 2) ? 1.08 : (i === 0 ? 0.92 : 0.84);
      self.quad(b[i], b[j], t[j], t[i], shade(col, k), c);
      if (edge) { self.line(b[i], b[j]); self.line(t[i], t[j]); self.line(b[i], t[i]); }
    }
    self.quad(t[0], t[1], t[2], t[3], col, c);
  };
  // prisma segi-n (tiang, pohon, orang)
  Builder.prototype.prism = function (cx, y0, cz, r0, r1, h, n, col, edge) {
    var c = [cx, y0 + h / 2, cz], self = this;
    for (var i = 0; i < n; i++) {
      var A = i / n * Math.PI * 2, B = (i + 1) / n * Math.PI * 2;
      var p0 = [cx + Math.cos(A) * r0, y0, cz + Math.sin(A) * r0], p1 = [cx + Math.cos(B) * r0, y0, cz + Math.sin(B) * r0];
      var q0 = [cx + Math.cos(A) * r1, y0 + h, cz + Math.sin(A) * r1], q1 = [cx + Math.cos(B) * r1, y0 + h, cz + Math.sin(B) * r1];
      self.quad(p0, p1, q1, q0, col, c);
      self.tri([cx, y0 + h, cz], q0, q1, col, c);
      if (edge) { self.line(p0, p1); self.line(q0, q1); self.line(p0, q0); }
    }
  };
  // cincin datar di lantai
  Builder.prototype.ring = function (cx, cz, r0, r1, y, n, col) {
    for (var i = 0; i < n; i++) {
      var A = i / n * Math.PI * 2, B = (i + 1) / n * Math.PI * 2;
      this.quad([cx + Math.cos(A) * r0, y, cz + Math.sin(A) * r0], [cx + Math.cos(B) * r0, y, cz + Math.sin(B) * r0],
        [cx + Math.cos(B) * r1, y, cz + Math.sin(B) * r1], [cx + Math.cos(A) * r1, y, cz + Math.sin(A) * r1], col, [cx, -3, cz]);
    }
  };
  // atap lengkung
  Builder.prototype.arch = function (cx, y0, cz, rx, ry, depth, col, seg) {
    var z0 = cz - depth / 2, z1 = cz + depth / 2, c = [cx, y0, cz], self = this, prev = null;
    for (var i = 0; i <= seg; i++) {
      var a = Math.PI * i / seg, x = cx + Math.cos(a) * rx, y = y0 + Math.sin(a) * ry;
      if (prev) {
        self.quad([prev[0], prev[1], z0], [x, y, z0], [x, y, z1], [prev[0], prev[1], z1], shade(col, 0.9 + 0.25 * Math.sin(a)), c);
        self.tri([cx, y0, z0], [prev[0], prev[1], z0], [x, y, z0], col, c);
        self.tri([cx, y0, z1], [prev[0], prev[1], z1], [x, y, z1], col, c);
        self.line([prev[0], prev[1], z0], [x, y, z0]); self.line([prev[0], prev[1], z1], [x, y, z1]);
      }
      prev = [x, y];
    }
    self.line([cx + rx, y0, z0], [cx + rx, y0, z1]); self.line([cx - rx, y0, z0], [cx - rx, y0, z1]);
    self.line([cx, y0 + ry, z0], [cx, y0 + ry, z1]);
  };

  // ---------- isi adegan ----------
  var ACCENT = hex('#6154c5');
  var C = {
    groundFar: hex('#171120'), groundNear: hex('#251f34'),
    curb: hex('#9485ab'),
    wall: hex('#6a5881'), wallLight: hex('#917ca9'), roof: hex('#322740'), roofTop: hex('#49325b'), roofDark: hex('#433449'),
    door: hex('#8c6a3a'),
    glass: hex('#0d1114'), glassLit: hex('#ffc27d'), glassGreen: hex('#cca4fb'), frame: hex('#8b919a'),
    bigGlass: hex('#8278b5'),
    tentWall: hex('#e6dff1'), tentRoof: hex('#f2f3f6'), post: hex('#c4c7ce'), valance: hex('#bcc0c8'), table: hex('#d6d0c4'),
    pole: hex('#2a2d31'), trunk: hex('#3a3029')
  };
  var TENT = { w: 3.6, d: 2.8, h: 2.3 };
  var FIELD_DEPTH = 27.6;
  var SCHOOL_Z = 18.9;
  var GARDEN_X = 19.5;
  var RTH_X = -18.1;
  var RTH_STANDS = [
    { name: 'Collab', z: -5.55, icon: '<circle cx="8" cy="8" r="3"/><path d="M2 20v-2a6 6 0 0 1 12 0v2M15 5a3 3 0 0 1 0 6m2 2a6 6 0 0 1 5 6v1"/>' },
    { name: 'Photo Booth', z: 5.55, icon: '<rect x="2" y="7" width="20" height="14" rx="3"/><path d="m7 7 2-4h6l2 4"/><circle cx="12" cy="14" r="4"/>' }
  ];
  // Tiga untai membentang di atas dua baris booth.
  var FIRST_ROW = -8.35, ROW_SPACING = 3.85;
  var STRANDS = [.5, 2.5, 4.5].map(function (i) { return FIRST_ROW + ROW_SPACING * i; }), WX = 14.7;
  var LAMPS = STRANDS.flatMap(function (z) { return [[-14.4,z],[14.4,z]]; });
  var SLOTS = window.EXPO.BOOTHS.map(function (booth) {
    var right = booth.side === 'right';
    return { x: right ? 12.7 : -12.7, z: FIRST_ROW + booth.row * ROW_SPACING, r: right ? -Math.PI / 2 : Math.PI / 2 };
  });
  var SPONSORS = [[-5.95,-11.55],[5.95,-11.55],[-5.95,11.25],[5.95,11.25]];

  function win(b, cx, cy, z0, lit) {
    b.em = lit ? 1 : 0;
    b.box(cx, cy, z0 + 0.03, 1.8, 1.15, 0.06, lit ? (lit === 2 ? C.glassGreen : C.glassLit) : C.glass);
    b.em = 0;
    b.box(cx, cy, z0 + 0.07, 0.07, 1.15, 0.04, C.frame);
    b.box(cx, cy + 0.1, z0 + 0.07, 1.8, 0.05, 0.04, C.frame);
    b.box(cx, cy - 0.62, z0 + 0.1, 2.05, 0.07, 0.16, C.frame);
  }
 
  function litPick(rnd) { var r = rnd(); return r < 0.26 ? (rnd() < 0.4 ? 2 : 1) : 0; }

  function tree(b, x, z, s, k) {
    var g1 = mix(hex('#34735f'), hex('#70af84'), k), g2 = mix(hex('#438266'), hex('#5fa77e'), k);
    b.prism(x, 0, z, 0.2 * s, 0.16 * s, 1.0 * s, 6, C.trunk);
    b.prism(x, 0.8 * s, z, 1.7 * s, 0.25 * s, 2.0 * s, 7, g1);
    b.prism(x, 2.0 * s, z, 1.3 * s, 0.2 * s, 1.8 * s, 7, g2);
    b.prism(x, 3.1 * s, z, 0.9 * s, 0.05 * s, 1.6 * s, 7, g1);
  }
 
  var TREES = (function () {
    var r = mulberry(21), a = [], z;
    for (z = -24; z <= 24; z += 5.2) {
      if (Math.abs(z) > 14.7) a.push([-GARDEN_X + r() * 1.4, z, 0.55 + r() * 0.2, r()]);
      a.push([GARDEN_X - r() * 1.4, z + 1, 0.55 + r() * 0.2, r()]);
    }
    [-12,-9,-2.45,2.45,9,12].forEach(function(z){
      a.push([RTH_X - 1.94, z, .48 + r() * .16, r()]);
    });
    return a;
  })();
 
  function schoolWing(b, paint, trim) {
    var glass = hex('#30494e'), frame = hex('#c7cebb');
    b.box(0, 2.36, -0.45, 30, 4.72, 6.1, paint);
    b.box(0, 2.35, 2.95, 30.2, 0.22, 1.45, trim);
    b.box(0, 4.75, 3, 30.35, 0.18, 1.55, trim);
    for (var bay = -4; bay <= 4; bay++) {
      var x = bay * 3.25;
      for (var floor = 0; floor < 2; floor++) {
        var y = 1.24 + floor * 2.38;
        b.box(x, y, 2.63, 2.38, 1.52, 0.09, frame);
        var lit = (bay + 2 * floor + 6) % 3 === 0;
        b.em = lit ? .65 : 0;
        b.box(x, y, 2.7, 2.23, 1.38, 0.06, lit ? C.glassLit : glass);
        b.em = 0;
        b.box(x, y, 2.76, 0.06, 1.4, 0.05, frame);
      }
      if (bay !== 0) {
        b.box(x, 2.38, 3.47, 0.22, 4.76, 0.26, trim);
        b.box(x, 2.79, 3.46, 3.24, 0.72, 0.14, paint);
      }
    }
  }

  function buildAula(b) {
    var lime = hex('#c4d75c'), wall = hex('#a5ca74'), canopy = hex('#573e32');
    schoolWing(b, wall, hex('#8fb95f'));
    // Atap utama melengkung sepanjang sayap.
    b.xf(0, SCHOOL_Z, Math.PI / 2);
    b.arch(0, 4.83, 0, 4.15, 1.6, 30.8, hex('#a2be65'), 24);
    b.xf(0, SCHOOL_Z, Math.PI);
    // Tangga naik dari lapangan ke pintu aula di lantai dua.
    var steps = 14, rise = 2.42 / steps, run = 0.25;
    for (var i = 0; i < steps; i++) {
      var height = rise * (i + 1), z = 7.55 - i * run;
      b.box(0, height / 2, z, 3.02, height, run + 0.006, hex('#a4a294'));
      b.box(0, height, z + run / 2 - 0.025, 3.02, 0.024, 0.055, hex('#ded9c1'));
      [-1.59, 1.59].forEach(function (x) {
        b.box(x, (height + 0.57) / 2, z, 0.14, height + 0.57, run, lime);
      });
    }
    b.box(0, 2.36, 3.39, 4.6, 0.15, 1.85, wall);
    [-2.28, 2.28].forEach(function (x) {
      b.box(x, 2.99, 4.28, 0.22, 5.98, 0.33, lime);
    });
    b.box(0, 5.52, 4.28, 4.8, 1.55, 0.36, lime);
    b.box(0, 5.48, 4.49, 4.56, 1.23, 0.09, hex('#224b79'));

    b.arch(0, 5.98, 3.05, 4.25, 2.45, 3.05, canopy, 28);
    b.arch(0, 5.98, 4.6, 3.55, 1.99, 0.12, hex('#dfd799'), 28);
    // Treillis tampak depan di bawah kanopi lengkung.
    for (var panel = 0; panel < 16; panel++) {
      var a = Math.PI * panel / 16, mid = a + Math.PI / 32, end = a + Math.PI / 16;
      var outer = [4.18 * Math.cos(a), 5.99 + 2.38 * Math.sin(a), 4.7];
      var inner = [3.62 * Math.cos(mid), 5.99 + 2.03 * Math.sin(mid), 4.7];
      var next = [4.18 * Math.cos(end), 5.99 + 2.38 * Math.sin(end), 4.7];
      [outer, next].forEach(function (point) {
        b.quad(point, inner, [inner[0]+0.045, inner[1], 4.7], [point[0]+0.045,point[1],4.7], hex('#cbb69b'), [0, 6, 4]);
      });
    }
    b.box(0, 3.54, 2.84, 2.13, 2.22, 0.09, hex('#344749'));
    b.box(0, 3.54, 2.91, 0.065, 2.22, 0.045, hex('#b4bd99'));
  }

  function buildOsis(b) {
    var mint = hex('#b4d5a7'), green = hex('#84b985'), ivory = hex('#eee3bd');
    schoolWing(b, mint, green);
    // Bidang genteng dengan bubungan di sepanjang gedung.
    var tile = hex('#c65c31');
    b.frustum(0, 4.82, 0, 31.2, 8.3, 2.73, 26.9, 0.12, tile);
    for (var row = 1; row <= 12; row++) {
      var t = row / 13, y = 4.82 + 2.73 * t, z = 4.15 - 4.09 * t;
      [-z, z].forEach(function (side) {
        b.box(0, y, side, 31.2 - 4.3 * t, 0.055, 0.092, hex('#ac4c2c'));
      });
    }
    b.box(0, 7.58, 0, 27.1, 0.16, 0.24, tile);
    // Portal menjorok, bukaan teduh di bawah dan kisi kaca 4 x 3.
    [-1.91, 1.91].forEach(function (x) {
      b.box(x, 3.12, 4.45, 0.21, 6.24, 0.32, green);
    });
    b.box(0, 1.04, 2.82, 3.49, 2.07, 0.07, hex('#202b28'));
    b.box(0, 2.2, 3.75, 4.6, 0.36, 2.28, mint);
    b.box(0, 4.27, 4.66, 4.39, 4.02, 0.22, ivory);
    b.box(0, 3.94, 4.79, 3.91, 2.66, 0.08, hex('#253a3f'));
    for (var column = -1; column <= 1; column++) b.box(column * 0.98, 3.94, 4.85, 0.055, 2.69, 0.045, ivory);
    [3.49, 4.38].forEach(function (y) { b.box(0, y, 4.85, 3.94, 0.054, 0.045, ivory); });
    b.box(0, 6.29, 3.92, 4.66, 0.16, 1.99, ivory);
  }

  function buildCourt(b) {
    var white = hex('#f5f3e9'), red = hex('#b33934'), yellow = hex('#f1d580');
    b.box(0, .03, 0, 30, .026, FIELD_DEPTH, hex('#164886'));
    function paint(x, z, width, depth, color, y) {
      var a = width / 2, d = depth / 2;
      b.quad([x-a,y,z-d], [x+a,y,z-d], [x+a,y,z+d], [x-a,y,z+d], color, [x,-1,z]);
    }
    function arc(x, sign, inner, outer, color) {
      function point(radius, angle) {
        return [x - sign * radius * Math.cos(angle), .05, radius * Math.sin(angle)];
      }
      for (var j = 0; j < 56; j++) {
        var a = (j / 56 - .5) * Math.PI, end = a + Math.PI / 56;
        b.quad(point(inner,a),point(outer,a),point(outer,end),point(inner,end),color,[x,-1,0]);
      }
    }
    [-1,1].forEach(function (side) {
      paint(0,side*10.55,30,1.45,red,.049);
      paint(0,side*9.8,30,.095,white,.058);
      paint(0,side*11.3,30,.075,white,.058);
      paint(side*4.7,0,.085,19.6,white,.058);
      paint(side*9.8,side*3.65,10.2,.085,white,.058);
      paint(side*9.8,-side*3.65,10.2,.085,white,.058);
      arc(14.8*side,side,4.8,6.85,yellow);
      arc(14.8*side,side,4.7,4.8,white);
      arc(14.8*side,side,6.85,6.95,white);
    });
    b.ring(0,0,2.72,4.05,.05,100,red);
    b.ring(0,0,2.63,2.72,.05,100,white);
    b.ring(0,0,4.05,4.14,.05,100,white);
    paint(0,0,.10,19.6,white,.058);
  }

  function buildGarden(b) {
    var lilac = hex('#cea4e7'), stone = hex('#f5ebf4'), grass = hex('#84b58c');
    b.box(RTH_X,.04,0,6.16,.04,FIELD_DEPTH,lilac);
    b.box(RTH_X+2.26,.065,0,1.02,.025,FIELD_DEPTH,stone);
    [-1,1].forEach(function(sign) {
      b.box(RTH_X-1.86,.09,sign*10.7,1.95,.09,6.1,grass);
      b.box(RTH_X-1.86,.09,sign*1.9,1.95,.09,3.45,grass);
      b.box(RTH_X+.12,.22,sign*1.75,1.85,.33,.59,hex('#966449'));
      b.box(RTH_X+.12,.46,sign*1.75,2,.15,.68,hex('#dba46d'));
      b.box(RTH_X+.12,.69,sign*2.03,2,.38,.11,hex('#b17d57'));
    });
    RTH_STANDS.forEach(function(stall) {
      b.xf(RTH_X,stall.z,Math.PI/2);
      var post = hex('#55526a'), white = hex('#fffdf8');
      b.box(0,.11,0,3.72,.1,3.45,white);
      b.box(0,1.23,-1.48,3.45,2.27,.1,hex('#c4cde0'));
      [-1.67,1.67].forEach(function(x) {
        [-1.48,1.48].forEach(function(z){ b.box(x,1.29,z,.11,2.46,.11,post); });
      });
      b.box(0,2.46,0,3.86,.21,3.65,white);
      b.frustum(0,2.56,0,3.85,3.63,.78,2.8,1.15,hex('#a3aec6'),true);
      if (stall.z < 0) {
        b.box(0,.58,.85,3.12,.89,.62,hex('#7164ab'));
        b.box(0,1.05,.85,3.26,.12,.72,white);
        [-.97,.97].forEach(function(x){
          b.prism(x,.12,-.46,.26,.26,.6,10,post);
          b.prism(x,.72,-.46,.36,.36,.12,12,hex('#e2ad62'));
        });
      } else {
        b.box(0,1.28,-1.35,2.96,1.99,.12,hex('#faadce'));
        b.box(0,1.34,-1.27,2.42,1.53,.08,white);
        b.box(-1.23,.88,.96,.12,1.5,.12,post);
        b.box(-1.23,1.68,.96,.7,.5,.42,post);
        b.box(-1.23,1.68,1.2,.27,.27,.09,hex('#99d4f1'));
      }
    });
    b.xf(0,0,0);
  }

  function buildStatic() {
    var b = new Builder();
    b.box(0, -.48, 0, 46, 1, 55, hex('#d6d9e3'), true);
    buildCourt(b);
    SPONSORS.forEach(function (point) {
      b.xf(point[0], point[1], point[1]>0 ? Math.PI : 0);
      var frame = hex('#8996ad'), silver = hex('#c7d2df');
      b.box(0,.48,.8,2.9,.96,.68,silver);
      b.box(0,.99,.8,3.04,.10,.75,frame);
      b.box(0,1.08,-1.4,3,2.16,.08,silver);
      [-1.46,1.46].forEach(function(x) {
        [-1.4,1.4].forEach(function(z){b.box(x,1.15,z,.095,2.3,.095,frame);});
      });
      b.box(0,2.24,0,3.4,.2,3.4,hex('#ffffff'));
      b.frustum(0,2.34,0,3.38,3.38,.83,1.2,.44,hex('#aabbcd'),true);
    });
    b.xf(0,0,0);
    [-GARDEN_X, GARDEN_X].forEach(function (x) {
      b.box(x, 0.039, 0, 6.2, 0.026, 54, hex('#9daf99'), true);
    });
    buildGarden(b);
    TREES.forEach(function (t) { tree(b, t[0], t[1], t[2], t[3]); });

    b.xf(0, -SCHOOL_Z, 0);
    buildOsis(b);
    b.xf(0, SCHOOL_Z, Math.PI);
    buildAula(b);
    b.xf(0, 0, 0);

    LAMPS.forEach(function (p) {
      b.prism(p[0], 0.05, p[1], 0.09, 0.07, 5.4, 6, C.pole);
      b.em = 1; b.box(p[0], 5.45, p[1], 0.34, 0.2, 0.34, hex('#ffd9a0')); b.em = 0;
    });
    // kabel lampu gantung (3 untai melintang lapangan)
    STRANDS.forEach(function (zz) {
      var prev = null, n = 36, i;
      for (i = 0; i <= n; i++) {
        var t = i / n, px2 = -WX + 0.3 + t * (2 * WX - 0.6), py = 5.45 - 0.95 * (1 - Math.pow(2 * t - 1, 2));
        if (prev) b.fline(prev, [px2, py, zz]);
        prev = [px2, py, zz];
      }
    });
 
    return { v: b.v, e: b.e, g: b.g, f: b.f };
  }
 
  // bayangan lembut: [cx, cz, lebar, panjang, alpha, bentuk]
  function buildBlobs() {
    var a = [], y = 0.067;
    function blob(cx, cz, sx, sz, al, pw) {
      var q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(function (k) { return [cx + k[0] * sx / 2, y, cz + k[1] * sz / 2, k[0], k[1], al]; });
      [0, 1, 2, 0, 2, 3].forEach(function (i) { a.push.apply(a, q[i]); });
    }
    SLOTS.forEach(function (s) {
      var rot = Math.abs(Math.sin(s.r)) > 0.5, sx = (rot ? TENT.d : TENT.w) + 1.3, sz = (rot ? TENT.w : TENT.d) + 1.3;
      blob(s.x + 0.55, s.z - 0.5, sx, sz, 0.55);
    });
    SPONSORS.forEach(function(p){ blob(p[0]+.45,p[1]-.3,5.2,5.2,.44); });
    blob(0,13.6,5,6,.35);
    RTH_STANDS.forEach(function(stall){ blob(RTH_X+.4,stall.z-.3,5,5,.42); });
    TREES.forEach(function (t) { var r = 2.4 * t[2]; blob(t[0] + 0.7, t[1] - 0.5, r * 2, r * 2, 0.45); });
    return a;
  }
 
  // lampu bercahaya (titik): [x,y,z, r,g,b,ukuran, jenis, seed]
  // jenis 0 = bohlam kedip, 1 = kunang-kunang melayang, 2 = cahaya tetap
  function buildPoints() {
    var a = [], rnd = mulberry(11), i;
    function pt(x, y, z, r, g, b, s, k, sd) { a.push(x, y, z, r, g, b, s, k, sd); }
    STRANDS.forEach(function (zz) {
      for (i = 0; i <= 36; i++) {
        var t = i / 36, x = -WX + 0.3 + t * (2 * WX - 0.6), y = 5.45 - 0.95 * (1 - Math.pow(2 * t - 1, 2));
        pt(x, y - 0.1, zz, 1, 0.82, 0.5, 0.62, 0, rnd());
      }
    });
    LAMPS.forEach(function (p) {
      pt(p[0], 5.45, p[1], 1, 0.88, 0.6, 2.4, 2, 0);
      pt(p[0], 5.3, p[1], 0.35, 0.28, 0.16, 7, 2, 0);
    });

    for (i = 0; i < 64; i++) {
      var warm = rnd() < 0.3;
      pt((rnd() - 0.5) * 42, 0.7 + rnd() * 5.2, -12 + rnd() * 28, warm ? 1 : 0.35, warm ? 0.85 : 1, warm ? 0.5 : 0.6, 0.28 + rnd() * 0.25, 1, rnd());
    }
    return a;
  }
 
  // satu tenda (lokal: sisi depan terbuka menghadap +z)
  function buildTent(tx, tz, rot, col) {
    var b = new Builder(), w = TENT.w, d = TENT.d, h = TENT.h, pts = [];
    var accDark = shade(col, 0.55), mat = shade(col, 0.4), cloth = hex('#e9ecf0'), skin = hex('#c9a58a');
    b.xf(tx, tz, rot);
    b.box(0, 0.04, 0, w - 0.1, 0.05, d - 0.1, mat);                                  // karpet warna booth
    b.box(0, h / 2, -d / 2 + 0.04, w, h, 0.08, C.tentWall);                          // dinding belakang
    b.box(-w / 2 + 0.04, h / 2, 0, 0.08, h, d, shade(C.tentWall, 0.93));             // dinding kiri
    b.box(w / 2 - 0.04, h / 2, 0, 0.08, h, d, shade(C.tentWall, 0.93));              // dinding kanan
    b.box(-w / 2 + 0.07, h / 2, d / 2 - 0.07, 0.12, h, 0.12, C.post);                // tiang depan
    b.box(w / 2 - 0.07, h / 2, d / 2 - 0.07, 0.12, h, 0.12, C.post);
    b.box(0, h - 0.2, d / 2 - 0.03, w - 0.1, 0.4, 0.06, C.valance);                  // lis depan
    b.em = 1; b.box(0, h - 0.43, d / 2 - 0.01, w - 0.1, 0.07, 0.07, col); b.em = 0;  // strip LED warna booth
    b.box(0, 1.55, -d / 2 + 0.1, w * 0.62, 1.05, 0.03, accDark);                     // banner belakang
    b.em = 0.8;
    b.box(0, 1.98, -d / 2 + 0.12, w * 0.62 - 0.2, 0.06, 0.02, tint(col, 1.3));
    b.box(0, 1.12, -d / 2 + 0.12, w * 0.62 - 0.2, 0.06, 0.02, tint(col, 1.3));
    b.box(0, 1.55, -d / 2 + 0.12, 0.5, 0.5, 0.02, col);
    b.em = 0;
    b.box(0, h + 0.05, 0, w + 0.08, 0.1, d + 0.08, C.tentRoof, true);                // lis atap
    b.frustum(0, h + 0.1, 0, w - 0.04, d - 0.04, 0.9, 0.62, 0.5, col, true);  // atap limas
    // bendera kecil di puncak
    var ay = h + 1.0;
    b.box(0, ay + 0.4, 0, 0.05, 0.8, 0.05, C.post);
    b.em = 0.7; b.tri([0, ay + 0.78, 0], [0, ay + 0.38, 0], [0.75, ay + 0.58, 0], col, [0, ay + 0.58, -1]); b.em = 0;
    // meja
    var tz0 = 0.2;
    b.box(0, 0.77, tz0, w * 0.74, 0.07, 0.72, C.table, true);
    b.box(0, 0.4, tz0 + 0.345, w * 0.74 - 0.04, 0.7, 0.03, cloth);
    b.em = 0.9; b.box(0, 0.62, tz0 + 0.365, w * 0.74 - 0.2, 0.1, 0.02, col); b.em = 0;
    // laptop & brosur di atas meja
    b.box(-0.9, 0.84, tz0, 0.55, 0.04, 0.38, hex('#2a2d32'));
    b.box(-0.9, 1.02, tz0 - 0.17, 0.55, 0.34, 0.025, hex('#1a1c20'));
    b.em = 1; b.box(-0.9, 1.02, tz0 - 0.15, 0.48, 0.27, 0.01, shade(col, 0.9)); b.em = 0;
    b.box(0.95, 0.85, tz0 + 0.05, 0.3, 0.07, 0.22, col);
    b.box(0.95, 0.92, tz0 + 0.05, 0.3, 0.07, 0.22, tint(col, 1.35));
    b.box(0.45, 0.83, tz0 + 0.1, 0.22, 0.05, 0.3, cloth);
    // dua kakak yang berjaga (sosok sederhana)
    [[-0.15, hex('#2b2e33'), 0], [0.6, tint(col, 1.45), 1]].forEach(function (p) {
      b.prism(p[0], 0.0, -0.62, 0.22, 0.17, 0.94, 8, p[1]);
      b.prism(p[0], 0.94, -0.62, 0.12, 0.135, 0.23, 8, skin);
      b.prism(p[0], 1.14, -0.63, 0.15, 0.10, 0.11, 8, hex('#2b2431'));
      b.box(p[0], .81, -.431, .105, .13, .016, col);
    });
    // garis tepi badan tenda
    var x0 = -w / 2, x1 = w / 2, z0 = -d / 2, z1 = d / 2, p = [[x0, 0, z0], [x1, 0, z0], [x1, h, z0], [x0, h, z0], [x0, 0, z1], [x1, 0, z1], [x1, h, z1], [x0, h, z1]];
    [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]].forEach(function (k) { b.line(p[k[0]], p[k[1]]); });
    // halo warna di atas pintu + cahaya hangat di dalam
    var hv = b.P([0, h - 0.3, d / 2 + 0.2]), iv = b.P([0, 1.9, -0.2]);
    pts.push(hv[0], hv[1], hv[2], col[0] * 0.55, col[1] * 0.55, col[2] * 0.55, 3.4, 2, 0);
    pts.push(iv[0], iv[1], iv[2], 0.42, 0.34, 0.2, 3.2, 2, 0);
    // kotak pilih (AABB dunia)
    var cs = [[-w / 2, 0, -d / 2], [w / 2, 0, d / 2], [-w / 2, h + 1.3, -d / 2], [w / 2, h + 1.3, d / 2]].map(function (q) { return b.P(q); });
    var mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
    cs.forEach(function (q) { for (var k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], q[k]); mx[k] = Math.max(mx[k], q[k]); } });
    // alas penanda
    var pd = new Builder(), pw = w + 0.9, pdp = d + 0.9, py = 0.078;
    pd.xf(tx, tz, rot);
    pd.quad([-pw / 2, py, -pdp / 2], [pw / 2, py, -pdp / 2], [pw / 2, py, pdp / 2], [-pw / 2, py, pdp / 2], col, [0, -3, 0]);
    return { v: b.v, e: b.e, g: [], f: [], pad: { v: pd.v, e: [], g: [], f: [] }, pts: pts, min: mn, max: mx, c: [(mn[0] + mx[0]) / 2, 0, (mn[2] + mx[2]) / 2] };
  }
 
  // ---------- shader ----------
  var FPREC = '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n';
  // langit pagi
  var SVS = 'attribute vec2 aQ;varying vec2 vUv;void main(){vUv=aQ*.5+.5;gl_Position=vec4(aQ,.999,1.);}';
  var SFS = FPREC + 'varying vec2 vUv;uniform float uT;uniform float uAsp;' +
    'void main(){vec3 c=mix(vec3(.99,.99,1.),vec3(.77,.86,1.),smoothstep(.52,1.,vUv.y));' +
    'c=mix(c,vec3(.83,.97,.91),smoothstep(.43,1.,1.-vUv.x));' +
    'c=mix(c,vec3(1.,.86,.91),smoothstep(.44,1.,vUv.x));' +
    'gl_FragColor=vec4(c,1.);}';
  // permukaan padat
  var VS = 'attribute vec3 aPos;attribute vec3 aNor;attribute vec3 aCol;attribute float aEm;uniform mat4 uVP;' +
    'varying vec3 vCol;varying vec3 vNor;varying vec3 vPos;varying float vEm;' +
    'void main(){vCol=aCol;vNor=aNor;vPos=aPos;vEm=aEm;gl_Position=uVP*vec4(aPos,1.);}';
  var FS = FPREC + 'varying vec3 vCol;varying vec3 vNor;varying vec3 vPos;varying float vEm;' +
    'uniform float uGlow;uniform vec3 uTint;uniform float uAlpha;uniform vec3 uCam;uniform vec3 uSpot;uniform vec3 uSpotCol;uniform float uSpotI;uniform vec3 uFog;' +
    'void main(){vec3 n=normalize(vNor);' +
    'float d1=max(dot(n,normalize(vec3(-.35,.85,.45))),0.);float d2=max(dot(n,normalize(vec3(.6,.2,.7))),0.);' +
    'float hemi=.49+.17*(n.y*.5+.5);' +
    'vec3 c=vCol*(hemi+.35*d1+.11*d2)*vec3(1.,.985,1.);' +
    'float up=smoothstep(.45,.9,n.y);' +
    'vec2 dp=vPos.xz-vec2(0.,1.2);c+=vCol*up*vec3(.05,.04,.08)*exp(-dot(dp,dp)/170.);' +
    'vec2 ds=vPos.xz-uSpot.xz;float sp=exp(-dot(ds,ds)/(uSpot.y*uSpot.y))*uSpotI;' +
    'c+=uSpotCol*sp*(up*.45+(1.-up)*.12);' +
    'c=mix(c,uTint,uGlow*.22);' +
    'c=mix(c,vCol*(1.15+.6*uGlow),clamp(vEm,0.,1.));' +
    'float dist=length(vPos-uCam);float f=1.-exp(-pow(dist*.0016,1.5));' +
    'c=mix(c,uFog,clamp(f,0.,.92));gl_FragColor=vec4(c,uAlpha);}';
  // garis tepi tebal (kuad di ruang layar)
  var EVS = 'attribute vec3 aA;attribute vec3 aB;attribute vec2 aK;uniform mat4 uVP;uniform vec2 uRes;uniform float uW;varying float vD;' +
    'void main(){vec4 pa=uVP*vec4(aA,1.);vec4 pb=uVP*vec4(aB,1.);' +
    'vec2 sa=pa.xy/pa.w*uRes*.5;vec2 sb=pb.xy/pb.w*uRes*.5;vec2 d=sb-sa;float l=length(d);d=l>.0001?d/l:vec2(1.,0.);' +
    'vec2 n=vec2(-d.y,d.x);vec4 p=mix(pa,pb,aK.x);p.xy+=n*aK.y*(uW/uRes)*p.w;p.z-=.0006*p.w;vD=p.w;gl_Position=p;}';
  var EFS = 'precision mediump float;uniform vec4 uCol;varying float vD;' +
    'void main(){float k=clamp(1.-(vD-45.)/150.,.2,1.);gl_FragColor=vec4(uCol.rgb,uCol.a*k);}';
  // titik cahaya
  var PVS = 'attribute vec3 aP;attribute vec4 aC;attribute vec2 aM;uniform mat4 uVP;uniform float uT;uniform float uPx;varying vec3 vC;varying float vA;' +
    'void main(){vec3 p=aP;float k=aM.x;float s=aM.y;float a=1.;' +
    'if(k>.5&&k<1.5){p.x+=sin(uT*.00031+s*6.28)*1.6+sin(uT*.00071+s*31.)*.5;p.z+=cos(uT*.00027+s*9.4)*1.6;p.y+=sin(uT*.0006+s*12.)*.7;a=.3+.7*(.5+.5*sin(uT*.0016+s*50.));}' +
    'else if(k<.5){a=.8+.2*sin(uT*.003+s*80.);}' +
    'gl_Position=uVP*vec4(p,1.);float w=max(gl_Position.w,.1);gl_PointSize=clamp(aC.w*uPx/w,1.5,90.);vC=aC.rgb;vA=a;}';
  var PFS = 'precision mediump float;varying vec3 vC;varying float vA;' +
    'void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;float g=pow(1.-d,2.2);float core=smoothstep(.28,.0,d);' +
    'gl_FragColor=vec4(vC*(g*.9+core*.9),(g*.8+core)*vA);}';
  // bayangan lembut
  var BVS = 'attribute vec3 aP;attribute vec3 aU;uniform mat4 uVP;varying vec3 vU;void main(){vU=aU;gl_Position=uVP*vec4(aP,1.);}';
  var BFS = 'precision mediump float;varying vec3 vU;' +
    'void main(){float d=pow(pow(abs(vU.x),3.)+pow(abs(vU.y),3.),.3333);float a=(1.-smoothstep(.25,1.,d))*vU.z;gl_FragColor=vec4(0.,0.,0.,a);}';
 
  function compile(gl, type, src) {
    var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }
  function program(gl, vs, fs, attrs) {
    var p = gl.createProgram();
    gl.attachShader(p, compile(gl, gl.VERTEX_SHADER, vs)); gl.attachShader(p, compile(gl, gl.FRAGMENT_SHADER, fs));
    attrs.forEach(function (a, i) { gl.bindAttribLocation(p, i, a); });
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    return p;
  }
 
  // ---------- CSS (label & petunjuk di atas kanvas) ----------
  var css = document.createElement('style');
  css.textContent =
    '.ex3{position:relative;width:100%;height:100%;overflow:hidden;background:#07090a;touch-action:none;cursor:grab;user-select:none;-webkit-user-select:none}' +
    '.ex3.drag{cursor:grabbing}.ex3.hover{cursor:pointer}' +
    '.ex3 canvas{position:absolute;inset:0;width:100%;height:100%;display:block}' +
    '.ex3-lab{position:absolute;left:0;top:0;display:grid;place-items:center;font:900 clamp(12px,1.7vh,17px)/1 "DM Sans",sans-serif;width:clamp(22px,3.45vh,36px);aspect-ratio:1;padding:0;color:#17192d;background:#fff;border:2px solid var(--c);border-radius:50%;box-shadow:0 2px 5px #12193b30;will-change:transform}' +
    '.ex3-lab.on,.ex3-lab:focus-visible{background:var(--c);color:var(--ink);border-color:white}' +
    '@media(max-width:600px){.ex3-lab{width:clamp(20px,5.9vw,28px);font-size:12px}}' +
    '@media(max-height:460px){.ex3-lab{width:4.7vh;font-size:clamp(9px,2.9vh,12px);border-width:1px}}';
  document.head.appendChild(css);
 
  // ---------- init ----------
  function init(opts) {
    var box = opts.container, booths = opts.booths;
    var canvas = document.createElement('canvas');
    var gl = canvas.getContext('webgl', { antialias: true, alpha: false, powerPreference: 'high-performance' }) || canvas.getContext('experimental-webgl');
    if (!gl) throw new Error('WebGL tidak tersedia');
    box.classList.add('ex3'); box.innerHTML = ''; box.appendChild(canvas);
 
    var PS = program(gl, VS, FS, ['aPos', 'aNor', 'aCol', 'aEm']);
    var PE = program(gl, EVS, EFS, ['aA', 'aB', 'aK']);
    var PP = program(gl, PVS, PFS, ['aP', 'aC', 'aM']);
    var PB = program(gl, BVS, BFS, ['aP', 'aU']);
    var PK = program(gl, SVS, SFS, ['aQ']);
    function U(p, names) { var o = {}; names.forEach(function (n) { o[n] = gl.getUniformLocation(p, n); }); return o; }
    var uS = U(PS, ['uVP', 'uGlow', 'uTint', 'uAlpha', 'uCam', 'uSpot', 'uSpotCol', 'uSpotI', 'uFog']);
    var uE = U(PE, ['uVP', 'uRes', 'uW', 'uCol']);
    var uP = U(PP, ['uVP', 'uT', 'uPx']);
    var uB = U(PB, ['uVP']);
    var uK = U(PK, ['uT', 'uAsp']);
    var FOG = [0.92, 0.93, 1.0];
 
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1, 1);
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
 
    function attribs(n) { for (var i = 0; i < 6; i++) { if (i < n) gl.enableVertexAttribArray(i); else gl.disableVertexAttribArray(i); } }
    function mkBuf(arr, stride) {
      var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(arr), gl.STATIC_DRAW);
      return { buf: buf, n: arr.length / stride };
    }
    function lineBuf(arr) {
      var ed = [], K = [[0, -1], [0, 1], [1, 1], [0, -1], [1, 1], [1, -1]];
      for (var i = 0; i < arr.length; i += 6) for (var k = 0; k < 6; k++) ed.push(arr[i], arr[i + 1], arr[i + 2], arr[i + 3], arr[i + 4], arr[i + 5], K[k][0], K[k][1]);
      return mkBuf(ed, 8);
    }
    function mkBatch(g) { var o = mkBuf(g.v, 10); o.edge = lineBuf(g.e || []); o.grid = lineBuf(g.g || []); o.fest = lineBuf(g.f || []); return o; }
    function drawSolid(b) {
      if (!b.n) return;
      gl.bindBuffer(gl.ARRAY_BUFFER, b.buf); attribs(4);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 40, 0); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 40, 12);
      gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 40, 24); gl.vertexAttribPointer(3, 1, gl.FLOAT, false, 40, 36);
      gl.drawArrays(gl.TRIANGLES, 0, b.n);
    }
    function drawLines(l) {
      if (!l.n) return;
      gl.bindBuffer(gl.ARRAY_BUFFER, l.buf); attribs(3);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 32, 0); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 32, 12); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 32, 24);
      gl.drawArrays(gl.TRIANGLES, 0, l.n);
    }
    function drawPts(b) {
      gl.bindBuffer(gl.ARRAY_BUFFER, b.buf); attribs(3);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 36, 0); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 36, 12); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 36, 28);
      gl.drawArrays(gl.POINTS, 0, b.n);
    }
    function drawBlobs(b) {
      gl.bindBuffer(gl.ARRAY_BUFFER, b.buf); attribs(2);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
      gl.drawArrays(gl.TRIANGLES, 0, b.n);
    }
 
    var sky = mkBuf([-1, -1, 3, -1, -1, 3], 2);
    var stat = mkBatch(buildStatic()), blobs = mkBuf(buildBlobs(), 6);
    var tents = booths.slice(0, SLOTS.length).map(function (bo, i) {
      var s = SLOTS[i], col = hex(bo.color || '#6154c5'), t = buildTent(s.x, s.z, s.r, col);
      return { id: bo.id, name: bo.name, rot: s.r, color: col, hexColor: bo.color, ink: bo.ink, batch: mkBatch(t), pad: mkBatch(t.pad), pts: t.pts, min: t.min, max: t.max, c: t.c, glow: 0, glowT: 0, label: null };
    });
    var allPts = buildPoints(); tents.forEach(function (t) { allPts = allPts.concat(t.pts); });
    var pts = mkBuf(allPts, 9);
 
    // label HTML di atas tenda
    tents.forEach(function (t) {
      var l = document.createElement('button');
      l.type = 'button';
      l.hidden = true;
      l.className = 'ex3-lab';
      l.style.setProperty('--c',t.hexColor);
      l.style.setProperty('--ink',t.ink);
      l.textContent = t.id.slice(1);
      l.dataset.booth = t.id;
      l.setAttribute('aria-label','Booth ' + l.textContent);
      l.addEventListener('click',function (e) {
        if (e.detail === 0) { select(t.id); opts.onSelect(t.id); }
      });
      box.appendChild(l); t.label = l;
    });
 
    var compass = document.createElement('div');
    compass.className = 'map-compass';
    compass.setAttribute('role','img');
    compass.setAttribute('aria-label','Arah utara');
    compass.innerHTML = '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#b8b3d3" d="m4 24 20-4 20 4-20 4z"/><path fill="#db3676" d="M24 4 17 24h14Z"/><path fill="#332854" d="m24 44-7-20h14Z"/><circle cx="24" cy="24" r="3" fill="white"/></svg>';
    box.appendChild(compass);
    var pins = RTH_STANDS.map(function(stall) {
      var pin = document.createElement('button');
      pin.type = 'button';
      pin.className = 'map-pin';
      pin.setAttribute('aria-label',stall.name + ' di RTH');
      pin.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">' + stall.icon + '</svg><span>RTH · ' + stall.name + '</span>';
      pin.addEventListener('pointerdown',function(e){e.stopPropagation();});
      pin.addEventListener('click',function(e){e.stopPropagation();pin.focus({preventScroll:true});});
      box.appendChild(pin);
      return pin;
    });

    // ----- kamera -----
    var FOV = 0.66, W = 1, H = 1, DPR = 1, visible = true, hoverId = null, activeId = opts.active || null;
    var VP = null, camPos = [0, 0, 0], basis = null;
    var HOME = { az: 0, el: 1.28, dist: 76, tx: -1.9, ty: 1.2, tz: 0 };
    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches;
    var cam = reduce ? Object.assign({}, HOME) : { az: -.24, el: 1.12, dist: 94, tx: 0, ty: 1.2, tz: 1 }, goal = Object.assign({}, HOME);
    var ease = 0.052;
    var shift = { x: 0, y: 0 }, shiftGoal = { x: 0, y: 0 };
    var spot = { x: 0, z: 0, r: 3.4, i: 0, c: [1, 1, 1] };
 
    function wide() { return W > 760 || (W > H && H <= 520); }
    function homeDist() { var dw = 21.4 / (Math.tan(FOV / 2) * W / H); return Math.min(245, Math.max(79, dw)); }
    function layoutShift() {
      requestDraw();
      var pan = !!activeId;
      if (wide()) { shiftGoal.x = pan ? -0.33 : 0; shiftGoal.y = 0; }
      else { shiftGoal.x = 0; shiftGoal.y = pan ? 0.5 : 0.025; }
    }
    function resize() {
      if (!box.clientWidth || !box.clientHeight) return;
      DPR = Math.min(window.devicePixelRatio || 1, window.innerWidth < 700 ? 1.5 : 2);
      W = Math.max(1, box.clientWidth); H = Math.max(1, box.clientHeight);
      canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
      gl.viewport(0, 0, canvas.width, canvas.height);
      var nd = homeDist(), atHome = Math.abs(goal.dist - HOME.dist) < 0.01 && !activeId;
      HOME.dist = nd; if (atHome) { goal.dist = nd; if (reduce || !lastFrame) cam.dist = nd; }
      if (activeId) focusBooth(activeId);
      layoutShift();
    }
    function clampGoal() { goal.el = Math.max(0.16, Math.min(1.42, goal.el)); goal.dist = Math.max(4.5, Math.min(245, goal.dist)); }
    function boothDist() { return wide() ? Math.max(9.8, 11.8 * H / W) : Math.max(20, 3.25 / (Math.tan(FOV / 2) * (W / H))); }
    function focusBooth(id) {
      var t = tents.filter(function (x) { return x.id === id; })[0];
      if (!t) return;
      var az = t.rot, corner = Math.abs(t.c[2]) > 8;
      // Arahkan kamera dari tengah lapangan agar atap sponsor tidak menutupi booth sudut.
      if (corner) az -= Math.sign(t.c[0] * t.c[2]) * 0.32;
      az += Math.round((cam.az - az) / (2 * Math.PI)) * 2 * Math.PI;
      goal.az = az; goal.el = (wide() || corner) ? 0.17 : 0.345; goal.dist = boothDist(); goal.ty = 1.92; goal.tx = t.c[0]; goal.tz = t.c[2];
      ease = 0.07; layoutShift();
    }
    function resetView() { Object.assign(goal, HOME); cam.az %= 2 * Math.PI; if (Math.abs(cam.az)>Math.PI) cam.az-=Math.sign(cam.az)*2*Math.PI; ease = 0.075; layoutShift(); }
    function select(id) {
      setHover(null);
      if (!id) { activeId = null; resetView(); return; }
      activeId = id; focusBooth(id);
    }
    if ('ResizeObserver' in window) new ResizeObserver(resize).observe(box); else window.addEventListener('resize', resize);
    resize();
    if (activeId) focusBooth(activeId);
 
    function updateMatrices() {
      var az = cam.az;
      camPos = [cam.tx + cam.dist * Math.cos(cam.el) * Math.sin(az), cam.ty + cam.dist * Math.sin(cam.el), cam.tz + cam.dist * Math.cos(cam.el) * Math.cos(az)];
      basis = lookAt(camPos, [cam.tx, cam.ty, cam.tz], [0, 1, 0]);
      var m = mul(perspective(FOV, W / H, 0.8, 400), basis.m);
      for (var i = 0; i < 4; i++) { m[i * 4] += shift.x * m[i * 4 + 3]; m[i * 4 + 1] += shift.y * m[i * 4 + 3]; }
      VP = m;
    }
    function project(p) {
      var m = VP, x = m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], y = m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13],
        w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15];
      if (w <= 0) return null;
      return [(x / w * 0.5 + 0.5) * W, (1 - (y / w * 0.5 + 0.5)) * H];
    }
    function pick(px, py, labelId) {
      if (labelId) return tents.find(function (t) { return t.id === labelId; });
      if (!basis) return null;
      var nx = px / W * 2 - 1 - shift.x, ny = 1 - py / H * 2 - shift.y, th = Math.tan(FOV / 2), as = W / H;
      var f = [-basis.z[0], -basis.z[1], -basis.z[2]];
      var dir = norm([f[0] + basis.x[0] * nx * th * as + basis.y[0] * ny * th, f[1] + basis.x[1] * nx * th * as + basis.y[1] * ny * th, f[2] + basis.x[2] * nx * th * as + basis.y[2] * ny * th]);
      var best = null, bt = 1e9;
      tents.forEach(function (t) {
        var t0 = -1e9, t1 = 1e9, ok = true;
        for (var k = 0; k < 3; k++) {
          if (Math.abs(dir[k]) < 1e-6) { if (camPos[k] < t.min[k] || camPos[k] > t.max[k]) ok = false; continue; }
          var a = (t.min[k] - camPos[k]) / dir[k], b = (t.max[k] - camPos[k]) / dir[k];
          if (a > b) { var s = a; a = b; b = s; }
          t0 = Math.max(t0, a); t1 = Math.min(t1, b);
        }
        if (ok && t0 <= t1 && t1 > 0 && t0 < bt) { bt = t0; best = t; }
      });
      return best;
    }
 
    var raf, lastFrame;
    function requestDraw() {
      if (visible && !raf) raf = requestAnimationFrame(frame);
    }
    function frame(t) {
      raf = null;
      if (!visible) return;
      var steps = Math.min(6, (t - (lastFrame || t - 16)) * .06);
      lastFrame = t;
      var follow = reduce ? 1 : 1 - Math.pow(1 - ease, steps);
      if (reduce) t = 0;
      ['az', 'el', 'dist', 'tx', 'ty', 'tz'].forEach(function (k) {
        var d = goal[k] - cam[k];
        if (Math.abs(d) > 0.0006) cam[k] += d * follow; else cam[k] = goal[k];
      });
      shift.x += (shiftGoal.x - shift.x) * follow; shift.y += (shiftGoal.y - shift.y) * follow;
      var tgt = null;
      tents.forEach(function (tt) {
        tt.glowT = tt.id === activeId ? 1 : (tt.id === hoverId ? 0.55 : 0);
        tt.glow += (tt.glowT - tt.glow) * (reduce ? 1 : 0.2);
        if (tt.id === activeId) tgt = tt; else if (!tgt && tt.id === hoverId) tgt = tt;
      });
      var ti = tgt && !reduce ? (tgt.id === activeId ? 1 : 0.55) : 0;
      if (tgt && !reduce) {
        spot.x += (tgt.c[0] - spot.x) * 0.18; spot.z += (tgt.c[2] - spot.z) * 0.18;
        spot.c = mix(spot.c, tgt.color, 0.15);
      }
      spot.i += (ti - spot.i) * (reduce ? 1 : 0.15);
 
      updateMatrices();
      var vp = new Float32Array(VP);
      gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.depthMask(true);
      gl.clearColor(FOG[0], FOG[1], FOG[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      // 0. langit
      gl.useProgram(PK); gl.uniform1f(uK.uT, t); gl.uniform1f(uK.uAsp, W / H);
      gl.bindBuffer(gl.ARRAY_BUFFER, sky.buf); attribs(1); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 8, 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.enable(gl.BLEND);
      // 1. permukaan padat
      gl.useProgram(PS); gl.uniformMatrix4fv(uS.uVP, false, vp);
      gl.uniform3f(uS.uCam, camPos[0], camPos[1], camPos[2]); gl.uniform3f(uS.uFog, FOG[0], FOG[1], FOG[2]);
      gl.uniform3f(uS.uSpot, spot.x, spot.r, spot.z); gl.uniform3f(uS.uSpotCol, spot.c[0], spot.c[1], spot.c[2]); gl.uniform1f(uS.uSpotI, spot.i);
      gl.uniform1f(uS.uGlow, 0); gl.uniform3f(uS.uTint, 1, 1, 1); gl.uniform1f(uS.uAlpha, 1); drawSolid(stat);
      // 2. bayangan lembut
      gl.depthMask(false); gl.polygonOffset(-2, -2);
      gl.useProgram(PB); gl.uniformMatrix4fv(uB.uVP, false, vp); drawBlobs(blobs);
      gl.polygonOffset(1, 1);
      // 3. alas penanda booth aktif/hover
      gl.useProgram(PS);
      tents.forEach(function (tt) {
        if (tt.glow < 0.02) return;
        gl.uniform1f(uS.uAlpha, tt.glow * (0.34 + 0.14 * Math.sin(t / 260))); gl.uniform1f(uS.uGlow, 0); drawSolid(tt.pad);
      });
      gl.depthMask(true); gl.uniform1f(uS.uAlpha, 1);
      // 4. tenda
      tents.forEach(function (tt) { gl.uniform1f(uS.uGlow, tt.glow); gl.uniform3fv(uS.uTint, tt.color); drawSolid(tt.batch); });
      // 5. garis
      gl.useProgram(PE); gl.uniformMatrix4fv(uE.uVP, false, vp); gl.uniform2f(uE.uRes, canvas.width, canvas.height);
      gl.depthMask(false);
      gl.uniform1f(uE.uW, 1 * DPR); gl.uniform4f(uE.uCol, 1, 1, 1, 0.07); drawLines(stat.grid);          // petak paving
      gl.uniform1f(uE.uW, 1.1 * DPR); gl.uniform4f(uE.uCol, .31, .34, .49, .65); drawLines(stat.fest);    // kabel lampu
      gl.depthMask(true);
      gl.uniform1f(uE.uW, 1.1 * DPR); gl.uniform4f(uE.uCol, ACCENT[0], ACCENT[1], ACCENT[2], 0.55); drawLines(stat.edge);   // tepi gedung
      gl.uniform1f(uE.uW, (W < 500 ? 1.1 : 1.5) * DPR); gl.uniform4f(uE.uCol, ACCENT[0], ACCENT[1], ACCENT[2], 0.45);
      tents.forEach(function (tt) { drawLines(tt.batch.edge); });
      // 6. titik cahaya (aditif)
      gl.depthMask(false); gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      gl.useProgram(PP); gl.uniformMatrix4fv(uP.uVP, false, vp); gl.uniform1f(uP.uT, t); gl.uniform1f(uP.uPx, canvas.height / (2 * Math.tan(FOV / 2)));
      drawPts(pts);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(true);
 
      compass.hidden = !!activeId;
      if (!activeId) compass.style.transform = 'rotate(' + cam.az + 'rad)';
      pins.forEach(function(pin,i) {
        var xy = project([RTH_X,3.42,RTH_STANDS[i].z]);
        pin.hidden = !!activeId || !xy || cam.el < .62 || xy[0]<13 || xy[0]>W-13 || xy[1]<13 || xy[1]>H-13;
        if (pin.hidden) return;
        pin.classList.toggle('align-end',xy[0] > W - 155);
        pin.classList.toggle('below',xy[1] < 60);
        pin.style.transform = 'translate(' + xy[0].toFixed(2) + 'px,' + xy[1].toFixed(2) + 'px) translate(-50%,-50%)';
      });
      tents.forEach(function (tt) {
        var p = project([tt.c[0],3.1,tt.c[2]]);
        tt.label.hidden = !!activeId || !p || p[0]<0 || p[0]>W || p[1]<0 || p[1]>H;
        if (tt.label.hidden) return;
        tt.label.style.transform = 'translate(' + p[0].toFixed(2) + 'px,' + p[1].toFixed(2) + 'px) translate(-50%,-50%)';
        tt.label.classList.toggle('on',tt.id === hoverId);
      });
      if (!reduce) requestDraw();
    }
    requestDraw();
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (e) {
        var was = visible; visible = e[0].isIntersecting;
        if (visible && !was) requestDraw();
      }, { threshold: 0.01 }).observe(box);
    }
 
    // ----- interaksi -----
    var ptrs = {}, moved = 0, lastPinch = 0, downPt = null, pending = null;
    function rel(e) { var r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
    function touch() { requestDraw(); ease = 0.14; }
    function setHover(id) { if (id !== hoverId) { requestDraw(); hoverId = id; box.classList.toggle('hover', !!id); if (opts.onHover) opts.onHover(id); } }
    box.addEventListener('pointerdown', function (e) {
      ptrs[e.pointerId] = { x: e.clientX, y: e.clientY, type: e.pointerType };
      pending = null;
      downPt = { label: e.target.closest(".ex3-lab")?.dataset.booth }; moved = 0;
      try { box.setPointerCapture(e.pointerId); } catch (er) {}
      box.classList.add('drag');
      var ids = Object.keys(ptrs);
      if (ids.length === 2) { downPt = null; var a = ptrs[ids[0]], b = ptrs[ids[1]]; lastPinch = Math.hypot(a.x - b.x, a.y - b.y); }
    });
    box.addEventListener('pointermove', function (e) {
      var p = ptrs[e.pointerId];
      if (!p) {
        if (e.pointerType === 'mouse') { var q = rel(e), t = pick(q[0], q[1], e.target.closest(".ex3-lab")?.dataset.booth); setHover(t ? t.id : null); }
        return;
      }
      var dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
      var ids = Object.keys(ptrs);
      if (ids.length >= 2) {
        var a = ptrs[ids[0]], b = ptrs[ids[1]], d = Math.hypot(a.x - b.x, a.y - b.y);
        if (lastPinch) { goal.dist *= lastPinch / d; clampGoal(); touch(); }
        lastPinch = d;
      } else if (moved > 4) {
        goal.az -= dx * 0.006; cam.az = goal.az;
        goal.el += dy * 0.005;
        clampGoal(); cam.el = goal.el; touch();
      }
    });
    function up(e) {
      var p = ptrs[e.pointerId]; delete ptrs[e.pointerId]; lastPinch = 0; box.classList.remove('drag');
      if (p && downPt && moved <= 6 && e.type === 'pointerup' && !Object.keys(ptrs).length) {
        var q = rel(e);
        pending = pick(q[0], q[1], downPt.label);

      }
    }
    box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up);
    box.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') setHover(null); });
    box.addEventListener('wheel', function (e) {
      if (e.metaKey) return;
      e.preventDefault(); goal.dist *= Math.exp(e.deltaY * 0.0025); clampGoal(); touch();
    }, { passive: false });
    // Wait for the tap's click before revealing the panel under the finger.
    box.addEventListener('click', function (event) {
      if (!pending || event.detail === 0) return;
      var id = pending.id;
      pending = null;
      select(id);
      opts.onSelect(id);
    });
 
    return {
      select: select,
      resize: resize,
      zoom: function (f) { goal.dist *= f; clampGoal(); touch(); },
      reset: function () { select(null); },
      count: tents.length
    };
  }
 
  window.Expo3D = { init: init };
})();
 