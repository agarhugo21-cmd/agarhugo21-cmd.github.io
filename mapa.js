/* Mapa isométrico de la portada + presentación tipo vídeo */
(function(){
"use strict";
var EN=document.documentElement.lang==='en';
var SLUG=EN?{'sobre-mi':'about',habilidades:'skills',proyectos:'projects',trayectoria:'experience',ayuda:'help',apps:'apps'}:null;
function enlace(id){return id==='contacto'||id==='consola'?'#'+id:EN?'/en/'+SLUG[id]+'/':'/'+id+'/';}
var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches, movil=matchMedia('(max-width:980px)').matches;
var K=.866, S=movil?190:228, svg=document.getElementById('mapa');
function P(x,y,z){return [(x-y)*K,(x+y)*.5-(z||0)];}
function pts(a){return a.map(function(p){return p[0].toFixed(1)+','+p[1].toFixed(1);}).join(' ');}
/* caja isométrica: top/izq/der admiten detalles dibujados en plano */
function box(x,y,w,d,h,z,o){o=o||{};z=z||0;
  var a=P(x,y,z+h),b=P(x+w,y,z+h),c=P(x+w,y+d,z+h),e=P(x,y+d,z+h),c0=P(x+w,y+d,z),e0=P(x,y+d,z),b0=P(x+w,y,z),k=o.k||'';
  return '<g class="caja '+k+'"><polygon class="ft" points="'+pts([a,b,c,e])+'"/><polygon class="fi" points="'+pts([e,c,c0,e0])+'"/><polygon class="fd" points="'+pts([c,b,b0,c0])+'"/>'+
  (o.top?'<g transform="matrix(.866 .5 -.866 .5 '+a.join(' ')+')">'+o.top+'</g>':'')+
  (o.izq?'<g transform="matrix(.866 .5 0 1 '+e.join(' ')+')">'+o.izq+'</g>':'')+
  (o.der?'<g transform="matrix(.866 -.5 0 1 '+c.join(' ')+')">'+o.der+'</g>':'')+'</g>';}
function R(x,y,w,h,c){return '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" class="'+(c||'')+'"/>';}
function L(x,y,i,c){return '<rect x="'+x+'" y="'+y+'" width="4" height="4" class="l '+(c||'')+'" style="animation-delay:-'+((i*0.37)%1.7).toFixed(2)+'s"/>';}
function rep(n,f){var s='';for(var i=0;i<n;i++)s+=f(i);return s;}
var D={
 core:function(){return box(-80,-55,160,110,46,0,{k:'nucleo',
   izq:R(0,0,160,3,'cy')+'<text x="10" y="19" class="placa">HUGO-R1</text>'+rep(8,function(i){return R(10+i*17.5,26,13,11,'hu')+L(14.5+i*17.5,40,i,i%3==1?'am':'');}),
   der:rep(9,function(i){return R(10+i*10.5,12,4,24,'ra');}),
   top:rep(6,function(i){return R(18+i*8,18,3,74,'ra');})+R(86,34,42,42,'hu')+'<circle cx="107" cy="55" r="15" class="aro"/><circle cx="107" cy="55" r="5" class="cyf"/>'})},
 habilidades:function(){return rep(3,function(j){return box(-68,-42,136,84,17,j*20,{izq:rep(12,function(i){return R(8+i*10.2,6,7,6,'hu')+L(9.5+i*10.2,1.5,i+j*5,(i+j)%4==1?'am':'');}),top:j==2?R(16,14,104,56,'ln')+R(26,24,40,4,'cy'):''});});},
 proyectos:function(){return box(-44,-44,88,88,152,0,{
   izq:R(7,8,74,136,'hu')+rep(8,function(i){return R(11,13+i*16,66,12,'hoja')+L(15,17+i*16,i,'')+L(22,17+i*16,i+3,i%3==0?'am':'')+R(36,18+i*16,34,2,'ln2');}),
   der:rep(7,function(i){return R(14+i*9,14,3,124,'ra');}),top:R(20,20,48,48,'ln')});},
 'sobre-mi':function(){return box(-52,-28,104,72,7,0,{top:rep(4,function(i){return R(10,14+i*9,84,6,'hu');})+R(36,54,32,13,'ln')})+
   box(-52,-34,104,5,70,7,{izq:R(5,5,94,58,'pan')+'<circle cx="28" cy="28" r="9" class="cyf"/><path d="M12 54a16 13 0 0 1 32 0z" class="cyf"/>'+R(54,20,36,4,'cy')+R(54,30,28,4,'ln2')+R(54,40,32,4,'ln2')});},
 consola:function(){return box(-34,-18,68,40,8,0)+box(-10,-6,20,12,18,8)+box(-58,-12,116,14,76,24,{izq:R(5,5,106,62,'pan')+'<text x="12" y="24" class="cod">hugo-r1&gt;</text>'+R(12,34,58,4,'ln2')+R(12,43,40,4,'ln2')+R(12,52,8,9,'cy cur')});},
 trayectoria:function(){return box(-54,-44,108,88,74,0,{izq:R(6,7,96,58,'hu')+rep(5,function(i){return R(10+i*18.4,11,15,50,'hoja')+L(15.5+i*18.4,52,i,i==4?'am':'')+R(13+i*18.4,16,9,2,'ln2');}),top:R(24,20,60,48,'ln')});},
 ayuda:function(){return box(-46,-36,92,74,16,0,{k:'calida',top:R(38,10,46,20,'pan')+R(43,16,26,3,'cy')+rep(12,function(i){return R(40+(i%3)*15,36+(i/3|0)*8.5,11,5.5,'hu');})})+box(-40,-34,20,70,11,20,{k:'claro'})+box(-40,-34,20,18,5,16)+box(-40,18,20,18,5,16);},
 apps:function(){return box(-56,-56,50,50,46,0,{k:'cian',top:R(12,12,26,26,'ln')})+box(6,-56,50,50,28,0,{top:R(12,12,26,26,'ln')})+box(-56,6,50,50,28,0,{top:R(12,12,26,26,'ln')})+box(6,6,50,50,64,0,{k:'ambar',izq:R(8,10,34,24,'hu')+L(13,15,1,'')+L(21,15,3,'am'),top:R(12,12,26,26,'ln')});},
 contacto:function(){return box(-44,-34,88,68,20,0,{izq:rep(4,function(i){return L(10+i*9,9,i,i==2?'am':'');})+R(52,7,26,8,'hu')})+box(-36,-26,6,6,62,20)+box(28,-26,6,6,62,20)+'<g class="ondas"><path d="M-22 -72a26 26 0 0 1 44 0"/><path d="M-36 -82a43 43 0 0 1 72 0"/><path d="M-50 -92a60 60 0 0 1 100 0"/></g>';}
};
var N=[
 {id:'proyectos',v:'VLAN 30',t:'Proyectos',x:-1,y:-1,alto:200},{id:'habilidades',v:'VLAN 20',t:'Habilidades',x:0,y:-1,alto:100},{id:'sobre-mi',v:'VLAN 10',t:'Sobre mí',x:-1,y:0,alto:110},
 {id:'trayectoria',v:'VLAN 40',t:'Trayectoria',x:1,y:-1,alto:120},{id:'consola',v:'CLI',t:'Consola',x:-1,y:1,alto:130},
 {id:'ayuda',v:'VLAN 50',t:'Ayuda',x:1,y:0,alto:80},{id:'contacto',v:'VLAN 99',t:'Contacto',x:0,y:1,alto:130},{id:'apps',v:'VLAN 60',t:'Apps',x:1,y:1,alto:120}];
var DESC={'proyectos':'Robótica, redes, bases de datos y web.','habilidades':'Mis áreas, con mi nivel real en cada una.','sobre-mi':'Quién soy.','trayectoria':'Estudios y certificaciones.','consola':'Recorre la web escribiendo comandos.','ayuda':'Ayuda informática voluntaria.','contacto':'Email, teléfono, WhatsApp y LinkedIn.','apps':'Laboratorios para practicar.'};
if(EN){var TEN={'sobre-mi':'About me',habilidades:'Skills',proyectos:'Projects',trayectoria:'Experience',ayuda:'Help',apps:'Apps',contacto:'Contact',consola:'Console'};N.forEach(function(n){n.t=TEN[n.id];});
  DESC={proyectos:'Robotics, networks, databases and web.',habilidades:'My areas, with my real level in each one.','sobre-mi':'Who I am.',trayectoria:'Studies and certifications.',consola:'Browse the site by typing commands.',ayuda:'Volunteer IT help.',contacto:'Email, phone, WhatsApp and LinkedIn.',apps:'Labs to practise with.'};}
/* cables: siempre por los ejes del suelo; los de las esquinas llevan su propio carril */
function ruta(n){var x=n.x*S,y=n.y*S,o=22,p;
  if(!n.x||!n.y)p=[[x*.2,y*.2],[x,y]];
  else p=n.x===n.y?[[n.x*20,-n.y*-o*n.x*n.y],[n.x*S*.5,n.y*o],[n.x*S*.5,y],[x,y]]:[[n.x*20,n.y*o],[n.x*S*.5,n.y*o],[n.x*S*.5,y],[x,y]];
  return 'M'+p.map(function(q){return P(q[0],q[1]).map(function(v){return v.toFixed(1);}).join(' ');}).join('L');}
var suelo='',G=62.5;for(var i=-22;i<=22;i++){var a=P(i*G,-22*G),b=P(i*G,22*G),c=P(-22*G,i*G),d=P(22*G,i*G);suelo+='M'+a+'L'+b+'M'+c+'L'+d;}
var W=4*S*K+(movil?200:196),Y0=-S-(movil?282:205),H=2*S+(movil?415:325);
svg.setAttribute('viewBox',[-W/2,Y0,W,H].join(' '));
function equipo(n){var p=P(n.x*S,n.y*S);
  return '<a class="eq" data-id="'+n.id+'" href="'+enlace(n.id)+'" aria-label="'+n.t+' ('+n.v+'). '+DESC[n.id]+'"><g transform="translate('+p.map(function(v){return v.toFixed(1);}).join(' ')+')"><ellipse class="toque" cx="0" cy="-20" rx="100" ry="82"/><g class="sube">'+D[n.id]()+'</g><text class="rot" x="'+(n.id==='habilidades'&&!movil?-20:0)+'" y="'+(movil?({proyectos:-246,habilidades:-158,'sobre-mi':-166,apps:92,consola:66}[n.id]||76):({apps:88,habilidades:76,'sobre-mi':74,consola:58}[n.id]||70))+'">'+n.t+'<tspan class="vl" x="'+(n.id==='habilidades'&&!movil?-20:0)+'" dy="1.2em">'+n.v+'</tspan></text></g></a>';}
var antes=N.filter(function(n){return n.x+n.y<0||(n.x+n.y===0&&n.x>0);}),desp=N.filter(function(n){return antes.indexOf(n)<0;});
svg.innerHTML='<g id="cam"><path class="suelo" d="'+suelo+'"/><g id="cables">'+N.map(function(n){return '<path class="cable" data-id="'+n.id+'" pathLength="1" d="'+ruta(n)+'"/><path class="vivo" data-id="'+n.id+'" pathLength="1" d="'+ruta(n)+'"/>';}).join('')+'</g><g id="paq"></g>'+antes.map(equipo).join('')+'<g class="eq" data-id="core">'+D.core()+'</g>'+desp.map(equipo).join('')+'</g>';
var cam=svg.querySelector('#cam'),gp=svg.querySelector('#paq'),raiz=document.documentElement;
function q(id){return [].slice.call(svg.querySelectorAll('[data-id="'+id+'"]'));}
function arriba(id,v){q(id).forEach(function(e){e.classList.toggle('up',v);});}
var ids=N.map(function(n){return n.id;});

/* tráfico */
var paq=[],ult=0,activo=null,visible=true;
function lanza(id,fuera,vel){var c=q(id)[1];if(!c||!c.classList.contains('up'))return;var e=document.createElementNS(svg.namespaceURI,'g');e.setAttribute('class',fuera?'pk':'pk am');e.innerHTML='<polygon points="0,-5 8.7,0 0,5 -8.7,0"/>';gp.appendChild(e);paq.push({e:e,c:c,l:c.getTotalLength(),f:fuera,t:0,v:vel||.55+Math.random()*.4});}
var prev=0;function bucle(ts){var dt=Math.min(.05,(ts-prev)/1000);prev=ts;
  if(visible&&!document.hidden){
    if(activo){if(ts-ult>150){ult=ts;lanza(activo,true,1.3);}}
    else if(ts-ult>240&&paq.length<16){ult=ts;lanza(ids[Math.random()*ids.length|0],Math.random()<.55);}
    paq=paq.filter(function(p){p.t+=dt*p.v;if(p.t>=1){p.e.remove();return false;}var o=p.c.getPointAtLength(p.l*(p.f?p.t:1-p.t));p.e.setAttribute('transform','translate('+o.x.toFixed(1)+' '+o.y.toFixed(1)+')');return true;});}
  requestAnimationFrame(bucle);}
if(!reduce){requestAnimationFrame(bucle);new IntersectionObserver(function(e){visible=e[0].isIntersecting;}).observe(svg);}
var info=document.getElementById('mapa-info'),base=info.innerHTML;
/* línea de consola en la barra: cuenta qué hay en cada equipo */
var hueco=document.querySelector('.bar .nav'),cli=document.createElement('p'),NEU=EN?'8 interfaces up. Choose a device to open it':'8 interfaces up. Elige un equipo para abrirlo';
cli.className='bar-cli';cli.setAttribute('aria-hidden','true');cli.innerHTML='<b>HUGO-R1#</b> <span></span><i></i>';if(hueco)hueco.parentNode.insertBefore(cli,hueco.nextSibling);
function linea(id){var n=N.filter(function(x){return x.id===id;})[0],v=n&&/\d+/.exec(n.v);cli.lastChild.previousSibling.innerHTML=n?'<em>'+n.v+'</em> '+(v?'10.0.'+v[0]+'.0/24 ':'')+'<strong>'+n.t+'</strong> '+DESC[id]:NEU;}
linea(null);
function foco(id){activo=id;svg.classList.toggle('con-foco',!!id);ids.forEach(function(i){q(i).forEach(function(e){e.classList.toggle('foco',i===id);});});
  if(id){var n=N.filter(function(n){return n.id===id;})[0];info.innerHTML='<b>'+n.t+'</b> '+DESC[id];}else info.innerHTML=base;linea(id);}
svg.querySelectorAll('a.eq').forEach(function(a){var id=a.dataset.id;a.addEventListener('mouseenter',function(){foco(id);});a.addEventListener('mouseleave',function(){foco(null);});a.addEventListener('focus',function(){foco(id);});a.addEventListener('blur',function(){foco(null);});});

/* ---------- presentación ---------- */
var intro=document.getElementById('intro'),caps=[].slice.call(intro.querySelectorAll('.cap')),barra=intro.querySelector('.avance i');
caps.forEach(function(c){var n=0;(function w(e){[].slice.call(e.childNodes).forEach(function(x){if(x.nodeType===3){var f=document.createDocumentFragment();x.nodeValue.split(/(\s+)/).forEach(function(s){if(!s.trim()){f.appendChild(document.createTextNode(s));return;}var o=document.createElement('span'),i=document.createElement('span');o.className='pal';i.textContent=s;i.style.setProperty('--n',n++);o.appendChild(i);f.appendChild(o);});e.replaceChild(f,x);}else w(x);});})(c);});
var FIN=4500;
/* [instante, equipo al que mira la cámara, zoom] */
var CAM=[[0,'core',4.4],[2300,'core',3.4],[FIN,null,1]];
var LUZ={core:60,proyectos:2300,habilidades:2480,'sobre-mi':2660,ayuda:2840,contacto:3020,trayectoria:3200,consola:3380,apps:3560};
function centro(id){if(!id||id==='core')return [0,-20];var n=N.filter(function(n){return n.id===id;})[0],p=P(n.x*S,n.y*S);return [p[0],p[1]-(id==='proyectos'?70:25)];}
function mira(){var m=svg.getScreenCTM();if(!m)return [0,0];var p=svg.createSVGPoint();p.x=innerWidth*(movil?.5:.755);p.y=innerHeight*(movil?.36:.5);p=p.matrixTransform(m.inverse());return [p.x,p.y];}
var T=mira(),enMarcha=false,t0=0,calma=false; /* calma: sin movimiento de cámara, solo fundidos */
function suave(u){return u<.5?4*u*u*u:1-Math.pow(-2*u+2,3)/2;}
function pinta(t){
  var i=0;while(i<CAM.length-2&&t>=CAM[i+1][0])i++;var A=CAM[i],B=CAM[i+1],r=Math.max(0,Math.min(1,(t-A[0])/(B[0]-A[0]))),u=A[1]===B[1]?r:suave(r);
  var a=centro(A[1]),b=B[1]?centro(B[1]):[0,0],z=Math.exp(Math.log(A[2])+(Math.log(B[2])-Math.log(A[2]))*u);
  var ax=T[0]-A[2]*a[0],ay=T[1]-A[2]*a[1];
  /* se interpola el punto mirado y el lugar de la pantalla donde queda */
  var fx=a[0]+(b[0]-a[0])*u,fy=a[1]+(b[1]-a[1])*u,tx=B[1]?T[0]:T[0]*(1-u),ty=B[1]?T[1]:T[1]*(1-u);
  if(calma)cam.removeAttribute('transform');else cam.setAttribute('transform','translate('+(tx-z*fx).toFixed(2)+' '+(ty-z*fy).toFixed(2)+') scale('+z.toFixed(4)+')');
  Object.keys(LUZ).forEach(function(k){arriba(k,t>=LUZ[k]);});
  caps.forEach(function(c){c.classList.toggle('on',t>=+c.dataset.de&&t<+c.dataset.a);c.classList.toggle('ido',t>=+c.dataset.a);var v=(t-c.dataset.de)/250,w=(c.dataset.a-t)/200;c.style.opacity=calma?Math.max(0,Math.min(1,v,w)):'';});
  barra.style.transform='scaleX('+Math.min(1,t/FIN)+')';}
function acaba(){enMarcha=false;pinta(FIN);cam.removeAttribute('transform');caps.forEach(function(c){c.classList.remove('on');c.classList.add('ido');});
  raiz.classList.remove('en-intro','calma');raiz.classList.add('intro-fin','intro-lista');intro.setAttribute('aria-hidden','true');intro.inert=true;}
function paso(ts){if(!enMarcha)return;var t=Math.max(0,ts-t0);if(t>=FIN){acaba();return;}pinta(t);requestAnimationFrame(paso);}
function empieza(){scrollTo(0,0);raiz.classList.remove('intro-fin');raiz.classList.toggle('calma',calma);raiz.classList.add('en-intro','intro-lista');intro.inert=false;intro.removeAttribute('aria-hidden');T=mira();t0=performance.now();enMarcha=true;foco(null);pinta(0);requestAnimationFrame(paso);}
document.getElementById('saltar').addEventListener('click',acaba);
addEventListener('keydown',function(e){if(e.key==='Escape'&&enMarcha)acaba();});
addEventListener('resize',function(){if(enMarcha)T=mira();});
if(!movil&&raiz.classList.contains('en-intro')){calma=reduce;empieza();}else acaba();
/* en la portada el mapa hace de menú: los enlaces de la barra aparecen al dejar atrás el mapa */
new IntersectionObserver(function(e){raiz.classList.toggle('sobre-mapa',e[e.length-1].intersectionRatio>.35);},{threshold:[0,.35,.5]}).observe(document.getElementById('inicio'));
})();
