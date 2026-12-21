import * as THREE from "three";
import { Pen } from "./pen";
import { paintActor, type Actor } from "./cast";
import { town, sky, night, earth } from "./town";
import type { Frame } from "./clock";
import { ice } from "./ice";
import { water } from "./water";
import { workshop } from "./workshop";
import { places } from "./places";
import { wind } from "./wind";

export type SetDraw = (p: Pen, f: Frame, actors: Actor[]) => void;
const sets: Record<string, SetDraw> = { wind, water, ice, workshop };
// A live texture per depth plane. Reproject ink into the camera frustum at native
// resolution on each frame (no enlarged stills). Character meshes keep world-sized
// pivots so opposing poses, walks and close-ups work at any camera position.
function surface(scene: THREE.Scene, w: number, h: number, z: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!,
    pen = new Pen(ctx);
  const texture = new THREE.CanvasTexture(c);
  texture.generateMipmaps = false;
  texture.minFilter = THREE.LinearFilter;
  const material = new THREE.ShaderMaterial({
    uniforms: { art: { value: texture }, grain: { value: 0.032 }, dark: { value: 0 }, mask: { value: 0 } },
    transparent: true,
    depthWrite: false,
    vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform sampler2D art;uniform float dark,mask,grain;varying vec2 v;
      void main(){
        vec4 c=texture2D(art,v);if(c.a<.004)discard;
        if(mask>0.){gl_FragColor=vec4(mask==1.?vec3(1.,0.,0.):vec3(0.,1.,0.),c.a);return;}
        vec2 st=gl_FragCoord.xy/vec2(1080.,1920.);
        float d=distance(st,vec2(.5,.53));
        float n=fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
        c.rgb*=mix(vec3(1.),vec3(.53,.69,.97),dark);
        c.rgb*=1.028-.255*smoothstep(.31,.77,d);
        c.rgb+=(n-.5)*grain;gl_FragColor=c;
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material);
  mesh.position.z = z;
  mesh.renderOrder = z;
  mesh.frustumCulled = false;
  scene.add(mesh);
  return {
    mesh,
    paint(x: number, y: number, width: number, content: (p: Pen) => void, mask = 0, dark = 0, grain = 0.032) {
      const height = (width * h) / w;
      mesh.visible = true;
      mesh.position.set(x, y, z);
      mesh.scale.set(width, height, 1);
      ctx.resetTransform();
      ctx.clearRect(0, 0, w, h);
      ctx.save();
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      const k = w / width;
      ctx.setTransform(k, 0, 0, -k, w / 2 - x * k, h / 2 + y * k);
      content(pen);
      ctx.restore();
      texture.needsUpdate = true;
      material.uniforms.mask.value = mask;
      material.uniforms.grain.value = grain;
      material.uniforms.dark.value = dark;
    },
    dispose() {
      texture.dispose();
      mesh.geometry.dispose();
      material.dispose();
    },
  };
}
export function theatre(canvas: HTMLCanvasElement) {
  const gl = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, alpha: false });
  gl.setSize(1080, 1920, false);
  const scene = new THREE.Scene(),
    camera = new THREE.OrthographicCamera(-540, 540, 960, -960, 0.1, 500);
  const far = surface(scene, 864, 1536, 0),
    city = surface(scene, 864, 1536, 1),
    set = surface(scene, 1080, 1920, 2);
  const people = [surface(scene, 864, 864, 3), surface(scene, 660, 660, 4)];
  return {
    paint(f: Frame, matte: boolean) {
      const {
        cam: { x, y, w },
      } = f;
      camera.position.set(x, y, 100);
      camera.zoom = 1080 / w;
      camera.updateProjectionMatrix();
      const group: Actor[] = [];
      const place = places[f.scene];
      far.mesh.visible = city.mesh.visible = !matte;
      if (place) {
        if (!matte) {
          far.paint(x, y, w, (p) => p.group(x, y, 0, w / 1080, () => place.sky(p, f)), 0, 0, 0.013);
          city.paint(x, y, w, (p) => place.distance(p, f), 0, 0, 0.013);
        }
        set.paint(x, y, w, (p) => place.draw(p, f), matte ? 1 : 0, 0, 0.013);
        people[0].mesh.visible = false;
        people[1].mesh.visible = false;
        if (!matte && place.atmosphere) {
          const vh = (w * 1920) / 1080;
          people[0].paint(x, y, vh, (p) => place.atmosphere!(p, f), 0, 0, 0);
        }
        gl.render(scene, camera);
        return;
      }
      if (!matte) {
        far.paint(x, y, w, (p) => p.group(x, y, 0, w / 1080, () => sky(p, f)));
        city.paint(x, y, w, (p) => {
          p.group(0.26 * x, 0.16 * y, 0, 1, () => town(p, f));
          earth(p, f.scene === "water" ? -100 : 0, f);
        });
      }
      const draw = sets[f.scene];
      if (!draw) throw Error("No set for " + f.scene);
      set.paint(
        x,
        y,
        w,
        (p) => {
          draw(p, f, group);
          if (f.cast) group.splice(0, group.length, ...f.cast);
          for (const a of group) {
            const r = (a.kind === "sami" ? 33 : 24) * (a.size ?? 1);
            p.oval(a.x, a.y + 1, r, 4 * (a.size ?? 1), "#20152c77");
          }
        },
        matte ? 1 : 0,
        night(f) * 0.72,
      );
      people.forEach((s, i) => {
        const a = group[i];
        s.mesh.visible = !!a;
        if (!a) return;
        const span = a.kind === "sami" ? 225 : 114,
          offset = a.kind === "sami" ? 93 : 34,
          scale = a.size ?? 1;
        s.paint(
          0,
          offset,
          span,
          (p) => p.group(0, 0, 0, a.flip ? -1 : 1, () => paintActor(p, f.t, a), 1),
          matte ? 2 : 0,
          night(f) * 0.52,
        );
        s.mesh.position.set(a.x, a.y + offset * scale, 3 + i);
        s.mesh.scale.setScalar(span * scale);
      });
      gl.render(scene, camera);
    },
    dispose() {
      [far, city, set, ...people].forEach((s) => s.dispose());
      gl.dispose();
    },
  };
}
