import * as T from "three";
import { texture, plane, rand } from "./kit";

// A drawn figure behind a second layer of glazing. Kept in the car's local coordinates.
export function cabGlass(driver = false, pane = 0, wide = false) {
  const map = texture(wide ? 1376 : 440, 640, (c, W, H) => {
    const g = c.createLinearGradient(0, 0, 45, H);
    for (const [a, b] of [
      [0, "#153342"],
      [0.33, "#70b5b4"],
      [0.62, "#fdb462"],
      [0.89, "#e85e2d"],
      [1, "#7d362b"],
    ])
      g.addColorStop(a, b);
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
    if (pane === 1) {
      c.fillStyle = "#ffe996";
      c.beginPath();
      c.arc(175, 376, 85, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = "#fff4c2";
      c.beginPath();
      c.arc(175, 376, 73, 0, Math.PI * 2);
      c.fill();
    }
    c.fillStyle = "#273643";
    c.fillRect(0, 531, W, 109);
    for (let i = 0; i < W / 69; i++) {
      const x = i * 69,
        h = 427 + rand(i + 77 * pane) * 79;
      c.beginPath();
      c.moveTo(x, 561);
      c.lineTo(x, h);
      c.lineTo(x + 30, h - 41);
      c.lineTo(x + 69, h);
      c.lineTo(x + 69, 561);
      c.fill();
      c.fillRect(x + 6, h - 27, 9, 47);
      for (let j = 0; j < 3; j++) {
        c.fillStyle = j % 2 ? "#ba6736" : "#ffb75a";
        c.fillRect(x + j * 16 + 6, h + 9, 8, 15);
        c.fillStyle = "#273643";
      }
    }
    if (driver) {
      // Cap, high collar, face in profile and the polished peak of the cap.
      const fill = (path, col) => {
        c.fillStyle = col;
        c.fill(new Path2D(path));
      };
      fill(
        "M0 640V575Q19 505 122 484L142 419Q95 371 107 275L278 257L290 325L321 363L292 372L282 419Q277 442 234 439L236 482Q353 500 399 640Z",
        "#122535",
      );
      fill("M232 298L275 295L283 332L309 360L283 362L280 380L253 376L273 397L262 426L235 427L196 405L184 349L211 354Z", "#ce6535");
      fill("M269 299L279 332L303 357L287 358L268 341Z", "#ffcb70");
      fill("M86 328L55 267Q95 196 235 210L312 236L279 282L377 294Q339 321 256 304L119 341Z", "#122535");
      fill("M97 304Q169 264 284 268L279 277Q172 274 98 313Z", "#ffba52");
      fill("M98 473L243 460L262 484L155 518Z", "#13384c");
      fill("M246 326L271 323L271 331L254 334Z", "#142735");
      fill("M264 371L297 388L267 385L241 396Z", "#152334");
      fill("M76 524L219 608L123 533L167 529L86 489Z", "#245266");
      c.fillStyle = "#fec163";
      c.beginPath();
      c.arc(221, 243, 12, 0, Math.PI * 2);
      c.fill();
    }
    if (wide) {
      c.fillStyle = "#122537";
      for (let j = 0; j < 4; j++) {
        const x = 122 + 388 * j;
        c.fillRect(x - 12, 44, 21, 222);
        c.beginPath();
        c.moveTo(x - 71, 312);
        c.lineTo(x - 23, 255);
        c.lineTo(x + 23, 255);
        c.lineTo(x + 71, 312);
        c.closePath();
        c.fill();
        c.fillStyle = "#ffe7ab";
        c.beginPath();
        c.ellipse(x, 318, 57, 9, 0, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = "#122537";
      }
    }
    c.fillStyle = "#fffcec30";
    if (wide) c.scale(2.4, 1);
    for (let i = 0; i < 2; i++)
      c.fill(new Path2D("M" + (220 + i * 145) + " 0h" + (i ? 28 : 107) + "l-300 640h-" + (i ? 28 : 107) + "Z"));
    c.fillStyle = "#0a223290";
    c.fillRect(0, 0, W, 84);
  });
  return new T.MeshBasicMaterial({ map });
}
export function wings(end) {
  const art = texture(900, 189, (c) => {
    c.fillStyle = "#ffe090";
    for (let dir of [-1, 1]) {
      c.save();
      c.translate(450, 97);
      c.scale(dir, 1);
      for (let j = 0; j < 3; j++)
        c.fill(new Path2D("M120 " + (j * 26 - 28) + "l" + (270 - j * 52) + " -23l-22 18L125 " + (j * 26 - 14) + "Z"));
      c.restore();
    }
  });
  plane(end, new T.MeshBasicMaterial({ map: art, transparent: true }), 0, 1.281, 3.985, 1.57, 0.335);
}

// Convert the lit, multisampled 3D scene into a restrained set of printed inks.
// Image-space grain is registered to the paper so it doesn't fizz between frames.
export function printPass(renderer, width, height) {
  const target = new T.WebGLRenderTarget(width, height, { samples: 4 });
  target.texture.colorSpace = T.SRGBColorSpace;
  const screen = new T.Scene(),
    eye = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const paper = texture(512, 512, (c, w, h) => {
    const a = c.createImageData(w, h);
    for (let i = 0; i < a.data.length; i += 4) {
      a.data[i] = rand(i + 14) * 255;
      a.data[i + 1] = rand(i + 15) * 255;
      a.data[i + 2] = rand(i + 16) * 255;
      a.data[i + 3] = 255;
    }
    c.putImageData(a, 0, 0);
  });
  paper.colorSpace = T.NoColorSpace;
  paper.wrapS = paper.wrapT = T.RepeatWrapping;
  const material = new T.ShaderMaterial({
    depthWrite: false,
    depthTest: false,
    uniforms: { art: { value: target.texture }, stock: { value: paper }, pixel: { value: new T.Vector2(1 / width, 1 / height) } },
    vertexShader: `varying vec2 coord;
    void main(){coord=uv; gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `
    varying vec2 coord;
    uniform sampler2D art,stock;
    uniform vec2 pixel;
    vec3 srgb(vec2 p){return linearToOutputTexel(texture2D(art,p)).rgb;}
    float luma(vec3 x){return dot(x,vec3(.255,.62,.125));}
    float stepInk(float v){
      float i=v*7.;return (floor(i)+smoothstep(.31,.67,fract(i)))/7.;
    }
    void main(){
      vec2 z=gl_FragCoord.xy;
      vec3 fibre=texture2D(stock,z/512.).rgb-.5;
      vec3 dry=texture2D(stock,z/1946.).rgb-.5;
      vec3 wash=texture2D(stock,z/12288.).rgb-.5;
      vec2 p=coord+pixel*(fibre.rg*.54+dry.rg*.94+wash.rg*1.63);
      vec3 raw=srgb(p);
      float y=luma(raw), v=y+.028*wash.b+.024*dry.g;
      v=mix(v,stepInk(v),.68);
      vec3 navy=vec3(.038,.104,.158);
      vec3 indigo=vec3(.063,.228,.296);
      vec3 blue=vec3(.12,.527,.61);
      vec3 antique=vec3(1.,.923,.724);
      float warm=smoothstep(-.02,.155,raw.r-raw.b);
      float cold=smoothstep(.03,.24,raw.b-raw.r);
      vec3 c=mix(navy,indigo,smoothstep(.07,.38,v));
      c=mix(c,mix(vec3(.228,.505,.527),blue,cold),smoothstep(.26,.65,v));
      c=mix(c,vec3(.64,.796,.703),smoothstep(.60,.82,v));
      c=mix(c,antique,smoothstep(.7,.93,v));
      vec3 sun=mix(navy,vec3(.53,.216,.175),smoothstep(.08,.38,v));
      sun=mix(sun,vec3(.902,.343,.159),smoothstep(.33,.56,v));
      sun=mix(sun,vec3(1.,.70,.286),smoothstep(.52,.789,v));
      sun=mix(sun,vec3(1.,.933,.74),smoothstep(.77,1.,v));
      c=mix(c,sun,warm);
      c=mix(c,vec3(.026,.255,.505)+vec3(.16,.29,.26)*smoothstep(.23,.55,v),cold*.83*smoothstep(.1,.24,v)*(1.-smoothstep(.47,.67,v)));
      c=mix(c,raw,.20);
      // A hard dark keyline on the shadow side of each change in value.
      vec2 dx=vec2(1.48*pixel.x,0.),dy=vec2(0.,1.48*pixel.y);
      float l=luma(srgb(p-dx)),rt=luma(srgb(p+dx)),u=luma(srgb(p+dy)),d=luma(srgb(p-dy));
      float ink=smoothstep(.115,.375,max(max(l,rt),max(u,d))-y);
      float light=smoothstep(.11,.45,y-min(l,d));
      vec2 hatch=mat2(.866,.5,-.5,.866)*z*.76;
      float dots=smoothstep(.85,1.77,sin(hatch.x)+cos(hatch.y));
      float lines=smoothstep(.60,1.,sin((z.x-z.y)*.56+wash.r*3.));
      float density=smoothstep(.09,.24,y)*(1.-smoothstep(.51,.89,y));
      c=mix(c,navy,(.19*dots+.102*lines)*density);
      c=mix(c,navy,ink*.68);
      c=mix(c,antique,.22*light);
      c+=.079*fibre.b+.055*dry.r+.027*wash.g;
      gl_FragColor=vec4(c,1.);
    }`,
  });
  screen.add(new T.Mesh(new T.PlaneGeometry(2, 2), material));
  return (scene, camera) => {
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(screen, eye);
  };
}
