#version 300 es
// Petals, leaves, snow and paper lamps as cards that turn in the air.
layout(location=0) in vec4 aPos; layout(location=1) in vec4 aTurn; layout(location=2) in vec4 aMore;
uniform vec2 uRes; uniform float uFocal; uniform vec3 uEye; uniform vec2 uTurn;
out vec2 vUv; flat out vec4 vInfo; out vec3 vAt; flat out float vFace;
void main(){ vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.; int kind=int(aTurn.z); vUv=c; vInfo=vec4(aTurn.z,aMore.x,aMore.y,aMore.z);
  float s=aPos.w; vec2 q=c; if(kind==4) q*=vec2(3.2); float co=cos(aTurn.x),si=sin(aTurn.x),f=cos(aTurn.y); vFace=f; if(kind!=4) q.y*=mix(.25,1.,abs(f)); q=mat2(co,si,-si,co)*q*s; vec3 p=aPos.xyz+vec3(q,0.); vAt=aPos.xyz; vec3 r=p-uEye; gl_Position=vec4((r.xy-r.z*uTurn)*uFocal/(uRes*.5),0.,r.z); }
