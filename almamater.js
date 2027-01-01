// Penampil GLB khusus jas CAMPEX (satu mesh terkuantisasi, satu tekstur emblem).
export async function loadJacket(canvas, url, signal) {
  const response = await fetch(url, { signal });
  if (!response.ok) throw Error('GLB');
  let data = await response.arrayBuffer();
  if (new Uint8Array(data)[0] === 31) {
    const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'));
    data = await new Response(stream).arrayBuffer();
  }
  const header = new Uint32Array(data, 0, 5);
  if (header[0] !== 0x46546c67 || header[1] !== 2) throw Error('GLB');
  const scene = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 20, header[3])));
  const bin = 28 + header[3];
  const bytes = index => {
    const view = scene.bufferViews[index];
    return new Uint8Array(data, bin + view.byteOffset, view.byteLength);
  };
  const badge = scene.images?.[0];
  const blendBadge = scene.materials.some(m => m.alphaMode === 'BLEND' && m.pbrMetallicRoughness.baseColorTexture);
  const bitmap = badge && await createImageBitmap(new Blob([bytes(badge.bufferView)], {type:badge.mimeType}),
    blendBadge ? {premultiplyAlpha:'premultiply'} : {});
  if (signal.aborted) { bitmap?.close(); return; }
  const gl = canvas.getContext('webgl', {alpha:true,antialias:true,powerPreference:'low-power'});
  if (!gl) { bitmap?.close(); throw Error('WebGL'); }
  const program = gl.createProgram();
  const buffer = gl.createBuffer();
  const indices = gl.createBuffer();
  const texture = gl.createTexture();
  signal.addEventListener('abort', () => {
    gl.deleteBuffer(buffer);
    gl.deleteBuffer(indices);
    gl.deleteTexture(texture);
    gl.useProgram(null);
    gl.deleteProgram(program);
  }, {once:true});
  gl.bindTexture(gl.TEXTURE_2D,texture);
  // Mipmap menjaga garis bordir tetap halus saat jas diputar atau diperkecil.
  const powerOfTwo = n => (n & (n-1)) === 0;
  const mipmap = blendBadge && bitmap && powerOfTwo(bitmap.width) && powerOfTwo(bitmap.height);
  if (bitmap) {
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,bitmap);
    if (mipmap) gl.generateMipmap(gl.TEXTURE_2D);
    bitmap.close();
  } else {
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([255,255,255,255]));
  }
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mipmap ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);

  function attach(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    gl.attachShader(program,shader);
    gl.deleteShader(shader);
  }
  attach(gl.VERTEX_SHADER, `
    attribute vec3 position, normal, color;
    attribute vec2 uv;
    varying vec3 N;
    varying vec2 tex;
    varying float ao;
    uniform vec2 angle;
    vec3 rotate(vec3 v) {
      vec2 c = cos(angle), s = sin(angle);
      v.xz = mat2(c.x,-s.x,s.x,c.x) * v.xz;
      v.yz = mat2(c.y,s.y,-s.y,c.y) * v.yz;
      return v;
    }
    void main() {
      vec3 p = rotate(position);
      gl_Position = vec4(p.xy * 1.22, -p.z, 1.0 - p.z * 0.075);
      N = rotate(normal);
      ao = color.r;
      tex = uv;
    }`);
  attach(gl.FRAGMENT_SHADER, `
    precision mediump float;
    varying vec3 N;
    varying vec2 tex;
    varying float ao;
    uniform vec3 dye;
    uniform vec2 finish;
    uniform sampler2D logo;
    void main() {
      vec3 n = normalize(N);
      if(n.z < 0.) n = -n;
      vec3 base = dye;
      float alpha = 1.;
      if (finish.y > 0.5) {
        vec4 t = texture2D(logo, tex);
        if (finish.y > 1.5) {
          alpha = t.a;
          t.rgb /= max(alpha, .001);
        } else if(t.a < .48) discard;
        base = pow(t.rgb,vec3(2.2));
      }
      vec3 key = normalize(vec3(-.63,.78,.72));
      float light = .48 + .83*max(0.,dot(n,key)) + .32*max(0.,dot(n,vec3(.91,.3,.26)));
      float shine = pow(max(dot(n,normalize(key+vec3(0.,0.,1.))),0.),mix(16.,48.,finish.x));
      float rim = pow(1.-n.z,3.) * max(0.,.6+n.y);
      vec3 c = base*light + shine*mix(vec3(.017),vec3(.65,.52,.29),finish.x) + rim*vec3(.12,.15,.2);
      gl_FragColor = vec4(pow(ao*c,vec3(1./2.2)),alpha);
    }`);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error('Shader');
  gl.useProgram(program);
  gl.enable(gl.DEPTH_TEST);
  gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  const angle = gl.getUniformLocation(program,'angle');
  const dye = gl.getUniformLocation(program,'dye');
  const finish = gl.getUniformLocation(program,'finish');
  const attrs = ['position','normal','color','uv'].map(name => gl.getAttribLocation(program,name));
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indices);
  const groups = scene.meshes[0].primitives.map(p => {
    const material = scene.materials[p.material].pbrMetallicRoughness;
    const index = scene.accessors[p.indices];
    const vertex = scene.bufferViews[scene.accessors[p.attributes.POSITION].bufferView];
    return {material, index, vertex};
  });
  // Unggah geometri sekali per model saat dibuka.
  function upload(target,key) {
    let total = 0;
    const chunks = groups.map(g => {
      const view = key==='vertex' ? g.vertex : scene.bufferViews[g.index.bufferView];
      const chunk = new Uint8Array(data,bin+view.byteOffset,view.byteLength);
      g[key+'Start'] = total;
      total += chunk.length;
      return chunk;
    });
    gl.bufferData(target,total,gl.STATIC_DRAW);
    chunks.forEach((chunk,i)=>gl.bufferSubData(target,groups[i][key+'Start'],chunk));
  }
  upload(gl.ARRAY_BUFFER,'vertex');
  upload(gl.ELEMENT_ARRAY_BUFFER,'index');
  data = null;
  for (const attr of attrs.slice(0,3)) gl.enableVertexAttribArray(attr);
  return (yaw,pitch) => {
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform2f(angle,yaw,pitch);
    for (const {material,index,vertex,vertexStart,indexStart} of groups) {
      const stride = vertex.byteStride;
      gl.vertexAttribPointer(attrs[0],3,gl.SHORT,true,stride,vertexStart);
      gl.vertexAttribPointer(attrs[1],3,gl.BYTE,true,stride,vertexStart+8);
      gl.vertexAttribPointer(attrs[2],3,gl.UNSIGNED_BYTE,true,stride,vertexStart+12);
      if (material.baseColorTexture) {
        gl.enableVertexAttribArray(attrs[3]);
        gl.vertexAttribPointer(attrs[3],2,gl.UNSIGNED_SHORT,true,stride,vertexStart+16);
      } else gl.disableVertexAttribArray(attrs[3]);
      const [r,g,b] = material.baseColorFactor;
      gl.uniform3f(dye,r,g,b);
      const blend = blendBadge && material.baseColorTexture;
      if (blend) gl.enable(gl.BLEND);
      gl.uniform2f(finish,material.metallicFactor,blend ? 2 : material.baseColorTexture ? 1 : 0);
      gl.drawElements(gl.TRIANGLES,index.count,gl.UNSIGNED_SHORT,indexStart);
      if (blend) gl.disable(gl.BLEND);
    }
  };
}
