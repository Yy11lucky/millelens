varying vec3 vPoint;
varying vec3 vNormal;
varying float vShade;
varying float vInk;
uniform float etch;

float sat(float x) { return clamp(x,0.,1.); }
float lobe(vec3 n,vec3 axis,float exponent) {
  return pow(sat(dot(n,normalize(axis))),exponent);
}

// Object-space grain follows the model even when it is turned over.
float hash3(vec3 p) {
  p=fract(p*vec3(.1031,.1030,.0973));
  p+=dot(p,p.yzx+33.33);
  return fract((p.x+p.y)*p.z);
}
float softNoise(vec3 p) {
  vec3 i=floor(p), f=fract(p);
  f=f*f*(3.-2.*f);
  vec3 u=vec3(1.,0.,0.);
  return mix(
    mix(mix(hash3(i),hash3(i+u.xyy),f.x),mix(hash3(i+u.yxy),hash3(i+u.xxy),f.x),f.y),
    mix(mix(hash3(i+u.yyx),hash3(i+u.xyx),f.x),mix(hash3(i+u.yxx),hash3(i+u.xxx),f.x),f.y),f.z);
}

// A narrow line in an object-space field. For features smaller than one
// pixel, spread their contrast over the footprint to limit shimmer.
float filament(float field,float width,float footprint) {
  float slope=length(vec2(dFdx(field),dFdy(field)))/max(footprint,.0001);
  float f=max(.00001,.48*fwidth(field));
  float w=width*min(1.,slope*.52);
  return (1.-smoothstep(max(0.,w-f),w+f,abs(field)))*min(1.,w/f)*smoothstep(.15,1.,slope);
}

void main() {
  vec3 p=vPoint;
  vec3 n=normalize(vNormal);
  float id=floor(vInk+.5);
  float ao=smoothstep(.03,.97,vShade);
  float key=dot(n,normalize(vec3(-.56,.90,.66)));
  float band=sat(.45+.27*p.y-.16*p.x+.12*p.z);
  float d=sat(.33+.47*key+.25*band);
  float edge=1.-abs(n.z);
  float rim=pow(edge,2.65);
  float side=lobe(n,vec3(.96,.14,-.155),3.);

  // Engraving is a separate, less expensive view of the same meshes.
  if(etch>.5) {
    float h=(p.y+.20*p.x+.15*p.z+.024*sin(p.x*8.+2.*p.z))*24.;
    float line=abs(fract(h)-.5)/max(.0001,fwidth(h));
    vec3 ink=mix(vec3(.038,.13,.27),vec3(.15,.55,.79),d*.87)*(.25+.75*ao);
    ink+=vec3(.42,.83,.99)*(rim+side*.32);
    ink+=vec3(.68,.94,1.)*(1.-smoothstep(.05,.97,line))*(.26+.55*ao);
    gl_FragColor=vec4(ink,1.);
    return;
  }

  // Use several tissue scales in model coordinates.
  // The coordinate warp and the relief travel with the tissue on rotation.
  float wide=softNoise(p*3.7)-.5;
  vec3 q=p+vec3(.057,-.05,.078)*wide;
  float cloud=softNoise(9.4*q)-.5;
  float mid=softNoise(22.*q+cloud*.49)-.5;
  float fine=softNoise(57.*p+cloud)-.5;
  float resolution=length(fwidth(p));
  float silk=softNoise(133.*q)-.5;
  float pore=silk*(1.-smoothstep(.006,.022,resolution));
  float textureField=wide*.48+cloud*.68+mid*.49+fine*.32+pore*.35;

  // Oblique muscle bundles spiral around the tapered end of the heart.
  float phase=.73*p.x+p.y+.26*p.z+.20*p.x*p.y-.33*p.y*p.y+
              .43*p.x*p.z+.086*wide+.026*cloud+.006*mid;
  float swept=softNoise(vec3(phase*107.,p.x*19.,p.z*17.))-.5;
  float fibres=(swept+.055*sin(phase*266.+cloud*2.))*
               (1.-smoothstep(.007,.028,fwidth(phase)));
  // Broken thread-like mottling under the surface. This is illustrative
  // pigment variation, separate from the actual geometric coronary branches.
  float across=p.z+.25*p.x-.14*p.y;
  float stream=across+.096*sin(5.*p.y+2.*p.x)+.048*cos(9.*p.y-4.*p.x)+
               .18*wide+.058*cloud+.016*mid;
  float crossFlow=p.y+.27*across+.073*sin(7.*across+1.3)+
                  .22*wide+.055*cloud+.012*mid;
  float threads=filament(sin(stream*12.7),.039,resolution)*smoothstep(-.24,.22,cloud-.21*wide);
  float mesh=filament(sin(crossFlow*18.+.58),.036,resolution)*smoothstep(-.11,.23,wide+.5*cloud);

  // Palette values are display-referred. Keep veins distinguishable but muted.
  vec3 deep,body,high;
  float sheen=.73;
  float relief=.9;
  float veins=.062;
  float fascia=0.;
  if(id==0.) {
    deep=vec3(.187,.040,.042); body=vec3(.621,.188,.17); high=vec3(.94,.479,.37);
    // Loose tissue in the atrioventricular and interventricular grooves.
    float ridge=p.x-.165+.36*p.y+.025*cos(13.*p.y);
    float ring=p.y-.101-.13*p.x-.03*cos(10.*p.x)-.058*wide;
    float front=smoothstep(.02,.25,p.z);
    float nearGroove=max(front*exp(-ridge*ridge*86.)*smoothstep(-1.12,-.53,p.y),
                         exp(-ring*ring*66.)*smoothstep(-.57,.03,p.y));
    fascia=smoothstep(.33,1.03,.93*nearGroove+.67*textureField+.29*fine);
    textureField+=fibres*.47; sheen=.94;
    relief=1.3;
  } else if(id==1.) {
    deep=vec3(.34,.073,.064); body=vec3(.80,.312,.226); high=vec3(.998,.678,.494);
  } else if(id==2.) {
    deep=vec3(.126,.108,.15); body=vec3(.298,.392,.511); high=vec3(.654,.703,.775);
  } else if(id==3.) {
    deep=vec3(.40,.078,.063); body=vec3(.89,.283,.168); high=vec3(1.,.702,.504);
    relief=.35; sheen=.92;
  } else if(id==4.) {
    deep=vec3(.126,.127,.165); body=vec3(.338,.408,.522); high=vec3(.756,.78,.817);
    relief=.43;
  } else if(id==5.) {
    deep=vec3(.367,.178,.14); body=vec3(.859,.585,.497); high=vec3(1.,.867,.744);
    veins=.28; relief=.94; sheen=.52;
  } else if(id==6.) {
    deep=vec3(.16,.028,.046); body=vec3(.51,.126,.115); high=vec3(.888,.39,.286);
    veins=.12; relief=.68; sheen=1.13;
    float hilum=length(vec3(p.x-.14,p.y-.08,p.z)*vec3(1.15,.75,1.));
    fascia=1.-smoothstep(.23,.43,hilum-.128*textureField);
  } else if(id==7.) {
    deep=vec3(.382,.209,.166); body=vec3(.816,.546,.443); high=vec3(.977,.790,.648);
    sheen=.53;
  } else {
    deep=vec3(.476,.209,.102); body=vec3(.864,.619,.402); high=vec3(1.,.908,.714);
    veins=.093; sheen=.62;
  }

  // A thin film on a rough, slightly translucent base. Recover local
  // height slopes in the camera's tangent plane without normal-map assets.
  float height=.0029*mid+.0019*fine+.00089*pore+
               (id==0. ? .0012*fibres : 0.)+.005*fascia;
  vec2 slope=vec2(dFdx(height),dFdy(height))/
      max(vec2(.001),vec2(length(dFdx(p)),length(dFdy(p))));
  vec3 wet=normalize(n-vec3(slope,0.)*relief);
  vec3 r=reflect(vec3(0.,0.,-1.),wet);

  float scatter=sat(d+.099*textureField-.024*(1.-ao));
  vec3 c=mix(deep,body,smoothstep(.025,.68,scatter));
  c=mix(c,high,.90*smoothstep(.49,1.06,scatter));
  vec3 loose=mix(vec3(.415,.174,.095),vec3(1.,.845,.578),scatter);
  c=mix(c,loose,.83*fascia);
  c+=textureField*vec3(.128,.13,.103);
  c*=1.-(threads+.64*mesh)*veins*vec3(.56,1.,.78);

  // Warm reflected light in creases plus a broad neutral edge against
  // the dark stage. Occlusion is sampled from the mesh at three scales.
  c+=vec3(.185,.162,.175)*side;
  c+=vec3(.137,.074,.06)*lobe(n,vec3(-.28,-1.,-.02),4.);
  c+=vec3(.18,.145,.118)*lobe(n,vec3(-1.,.47,.15),8.);
  c+=vec3(.20,.18,.159)*lobe(n,vec3(.73,.46,-.12),6.);
  c=mix(c,vec3(.91,.842,.788),rim*.45);
  c*=mix(vec3(.52,.32,.27),vec3(1.),ao);
  c*=.53+.47*sqrt(vShade);

  // Broad low-contrast diffusion and small broken highlights on the film.
  float box=lobe(r,vec3(-.76,.92,.29),41.);
  float pin=lobe(r,vec3(-.72,.89,.20),183.);
  float strip=smoothstep(.85,.99,r.y)*smoothstep(-.96,-.30,r.x);
  vec3 glow=vec3(1.,.918,.861)*(.128*lobe(r,vec3(-.73,.83,.3),6.)+
        .08*lobe(r,vec3(.21,1.,-.34),9.)+.31*box+.135*strip+.46*pin);
  glow+=vec3(.818,.852,.924)*(.40*lobe(r,vec3(.77,.3,-.64),24.)
                           +.29*lobe(r,vec3(.27,-.34,-1.),16.));
  c+=glow*(.91+.61*pore+.52*fine)*sheen*(.08+.92*ao);
  if(id==1.||id==2.||id==8.) c*=mix(.61,1.,ao);
  gl_FragColor=vec4(c,1.);
}
