shader_type spatial;
render_mode cull_disabled;
varying vec2 world_xz;
void vertex(){world_xz=(MODEL_MATRIX*vec4(VERTEX,1.0)).xz;}
void fragment(){
 vec2 p=world_xz;
 float a=sin(p.x*.095+p.y*.041+TIME*.9+sin(p.y*.027))*0.48;
 float b=sin(p.y*.23-p.x*.031+TIME*1.4)*0.32;
 float c=sin(p.y*.49+p.x*.08+TIME*2.1)*0.20;
 float crest=smoothstep(.58,.96,a+b+c);
 ALBEDO=mix(vec3(.045,.145,.145),vec3(.24,.36,.32),crest*.65);
 ROUGHNESS=.28+crest*.15;
 NORMAL=normalize(NORMAL+vec3(.025*a,.015*b,.06*c));
}
