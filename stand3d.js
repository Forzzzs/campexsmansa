// Efek WebGL dari campexpurposes, booth3d.js @ 2ca6997.
// ============================================================
// CAMPUS EXPO — DENAH 3D v3 (WebGL murni, tanpa library)
// Dua deret tenda mengapit lapangan, di antara dua gedung sekolah.
// Klik tenda untuk melihat detail stand.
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

  // ---------- pembangun geometri ----------
  // Sepuluh angka per titik. Nilai emisi negatif memilih material.
  // 1 paving, 2 rumput, 3 kaca, 4 genteng, 5 kain, 6 kayu,
  // 7 seng, 8 daun, 9 cetakan, 10 cat lapangan.
  function Builder(){this.v=[];this.leaves=[];this.f=[];this.em=0;this.xf(0,0,0);}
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
  Builder.prototype.fline = function (a, b) { a = this.P(a); b = this.P(b); this.f.push(a[0], a[1], a[2], b[0], b[1], b[2]); };
  Builder.prototype.box = function (cx, cy, cz, sx, sy, sz, col) {
    var x0 = cx - sx / 2, x1 = cx + sx / 2, y0 = cy - sy / 2, y1 = cy + sy / 2, z0 = cz - sz / 2, z1 = cz + sz / 2, c = [cx, cy, cz], self = this;
    var p = [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]];
    [[0, 1, 2, 3], [5, 4, 7, 6], [4, 0, 3, 7], [1, 5, 6, 2], [3, 2, 6, 7], [4, 5, 1, 0]].forEach(function (f) {
      self.quad(p[f[0]], p[f[1]], p[f[2]], p[f[3]], col, c);
    });
  };
  // limas terpotong
  Builder.prototype.frustum = function (cx, y0, cz, sx, sz, h, tx, tz, col) {
    var b = [[cx - sx / 2, y0, cz - sz / 2], [cx + sx / 2, y0, cz - sz / 2], [cx + sx / 2, y0, cz + sz / 2], [cx - sx / 2, y0, cz + sz / 2]];
    var t = [[cx - tx / 2, y0 + h, cz - tz / 2], [cx + tx / 2, y0 + h, cz - tz / 2], [cx + tx / 2, y0 + h, cz + tz / 2], [cx - tx / 2, y0 + h, cz + tz / 2]];
    var c = [cx, y0 + h / 2, cz], self = this;
    for (var i = 0; i < 4; i++) {
      var j = (i + 1) % 4, k = (i === 2) ? 1.08 : (i === 0 ? 0.92 : 0.84);
      self.quad(b[i], b[j], t[j], t[i], shade(col, k), c);
    }
    self.quad(t[0], t[1], t[2], t[3], col, c);
  };
  // prisma segi-n
  Builder.prototype.prism = function (cx, y0, cz, r0, r1, h, n, col) {
    var c = [cx, y0 + h / 2, cz], self = this;
    for (var i = 0; i < n; i++) {
      var A = i / n * Math.PI * 2, B = (i + 1) / n * Math.PI * 2;
      var p0 = [cx + Math.cos(A) * r0, y0, cz + Math.sin(A) * r0], p1 = [cx + Math.cos(B) * r0, y0, cz + Math.sin(B) * r0];
      var q0 = [cx + Math.cos(A) * r1, y0 + h, cz + Math.sin(A) * r1], q1 = [cx + Math.cos(B) * r1, y0 + h, cz + Math.sin(B) * r1];
      self.quad(p0, p1, q1, q0, col, c);
      self.tri([cx, y0 + h, cz], q0, q1, col, c);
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
      }
      prev = [x, y];
    }
  };

  // ---------- isi adegan ----------
  var C = { pole: hex('#363637') };
  var TENT = { w: 3.68, d: 2.87, h: 2.07 };
  var FIELD_DEPTH = 27.6;
  var SCHOOL_Z = 18.9;
  var GARDEN_X = 19.5;
  var RTH_X = -18.1;
  var RTH_STANDS = [
    { name: 'Collab', z: -5.55, icon: '<circle cx="8" cy="8" r="3"/><path d="M2 20v-2a6 6 0 0 1 12 0v2M15 5a3 3 0 0 1 0 6m2 2a6 6 0 0 1 5 6v1"/>' },
    { name: 'Stand Foto', z: 5.55, icon: '<rect x="2" y="7" width="20" height="14" rx="3"/><path d="m7 7 2-4h6l2 4"/><circle cx="12" cy="14" r="4"/>' }
  ];
  // Tiga untai membentang di atas dua baris stand.
  var FIRST_ROW = -8.35, ROW_SPACING = 3.85;
  var STRANDS = [.5, 2.5, 4.5].map(function (i) { return FIRST_ROW + ROW_SPACING * i; }), WX = 14.7;
  var LAMPS = STRANDS.flatMap(function (z) { return [[-14.4,z],[14.4,z]]; });
  var SLOTS = window.EXPO.STANDS.map(function (stand) {
    var right = stand.side === 'right';
    return { x: right ? 12.7 : -12.7, z: FIRST_ROW + stand.row * ROW_SPACING, r: right ? -Math.PI / 2 : Math.PI / 2 };
  });
  var SPONSORS = [[-5.95,-11.55],[5.95,-11.55],[-5.95,11.25],[5.95,11.25]];

  // Papan bertekstur untuk dedaunan dan cetakan logo. Dua komponen normal
  // menyimpan koordinat tekstur pada permukaan ini.
  Builder.prototype.card = function (points, color, material, light) {
    var verts=material===-8?this.leaves:this.v, uv = [[0,1],[1,1],[1,0],[0,0]];
    var corners = points.map(this.P, this);
    [0,1,2,0,2,3].forEach(function (i) {
      var p=corners[i];
      verts.push(p[0],p[1],p[2],uv[i][0],uv[i][1],light,color[0],color[1],color[2],material);
    });
  };
  Builder.prototype.beam = function(a,d,r,color) {
    var axis = norm(sub(d,a)), u = norm(cross(axis,Math.abs(axis[1])>.96?[1,0,0]:[0,1,0])), v = cross(axis,u);
    var center=mix(a,d,.5);
    function corner(p,i) {
      return p.map(function(t,k){return t+r*(u[k]*(i===0||i===3?-1:1)+v[k]*(i<2?-1:1));});
    }
    for(var i=0;i<4;i++){
      var j=(i+1)%4;
      this.quad(corner(a,i),corner(d,i),corner(d,j),corner(a,j),color,center);
    }
  };

  function leaves(b,x,y,z,r,random,color,count) {
    // Sudut ranting bervariasi agar tajuk juga terlihat dari atas.
    for(var j=0;j<count;j++){
      var a=j*2.4+random()*.33, y0=(j+.5)/count, tilt=.17+y0*1.18;
      var radius=(.52+random()*.28)*r*Math.sqrt(1-y0*y0);
      var dx=Math.sin(a),dz=Math.cos(a), l=r*(.51+random()*.32);
      var px=x+dx*radius,pz=z+dz*radius,py=y+(y0-.44)*r*1.45;
      var depth=l*Math.sin(tilt),height=l*Math.cos(tilt);
      function pt(i,k){return [px+i*dz*l-k*dx*depth,py+k*height,pz-i*dx*l-k*dz*depth];}
      var brightness=.63+.36*y0+.19*(dz-dx)+.17*random();
      b.card([pt(-1,-1),pt(1,-1),pt(1,1),pt(-1,1)],color,-8,brightness);
    }
  }
  function tree(b,x,z,s,k) {
    var rng=mulberry((x*3207+z*751)|0), bark=hex('#68513a');
    var color=mix(hex('#306541'),hex('#708e38'),k);
    b.prism(x,.05,z,.18*s,.085*s,3.25*s,7,bark);
    for (var j=0;j<4;j++) {
      var a=j*2.4+k*4, p=[x+Math.sin(a)*s*.95,(2.75+rng()*.65)*s,z+Math.cos(a)*s*.95];
      b.beam([x,1.5*s,z],p,.061*s,bark);
      leaves(b,p[0],p[1],p[2],s*(.88+rng()*.4),rng,shade(color,.8+rng()*.2),9);
    }
    leaves(b,x,3.95*s,z,s*1.26,rng,color,15);
  }

  function palm(b,x,z,s,rng) {
    var y=s*4.6;
    b.prism(x,.04,z,.145*s,.09*s,y,10,hex('#786447'));
    for(var i=0;i<15;i++){
      var a=i*2.4,dx=Math.sin(a),dz=Math.cos(a),h=(.55+i*.072)*s,length=(2.5-i*.076)*s;
      var col=mix(hex('#2c6b3d'),hex('#94b646'),i/16);
      function at(t,v){
        var dist=length*t;
        return [x+dx*dist+dz*v,y+h*Math.sin(t*2.2)-s*1.41*t*t-Math.abs(v)*.76,z+dz*dist-dx*v];
      }
      for(var j=0;j<7;j++){
        var start=j/7,end=(j+1)/7;
        b.beam(at(start,0),at(end,0),.014*s,col);
        [-1,1].forEach(function(side){
          var width=s*side*(.08+.32*Math.sin((start+.1)*Math.PI))*(.84+.27*rng());
          b.tri(at(start,0),at(end,0),at(end+.08,width),shade(col,.8+.34*rng()),[x,y-4,z]);
          b.tri(at(start,0),at(end+.08,width),at(start+.075,width*.88),col,[x,y-4,z]);
        });
      }
    }
  }

  function landscape(b) {
    var rnd=mulberry(700), shrub=hex('#70933a'),kerb=hex('#d5cdb8');
    [-1,1].forEach(function(sign){
      b.box(15.34*sign,.08,0,.17,.13,27.64,kerb);
      // Pot dan trotoar di sisi lapangan.
      for(var j=-4;j<=4;j++){
        var z=j*5.35;
        if(Math.abs(j)>=4 || (sign>0 && Math.abs(j)<=2)){
          b.box(17.4*sign,.11,z,2.13,.18,5.12,kerb);
          b.em=-2;b.box(17.4*sign,.20,z,1.96,.05,4.92,hex('#738b40'));b.em=0;
          for(var t=0;t<4;t++){
            var shrubZ=z+t*1.07-1.6;
            b.prism(16.86*sign,.21,shrubZ,.31,.26,.49,7,hex('#527432'));
            leaves(b,16.86*sign,.577,shrubZ,.53,rnd,shade(shrub,.63+.46*rnd()),10);
          }
        }
        if(Math.abs(j)===4 || Math.abs(j)===2) palm(b,sign*(sign<0?20.1:17.45),z+.75,.96+rnd()*.13,rnd);
      }
      for(var i=-6;i<=6;i++){
        if(Math.abs(i)>=5) tree(b,sign*(23+rnd()*3),i*4.55,1.1+rnd()*.75,rnd());
        tree(b,sign*(30.6+rnd()*1.5),i*4.7+1.7,1.35+rnd()*.85,rnd());
      }
      for(i=-4;i<5;i++)tree(b,i*5.2,sign*(26+rnd()*2),.88+rnd()*.65,rnd());
      [-1,1].forEach(function(end){
        var x=sign*10.7,z=end*14.55;
        b.box(x,.21,z,7.8,.4,.9,kerb);
        b.box(x,.42,z,7.7,.06,.82,hex('#483d24'));
        for(var m=-4;m<=4;m++)leaves(b,x+m*.84,.8,z,.47,rnd,shade(shrub,.78+rnd()*.46),7);
        palm(b,x+sign*1.5,z,.96,rnd);
      });
    });
  }

  var TREES = (function () {
    var r = mulberry(21), a = [], z;
    for (z = -24; z <= 24; z += 5.2) {
      if (Math.abs(z) > 14.7) a.push([-GARDEN_X + r() * 1.4, z, 0.55 + r() * 0.2, r()]);
      if(Math.abs(z+1)>14 || Math.abs(z+1)<8.5) a.push([17.38 - r() * .29, z + 1, 0.54 + r() * 0.17, r()]);
    }
    [-12,-9,-2.45,2.45,9,12].forEach(function(z){
      a.push([RTH_X - 1.94, z, .48 + r() * .16, r()]);
    });
    return a;
  })();

  // Selasar gedung kelas menghadap ke lapangan. RTH menempati sisi barat.
  function classrooms(b,side) {
    var center = side < 0 ? -25.1 : 23.05;
    var plaster=hex('#b9e3ad'), mint=hex('#a0d492'), green=hex('#69ac77');
    var sill=hex('#548b5d'), ivory=hex('#e8e6d3'), glass=hex('#24383c');
    var tile=hex('#ad532f'), fascia=hex('#723b2b');
    b.xf(center,0,-side*Math.PI/2);
    b.box(0,2.74,-.78,31.2,5.48,5.03,plaster);
    b.box(0,.12,2.74,31.3,.23,2.22,hex('#cccabb'));
    b.box(0,2.73,2.62,31.4,.26,2.08,mint);
    b.box(0,2.59,3.48,31.4,.25,.37,green);
    b.box(0,5.44,2.7,31.5,.21,2.42,mint);
    for(var i=0;i<8;i++){
      var x=-13.65+3.90*i;
      for(var level=0;level<2;level++){
        var y=level*2.62+.23,dir=i%2?-1:1;
        var dx=x+dir*1.29,wx=x-dir*.52;
        b.box(dx,y+1.06,1.795,.98,2.12,.12,sill);
        b.box(dx,y+1.025,1.865,.84,2.05,.045,hex('#526553'));
        b.em=-3;
        b.box(dx,y+1.42,1.897,.66,.96,.025,glass);
        b.em=0;
        b.box(dx-dir*.3,y+.97,1.94,.12,.038,.07,ivory);
        b.box(wx,y+1.44,1.79,2.35,1.46,.12,sill);
        b.em=-3;
        b.box(wx,y+1.44,1.87,2.21,1.31,.06,glass);
        b.em=0;
        for(var j=-1;j<=1;j++)b.box(wx+.55*j,y+1.44,1.918,.044,1.32,.04,ivory);
        b.box(wx,y+1.8,1.92,2.21,.052,.05,ivory);
        b.box(wx,y+.70,1.90,2.48,.084,.34,green);
      }
      b.box(x,3.25,3.43,3.9,.8,.16,mint);
      b.box(x,3.7,3.43,3.9,.112,.25,green);
      b.box(x,4.98,3.52,3.76,.28,.23,sill);
      b.box(x,5.19,3.55,3.84,.12,.25,plaster);
    }
    for(i=-4;i<=4;i++){
      b.box(i*3.90,2.76,3.43,.265,5.48,.28,green);
      b.box(i*3.90,.38,3.43,.37,.55,.35,sill);
      b.box(i*3.90,2.44,3.43,.46,.23,.42,mint);
    }
    b.em=-4;
    b.frustum(0,5.54,0,32.3,8.02,2.32,26.1,.10,tile);
    b.em=0;
    b.box(0,7.91,0,26.24,.13,.2,shade(tile,1.12));
    b.box(0,5.49,3.96,32.3,.18,.1,fascia);
    [-1,1].forEach(function(sign) {
      b.beam([sign*16.12,5.57,3.99],[sign*13.03,7.90,0],.076,tile);
      b.beam([sign*16.12,5.57,-3.99],[sign*13.03,7.90,0],.076,tile);
      // Jendela tinggi di dinding ujung kelas.
      for (var floor=0;floor<2;floor++){
        var y=1.74+2.61*floor;
        b.box(15.635*sign,y,-.82,.09,1.22,2.93,green);
        b.em=-3;b.box(15.69*sign,y,-.82,.03,1.07,2.78,glass);b.em=0;
        for(var pane=-1;pane<=1;pane++){
          b.box(15.72*sign,y,-.82+pane*.694,.034,1.09,.052,ivory);
        }
        b.box(15.72*sign,y+.27,-.82,.04,.043,2.78,ivory);
        b.box(15.72*sign,y-.61,-.82,.28,.088,3.08,sill);
      }
      // Saluran air dan teritis genteng di atas koridor.
      b.prism(sign*11.88,.12,3.64,.061,.061,5.39,7,ivory);
      for(var k=1;k<4;k++)b.box(sign*11.88,k*1.54,3.64,.145,.068,.14,sill);
    });
    b.em=-4;
    b.quad([-15.83,4.93,4.26],[15.83,4.93,4.26],[15.83,5.44,3.49],[-15.83,5.44,3.49],tile,[0,4,3.5]);
    b.em=0;
    b.box(0,4.9,4.25,31.67,.099,.08,fascia);
    b.xf(0,0,0);
  }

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
        b.em=-3;
        b.box(x,y,2.7,2.23,1.38,.06,glass);
        b.em=0;
        b.box(x,y+.36,2.75,2.28,.054,.05,frame);
        [-.56,.56].forEach(function(off){b.box(x+off,y,2.75,.04,1.4,.05,frame);});
        b.box(x,y-.72,2.79,2.46,.064,.31,trim);
        b.box(x, y, 2.76, 0.06, 1.4, 0.05, frame);
      }
      if (bay !== 0) {
        b.box(x, 2.38, 3.47, 0.22, 4.76, 0.26, trim);
        b.box(x,2.58,3.46,3.24,.28,.15,paint);
        b.box(x,3.18,3.46,3.24,.108,.235,trim);
        for(var j=-6;j<=6;j++) b.box(x+j*.247,2.93,3.46,.1,.46,.09,trim);
      }
    }
  }

  function buildAula(b) {
    var lime = hex('#c4d75c'), wall = hex('#a5ca74'), canopy = hex('#394241');
    schoolWing(b, wall, hex('#8fb95f'));
    // Atap utama melengkung sepanjang sayap.
    b.xf(0, SCHOOL_Z, Math.PI / 2);
    b.em=-7;
    b.arch(0, 4.83, 0, 4.15, 1.6, 30.8, hex('#b4bf5b'), 32);
    b.em=0;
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
    b.box(0,5.47,4.49,4.56,1.24,.09,hex('#336ca1'));
    b.box(0,5.47,4.55,4.38,1.10,.04,hex('#7da9bc'));
    b.box(0,5.47,4.585,4.28,1,.04,hex('#236194'));
    [-1,1].forEach(function(side){
      b.beam([side*1.59,.78,7.68],[side*1.59,3.13,4.11],.052,hex('#a6ada6'));
      for(var i=0;i<3;i++){
        b.box(side*1.59,1.37+i*.51,6.5-i*.75,.064,.36,.064,hex('#778c68'));
      }
    });

    b.arch(0, 5.98, 3.05, 4.25, 2.45, 3.05, canopy, 28);
    b.arch(0, 5.98, 4.6, 3.55, 1.99, 0.12, hex('#dfd799'), 28);
    // Rangka depan di bawah kanopi lengkung.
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
    var mint = hex('#b8dfaf'), green = hex('#81c38b'), ivory = hex('#f0ebd9');
    schoolWing(b, mint, green);
    // Bidang genteng dengan bubungan di sepanjang gedung.
    var tile=hex('#bc5835');
    b.em=-4;
    b.frustum(0,4.82,0,31.2,8.3,2.73,26.9,.12,tile);
    b.em=0;
    b.box(0,7.58,0,27.1,.16,.24,tile);
    [-1,1].forEach(function(end){
      [-1,1].forEach(function(side){
        b.beam([end*15.58,4.85,side*4.14],[end*13.4,7.6,0],.095,tile);
      });
    });
    // Portal menjorok, bukaan teduh di bawah dan kisi kaca 4 x 3.
    [-1.91, 1.91].forEach(function (x) {
      b.box(x, 3.12, 4.45, 0.21, 6.24, 0.32, green);
    });
    b.box(0, 1.04, 2.82, 3.49, 2.07, 0.07, hex('#202b28'));
    b.box(0, 2.2, 3.75, 4.6, 0.36, 2.28, mint);
    b.box(0,4.14,4.66,3.49,3.73,.22,ivory);
    b.em=-3;b.box(0,3.87,4.79,3.22,2.89,.08,hex('#1b242d'));b.em=0;
    for (var column=-1;column<=1;column++)b.box(column*.81,3.87,4.85,.045,2.9,.045,ivory);
    [3.39,4.36].forEach(function (y) { b.box(0,y,4.85,3.23,.05,.045,ivory); });
    b.box(0,6.04,3.67,4.5,.104,2.38,ivory);
    b.box(0,6.12,3.67,4.54,.056,2.43,green);
  }

  function buildCourt(b) {
    var white = hex('#f5f3e9'), red = hex('#b33934'), yellow = hex('#f1d580');
    b.em=-10; b.box(0, .03, 0, 30, .026, FIELD_DEPTH, hex('#164886'));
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
    paint(0,0,.10,19.6,white,.058); b.em=0;
  }

  function buildGarden(b) {
    var stone = hex('#f5ebf4'), grass = hex('#84b58c');
    b.em=-1; b.box(RTH_X,.04,0,6.16,.04,FIELD_DEPTH,hex('#b9a59e'));b.em=0;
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
      canopy(b,1.98,1.86,2.59,hex('#d8dde4'));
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
    b.em=-2;b.box(0,-.52,0,480,1,480,hex('#79934e'));
    b.em=-1;b.box(0,-.48,0,46,1,55,hex('#cfc9be'));b.em=0;

    buildCourt(b);
    return b;
  }
  function sponsor(point) {
      var b=new Builder();
      b.xf(point[0], point[1], point[1]>0 ? Math.PI : 0);
      var frame = hex('#8996ad'), silver = hex('#c7d2df');
      b.box(0,.48,.8,2.9,.96,.68,silver);
      b.box(0,.99,.8,3.04,.10,.75,frame);
      b.box(0,1.08,-1.4,3,2.16,.08,silver);
      [-1.46,1.46].forEach(function(x) {
        [-1.4,1.4].forEach(function(z){b.box(x,1.15,z,.095,2.3,.095,frame);});
      });
      b.box(0,2.24,0,3.4,.2,3.4,hex('#ffffff'));
      canopy(b,1.75,1.75,2.44,hex('#f0ece1'));
      plant(b,1.24,.05,1.24,.68,mulberry(143));
      return b;
  }
  function school(){
    var b=new Builder();
    landscape(b);
    classrooms(b,-1);classrooms(b,1);
    [-GARDEN_X, GARDEN_X].forEach(function (x) {
      b.em=-1; b.box(x, 0.031, 0, 6.2, 0.02, 54, hex('#c6c4b9')); b.em=0;
    });
    buildGarden(b);
    TREES.forEach(function (t) { tree(b, t[0], t[1], t[2], t[3]); });

    b.xf(0, -SCHOOL_Z, 0);
    buildOsis(b);
    b.xf(0, SCHOOL_Z, Math.PI);
    buildAula(b);
    b.xf(0, 0, 0);

    return b;
  }
  function lights(){
    var b=new Builder();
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
        if(i%2===1){
          b.box(px2,py-.05,zz,.068,.1,.068,C.pole);
          b.em=1;b.prism(px2,py-.185,zz,.052,.084,.088,7,hex('#ffdb8b'));b.em=0;
        }
        prev = [px2, py, zz];
      }
    });

    return b;
  }

  // bayangan lembut: [cx, cz, lebar, panjang, alpha, bentuk]
  function buildBlobs() {
    var a = [], y = 0.072;
    function blob(cx, cz, sx, sz, al) {
      var q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(function (k) { return [cx + k[0] * sx / 2, y, cz + k[1] * sz / 2, k[0], k[1], al]; });
      [0, 1, 2, 0, 2, 3].forEach(function (i) { a.push.apply(a, q[i]); });
    }
    SLOTS.forEach(function (s) {
      var rot = Math.abs(Math.sin(s.r)) > 0.5, sx = (rot ? TENT.d : TENT.w) + 1.3, sz = (rot ? TENT.w : TENT.d) + 1.3;
      blob(s.x, s.z, sx, sz, 0.31);
    });
    SPONSORS.forEach(function(p){ blob(p[0]+.45,p[1]-.3,5.2,5.2,.44); });
    blob(0,13.6,5,6,.35);
    RTH_STANDS.forEach(function(stall){ blob(RTH_X+.4,stall.z-.3,5,5,.42); });
    TREES.forEach(function (t) { var r = 2.9*t[2]; blob(t[0],t[1],r*2,r*2,.29); });
    [-1,1].forEach(function(k){blob(0,k*16,38,8,.44);});
    return a;
  }

  // Tenda lipat terbuka. Terpal tegang di sepanjang jahitan dan turun di tengah sisi.
  function canopy(b,w,d,y,col) {
    var corners=[[-w,-d],[w,-d],[w,d],[-w,d]];
    var trim=mix(col,[1,1,1],.55),rise=.51*w;
    corners.forEach(function(p,side){
      var q=corners[(side+1)%4];
      function roof(u,t){
        var sag=Math.sin(u*Math.PI)*(1-t), scale=1-.992*t;
        return [scale*(p[0]+u*(q[0]-p[0])),y+rise*(.58*t+.42*t*t*t)-sag*(.034+.24*t),scale*(p[1]+u*(q[1]-p[1]))];
      }
      b.em=-5;
      for(var i=0;i<10;i++){
        var a=i/10,c=(i+1)/10;
        for(var j=0;j<7;j++){
          var t=j/7,t1=(j+1)/7;
          b.quad(roof(a,t),roof(c,t),roof(c,t1),roof(a,t1),col,[0,1,0]);
        }
        var r=roof(a,0),s=roof(c,0);
        function hem(v){return [v[0],v[1]-.235,v[2]];}
        b.quad(r,s,hem(s),hem(r),shade(col,.9),[0,y,0]);
        b.beam(hem(r),hem(s),.009,trim);
      }
      for(j=0;j<7;j++)b.beam(roof(0,j/7),roof(0,(j+1)/7),.011,trim);
      b.em=0;
      // Engsel dan gunting aluminium pada keempat sisi.
      var alloy=hex('#d7dbe0'),joint=hex('#4e4c49');
      function rail(u,h) {
        return [.952*(p[0]+(q[0]-p[0])*u),y+h,.952*(p[1]+(q[1]-p[1])*u)];
      }
      for(j=0;j<4;j++){
        b.beam(rail(j/4,-.31),rail((j+1)/4,-.045),.016,alloy);
        b.beam(rail(j/4,-.045),rail((j+1)/4,-.31),.016,alloy);
        var hinge=rail(j/4,-.31);
        b.box(hinge[0],hinge[1],hinge[2],.069,.065,.069,joint);
      }
    });
    b.prism(0,y+rise-.008,0,.039,.018,.037,8,col);
  }


  function plant(b,x,y,z,size,rnd){
    var pot=hex('#f5ecd9');
    b.prism(x,y,z,size*.16,size*.225,size*.4,12,pot);
    b.prism(x,y+.365*size,z,.238*size,.238*size,.058*size,12,pot);
    b.prism(x,y+.42*size,z,.204*size,.204*size,.01*size,12,hex('#534036'));
    for(var i=0;i<17;i++){
      var a=i*2.4,dx=Math.sin(a),dz=Math.cos(a),h=size*(.45+.7*rnd()),length=size*(.49-i*.022);
      var color=mix(hex('#236348'),hex('#91b34a'),rnd());
      function at(t,v){
        return [x+dx*length*t+dz*v,y+.39*size+h*(1.65*t-.8*t*t)-Math.abs(v)*.52,z+dz*length*t-dx*v];
      }
      for(var j=0;j<4;j++){
        var t=j*.25,k=t+.25;
        for(var side=-1;side<=1;side+=2){
          var w=.095*size*side;
          b.quad(at(t,0),at(k,0),at(k,w*Math.sin(k*Math.PI)),at(t,w*Math.sin(t*Math.PI)),color,[x,y,z]);
        }
      }
    }
  }
  // Penampang elips untuk pakaian dan kepala penjaga.
  function profile(b,x,y,z,rings,color,n) {
    var last;
    rings.forEach(function(r){
      var next=[];
      for(var i=0;i<n;i++){
        var a=i*2*Math.PI/n;
        next.push([x+Math.sin(a)*r[1],y+r[0],z+Math.cos(a)*r[2]+(r[3]||0)]);
      }
      if(last){
        var mid=[x,y+(last[0][1]-y+r[0])*.5,z+(r[3]||0)];
        for(i=0;i<n;i++){
          var k=(i+1)%n;
          b.quad(last[i],last[k],next[k],next[i],color,mid);
        }
      }
      last=next;
    });
  }

  function chair(b,x,z) {
    var oak=hex('#b6834f'),frame=hex('#4a4140');
    [-1,1].forEach(function(side){
      b.box(x+side*.208,.305,z+.18,.031,.49,.031,frame);
      b.box(x+side*.208,.505,z-.18,.031,.89,.031,frame);
      b.box(x+side*.208,.224,z,.024,.024,.38,frame);
    });
    b.box(x,.53,z,.49,.061,.443,oak);
    b.box(x,.88,z-.188,.49,.19,.051,oak);
  }

  function host(b,x,z,col,scarf,sitting,skin,shirt) {
    var navy=hex('#24324a'),hair=hex('#2a2021'),shoe=hex('#292636'),white=hex('#f8f4e9');
    var waist=sitting ? .56 : .924;
    if(sitting)chair(b,x,z);
    [-1,1].forEach(function(s){
      var foot=x+s*.119;
      b.box(foot,.111,z+(sitting ? .355 : .039),.123,.107,.254,shoe);
      b.box(foot,.07,z+(sitting ? .355 : .039),.131,.034,.263,white);
      if(sitting){
        b.beam([foot,.18,z+.325],[foot,.604,z+.335],.073,navy);
        b.beam([foot,.604,z+.34],[foot,.612,z-.073],.082,navy);
      }else{
        b.beam([foot,.13,z],[x+s*.095,.979,z],.082,navy);
      }
    });
    profile(b,x,waist,z,[[-.038,.186,.13],[.143,.172,.124],[.405,.198,.128],[.493,.215,.106],[.555,.082,.082]],shirt,9);
    b.prism(x,waist+.52,z,.067,.064,.12,8,skin);
    var head=waist+.567;
    if(scarf){
      profile(b,x,head,z,[[-.154,.173,.15],[-.016,.14,.143],[.16,.136,.15],[.26,.106,.116],[.29,.008,.01]],navy,10);
    }
    var faceZ=z+(scarf ? .068 : 0);
    profile(b,x,head,faceZ,[[.012,.043,.055,.033],[.056,.087,.093,.022],[.135,.111,.118],[.212,.106,.103],[.249,.047,.041]],skin,11);
    if(!scarf){
      profile(b,x,head,z,[[.138,.111,.096,-.044],[.205,.127,.134,-.012],[.267,.096,.102],[.298,.006,.012,.034]],hair,10);
      b.beam([x-.089,head+.181,z+.085],[x+.071,head+.224,z+.097],.021,hair);
    }
    [-1,1].forEach(function(s){
      b.box(x+s*.044,head+.133,faceZ+.111,.016,.018,.01,hair);
      b.beam([x+s*.038,head+.075,faceZ+.106],[x,head+.064,faceZ+.119],.004,hex('#964633'));
      var arm=x+s*.192,elbow=[x+s*.254,waist+.227,z+.061];
      b.beam([arm,waist+.458,z],elbow,.065,shirt);
      b.prism(elbow[0],elbow[1]-.053,elbow[2],.05,.063,.089,7,shirt);
      var hand=[x+s*.144,waist+(sitting ? .312 : .178+.021*s),z+(sitting ? .495 : .258)];
      b.beam(elbow,hand,.051,scarf?shirt:skin);
      profile(b,hand[0],hand[1],hand[2],[[-.045,.027,.028],[-.014,.049,.055],[.034,.04,.043],[.045,.01,.027]],skin,6);
      b.beam([x+s*.104,waist+.529,z+.113],[x,waist+.279,z+.147],.011,col);
    });
    if(!sitting){
      b.box(x,waist+.183,z+.238,.296,.208,.026,navy);
      b.box(x,waist+.186,z+.255,.267,.188,.009,white);
      b.box(x,waist+.199,z+.262,.235,.128,.004,col);
      b.box(x,waist+.275,z+.269,.085,.028,.012,navy);
    }
    b.box(x,waist+.271,z+.145,.096,.134,.013,col);
    b.box(x,waist+.278,z+.155,.079,.094,.008,white);
  }

  function desk(b,x,z,wood) {
    var frame=hex('#504039');
    [-1,1].forEach(function(side){
      [-.217,.217].forEach(function(offset){
        b.box(x+side*.51,.437,z+offset,.038,.77,.038,frame);
      });
      b.box(x+side*.51,.218,z,.036,.036,.461,frame);
    });
    b.em=-6;
    b.box(x,.808,z,1.169,.059,.593,wood);
    b.box(x,.695,z+.222,1.074,.177,.048,shade(wood,.83));
    b.box(x,.586,z,1.075,.042,.484,shade(wood,.68));
    b.em=0;
  }

  function buildTent(tx, tz, rot, col) {
    var b=new Builder(),w=TENT.w,d=TENT.d,h=TENT.h;
    var rnd=mulberry((tx*53+tz*1000)|0),row=Math.round((tz-FIRST_ROW)/ROW_SPACING);
    var cream=hex('#fffaf0'),metal=hex('#dce0e5'),oak=hex('#b98149'),dark=hex('#2a2e35');
    var accent=shade(col,.67);
    b.xf(tx,tz,rot);
    [-1,1].forEach(function(side){
      var x=side*1.776;
      [-1.368,1.368].forEach(function(z){
        b.box(x,.697,z,.043,1.307,.043,metal);
        b.box(x,1.827,z,.056,1.135,.056,metal);
        b.box(x,.071,z,.131,.036,.131,dark);
        b.box(x,1.284,z,.071,.079,.071,dark);
        b.box(x,2.079,z,.079,.118,.079,dark);
      });
      b.beam([x,2.3,0],[0,2.89,0],.023,metal);
    });
    canopy(b,1.873,1.438,2.395,col);

    // Dua meja kelas berjajar, masing-masing dengan satu kursi.
    desk(b,-.591,.695,oak);
    desk(b,.591,.695,shade(oak,.97));
    chair(b,.65,-.297);
    b.box(0,.558,1.002,.792,.523,.018,col);
    b.box(0,.578,1.015,.70,.456,.01,cream);
    b.card([[-.112,.393,1.026],[.112,.393,1.026],[.112,.764,1.026],[-.112,.764,1.026]],cream,-9,1);
    var shadeA=mix(hex('#bf8056'),hex('#edb98c'),rnd());
    var shadeB=mix(hex('#ca916e'),hex('#f1bb93'),rnd());
    var swap=(row+(tx>0?1:0))%2;
    host(b,-.51,.014,col,!!swap,true,shadeA,swap?hex('#f5f2e9'):hex('#304565'));
    host(b,.367,.092,col,!swap,false,shadeB,swap?mix(col,dark,.55):cream);

    // Laptop, brosur, botol minum, dan alat tulis.
    var lx=-.742;
    b.box(lx,.853,.698,.416,.03,.295,metal);
    b.box(lx,.873,.661,.39,.011,.145,dark);
    b.box(lx,1.006,.552,.423,.276,.027,dark);
    b.em=.66;b.box(lx,1.008,.569,.39,.244,.008,col);b.em=0;
    b.card([[lx-.043,.938,.575],[lx+.043,.938,.575],[lx+.043,1.08,.575],[lx-.043,1.08,.575]],cream,-9,1);
    for(var j=0;j<3;j++){
      b.box(-.148,.845+j*.019,.724,.206,.017,.279,cream);
      b.box(-.148,.855+j*.019,.724,.206,.004,.279,col);
    }
    b.box(.809,.855,.776,.396,.036,.145,metal);
    for(j=0;j<2;j++){
      var pos=.721+.177*j;
      b.box(pos,1.016,.762,.164,.30,.04,cream);
      b.box(pos,1.06,.785,.144,.18,.01,j?col:accent);
      b.box(pos,.924,.786,.12,.017,.01,accent);
    }
    b.prism(-1.028,.838,.676,.051,.049,.218,10,hex('#638aa1'));
    b.prism(-1.028,1.056,.676,.05,.05,.034,10,dark);
    b.prism(.302,.838,.752,.053,.057,.133,8,accent);
    for(j=-1;j<=1;j++){
      b.beam([.30+.02*j,.91,.75],[.30+.048*j,1.058+.02*rnd(),.75],.008,j?dark:cream);
    }
    plant(b,1.421,.051,.754,.772,rnd);
    plant(b,-1.055,.837,.863,.197,rnd);

    // kotak pilih (AABB dunia)
    var cs = [[-w / 2, 0, -d / 2], [w / 2, 0, d / 2], [-w / 2, h + 1.3, -d / 2], [w / 2, h + 1.3, d / 2]].map(function (q) { return b.P(q); });
    var mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
    cs.forEach(function (q) { for (var k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], q[k]); mx[k] = Math.max(mx[k], q[k]); } });
    // alas penanda
    var pd = new Builder(), pw = w + .16, pdp = d + .29, py = 0.078;
    pd.xf(tx, tz, rot);
    pd.quad([-pw / 2, py, -pdp / 2], [pw / 2, py, -pdp / 2], [pw / 2, py, pdp / 2], [-pw / 2, py, pdp / 2], col, [0, -3, 0]);
    return { v:b.v, pad:pd, min: mn, max: mx, c: [(mn[0] + mx[0]) / 2, 0, (mn[2] + mx[2]) / 2] };
  }

  // ---------- shader ----------
  var FPREC = '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n';
  // langit pagi
  var SVS = 'attribute vec2 aQ;varying vec2 vUv;void main(){vUv=aQ*.5+.5;gl_Position=vec4(aQ,.999,1.);}';
  var SFS = FPREC + `
    varying vec2 vUv;
    void main(){
      vec3 sky=mix(vec3(1.,.969,.89),vec3(.53,.765,.93),smoothstep(.28,.98,vUv.y));
      gl_FragColor=vec4(mix(sky,vec3(1.,.97,.87),.25*(1.-vUv.x)),1.);
    }`;
  var VS = `
    attribute vec3 aPos,aCol,aNor;
    attribute float aEm;
    uniform mat4 uVP;
    varying vec3 vCol,vNor,vPos;
    varying float vEm;
    void main(){
      vCol=aCol;vNor=aNor;vPos=aPos;vEm=aEm;
      gl_Position=uVP*vec4(aPos,1.);
    }`;
  // Seluruh objek tetap di tempat. Proyeksi matahari cukup dirender sekali.
  var shadowProjection = `
    const vec2 sunSlope=vec2(.72,-.53);
    vec2 sunlight(vec3 p){return (p.xz+p.y*sunSlope)/72.+.5;}
  `;
  var lightVS = `
    attribute vec3 aPos,aNor;
    attribute float aEm;
    varying vec2 uv;
    varying float height;
    ` + shadowProjection + `
    void main(){
      uv=aEm < -7.5 && aEm > -8.5 ? aNor.xy:vec2(-1.);
      height=clamp(aPos.y/16.,0.,1.);
      gl_Position=vec4(sunlight(aPos)*2.-1.,1.-height*2.,1.);
    }`;
  var lightFS = FPREC + `
    varying vec2 uv;
    varying float height;
    uniform sampler2D uLeaf;
    void main(){
      if(uv.x>=0. && texture2D(uLeaf,uv).a<.45) discard;
      float h=height*255.;
      gl_FragColor=vec4(floor(h)/255.,fract(h),0.,1.);
    }`;
  var leafFS = FPREC + `
    varying vec3 vCol,vNor,vPos;
    uniform vec3 uCam;
    uniform sampler2D uDepth,uLeaf;
    ` + shadowProjection + `
    void main(){
      vec4 t=texture2D(uLeaf,vNor.xy);
      if(t.a<.42)discard;
      float height=dot(texture2D(uDepth,sunlight(vPos)).rg,vec2(16.,16./255.));
      float shadow=smoothstep(.085,.46,height-vPos.y);
      vec3 color=vCol*vNor.z*min(t.rgb/t.a,vec3(1.));
      color*=mix(vec3(1.21,1.22,1.14),vec3(.77,.86,.91),shadow);
      float fog=smoothstep(19.,118.,length(vPos-uCam))*.108;
      float rim=smoothstep(27.,37.,max(abs(vPos.x),abs(vPos.z)));
      gl_FragColor=vec4(mix(color,vec3(.84,.915,.965),min(1.,fog+rim)),1.);
    }`;
  var FS = FPREC + `
    varying vec3 vCol,vNor,vPos;
    varying float vEm;
    uniform float uGlow,uAlpha,uTexel;
    uniform vec3 uCam,uTint;
    uniform sampler2D uDepth,uNoise,uLogo;
    ` + shadowProjection + `
    float sun(vec3 p,vec3 n) {
      if(uTexel==0.) return 1.;
      vec2 uv=sunlight(p + n*.037);
      if(uTexel<0.){
        float elevation=dot(texture2D(uDepth,uv).rg,vec2(16.,16./255.));
        return 1.-smoothstep(.045,.115,elevation-p.y);
      }
      float shade=0.;
      for(int i=-1;i<=1;i++){
        for(int j=-1;j<=1;j++){
          vec2 tap=vec2(float(i),float(j))*uTexel;
          float h=dot(texture2D(uDepth,uv+tap).rg,vec2(16.,16./255.));
          shade+=smoothstep(.033,.119,h-p.y);
        }
      }
      return 1.-shade/9.;
    }
    float noise(vec2 p){return texture2D(uNoise,p/256.).r-.5;}
    float surface(vec2 p){return noise(p*1.7)*.088+noise(p*7.)*.085+noise(p*39.)*.17+noise(p*104.)*.13;}
    void main(){
      vec3 n=normalize(vNor),albedo=vCol;
      vec3 view=normalize(uCam-vPos),light=normalize(vec3(-sunSlope.x,1.,-sunSlope.y));
      vec2 p=vPos.xz;
      float m=floor(-vEm+.5),ao=1.,gloss=.0;
      if(m==9.){
        vec4 tex=texture2D(uLogo,vNor.xy);
        if(tex.a<.48)discard;
        n=vec3(-sign(vPos.x),0.,0.);
        albedo=tex.rgb;
      }else if(m==10.){
        float rough=surface(p)*.84+.09*noise(p*.59);
        albedo=albedo*(1.+rough)+vec3(.022,.026,.028)*smoothstep(.04,.17,rough);
        gloss=.05;
      }else if(m==1.){
        vec2 tiles=p*vec2(1.55,3.1);
        tiles.x+=.5*mod(floor(tiles.y),2.);
        vec2 f=abs(fract(tiles)-.5);
        float line=smoothstep(.456,.5,max(f.x,f.y));
        albedo*=1.+surface(p)*.65+noise(floor(tiles)*3.3)*.09-line*.13;
      }else if(m==2.){
        albedo*=1.+surface(p)*2.+.3*noise(p*.62);
      }else if(m==3.){
        vec3 r=reflect(-view,n);
        float sky=smoothstep(-.16,.38,r.y+noise(p*1.5)*.08);
        albedo=mix(albedo,vec3(.63,.79,.87),.48*sky+.16*noise(p*1.3));
        gloss=.38;
      }else if(m==4.){
        vec2 q=vec2(abs(n.x)>abs(n.z)?p.y:p.x,vPos.y)*vec2(4.6,5.6);
        float hump=sin(6.283*q.x);
        albedo*=.94+.105*hump-.145*smoothstep(.77,1.,fract(q.y))+.13*noise(floor(q)*5.13)+surface(p)*.43;
      }else if(m==5.){
        albedo*=1.+.018*sin(43.*(p.x+p.y)+6.*vPos.y)+.21*surface(p);
        gloss=.04;
      }else if(m==6.){
        albedo*=1.+.27*noise(vec2(p.x+p.y,vPos.y)*vec2(91.,4.))+.6*surface(p);
      }else if(m==7.){
        float ridge=sin(6.283*p.x*4.4);
        albedo*=.96+.078*ridge+.62*surface(p);
        gloss=.17;
      }else{
        ao=mix(.77,1.,smoothstep(.06,.85,vPos.y));
      }
      float s=sun(vPos,n);
      float diffuse=max(0.,dot(n,light));
      vec3 ambient=mix(vec3(.42,.38,.37),vec3(.67,.745,.84),n.y*.5+.5);
      vec3 direct=vec3(.54,.46,.34)*diffuse;

      if(m==9.)ambient+=vec3(.23);
      float shine=pow(max(dot(reflect(-light,n),view),0.),17.);
      if(abs(p.x)>18.65 && abs(p.x)<28.9 && abs(p.y)<15.9 && vPos.y<5.46){
        float wallX=abs(p.x)-(p.x>0.?19.1:21.15);
        ao*=1.-.34*smoothstep(.3,2.13,wallX);
        ao*=1.-.24*smoothstep(1.45,2.62,mod(vPos.y,2.62));
      }
      if(abs(p.y)>13.8 && abs(p.y)<23. && abs(p.x)<15.2 && vPos.y<4.82){
        float height=mod(vPos.y,2.39);
        float eave=smoothstep(1.2,2.39,height);
        ao*=1.-.25*eave*smoothstep(14.85,16.25,abs(p.y));
      }
      vec3 color=albedo*(ambient*ao+direct*s)+gloss*shine*s;
      if(abs(vPos.x)>10.7 && abs(vPos.x)<14.35 && abs(vPos.z)<12.8 && vPos.y<2.08){
        float z=mod(vPos.z+10.275,3.85)-1.925;
        float x=12.7-abs(vPos.x),y=vPos.y;
        float counter=1.-smoothstep(.018,.36,length(max(vec2(abs(z)-1.12,abs(x-.677)-.255),0.)));
        float floorShade=exp(-7.5*abs(y-.05));
        float light=exp(-.75*((x-.3)*(x-.3)+z*z));
        color+=albedo*light*vec3(.19,.158,.125);
        color*=1.-floorShade*(.35*counter+.065);

        if(m==9.)color=mix(color,albedo,.64);
      }
      color=mix(color,albedo*1.15,clamp(vEm,0.,1.));
      color=mix(color,uTint,uGlow*.054);
      float farDist=length(uCam-vPos);
      float fog=smoothstep(19.,118.,farDist)*.108;
      float rim=smoothstep(27.,37.,max(abs(p.x),abs(p.y)));
      color=mix(color,vec3(.84,.915,.965),min(1.,fog+rim));
      gl_FragColor=vec4(color,uAlpha);
    }`;
  function foliage() {
    var c=document.createElement('canvas'),rng=mulberry(1046);
    c.width=c.height=256;
    var g=c.getContext('2d');
    // Cabang, ranting, dan daun digambar sekali untuk semua tajuk.
    function twig(x,y,a,r,level) {
      var dx=Math.cos(a),dy=Math.sin(a),x2=x+dx*r,y2=y+dy*r;
      g.beginPath();g.moveTo(x,y);g.lineTo(x2,y2);
      g.lineWidth=level*.56+.46;g.strokeStyle='#717171';g.stroke();
      if(level>0){
        for(var j=-1;j<=1;j++){
          twig(x2,y2,a+j*(.53+.48*rng())+.35*(rng()-.5),r*(.54+.19*rng()),level-1);
        }
      }else{
        var brightness=.82-y2/660+rng()*.33;
        for(var i=0;i<12;i++){
          var k=Math.min(255,Math.round(243*(brightness+rng()*.33)));
          g.fillStyle='rgb('+k+','+k+','+k+')';
          g.beginPath();g.ellipse(x2+rng()*28-14,y2+rng()*24-12,3+3.7*rng(),1.2+rng()*1.5,a+1.88*(rng()-.5),0,Math.PI*2);g.fill();
        }
      }
    }
    for(var j=0;j<14;j++){
      twig(128,128,2.4*j,30+14*rng(),3);
      twig(128,128,2.4*j+1,11+16*rng(),2);
    }
    return c;
  }

  // garis tepi tebal (kuad di ruang layar)
  var EVS = 'attribute vec3 aA;attribute vec3 aB;attribute vec2 aK;uniform mat4 uVP;uniform vec2 uRes;uniform float uW;varying float vD;' +
    'void main(){vec4 pa=uVP*vec4(aA,1.);vec4 pb=uVP*vec4(aB,1.);' +
    'vec2 sa=pa.xy/pa.w*uRes*.5;vec2 sb=pb.xy/pb.w*uRes*.5;vec2 d=sb-sa;float l=length(d);d=l>.0001?d/l:vec2(1.,0.);' +
    'vec2 n=vec2(-d.y,d.x);vec4 p=mix(pa,pb,aK.x);p.xy+=n*aK.y*(uW/uRes)*p.w;p.z-=.0006*p.w;vD=p.w;gl_Position=p;}';
  var EFS = 'precision mediump float;uniform vec4 uCol;varying float vD;' +
    'void main(){float k=clamp(1.-(vD-45.)/150.,.2,1.);gl_FragColor=vec4(uCol.rgb,uCol.a*k);}';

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
    var box = opts.container, stands = opts.stands;
    var canvas = document.createElement('canvas');
    var gl = canvas.getContext('webgl', { antialias: true, alpha: false, powerPreference: 'high-performance' }) || canvas.getContext('experimental-webgl');
    if (!gl) throw new Error('WebGL tidak tersedia');
    box.classList.add('ex3'); box.innerHTML = ''; box.appendChild(canvas);

    var PS = program(gl, VS, FS, ['aPos', 'aNor', 'aCol', 'aEm']);
    var PL = program(gl, VS, leafFS, ['aPos','aNor','aCol','aEm']);
    var PE = program(gl, EVS, EFS, ['aA', 'aB', 'aK']);

    var PB = program(gl, BVS, BFS, ['aP', 'aU']);
    var PK = program(gl, SVS, SFS, ['aQ']);
    function U(p, names) { var o = {}; names.forEach(function (n) { o[n] = gl.getUniformLocation(p, n); }); return o; }
    var uS = U(PS, ['uVP','uGlow','uTint','uAlpha','uCam','uDepth','uNoise','uLogo','uTexel']);
    var uL=U(PL,['uVP','uCam','uLeaf','uDepth']);
    var uE = U(PE, ['uVP', 'uRes', 'uW', 'uCol']);

    var uB = U(PB, ['uVP']);

    var FOG = [.84,.915,.965];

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
    function mkBatch(g) { var o = mkBuf(g.v, 10); if(g.f && g.f.length)o.fest=lineBuf(g.f); return o; }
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

    function drawBlobs(b) {
      gl.bindBuffer(gl.ARRAY_BUFFER, b.buf); attribs(2);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
      gl.drawArrays(gl.TRIANGLES, 0, b.n);
    }

    var sky = mkBuf([-1, -1, 3, -1, -1, 3], 2);
    function campusBuffers(){
      var campus=school();
      return { building:mkBatch(campus), leaves:mkBuf(campus.leaves,10) };
    }
    var grounds=mkBatch(buildStatic()), stat=campusBuffers();
    var sponsorTents=SPONSORS.map(function(p){return mkBatch(sponsor(p));});
    var lamps=mkBatch(lights()), blobs=mkBuf(buildBlobs(),6);
    var tents = stands.slice(0, SLOTS.length).map(function (bo, i) {
      var s = SLOTS[i], col = hex(bo.color || '#6154c5'), t = buildTent(s.x, s.z, s.r, col);
      return { id: bo.id, name: bo.name, rot: s.r, color: col, hexColor: bo.color, ink: bo.ink, batch: mkBatch(t), pad: mkBatch(t.pad), min: t.min, max: t.max, c: t.c, glow: 0, glowT: 0, label: null };
    });
    function texture(unit, source) {
      gl.activeTexture(gl.TEXTURE0+unit);
      var tex=gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D,tex);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,unit===1?gl.REPEAT:gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,unit===1?gl.REPEAT:gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,unit===0?gl.NEAREST:gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,unit===0?gl.NEAREST:gl.LINEAR);
      if(source){
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);
        gl.generateMipmap(gl.TEXTURE_2D);
      }
      return tex;
    }
    texture(1);
    var noiseData=new Uint8Array(256*256),rng=mulberry(111);
    for(var i=0;i<noiseData.length;i++)noiseData[i]=Math.floor(rng()*256);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE,256,256,0,gl.LUMINANCE,gl.UNSIGNED_BYTE,noiseData);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
    texture(2,foliage());
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
    var print=document.createElement('canvas');
    print.width=128; print.height=256;
    var logo=texture(3,print),mark=new Image();
    mark.onload=function(){
      print.getContext('2d').drawImage(mark,0,0,128,256);
      gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,logo);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,print);
      gl.generateMipmap(gl.TEXTURE_2D); requestDraw();
    };
    mark.src='assets/mark.webp';

    function bakeShadows(){
      var size=Math.min(box.clientWidth<690?1024:2048,gl.getParameter(gl.MAX_TEXTURE_SIZE),gl.getParameter(gl.MAX_RENDERBUFFER_SIZE));
      var target=texture(0),fb=gl.createFramebuffer(),depth=gl.createRenderbuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
      gl.bindRenderbuffer(gl.RENDERBUFFER,depth);
      gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,size,size);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,size,size,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
      gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,target,0);
      if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE) {
        var light=program(gl,lightVS,lightFS,['aPos','aNor','aCol','aEm']);
        gl.useProgram(light);gl.uniform1i(gl.getUniformLocation(light,'uLeaf'),2);
        gl.viewport(0,0,size,size);
        gl.disable(gl.BLEND);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
        drawSolid(stat.building);
        drawSolid(stat.leaves);
        sponsorTents.forEach(drawSolid);
        tents.forEach(function(t){drawSolid(t.batch);});
        gl.deleteProgram(light);
      }else{
        size=0;
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);
      gl.deleteFramebuffer(fb);gl.deleteRenderbuffer(depth);
      return size?1/size:0;
    }
    var texel=bakeShadows();
    gl.useProgram(PS);
    gl.uniform1f(uS.uTexel,texel);
    gl.uniform1i(uS.uDepth,0);gl.uniform1i(uS.uNoise,1);
    gl.uniform1i(uS.uLogo,3);
    gl.useProgram(PL);gl.uniform1i(uL.uLeaf,2);gl.uniform1i(uL.uDepth,0);

    // label HTML di atas tenda
    tents.forEach(function (t) {
      var l = document.createElement('button');
      l.type = 'button';
      l.hidden = true;
      l.className = 'ex3-lab';
      l.style.setProperty('--c',t.hexColor);
      l.style.setProperty('--ink',t.ink);
      l.textContent = t.id.slice(1);
      l.dataset.stand = t.id;
      l.setAttribute('aria-label','Stand ' + l.textContent);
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
      var pin = document.createElement('span');
      pin.setAttribute('role','img');
      pin.className = 'map-pin';
      pin.setAttribute('aria-label',stall.name);
      pin.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">' + stall.icon + '</svg>';
      box.appendChild(pin);
      return pin;
    });

    // ----- kamera -----
    var FOV = 0.66, W = 1, H = 1, DPR = 1, visible = true, hoverId = null, activeId = opts.active || null;
    var VP = null, camPos = [0, 0, 0], basis = null;
    var HOME = { az: -.21, el: .94, dist: 76, tx: -.8, ty: 1.2, tz: 0 };
    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches;
    var cam = reduce ? Object.assign({}, HOME) : { az: -.24, el: 1.12, dist: 94, tx: 0, ty: 1.2, tz: 1 }, goal = Object.assign({}, HOME);
    var ease = .092;
    var shift = { x: 0, y: 0 }, shiftGoal = { x: 0, y: 0 };

    function wide() { return W > 760 || (W > H && H <= 520); }
    function homeDist() { var dw = (wide()?29:25.2) / (Math.tan(FOV / 2) * W / H);
      return Math.min(245, Math.max(68, dw)); }
    function layoutShift() {
      requestDraw();
      var pan = !!activeId;
      if (wide()) { shiftGoal.x = pan ? -0.33 : 0; shiftGoal.y = 0; }
      else { shiftGoal.x = 0; shiftGoal.y = pan ? 0.5 : 0.025; }
    }
    function resize() {
      if (!box.clientWidth || !box.clientHeight) return;
      W = Math.max(1, box.clientWidth); H = Math.max(1, box.clientHeight);
      // Batasi jumlah piksel pada layar besar dan layar dengan kepadatan tinggi.
      DPR = Math.min(window.devicePixelRatio || 1, W < 700 ? 1.8 : 2, Math.sqrt(2800000 / (W * H)));
      setResolution(false);fitCamera();
    }
    function setResolution(moving) {
      // Turunkan jumlah piksel hanya saat kamera bergerak.
      var ratio = moving ? Math.min(DPR,Math.sqrt(475000 / (W*H)),1.1) : DPR;
      var pixelW = Math.round(W * ratio), pixelH = Math.round(H * ratio);
      if (canvas.width !== pixelW || canvas.height !== pixelH) {
        canvas.width = pixelW; canvas.height = pixelH;
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
    }
    function fitCamera() {
      var nd = homeDist(), atHome = Math.abs(goal.dist - HOME.dist) < 0.01 && !activeId;
      HOME.dist=nd; HOME.az=wide()?-.17:0; HOME.el=wide()?.955:1.22; HOME.tx=-1.05;
      if (atHome) {
        Object.assign(goal,HOME);
        if(reduce||!lastFrame)Object.assign(cam,HOME);
      }
      if (activeId) focusStand(activeId);
      layoutShift();
    }
    function clampGoal() { goal.el = Math.max(.09, Math.min(1.42, goal.el)); goal.dist = Math.max(4.5, Math.min(245, goal.dist)); }
    function standDist() { return wide() ? Math.max(8.73, 11.5 * H / W) : Math.max(17.2, 2.97 / (Math.tan(FOV / 2) * (W / H))); }
    function focusStand(id) {
      var t = tents.filter(function (x) { return x.id === id; })[0];
      if (!t) return;
      var az = t.rot+.104, corner = Math.abs(t.c[2]) > 8;
      // Arahkan kamera dari tengah lapangan agar atap sponsor tidak menutupi stand sudut.
      if (corner) az = t.rot - Math.sign(t.c[0] * t.c[2]) * .16;
      az += Math.round((cam.az - az) / (2 * Math.PI)) * 2 * Math.PI;
      goal.az = az; goal.el = wide() ? .095 : .10; goal.dist = standDist(); goal.ty = 1.64; goal.tx = t.c[0]; goal.tz = t.c[2];
      ease = .105; layoutShift();
    }
    function resetView() { Object.assign(goal, HOME); cam.az %= 2 * Math.PI; if (Math.abs(cam.az)>Math.PI) cam.az-=Math.sign(cam.az)*2*Math.PI; ease = .099; layoutShift(); }
    function select(id) {
      setHover(null);
      if (!id) { activeId = null; resetView(); return; }
      activeId = id; focusStand(id);
    }
    if ('ResizeObserver' in window) new ResizeObserver(resize).observe(box); else window.addEventListener('resize', resize);
    resize();
    if (activeId) focusStand(activeId);

    function updateMatrices() {
      var az = cam.az;
      camPos = [cam.tx + cam.dist * Math.cos(cam.el) * Math.sin(az), cam.ty + cam.dist * Math.sin(cam.el), cam.tz + cam.dist * Math.cos(cam.el) * Math.cos(az)];
      basis = lookAt(camPos, [cam.tx, cam.ty, cam.tz], [0, 1, 0]);
      var m = mul(perspective(FOV, W / H, 0.8, 600), basis.m);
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
      var steps = Math.min(15, (t - (lastFrame || t - 16)) * .06);
      lastFrame = t;
      var moving=false, follow = reduce ? 1 : 1 - Math.pow(1 - ease, steps);

      ['az', 'el', 'dist', 'tx', 'ty', 'tz'].forEach(function (k) {
        var d = goal[k] - cam[k];
        if (Math.abs(d) > (k === "az" || k === "el" ? .0005 : .008)) {cam[k]+=d*follow; moving=true;} else cam[k] = goal[k];
      });
      shift.x += (shiftGoal.x - shift.x) * follow; shift.y += (shiftGoal.y - shift.y) * follow;
      if (Math.abs(shiftGoal.x-shift.x)+Math.abs(shiftGoal.y-shift.y)>.0005) moving=true;
      tents.forEach(function (tt) {
        tt.glowT = tt.id === activeId ? 1 : (tt.id === hoverId ? 0.55 : 0);
        tt.glow += (tt.glowT - tt.glow) * (reduce ? 1 : 1-Math.pow(.76,steps));
        if(Math.abs(tt.glow-tt.glowT)>.002)moving=true;
      });

      var interactive=!reduce && (moving || box.classList.contains('drag'));
      setResolution(interactive);
      updateMatrices();
      var vp = new Float32Array(VP);
      gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.depthMask(true);
      gl.clearColor(FOG[0], FOG[1], FOG[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      // 0. langit
      gl.useProgram(PK);
      gl.bindBuffer(gl.ARRAY_BUFFER, sky.buf); attribs(1); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 8, 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.enable(gl.DEPTH_TEST); gl.depthMask(true);
      // 1. permukaan padat
      gl.useProgram(PS); gl.uniformMatrix4fv(uS.uVP, false, vp);
      gl.uniform3f(uS.uCam, camPos[0], camPos[1], camPos[2]);
      gl.uniform1f(uS.uGlow, 0); gl.uniform3f(uS.uTint, 1, 1, 1); gl.uniform1f(uS.uAlpha,1);
      gl.uniform1f(uS.uTexel,interactive?-texel:texel);
      tents.forEach(function(tt){
        gl.uniform1f(uS.uGlow,tt.glow);gl.uniform3fv(uS.uTint,tt.color);
        drawSolid(tt.batch);
      });
      gl.uniform1f(uS.uGlow,0);
      // Singkirkan hanya tenda sponsor yang berada di antara kamera dan stand terpilih.
      sponsorTents.forEach(function(batch,i){
        var p=SPONSORS[i], dx=camPos[0]-cam.tx;
        var t=(p[0]-cam.tx)/dx;
        var blocks=activeId && t>0 && t<1 && cam.ty+(camPos[1]-cam.ty)*t<4.5
            && Math.abs(cam.tz+(camPos[2]-cam.tz)*t-p[1])<3.5;
        if(!blocks)drawSolid(batch);
      });
      drawSolid(stat.building);
      drawSolid(grounds);
      if(!activeId)drawSolid(lamps);
      gl.useProgram(PL);gl.uniformMatrix4fv(uL.uVP,false,vp);
      gl.uniform3fv(uL.uCam,camPos);drawSolid(stat.leaves);
      gl.enable(gl.BLEND);
      // 2. bayangan lembut
      gl.depthMask(false); gl.polygonOffset(-2, -2);
      gl.useProgram(PB); gl.uniformMatrix4fv(uB.uVP, false, vp); drawBlobs(blobs);
      gl.polygonOffset(1, 1);
      // 3. alas penanda stand aktif/hover
      gl.useProgram(PS);
      tents.forEach(function (tt) {
        if (activeId || tt.glow < 0.02) return;
        gl.uniform1f(uS.uAlpha, tt.glow * .21); gl.uniform1f(uS.uGlow, 0); drawSolid(tt.pad);
      });
      gl.depthMask(true); gl.uniform1f(uS.uAlpha, 1);
      // Kabel lampu
      gl.useProgram(PE); gl.uniformMatrix4fv(uE.uVP, false, vp); gl.uniform2f(uE.uRes, canvas.width, canvas.height);
      gl.depthMask(false);
      gl.uniform1f(uE.uW, .77 * canvas.width/W); gl.uniform4f(uE.uCol, .12, .1, .09, .52); if(!activeId)drawLines(lamps.fest);
      gl.depthMask(true);
      compass.hidden = !!activeId;
      if (!activeId) compass.style.transform = 'rotate(' + cam.az + 'rad)';
      pins.forEach(function(pin,i) {
        var xy = project([RTH_X,3.42,RTH_STANDS[i].z]);
        pin.hidden = !!activeId || !xy || cam.el < .62 || xy[0]<13 || xy[0]>W-13 || xy[1]<13 || xy[1]>H-13;
        if (pin.hidden) return;
        pin.style.transform = 'translate(' + xy[0].toFixed(2) + 'px,' + xy[1].toFixed(2) + 'px) translate(-50%,-50%)';
      });
      tents.forEach(function (tt) {
        var p = project([tt.c[0],3.1,tt.c[2]]);
        tt.label.hidden = !!activeId || !p || p[0]<0 || p[0]>W || p[1]<0 || p[1]>H;
        if (tt.label.hidden) return;
        tt.label.style.transform = 'translate(' + p[0].toFixed(2) + 'px,' + p[1].toFixed(2) + 'px) translate(-50%,-50%)';
        tt.label.classList.toggle('on',tt.id === hoverId);
      });
      if (!reduce && moving) requestDraw();
      else lastFrame=0;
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
      downPt = { label: e.target.closest(".ex3-lab")?.dataset.stand }; moved = 0;
      try { box.setPointerCapture(e.pointerId); } catch (er) {}
      box.classList.add('drag');
      var ids = Object.keys(ptrs);
      if (ids.length === 2) { downPt = null; var a = ptrs[ids[0]], b = ptrs[ids[1]]; lastPinch = Math.hypot(a.x - b.x, a.y - b.y); }
    });
    box.addEventListener('pointermove', function (e) {
      var p = ptrs[e.pointerId];
      if (!p) {
        if (e.pointerType === 'mouse') { var q = rel(e), t = pick(q[0], q[1], e.target.closest(".ex3-lab")?.dataset.stand); setHover(t ? t.id : null); }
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
      var p = ptrs[e.pointerId]; delete ptrs[e.pointerId]; lastPinch = 0; box.classList.remove('drag'); requestDraw();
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
      reset: function () { select(null); }
    };
  }

  window.Expo3D = { init: init };
})();

