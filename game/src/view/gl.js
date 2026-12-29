// The thin layer over WebGL2 the rink is drawn with: programs, meshes, targets and 4x4 matrices.

export function openGl(canvas) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
  if (!gl) throw new Error('This game draws its rink with WebGL 2, which this browser has turned off.');
  return gl;
}

export function makeProgram(gl, vertex, fragment) {
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, `#version 300 es\nprecision highp float;\nprecision highp int;\n${source}`);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  const at = {};
  const count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < count; i++) {
    const name = gl.getActiveUniform(program, i).name;
    at[name.replace('[0]', '')] = gl.getUniformLocation(program, name);
  }
  return { program, at };
}

/** `layout` lists the float count of each attribute in order; data is one interleaved array. */
export function makeMesh(gl, data, layout, dynamic = false) {
  const vao = gl.createVertexArray();
  const buffer = gl.createBuffer();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, data, dynamic ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
  const stride = layout.reduce((a, b) => a + b, 0);
  let offset = 0;
  layout.forEach((size, i) => {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, size, gl.FLOAT, false, stride * 4, offset * 4);
    offset += size;
  });
  gl.bindVertexArray(null);
  return { vao, buffer, count: data.length / stride, stride };
}

export function refillMesh(gl, mesh, data, count) {
  gl.bindBuffer(gl.ARRAY_BUFFER, mesh.buffer);
  gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, count * mesh.stride);
  mesh.count = count;
}

export function freeMesh(gl, mesh) {
  gl.deleteBuffer(mesh.buffer);
  gl.deleteVertexArray(mesh.vao);
}

export function drawMesh(gl, mesh, mode = gl.TRIANGLES) {
  if (!mesh.count) return;
  gl.bindVertexArray(mesh.vao);
  gl.drawArrays(mode, 0, mesh.count);
}

export function makeTexture(gl, width, height, { format = gl.RGBA8, filter = gl.LINEAR, mips = false, data = null } = {}) {
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  const levels = mips ? Math.floor(Math.log2(Math.max(width, height))) + 1 : 1;
  gl.texStorage2D(gl.TEXTURE_2D, levels, format, width, height);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  if (data) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
  return texture;
}

/** A colour target to draw into and read back as a texture; `samples` adds a multisampled front. */
export function makeTarget(gl, width, height, { samples = 0, depth = true, mips = false } = {}) {
  const target = { width, height, mips, texture: makeTexture(gl, width, height, { mips }), frame: gl.createFramebuffer(), resolve: null, parts: [] };
  gl.bindFramebuffer(gl.FRAMEBUFFER, target.frame);
  if (samples) {
    const color = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, color);
    gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.RGBA8, width, height);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, color);
    target.parts.push(color);
  } else gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, target.texture, 0);
  if (depth) {
    const z = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, z);
    if (samples) gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.DEPTH_COMPONENT24, width, height);
    else gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, width, height);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, z);
    target.parts.push(z);
  }
  if (samples) {
    target.resolve = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, target.resolve);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, target.texture, 0);
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  return target;
}

export function freeTarget(gl, target) {
  if (!target) return;
  for (const part of target.parts) gl.deleteRenderbuffer(part);
  gl.deleteTexture(target.texture);
  gl.deleteFramebuffer(target.frame);
  if (target.resolve) gl.deleteFramebuffer(target.resolve);
}

export function beginTarget(gl, target) {
  gl.bindFramebuffer(gl.FRAMEBUFFER, target.frame);
  gl.viewport(0, 0, target.width, target.height);
}

export function finishTarget(gl, target) {
  if (target.resolve) {
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, target.frame);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, target.resolve);
    gl.blitFramebuffer(0, 0, target.width, target.height, 0, 0, target.width, target.height, gl.COLOR_BUFFER_BIT, gl.NEAREST);
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  if (target.mips) {
    gl.bindTexture(gl.TEXTURE_2D, target.texture);
    gl.generateMipmap(gl.TEXTURE_2D);
  }
}

export function makeShadowTarget(gl, size) {
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, size, size);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
  const frame = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, texture, 0);
  gl.drawBuffers([gl.NONE]);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  return { texture, frame, size };
}

// ---- matrices, column-major, z up -------------------------------------------------------------

export function multiply(a, b) {
  const out = new Float32Array(16);
  for (let c = 0; c < 4; c++) {
    for (let r = 0; r < 4; r++) out[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  }
  return out;
}

export function perspective(fovY, aspect, near, far) {
  const f = 1 / Math.tan(fovY / 2);
  return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) / (near - far), -1, 0, 0, (2 * far * near) / (near - far), 0]);
}

export function orthographic(halfWidth, halfHeight, near, far) {
  return new Float32Array([1 / halfWidth, 0, 0, 0, 0, 1 / halfHeight, 0, 0, 0, 0, -2 / (far - near), 0, 0, 0, -(far + near) / (far - near), 1]);
}

const unit = (v) => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

export function lookAt(eye, target, up = [0, 0, 1]) {
  const back = unit([eye[0] - target[0], eye[1] - target[1], eye[2] - target[2]]);
  const right = unit(cross(up, back));
  const top = cross(back, right);
  return new Float32Array([right[0], top[0], back[0], 0, right[1], top[1], back[1], 0, right[2], top[2], back[2], 0, -dot(right, eye), -dot(top, eye), -dot(back, eye), 1]);
}

/** Place, turn (about z), tilt (about x) and scale a model. */
export function placed(x, y, z, turn = 0, tilt = 0, scale = 1, lean = 0) {
  const c = Math.cos(turn);
  const s = Math.sin(turn);
  const ct = Math.cos(tilt);
  const st = Math.sin(tilt);
  const cl = Math.cos(lean);
  const sl = Math.sin(lean);
  // rotation = turn · tilt · lean (lean is about the model's own y axis)
  const m = [c * cl - s * st * sl, s * cl + c * st * sl, -ct * sl, -s * ct, c * ct, st, c * sl + s * st * cl, s * sl - c * st * cl, ct * cl];
  return new Float32Array([m[0] * scale, m[1] * scale, m[2] * scale, 0, m[3] * scale, m[4] * scale, m[5] * scale, 0, m[6] * scale, m[7] * scale, m[8] * scale, 0, x, y, z, 1]);
}
