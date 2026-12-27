// Aria attraversata dal sole (solo Extreme): lungo ogni raggio si legge la mappa delle ombre del sole.
// Lavora a un terzo della risoluzione; il passaggio finale (GradeShader) la ricompone seguendo la profondità.
import * as T from "./vendor/three/three.module.js";
import { Pass, FullScreenQuad } from "./vendor/three/addons/postprocessing/Pass.js";

export class AirPass extends Pass{
  constructor(camera,sun){
    super();
    this.camera=camera;this.sun=sun;this.needsSwap=false;this.active=false;
    this.target=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false});
    this.material=new T.ShaderMaterial({depthTest:false,depthWrite:false,
      uniforms:{tDepth:{value:null},tShade:{value:null},uInvProj:{value:new T.Matrix4()},uToShade:{value:new T.Matrix4()}},
      vertexShader:"varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}",
      fragmentShader:`
        uniform highp sampler2D tDepth;uniform highp sampler2DShadow tShade;uniform mat4 uInvProj,uToShade;varying vec2 vUv;
        void main(){
          vec4 e=uInvProj*vec4(vUv*2.-1.,textureLod(tDepth,vUv,0.).r*2.-1.,1.);
          vec3 p=e.xyz/e.w;float full=length(p),len=min(full,430.);
          vec3 a=(uToShade*vec4(0.,0.,0.,1.)).xyz,b=(uToShade*vec4(p*(len/full),1.)).xyz;
          float jitter=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
          float sum=0.,all=0.;
          for(int i=0;i<14;i++){
            // Passi più fitti vicino alla camera.
            float s=(float(i)+jitter)/14.;float at=s*s,w=s*exp(-at*len*.0021);
            vec3 q=mix(a,b,at);
            bool out_=any(greaterThan(abs(q.xy-.5),vec2(.495)));
            sum+=w*(out_?1.:texture(tShade,vec3(q.xy,q.z-.0006)));all+=w;
          }
          gl_FragColor=vec4(sum/max(all,.0001)*(1.-exp(-len*.0034)),full,0.,1.);
        }`});
    this.quad=new FullScreenQuad(this.material);
  }
  setSize(w,h){this.target.setSize(Math.max(1,Math.ceil(w/3)),Math.max(1,Math.ceil(h/3)));}
  render(renderer,writeBuffer,readBuffer){
    const shade=this.sun.shadow.map?.depthTexture;
    this.active=!!(this.wanted&&shade&&shade.compareFunction&&readBuffer.depthTexture);
    if(!this.active)return;
    const u=this.material.uniforms,old=renderer.getRenderTarget();
    u.tDepth.value=readBuffer.depthTexture;u.tShade.value=shade;
    u.uInvProj.value.copy(this.camera.projectionMatrixInverse);
    u.uToShade.value.multiplyMatrices(this.sun.shadow.matrix,this.camera.matrixWorld);
    renderer.setRenderTarget(this.target);this.quad.render(renderer);renderer.setRenderTarget(old);
  }
  dispose(){this.target.dispose();this.material.dispose();this.quad.dispose();}
}
