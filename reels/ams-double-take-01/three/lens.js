import * as T from "three";
// Soft contact shadows and a depth-aware lens for the tram, hall and tabletop model.
export function lens(renderer, width, height) {
  const target = new T.WebGLRenderTarget(width, height, { samples: 4 });
  target.texture.colorSpace = T.SRGBColorSpace;
  target.texture.generateMipmaps = true;
  target.texture.minFilter = T.LinearMipmapLinearFilter;
  target.depthTexture = new T.DepthTexture(width, height, T.UnsignedIntType);
  const screen = new T.Scene(),
    eye = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const uniforms = {
    rgb: { value: target.texture },
    depth: { value: target.depthTexture },
    px: { value: new T.Vector2(1 / width, 1 / height) },
    lens: { value: new T.Vector4() },
    strength: { value: 1 },
  };
  const mat = new T.ShaderMaterial({
    uniforms,
    depthWrite: false,
    depthTest: false,
    vertexShader: `varying vec2 p;void main(){p=uv; gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `
 uniform sampler2D rgb,depth;
 uniform vec2 px;
 uniform vec4 lens;
 uniform float strength;
 varying vec2 p;
 float zAt(vec2 a){
 float d=texture2D(depth,a).r;
 return lens.w>0.5?mix(lens.x,lens.y,d):lens.x*lens.y/(lens.y-d*(lens.y-lens.x));
 }
 void main(){
   float z=zAt(p),focus=lens.z;
   vec2 stepv=vec2(1.,0.);
   mat2 rot=mat2(-.73737,.67549,-.67549,-.73737);
   float ao=0.;
   float ortho=lens.w;
   float spread=clamp(170./max(z,.5),5.,36.);
   spread=mix(spread,15.,ortho);
   float radius=min(13.,abs(z-focus)/max(.2,z)*strength);
   vec3 col=texture2D(rgb,p).rgb;
   vec3 sum=col;float total=1.;
   vec3 bloom=vec3(0.);
   for(int i=0;i<16;i++){
     stepv=rot*stepv;
     float f=(float(i)+.5)/16.;
     vec2 offset=stepv*px;
     float dist=z-zAt(p+offset*(spread*f+1.));
     ao+=smoothstep(.007,.088,dist)*(1.-smoothstep(.07,.82,dist));
     vec2 pt=p+offset*(radius*sqrt(f));
     vec3 blur=texture2D(rgb,pt).rgb;
     float w=1.-.91*smoothstep(.04,.31,abs(zAt(pt)-z)/z);
     sum+=blur*w;total+=w;
     vec3 ray=textureLod(rgb,p+offset*(5.+31.*f),4.3).rgb;
     bloom+=ray*smoothstep(.48,.88,dot(ray,vec3(.39,.5,.11)));
   }
   col=mix(col,sum/total,smoothstep(.1,2.4,radius));
   col*=max(.4,1.-ao*.055);
   col+=bloom*.026;
   // Warm highlights, blue ambient fill and gentle edge falloff.
   col*=vec3(1.09,1.016,1.05)*(1.08-.59*dot(p-.5,p-.5));
   col+=vec3(.002,.003,.009);
   col=col*(1.+.094*col)/(1.+.234*col);
   col=linearToOutputTexel(vec4(col,1.)).rgb;
   col=mix(vec3(dot(col,vec3(.23,.69,.08))),col,1.14);
   gl_FragColor=vec4(clamp((col-.43)*1.066+.43,0.,1.),1.);
 }`,
  });
  screen.add(new T.Mesh(new T.PlaneGeometry(2, 2), mat));
  return (s, c, focus = 50, strength = 0) => {
    uniforms.lens.value.set(c.near, c.far, focus, c.isOrthographicCamera ? 1 : 0);
    uniforms.strength.value = strength;
    renderer.setRenderTarget(target);
    renderer.render(s, c);
    renderer.setRenderTarget(null);
    renderer.render(screen, eye);
  };
}
