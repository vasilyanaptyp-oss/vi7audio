/* draws the grains of a Sand over a photograph: small lit stones with their shadows, seen through the camera of the render */
(function (root) {
'use strict';
var HEAD = '#version 300 es\nprecision highp float;precision highp int;uniform mat4 m;uniform float zt,g,px,pile;uniform highp sampler2D den;const vec3 L=vec3(-.775,.125,.62);' +
  'float hh(vec2 q){float l=textureLod(den,q*.5+.5,0.).r*255./28.;return pile*(1.-exp(-max(0.,l-.5)*g*.9/pile));}';
var GRV = HEAD + 'in vec3 p;in vec4 r;out vec3 c;out float s;uniform float pass;' +
  'void main(){float h=hh(p.xy),up=p.z>0.?1.:0.,z=mix(pow(r.w,.6)*h,h*.5*r.w+p.z,up);vec3 w=vec3(p.xy,zt+g*.7+z);float d=g*(.6+.8*r.x)*2.1;' +
  'if(pass<.5){float t=z+g*.8;w=vec3(p.xy-L.xy/L.z*t,zt+.0006);gl_Position=m*vec4(w,1.);gl_PointSize=max(1.,d*1.25*px/gl_Position.w);c=vec3(up>0.?.30:.62);s=0.;return;}' +
  'float e=.0125;vec2 gr=vec2(hh(p.xy+vec2(e,0.))-hh(p.xy-vec2(e,0.)),hh(p.xy+vec2(0.,e))-hh(p.xy-vec2(0.,e)))/(2.*e);vec3 nn=normalize(vec3(-gr*1.25,1.));float li=max(0.,dot(nn,L));' +
  'float hid=mix(1.,.42+.58*smoothstep(.0,.9,r.w),smoothstep(0.,.006,h)*(1.-up));vec3 a=r.y<.42?vec3(.90,.865,.80):r.y<.68?vec3(.86,.815,.74):r.y<.86?vec3(.95,.93,.89):r.y<.96?vec3(.79,.725,.64):vec3(.62,.56,.50);' +
  'c=a*(.50+1.02*li)*hid*(.86+.28*r.z);gl_Position=m*vec4(w,1.);s=d*px/gl_Position.w;gl_PointSize=max(1.,s);}';
var GRF = '#version 300 es\nprecision highp float;in vec3 c;in float s;uniform float pass;out vec4 o;void main(){vec2 q=gl_PointCoord*2.-1.;float d=dot(q,q);if(pass<.5){o=vec4(0.,0.,0.,c.r*(1.-smoothstep(.2,1.,d)));return;}if(d>1.&&s>1.6)discard;float t=s>2.2?.80+.34*dot(q,vec2(-.72,-.62)):1.;o=vec4(c*t,1.);}';
function Stage(cv, sand, lost, back) { this.s = sand; this.lost = lost; this.back = back; this.open(cv); }
Stage.prototype.open = function (cv) {
  var me = this, sand = this.s, gl = this.gl = cv.getContext('webgl2', { alpha: true, antialias: false, depth: true, powerPreference: 'high-performance' }), P = this.P = {}, n = sand.n, r = new Uint8Array(n * 4), i; if (!gl) throw 'no webgl2'; this.cv = cv; this.used = false;
  cv.addEventListener('webglcontextlost', function (e) { if (me.cv !== cv) return; e.preventDefault(); if (me.lost) me.lost(); }); cv.addEventListener('webglcontextrestored', function () { if (me.cv === cv && me.back) me.back(); });
  var prog = function (v, f) { var p = gl.createProgram(); [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(function (a) { var s = gl.createShader(a[0]); gl.shaderSource(s, a[1]); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw gl.getShaderInfoLog(s); gl.attachShader(p, s); }); gl.bindAttribLocation(p, 0, 'p'); gl.bindAttribLocation(p, 1, 'r'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw gl.getProgramInfoLog(p); return p; };
  var pr = prog(GRV, GRF); for (i = 0; i < n * 4; i++) r[i] = sand.rand() * 256;
  P.p = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, P.p); gl.bufferData(gl.ARRAY_BUFFER, sand.p, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
  P.r = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, P.r); gl.bufferData(gl.ARRAY_BUFFER, r, gl.STATIC_DRAW); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.UNSIGNED_BYTE, true, 0, 0);
  P.t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, P.t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, Sand.D, Sand.D, 0, gl.RED, gl.UNSIGNED_BYTE, sand.den); [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(function (f) { gl.texParameteri(gl.TEXTURE_2D, f, gl.LINEAR); }); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.useProgram(pr); ['m', 'zt', 'g', 'px', 'pile', 'pass'].forEach(function (u) { P[u] = gl.getUniformLocation(pr, u); });
};
/* o: m camera, z height of the floor, g grain, pile, px pixels per unit at w = 1, w and h of the canvas */
Stage.prototype.size = function (o) { if (this.cv.width !== o.w || this.cv.height !== o.h) {
    if (this.used) { var old = this.gl, c = this.cv.cloneNode(false); this.cv.replaceWith(c); this.open(c); old = old.getExtension('WEBGL_lose_context'); if (old) old.loseContext(); }          /* webkit shows nothing on a canvas that was resized after it had been shown: it gets a new one */
    this.cv.width = o.w; this.cv.height = o.h; }
  this.used = true; var gl = this.gl, P = this.P; gl.viewport(0, 0, o.w, o.h); gl.uniformMatrix4fv(P.m, false, o.m); gl.uniform1f(P.zt, o.z); gl.uniform1f(P.g, o.g); gl.uniform1f(P.pile, o.pile); gl.uniform1f(P.px, o.px); this.s.grain(o.g); this.s.pile(); this.den(); this.draw(); };
Stage.prototype.den = function () { var gl = this.gl; gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, Sand.D, Sand.D, gl.RED, gl.UNSIGNED_BYTE, this.s.den); };
Stage.prototype.draw = function () {
  var gl = this.gl, P = this.P, n = this.s.n; gl.bindBuffer(gl.ARRAY_BUFFER, P.p); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.s.p); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendEquation(gl.MAX); gl.uniform1f(P.pass, 0); gl.drawArrays(gl.POINTS, 0, n);
  gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.uniform1f(P.pass, 1); gl.drawArrays(gl.POINTS, 0, n);
};
root.Stage = Stage;
})(window);
