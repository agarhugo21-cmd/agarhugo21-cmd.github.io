
(function(){
"use strict";
var REST_URL="/proyectos/restaurante/";
var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
function $(s){return document.querySelector(s)||document.createElement('div');}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}

/* ---------- uptime desde el inicio de ASIR ---------- */
var START=new Date(2025,8,15);
function uptime(){var ms=Date.now()-START,d=Math.floor(ms/864e5),h=Math.floor(ms/36e5)%24,m=Math.floor(ms/6e4)%60;
  return d+' días, '+h+' h, '+m+' min';}
function tick(){var u=uptime();$('#uptime').textContent='uptime ASIR: '+u;$('#uptime2').textContent=u;}
tick();setInterval(tick,30000);

/* ---------- habilidades (niveles tomados de su CV en Notion) ---------- */
var IFS=[
  ['Gi0/1','Redes',['Packet Tracer','Cisco IOS','RIP','OSPF','EIGRP','VLAN e inter-VLAN','TCP/IP','Subnetting'],'solida',[['Red empresarial en Packet Tracer','/proyectos/#p4'],['Laboratorios de Packet Tracer','/proyectos/#laboratorios']]],
  ['Gi0/2','Hardware',['Montaje de equipos','Mantenimiento'],'solida'],
  ['Gi0/3','Sistemas',['Windows Server','Active Directory','PowerShell','Linux','Usuarios y permisos'],'labs',[['Alta de usuarios con PowerShell e IA','/proyectos/#p5']]],
  ['Gi0/4','Servicios',['DHCP','DNS','Servidor web'],'labs',[['Laboratorio examen ASO (RA1)','/apps/']]],
  ['Gi0/5','Virtualización',['VirtualBox','VMware','Docker'],'labs',[['Alta de usuarios con PowerShell e IA','/proyectos/#p5'],['ReservaHoteles en Docker','/proyectos/#p6']]],
  ['Gi0/6','Bases de datos',['MySQL','Oracle · visto en clase','MySQL Workbench','Triggers','Procedimientos y funciones'],'labs',[['Triggers para una tienda','/proyectos/#p3'],['ReservaHoteles','/proyectos/#p6']]],
  ['Gi0/7','Desarrollo',['HTML','CSS','JavaScript','Python','Arduino'],'labs',[['La Casa Antigua 1899','/proyectos/#p2'],['Robotics Masters','/proyectos/#p1'],['Bots de Discord y Telegram (servicio gratuito)','/ayuda/#bots']]],
  ['Gi0/8','Ciberseguridad',['Nmap','VPN IPsec','Cisco ASA','RADIUS / AAA','Port security','Criptografía','PKI'],'labs',[['Laboratorios de ciberseguridad','/proyectos/#laboratorios'],['Seguridad y alta disponibilidad','/proyectos/#seguridad']]],
  ['Gi0/9','Cloud',['AWS','IAM','Amazon S3','Consola de AWS'],'aprendiendo',[['Laboratorios de AWS Skill Builder','/trayectoria/']]],
  ['Gi0/10','Idiomas',['Inglés B2'],'b2']
];
var tb=$('#if-body');
if(!tb.children.length)IFS.forEach(function(r){var tr=document.createElement('tr');var LV={solida:['Base sólida','ok'],labs:['En prácticas y labs','lab'],aprendiendo:['Aprendiendo','new'],b2:['Nivel B2','ok']};var lv=LV[r[3]]||[r[3],'lab'];
  tr.innerHTML='<td class="port">'+r[0]+'</td><td class="area">'+r[1]+'</td><td><div class="chips">'+r[2].map(function(c){return '<span>'+esc(c)+'</span>';}).join('')+'</div>'+(r[4]?'<p class="ev">Lo demuestro en: '+r[4].map(function(e){return '<a href="'+e[1]+'">'+esc(e[0])+'</a>';}).join(' · ')+'</p>':'')+'</td><td><span class="lvl '+lv[1]+'">'+lv[0]+'</span></td><td><span class="st"><span class="led"></span>connected</span></td>';
  tb.appendChild(tr);});

/* ---------- topología de la portada ---------- */
var NS='http://www.w3.org/2000/svg';
var core={id:'core',x:260,y:240,w:150,h:64,t:'HUGO-R1',s:'core · 10.0.0.1'};
var N=[
  {id:'sobre-mi',x:86,y:64,t:'Sobre mí',s:'VLAN 10'},
  {id:'habilidades',x:260,y:64,t:'Habilidades',s:'VLAN 20'},
  {id:'proyectos',x:434,y:64,t:'Proyectos',s:'VLAN 30'},
  {id:'trayectoria',x:434,y:240,t:'Trayectoria',s:'VLAN 40'},
  {id:'ayuda',x:434,y:416,t:'Ayuda',s:'VLAN 50'},
  {id:'apps',x:260,y:416,t:'Apps',s:'VLAN 60'},
  {id:'contacto',x:86,y:416,t:'Contacto',s:'VLAN 99'},
  {id:'consola',x:86,y:240,t:'Consola',s:'CLI'}
];
var gL=$('#links'),gP=$('#pkts'),gN=$('#nodes');
function el(n,a){var e=document.createElementNS(NS,n);for(var k in a)e.setAttribute(k,a[k]);return e;}
var lines={};
N.forEach(function(n){var l=el('line',{x1:core.x,y1:core.y,x2:n.x,y2:n.y,'class':'link'});gL.appendChild(l);lines[n.id]=l;});
function drawNode(n,isCore){
  var w=n.w||124,h=n.h||52,g=el('g',{'class':'node'+(isCore?' core':''),transform:'translate('+(n.x-w/2)+','+(n.y-h/2)+')'});
  g.appendChild(el('rect',{width:w,height:h,rx:8}));
  var led=el('circle',{cx:w-12,cy:12,r:3.5,fill:'#3ddc84'});g.appendChild(led);
  var t=el('text',{x:14,y:isCore?34:24,'class':'ttl'});t.textContent=n.t;g.appendChild(t);
  var s=el('text',{x:14,y:isCore?52:40,'class':'sub'});s.textContent=n.s;g.appendChild(s);
  var host=g;
  if(!isCore){host=el('a',{href:(n.id==='contacto'||n.id==='consola')?'#'+n.id:'/'+n.id+'/','aria-label':n.t+' ('+n.s+')'});
    /* zona táctil invisible 16 px más ancha por cada lado: en el móvil el equipo se ve igual pero se pulsa mejor */
    host.appendChild(el('rect',{'class':'hit',x:n.x-w/2-16,y:n.y-h/2-16,width:w+32,height:h+32,rx:12}));host.appendChild(g);
    var go=function(){burst(n);setTimeout(function(){var d=document.getElementById(n.id);if(d&&(n.id==='contacto'||n.id==='consola'))d.scrollIntoView({behavior:reduce?'auto':'smooth'});else location.href='/'+n.id+'/';},reduce?0:380);};
    host.addEventListener('click',function(e){e.preventDefault();go();});
    host.addEventListener('mouseenter',function(){lines[n.id].classList.add('hot');});
    host.addEventListener('mouseleave',function(){lines[n.id].classList.remove('hot');});}
  gN.appendChild(host);
}
N.forEach(function(n){drawNode(n,false);});drawNode(core,true);

var P=[];
function spawn(n,out,fast){var c=el('circle',{r:fast?4.5:3,fill:out?'#47c6ff':'#ffb547'});gP.appendChild(c);
  P.push({c:c,n:n,out:out,t:0,sp:fast?0.045:0.008+Math.random()*0.006});}
function burst(n){for(var i=0;i<3;i++)setTimeout(function(){spawn(n,true,true);},i*90);}
var last=0;
function loop(ts){
  if(ts-last>420&&P.length<16){last=ts;spawn(N[Math.floor(Math.random()*N.length)],Math.random()<.55,false);}
  P=P.filter(function(p){p.t+=p.sp;var t=Math.min(1,p.t),a=p.out?{x:core.x,y:core.y}:p.n,b=p.out?p.n:{x:core.x,y:core.y};
    p.c.setAttribute('cx',a.x+(b.x-a.x)*t);p.c.setAttribute('cy',a.y+(b.y-a.y)*t);
    p.c.setAttribute('opacity',Math.sin(Math.PI*t).toFixed(2));
    if(t>=1){p.c.remove();return false;}return true;});
  if(!document.hidden)requestAnimationFrame(loop);
}
if(!reduce){requestAnimationFrame(loop);document.addEventListener('visibilitychange',function(){if(!document.hidden)requestAnimationFrame(loop);});}

/* ---------- navegación activa ---------- */
var navLinks=[].slice.call(document.querySelectorAll('#nav a'));
if('IntersectionObserver' in window){
  var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){navLinks.forEach(function(a){var h=a.getAttribute('href');a.classList.toggle('on',a.dataset.cur==='1'||h.slice(-(e.target.id.length+1))==='#'+e.target.id);});}});},{rootMargin:'-45% 0px -50% 0px'});
  document.querySelectorAll('main section[id]').forEach(function(s){io.observe(s);});
}

/* ---------- visor de diapositivas ---------- */
var S=20,k=0,img=$('#slide'),cnt=$('#count'),th=$('#thumbs');
function pad(n){return String(n).padStart(2,'0');}
for(var i=1;i<=S;i++){(function(i){var b=document.createElement('button');b.type='button';b.setAttribute('aria-label','Diapositiva '+i);
  b.innerHTML='<img src="/asti-'+pad(i)+'.jpg" alt="" loading="lazy">';b.onclick=function(){k=i-1;show();};th.appendChild(b);})(i);}
function show(){img.src='/asti-'+pad(k+1)+'.jpg';cnt.textContent=(k+1)+' / '+S;
  [].forEach.call(th.children,function(b,j){b.classList.toggle('on',j===k);if(j===k&&b.scrollIntoView)b.scrollIntoView({block:'nearest',inline:'center'});});}
$('#prev').onclick=function(){k=(k+S-1)%S;show();};
$('#next').onclick=function(){k=(k+1)%S;show();};
$('#dlg-asti').addEventListener('keydown',function(e){if(e.key==='ArrowRight'){k=(k+1)%S;show();}if(e.key==='ArrowLeft'){k=(k+S-1)%S;show();}});
function openDlg(name){var d=document.getElementById('dlg-'+name);if(!d){location.href='/proyectos/?abrir='+name;return;}if(name==='asti'){k=0;show();}if(d.showModal)d.showModal();else d.setAttribute('open','');}
document.querySelectorAll('[data-open]').forEach(function(b){b.addEventListener('click',function(){openDlg(b.dataset.open);});});
document.querySelectorAll('[data-close]').forEach(function(b){b.addEventListener('click',function(){b.closest('dialog').close();});});
document.querySelectorAll('dialog').forEach(function(d){d.addEventListener('click',function(e){if(e.target===d)d.close();});});

/* ---------- copiar ---------- */
document.querySelectorAll('[data-copy]').forEach(function(b){b.addEventListener('click',function(){
  var e=document.getElementById(b.dataset.copy),t=e.textContent.trim();
  function sel(){var r=document.createRange();r.selectNodeContents(e);var s=getSelection();s.removeAllRanges();s.addRange(r);b.textContent='Seleccionado';}
  try{navigator.clipboard.writeText(t).then(function(){b.textContent='Copiado ✓';setTimeout(function(){b.textContent='Copiar';},1800);},sel);}catch(x){sel();}
});});

/* ---------- ping en contacto ---------- */
var pingBox=$('#ping'),pinged=false;
function runPing(){if(pinged)return;pinged=true;
  var lines=['HUGO-R1# ping agarhugo21@gmail.com','Type escape sequence to abort.','Sending 5, 100-byte ICMP Echos, timeout is 2 seconds:'],i=0;
  function add(h){var d=document.createElement('div');d.innerHTML=h;pingBox.appendChild(d);}
  lines.forEach(function(l){add(esc(l));});
  var row=document.createElement('div');row.className='g';pingBox.appendChild(row);
  var n=0,iv=setInterval(function(){row.textContent+='!';n++;if(n===5){clearInterval(iv);add('Success rate is <span class="g">100 percent (5/5)</span>, round-trip min/avg/max = 1/2/4 ms');}},reduce?0:260);
}
if('IntersectionObserver' in window){new IntersectionObserver(function(es,o){if(es[0].isIntersecting){runPing();o.disconnect();}},{threshold:.4}).observe(pingBox);}else runPing();

/* ---------- consola interactiva ---------- */
var scr=$('#screen'),inp=$('#cmd'),form=$('#prompt'),hist=[],hi=0;
function out(h,cls){var d=document.createElement('div');d.className='ln'+(cls?' '+cls:'');d.innerHTML=h;scr.appendChild(d);scr.scrollTop=scr.scrollHeight;}
function echo(c){out('<span class="c">invitado@HUGO-R1:~$</span> <span class="w">'+esc(c)+'</span>');}
function go(id,label){out('<span class="d">→ abriendo '+label+'…</span>');setTimeout(function(){var d=document.getElementById(id);if(d)d.scrollIntoView({behavior:reduce?'auto':'smooth'});else location.href=(id==='consola'?'/#consola':'/'+id+'/');},350);}
var C={
  help:function(){out([
    '<span class="w">Comandos disponibles</span>',
    '  <span class="c">whoami</span>                   quién soy',
    '  <span class="c">show version</span>             ficha rápida',
    '  <span class="c">show ip interface brief</span>  mis habilidades',
    '  <span class="c">proyectos</span>                lista de proyectos',
    '  <span class="c">proyecto &lt;n&gt;</span>             abre un proyecto (1-8)',
    '  <span class="c">cv</span>                       descarga mi CV (PDF)',
    '  <span class="c">traceroute</span>               mi trayectoria',
    '  <span class="c">show interfaces</span>          mis habilidades con su evidencia',
    '  <span class="c">show inventory</span>           proyectos, laboratorios y CV',
    '  <span class="c">subnet &lt;ip/prefijo&gt;</span>     calcula una subred',
    '  <span class="c">history</span>                  comandos que has escrito',
    '  <span class="c">help &lt;comando&gt;</span>           ayuda de un comando',
    '  <span class="c">certificaciones</span>          cursos y logros',
    '  <span class="c">contacto</span>                 cómo escribirme',
    '  <span class="c">ping hugo</span>                ¿estoy disponible?',
    '  <span class="c">sudo contratar</span>           …',
    '  <span class="c">clear</span>                    limpiar pantalla'].join('\n'));},
  whoami:function(){out('<span class="w">Hugo González García</span>\nEstudiante de 2.º de ASIR en <a href="https://www.digitechfp.com" target="_blank" rel="noopener">Digitech FP Madrid</a>.\nRedes, sistemas y bases de datos. Finalista del ASTI Robotics Challenge 2026.');},
  'show version':function(){out('Hugo González García, versión <span class="w">ASIR 2.º curso · Digitech FP Madrid</span>\nuptime is <span class="a">'+uptime()+'</span>\nIdiomas: inglés B2 · Madrid · Carnet B\nEstado: <span class="g">disponible para prácticas</span>');},
  'show ip interface brief':function(){var s='<span class="d">Interface   Área              Status    Protocol</span>\n';
    IFS.forEach(function(r){s+=(r[0]+'      ').slice(0,12)+(r[1]+'                  ').slice(0,18)+'<span class="g">up        up</span>\n';});out(s.replace(/\n$/,''));},
  proyectos:function(){out(['<span class="d">#  Proyecto                        Área</span>','1  Robotics Masters (finalista)    robótica','2  La Casa Antigua 1899            web','3  Triggers para una tienda        bases de datos','4  Red empresarial (PT)          redes','5  Altas con PowerShell e IA       sistemas','6  Laboratorios de Packet Tracer  redes · ciberseguridad','7  Seguridad y alta disponib.    ciberseguridad','8  ReservaHoteles (Docker)        bases de datos · despliegue','','Escribe <span class="c">proyecto 1</span> para abrir uno.'].join('\n'));},
  traceroute:function(){var h=[['1','Bachillerato de Ciencias','2019-21'],['2','ASIR · Digitech FP','2025-27'],['3','Finalista ASTI Challenge','2026'],['4','Cisco Ciberseguridad','2026'],['5','AWS Skill Builder (IAM, S3)','2026']],i=0;
    out('traceroute to futuro.empresa.es, 30 hops max');
    (function nx(){if(i<h.length){out(' '+h[i][0]+'  '+(h[i][1]+'                          ').slice(0,28)+'<span class="a">'+h[i][2]+'</span>');i++;setTimeout(nx,reduce?0:220);}
      else out(' 6  <span class="a">* * *</span>  Request timed out. ¿Tu empresa? → <span class="c">contacto</span>');})();},
  certificaciones:function(){out('<span class="g">✓</span> Finalista ASTI Robotics Challenge (10.ª edición, 2026)  <a href="https://astichallenge.com/asti-robotics-challenge-x/" target="_blank" rel="noopener">[verificar]</a>\n<span class="g">✓</span> Introducción a la Ciberseguridad · Cisco Networking Academy  <a href="https://www.credly.com/badges/9e4b54c9-1e8d-414b-a5e9-50c37e8c5df9" target="_blank" rel="noopener">[verificar]</a>\n<span class="a">…</span> Fundamentos de Ciberseguridad · Cisco Networking Academy · en curso\n<span class="g">✓</span> Introduction to AWS IAM · AWS Skill Builder (100/100)\n<span class="g">✓</span> Introduction to Amazon S3 · AWS Skill Builder (100/100)\n<span class="a">…</span> Grado Superior en ASIR · en curso (2027)');},
  contacto:function(){out('Email     <span class="w">agarhugo21@gmail.com</span>\nTeléfono  <span class="w">+34 620 591 880</span>\nLinkedIn  <a href="https://www.linkedin.com/in/hugo-gonz%C3%A1lez-garc%C3%ADa-54010b175/" target="_blank" rel="noopener">Hugo González García</a>\nGitHub    <a href="https://github.com/agarhugo21-cmd" target="_blank" rel="noopener">agarhugo21-cmd</a>');},
  'ping hugo':function(){out('Sending 5, 100-byte ICMP Echos to hugo, timeout is 2 seconds:');var r=document.createElement('div');r.className='ln g';scr.appendChild(r);var n=0;
    var iv=setInterval(function(){r.textContent+='!';n++;scr.scrollTop=scr.scrollHeight;if(n===5){clearInterval(iv);out('Success rate is <span class="g">100 percent (5/5)</span>. Hugo está disponible.');}},reduce?0:200);},
  'sudo contratar':function(){out('[sudo] contraseña para reclutador: ********');setTimeout(function(){out('<span class="g">Acceso concedido.</span> Buena decisión.');go('contacto','contacto');},reduce?0:600);},
  sudo:function(){out('<span class="r">Uso:</span> sudo contratar');},
  clear:function(){scr.innerHTML='';},
  ls:function(){out('<span class="c">sobre-mi/</span>  <span class="c">habilidades/</span>  <span class="c">proyectos/</span>  <span class="c">trayectoria/</span>  <span class="c">ayuda/</span>  <span class="c">apps/</span>  <span class="c">contacto/</span>  cv.txt');},
  'cat cv.txt':function(){C.whoami();C.certificaciones();},
  date:function(){out(new Date().toLocaleString('es-ES'));},
  exit:function(){out('<span class="d">Connection to hugo-r1 closed… es broma, sigue mirando.</span>');},
  enable:function(){out('<span class="d">Ya estás en modo privilegiado. Prueba</span> <span class="c">show running-config</span>');},
  'show running-config':function(){out('<span class="d">!</span>\nhostname HUGO-R1\n<span class="d">!</span>\ninterface Redes\n description Cisco IOS · OSPF · EIGRP · VLAN\n no shutdown\n<span class="d">!</span>\ninterface Sistemas\n description Windows Server · AD · Linux\n no shutdown\n<span class="d">!</span>\ninterface BasesDeDatos\n description MySQL · Oracle\n no shutdown\n<span class="d">!</span>\nend');}
};
C['sobre-mi']=function(){go('sobre-mi','sobre mí');};C.about=C['sobre-mi'];C.skills=C['show ip interface brief'];C.habilidades=C.skills;
C.trayectoria=C.traceroute;C.cv=C['cat cv.txt'];C.cv=function(){out('Descargando CV… <a href="/CV-Hugo-Gonzalez-Garcia.pdf" download>CV-Hugo-Gonzalez-Garcia.pdf</a>');location.href='/CV-Hugo-Gonzalez-Garcia.pdf';};C['show projects']=C.proyectos;C['show skills']=C['show ip interface brief'];C['show contact']=C.contacto;C['show run']=C['show running-config'];C['sh ip int br']=C['show ip interface brief'];C.ping=C['ping hugo'];
/* ---------- comandos añadidos: interfaces, inventario, subredes, historial y ayuda ---------- */
function pad(s,n){s=String(s);while(s.length<n)s+=' ';return s;}
var LVL={labs:'En prácticas y labs',solida:'Base sólida',aprendiendo:'Aprendiendo',b2:'Nivel B2'};
C['show interfaces']=function(){var s='';IFS.forEach(function(r){
  s+='<span class="w">'+r[0]+'</span> <span class="g">is up, line protocol is up</span>\n  Área: '+esc(r[1])+'\n  Conocimientos: '+r[2].map(esc).join(', ')+'\n  Nivel: '+(LVL[r[3]]||r[3])+'\n';
  s+='  Lo demuestro en: '+(r[4]?r[4].map(function(e){return '<a href="'+e[1]+'">'+esc(e[0])+'</a>';}).join(' · '):'<span class="d">sin proyecto publicado todavía</span>')+'\n\n';});
  out(s.replace(/\n+$/,''));};
C['show inventory']=function(){out('<span class="d">'+pad('#',3)+pad('NAME',34)+'DESCR</span>'+'\n'+pad('1',3)+pad('Robotics Masters',34)+'<span class="d">robot finalista del ASTI 2026 · Arduino y Python</span>'+'\n'+pad('2',3)+pad('La Casa Antigua 1899',34)+'<span class="d">web de un restaurante ficticio</span>'+'\n'+pad('3',3)+pad('Triggers para una tienda',34)+'<span class="d">MySQL · 10 triggers</span>'+'\n'+pad('4',3)+pad('Red empresarial',34)+'<span class="d">Packet Tracer · 8 departamentos y 10 VLAN</span>'+'\n'+pad('5',3)+pad('Altas con PowerShell e IA',34)+'<span class="d">proyecto final 1.ª ev. de ASO: altas en AD desde un CSV</span>'+'\n'+pad('6',3)+pad('ReservaHoteles',34)+'<span class="d">aplicación de reservas en Docker</span>'+'\n'+pad('7',3)+pad('Laboratorios de Packet Tracer',34)+'<span class="d">10 laboratorios con su archivo .pkt</span>'+'\n'+pad('8',3)+pad('Seguridad y alta disponibilidad',34)+'<span class="d">6 trabajos: Nmap, malware, PKI, criptografía</span>'+'\n\nCV en PDF: <a href="/CV-Hugo-Gonzalez-Garcia.pdf" download>español</a> · <a href="/CV-Hugo-Gonzalez-Garcia-EN.pdf" download>inglés</a>\nAbre cualquiera con <span class="c">proyecto &lt;n&gt;</span>.');};
C.history=function(){if(!hist.length){out('<span class="d">Todavía no has escrito ningún comando.</span>');return;}out(hist.map(function(h,i){return pad(i+1,4)+esc(h);}).join('\n'));};
C.subnet=function(arg){if(!arg){out('<span class="r">Uso:</span> subnet 192.168.10.0/26  o  subnet 192.168.10.0 255.255.255.192');return;}
  if(!window.Subred){out('<span class="d">Más detalle en la <a href="/herramientas/">calculadora de subredes</a>.</span>');return;}
  try{var r=window.Subred.calc(arg);
    out(pad('Red',11)+'<span class="w">'+r.network+'/'+r.prefix+'</span>\n'+pad('Broadcast',11)+r.broadcast+'\n'+pad('Hosts',11)+r.first+' – '+r.last+'  <span class="d">('+r.hosts+' útiles)</span>\n'+pad('Máscara',11)+r.mask+'\n'+pad('Wildcard',11)+r.wildcard+'\n<span class="d">Más detalle en la <a href="/herramientas/">calculadora de subredes</a>.</span>');
  }catch(e){out('<span class="r">% '+esc(e.message)+'</span>');}};
var HELP={"whoami": "Muestra quién soy en dos líneas.", "show version": "Ficha rápida: estudios, idiomas y disponibilidad.", "show ip interface brief": "Mis áreas de conocimiento en formato de tabla de interfaces.", "show interfaces": "Cada área con sus tecnologías, su nivel y dónde lo demuestro.", "show inventory": "Proyectos, laboratorios y CV.", "proyectos": "Lista numerada de proyectos. Ábrelos con proyecto <n>.", "cv": "Descarga mi CV en PDF.", "subnet": "Calcula red, broadcast, hosts, máscara y wildcard. Ejemplo: subnet 10.0.0.0/30", "traceroute": "Mi trayectoria, salto a salto.", "certificaciones": "Cursos y logros con enlace para verificarlos.", "contacto": "Email, teléfono, LinkedIn y GitHub.", "ping hugo": "Comprueba si estoy disponible.", "history": "Lista de comandos que has escrito. Usa las flechas para repetirlos.", "clear": "Limpia la pantalla (también con Ctrl+L)."};
C.robot=function(){out('<span class="c">'+"         .---------.\n         |  o   o  |   ( beep )\n         |   ___   |\n         '---|_|---'\n       .-----------.\n   [O]=|  ARDUINO  |=[O]\n   [O]=|  MEGA2560 |=[O]\n       '-----------'".replace(/</g,'&lt;')+'</span>\nFinalista del ASTI Robotics Challenge 2026 con Robotics Masters.\nRuedas mecanum: se mueve en cualquier dirección. Lo programé yo.');};
var PJ=[function(){openDlg('asti');},function(){window.open(REST_URL,'_blank','noopener');out('<span class="d">Si no se abre:</span> <a href="'+REST_URL+'" target="_blank" rel="noopener">abrir la web del restaurante</a>');},function(){openDlg('sql');},function(){openDlg('redes');},function(){location.href='/proyectos/#p5';},function(){location.href='/proyectos/#laboratorios';},function(){location.href='/proyectos/#seguridad';},function(){openDlg('hoteles');}];
function run(raw){var c=raw.trim().replace(/\s+/g,' ');echo(c);if(!c)return;var l=c.toLowerCase();
  if(c){hist.push(c);hi=hist.length;}
  var m=l.match(/^proyecto\s+(\d)$/);
  if(m){var n=+m[1];if(n>=1&&n<=PJ.length){out('<span class="d">→ abriendo proyecto '+n+'…</span>');PJ[n-1]();}else out('<span class="r">% Proyecto no encontrado.</span> Usa un número del 1 al '+PJ.length+'.');return;}
  if(/^echo /.test(l)){out(esc(c.slice(5)));return;}
  var sa=c.match(/^subnet(?:\s+(.+))?$/i);if(sa){C.subnet(sa[1]);return;}
  var hx=l.match(/^help\s+(.+)$/);if(hx){var k=hx[1].trim();out(HELP[k]?'<span class="c">'+esc(k)+'</span>  '+esc(HELP[k]):'No hay ayuda para ese comando. Escribe <span class="c">help</span> para ver la lista.');return;}
  if(C[l]){C[l]();return;}
  out('<span class="r">% Invalid input detected at \'^\' marker.</span>\n<span class="d">Comando desconocido: "'+esc(c)+'". Escribe</span> <span class="c">help</span>');
}
form.addEventListener('submit',function(e){e.preventDefault();run(inp.value);inp.value='';});
var ALL=Object.keys(C).filter(function(k){return k!=='robot';}).concat(['proyecto 1','proyecto 2','proyecto 3','proyecto 4','proyecto 5','proyecto 6','proyecto 7','proyecto 8']);
inp.addEventListener('keydown',function(e){
  if(e.key==='ArrowUp'){if(hi>0){hi--;inp.value=hist[hi];}e.preventDefault();}
  else if(e.key==='ArrowDown'){if(hi<hist.length-1){hi++;inp.value=hist[hi];}else{hi=hist.length;inp.value='';}e.preventDefault();}
  else if(e.key==='Escape'){inp.value='';}
  else if(e.key==='Tab'){var v=inp.value.toLowerCase();if(!v)return;var m=ALL.filter(function(x){return x.indexOf(v)===0;});
    if(m.length===1){inp.value=m[0];e.preventDefault();}else if(m.length>1){e.preventDefault();echo(inp.value);out('<span class="d">'+m.join('   ')+'</span>');}}
  else if(e.key==='l'&&e.ctrlKey){e.preventDefault();C.clear();}
});
scr.addEventListener('click',function(){if(!getSelection().toString())inp.focus({preventScroll:true});});
document.querySelectorAll('#quick button').forEach(function(b){b.addEventListener('click',function(){run(b.textContent);});});
out('<span class="d">HUGO-R1 · Cisco-style IOS · conectado desde '+(location.hostname||'local')+'</span>');
out('Bienvenido. Escribe <span class="c">help</span> para ver los comandos.');
try{var ab=new URLSearchParams(location.search).get('abrir');if(ab&&document.getElementById('dlg-'+ab))setTimeout(function(){openDlg(ab);},400);}catch(e){}
})();
