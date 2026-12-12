
// ═════════════════════════ 겉모습: 사실적으로 ↔ 단순하게 ═════════════════════════
const LOOK = { flat: new URLSearchParams(location.search).get("look") === "flat" };
const GL_NOISE = `float hash(vec3 p){p=fract(p*0.3183099+.1);p*=17.0;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.0-2.0*f);
 return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
  mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p*=2.03;a*=.5;}return s;}`;
B.Effect.ShadersStore.exoVertexShader = `precision highp float;attribute vec3 position;attribute vec3 normal;attribute vec2 uv;uniform mat4 world;uniform mat4 worldViewProjection;
varying vec3 vN;varying vec3 vP;varying vec3 vO;varying vec2 vUV;
void main(){vec4 w=world*vec4(position,1.);vP=w.xyz;vN=normalize(mat3(world)*normal);vO=normalize(position);vUV=uv;gl_Position=worldViewProjection*vec4(position,1.);}`;
// 별 표면: 끓는 쌀알 무늬, 흑점, 계산에 쓰는 것과 같은 2차 주연 감광 계수(ld)
B.Effect.ShadersStore.exoStarFragmentShader = `precision highp float;varying vec3 vN;varying vec3 vP;varying vec3 vO;
uniform vec3 camPos;uniform vec3 camFwd;uniform float ortho;uniform float time;uniform vec3 tint;uniform vec2 ld;
${GL_NOISE}
void main(){vec3 V=ortho>.5?-camFwd:normalize(camPos-vP);float mu=clamp(dot(normalize(vN),V),0.,1.);
 float limb=1.-ld.x*(1.-mu)-ld.y*(1.-mu)*(1.-mu);
 vec3 p=vO;float g=fbm(p*70.+vec3(0.,time*.5,time*.3));float cell=smoothstep(.34,.6,g);float sg=fbm(p*5.+time*.02);
 float b=.86+.16*cell+.12*(sg-.5);
 vec3 c1=normalize(vec3(.5,.22,-.84)),c2=normalize(vec3(-.32,-.2,-.93)),c3=normalize(vec3(-.7,.35,.6)),c4=normalize(vec3(.2,-.45,.87));
 float d=min(min(distance(p,c1)/.07,distance(p,c2)/.045),min(distance(p,c3)/.08,distance(p,c4)/.06));
 d+=(vn(p*34.)-.5)*.4;
 float sp=mix(.2,1.,smoothstep(.55,.95,d))*mix(.68,1.,smoothstep(1.,1.7,d));
 float fac=smoothstep(.58,.8,fbm(p*9.+3.))*(1.-mu)*.3;
 vec3 tc=pow(tint,vec3(2.2));tc/=max(tc.r,max(tc.g,tc.b));
 vec3 col=tc*limb*(b+fac)*sp*mix(vec3(1.,.62,.36),vec3(1.),pow(mu,.7));
 col*=1.22;
 gl_FragColor=vec4(col,1.);}`;
// 코로나와 홍염(카메라를 보는 판)
B.Effect.ShadersStore.exoCoronaFragmentShader = `precision highp float;varying vec2 vUV;uniform float time;uniform vec3 tint;
${GL_NOISE}
void main(){vec2 q=(vUV-.5)*6.4;float r=length(q);float a=atan(q.y,q.x);vec3 dir=vec3(cos(a),sin(a),0.);
 float n=fbm(dir*2.5+vec3(0.,0.,time*.03));float n2=fbm(dir*7.+vec3(time*.05));
 float al=step(.985,r)*exp(-(r-1.)*(2.8-1.5*n))*(.3+.55*n2)*.8*smoothstep(3.2,2.1,r);
 vec3 col=mix(tint,vec3(1.),.4);
 float pr=smoothstep(.6,.78,fbm(vec3(dir.xy*5.,time*.04)))*smoothstep(1.2,1.02,r)*step(1.,r);
 col=mix(col,vec3(1.,.32,.3),pr*.85);al=max(al,pr*.75);
 gl_FragColor=vec4(col,al);}`;
// 행성: 사진 텍스처 + 낮과 밤 + 대기 테두리 + 달궈진 낮 쪽
B.Effect.ShadersStore.exoPlanetFragmentShader = `precision highp float;varying vec3 vN;varying vec3 vP;varying vec2 vUV;
uniform vec3 camPos;uniform vec3 camFwd;uniform float ortho;uniform float time;
uniform sampler2D tex;uniform sampler2D cloud;uniform float cloudAmt;uniform vec3 lightPos;uniform vec3 lightCol;uniform vec3 atmo;uniform float hot;uniform float amb;
void main(){vec3 N=normalize(vN);vec3 V=ortho>.5?-camFwd:normalize(camPos-vP);vec3 L=normalize(lightPos-vP);
 float d=dot(N,L);float day=smoothstep(-.12,.3,d);float nv=clamp(dot(N,V),0.,1.);
 vec3 base=texture2D(tex,vUV).rgb;float c=texture2D(cloud,vUV+vec2(time*.0015,0.)).r*cloudAmt;base=mix(base,vec3(1.),c);
 vec3 col=base*lightCol*(amb+1.25*max(d,0.));
 col+=atmo*pow(1.-nv,2.6)*(.03+.97*day);
 col+=vec3(1.,.32,.06)*hot*(.5*day*(.55+.45*base.r)+.05);
 gl_FragColor=vec4(col,1.);}`;
const SHM = [], _fw = new V();
function shMat(name, frag, uni, samplers, blend) {
  const m = new B.ShaderMaterial(name, scene, { vertex: "exo", fragment: frag }, { attributes: ["position", "normal", "uv"], uniforms: ["world", "worldViewProjection", "camPos", "camFwd", "ortho", "time", ...uni], samplers: samplers || [], needAlphaBlending: !!blend });
  SHM.push(m); return m;
}
scene.onBeforeRenderObservable.add(() => {
  const t = performance.now() / 1000; camera.target.subtractToRef(camera.position, _fw); _fw.normalize(); const o = camera.mode === B.Camera.ORTHOGRAPHIC_CAMERA ? 1 : 0;
  for (const m of SHM) { m.setFloat("time", t); m.setVector3("camPos", camera.position); m.setVector3("camFwd", _fw); m.setFloat("ortho", o); }
});
function bbCol(T) {   // 흑체의 색(근사)
  const t = clamp(T, 1000, 40000) / 100; let r, g, b;
  r = t <= 66 ? 255 : 329.698727446 * (t - 60) ** -0.1332047592; g = t <= 66 ? 99.4708025861 * Math.log(t) - 161.1195681661 : 288.1221695283 * (t - 60) ** -0.0755148492;
  b = t >= 66 ? 255 : t <= 19 ? 0 : 138.5177312231 * Math.log(t - 10) - 305.0447927307;
  return new C3(clamp(r / 255), clamp(g / 255), clamp(b / 255));
}
const starTemp = (Rs) => clamp(5772 * Rs ** 0.6, 2800, 9500);   // 주계열성 근사: 반지름이 클수록 뜨겁다
const texC = {}; function texOf(file) { return texC[file] || (texC[file] = new B.Texture("textures/" + file, scene)); }
const starM = {};
function makeStar(r, info, key = "star", T = 5772) {
  if (LOOK.flat) {
    const s = B.MeshBuilder.CreateSphere("star", { diameter: 2 * r, segments: 48 }, scene); s.material = texMat("2k_sun.jpg", { emis: 1, limb: 1 }); s.metadata = { info };
    const c = B.MeshBuilder.CreatePlane("cor", { size: r * 6.4 }, scene); c.material = coronaMat(); c.billboardMode = B.Mesh.BILLBOARDMODE_ALL; c.isPickable = false; c.parent = s; return s;
  }
  const k = starM[key] || (starM[key] = { s: shMat("st" + key, "exoStar", ["tint", "ld"]), c: shMat("co" + key, "exoCorona", ["tint"], [], true) });
  k.c.backFaceCulling = false; k.c.alphaMode = B.Engine.ALPHA_ADD; k.s.setVector2("ld", new B.Vector2(LD[0], LD[1]));
  const s = B.MeshBuilder.CreateSphere("star", { diameter: 2 * r, segments: 64 }, scene); s.material = k.s; s.metadata = { info }; s._k = k;
  const c = B.MeshBuilder.CreatePlane("cor", { size: r * 6.4 }, scene); c.material = k.c; c.billboardMode = B.Mesh.BILLBOARDMODE_ALL; c.isPickable = false; c.parent = s;
  starTint(s, T); return s;
}
function starTint(s, T) { if (!s._k) return; const c = bbCol(T); s._k.s.setColor3("tint", c); s._k.c.setColor3("tint", c); s._T = T; }
const ATMO = { "4k_earth_daymap.jpg": [0.3, 0.55, 1.0], "2k_neptune.jpg": [0.3, 0.5, 1.0], "4k_jupiter.jpg": [0.85, 0.7, 0.5] };
const plM = {};
// o: { key, light(V 또는 함수), lightT(별의 온도), hot, amb, cloud }
function planetBall(d, file, info, o) {
  const m = B.MeshBuilder.CreateSphere("pl", { diameter: d, segments: 40 }, scene); if (info) m.metadata = { info }; else m.isPickable = false;
  m._o = Object.assign({ hot: 0, amb: 0.02, cloud: 0, lightT: 5772, light: V.Zero() }, o); setPlanet(m, file); return m;
}
function setPlanet(m, file, upd) {
  if (upd) Object.assign(m._o, upd); const o = m._o; m._file = file;
  if (LOOK.flat) { m.material = texMat(file, o.cloud ? { e: 0.28 } : {}); return; }
  const k = o.key + file, mat = plM[k] || (plM[k] = shMat("pl" + k, "exoPlanet", ["lightPos", "lightCol", "atmo", "hot", "amb", "cloudAmt"], ["tex", "cloud"]));
  mat.setTexture("tex", texOf(file)); mat.setTexture("cloud", texOf("2k_earth_clouds.jpg")); mat.setFloat("cloudAmt", o.cloud ? 0.85 : 0);
  const a = ATMO[file] || [0.5, 0.6, 0.8]; mat.setColor3("atmo", new C3(a[0], a[1], a[2]).scale(o.cloud ? 0.9 : 0.7));
  mat.setColor3("lightCol", C3.Lerp(bbCol(o.lightT), C3.White(), 0.5)); mat.setFloat("hot", o.hot); mat.setFloat("amb", o.amb); mat.setVector3("lightPos", o.light);
  m.material = mat;
}
function earthBall(pos) { const e = planetBall(1.0, "4k_earth_daymap.jpg", INFO.obs, { key: "obsE", cloud: 1, amb: 0.05, light: pos.add(new V(60, 40, -60)) }); e.position.copyFrom(pos); e.rotation.y = 2.2; return e; }
function sky(n) {   // 배경: 실제 은하수 사진(밝기를 낮춤). 가장 먼저 만들어 다른 것이 위에 그려지게 한다
  if (LOOK.flat) return n ? starfield(n, 70) : null;
  const s = B.MeshBuilder.CreateSphere("sky", { diameter: 900, segments: 24, sideOrientation: B.Mesh.BACKSIDE }, scene);
  let m = texCache.sky; if (!m) { m = texCache.sky = new B.StandardMaterial("skyM", scene); const t = texOf("4k_stars_milky_way.jpg"); t.level = 1.0; m.emissiveTexture = t; m.diffuseColor = C3.Black(); m.specularColor = C3.Black(); m.disableLighting = true; m.disableDepthWrite = true; }
  s.material = m; s.infiniteDistance = true; s.isPickable = false; s.rotation.x = 1.0; s.rotation.z = 0.5; return s;
}
const lookBtn = document.createElement("button"); lookBtn.id = "lookBtn"; lookBtn.type = "button"; document.querySelector(".top").appendChild(lookBtn);
function lookLabel() { lookBtn.textContent = LOOK.flat ? "사실적으로 보기" : "단순하게 보기"; }
lookLabel();
lookBtn.onclick = () => {
  LOOK.flat = !LOOK.flat; try { const u = new URL(location.href); LOOK.flat ? u.searchParams.set("look", "flat") : u.searchParams.delete("look"); history.replaceState(null, "", u); } catch (e) { /* 무시 */ }
  lookLabel(); rebuild(); refresh();
};
