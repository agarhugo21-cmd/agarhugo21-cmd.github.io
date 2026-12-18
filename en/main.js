
(function(){
"use strict";
var REST_URL="/proyectos/restaurante/";var SL={'sobre-mi':'about','habilidades':'skills','proyectos':'projects','trayectoria':'experience','ayuda':'help','apps':'apps','contacto':'contact'};
var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
function $(s){return document.querySelector(s)||document.createElement('div');}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}

/* ---------- uptime desde el inicio de ASIR ---------- */
var START=new Date(2025,8,15);
function uptime(){var ms=Date.now()-START,d=Math.floor(ms/864e5),h=Math.floor(ms/36e5)%24,m=Math.floor(ms/6e4)%60;
  return d+' days, '+h+' h, '+m+' min';}
function tick(){var u=uptime();$('#uptime').textContent='uptime ASIR: '+u;$('#uptime2').textContent=u;}
tick();setInterval(tick,30000);

/* ---------- habilidades (niveles tomados de su CV en Notion) ---------- */
var IFS=[
  ['Gi0/1','Networks',['Packet Tracer','Cisco IOS','RIP','OSPF','EIGRP','VLAN and inter-VLAN','TCP/IP','Subnetting'],'solida',[['Enterprise network in Packet Tracer','/en/projects/#p4'],['Packet Tracer labs','/en/projects/#laboratorios']]],
  ['Gi0/2','Hardware',['PC assembly','Maintenance'],'solida'],
  ['Gi0/3','Systems',['Windows Server','Active Directory','PowerShell','Linux','Users and permissions'],'labs',[['User creation with PowerShell and AI','/en/projects/#p5']]],
  ['Gi0/4','Services',['DHCP','DNS','Web server'],'labs',[['ASO exam lab (RA1)','/en/apps/']]],
  ['Gi0/5','Virtualisation',['VirtualBox','VMware','Docker'],'labs',[['User creation with PowerShell and AI','/en/projects/#p5'],['ReservaHoteles on Docker','/en/projects/#p6']]],
  ['Gi0/6','Databases',['MySQL','Oracle · covered in class','MySQL Workbench','Triggers','Stored procedures and functions'],'labs',[['Triggers for a shop','/en/projects/#p3'],['ReservaHoteles','/en/projects/#p6']]],
  ['Gi0/7','Development',['HTML','CSS','JavaScript','Python','Arduino'],'labs',[['La Casa Antigua 1899','/en/projects/#p2'],['Robotics Masters','/en/projects/#p1'],['Discord and Telegram bots (free service)','/en/help/#bots']]],
  ['Gi0/8','Cybersecurity',['Nmap','IPsec VPN','Cisco ASA','RADIUS / AAA','Port security','Cryptography','PKI'],'labs',[['Cybersecurity labs','/en/projects/#laboratorios'],['Security and high availability','/en/projects/#seguridad']]],
  ['Gi0/9','Cloud',['AWS','IAM','Amazon S3','AWS Console'],'aprendiendo',[['AWS Skill Builder labs','/en/experience/']]],
  ['Gi0/10','Languages',['English B2'],'b2']
];
var tb=$('#if-body');
if(!tb.children.length)IFS.forEach(function(r){var tr=document.createElement('tr');var LV={solida:['Confident','ok'],labs:['Practised in labs','lab'],aprendiendo:['Learning','new'],b2:['B2 level','ok']};var lv=LV[r[3]]||[r[3],'lab'];
  tr.innerHTML='<td class="port">'+r[0]+'</td><td class="area">'+r[1]+'</td><td><div class="chips">'+r[2].map(function(c){return '<span>'+esc(c)+'</span>';}).join('')+'</div>'+(r[4]?'<p class="ev">Shown in: '+r[4].map(function(e){return '<a href="'+e[1]+'">'+esc(e[0])+'</a>';}).join(' · ')+'</p>':'')+'</td><td><span class="lvl '+lv[1]+'">'+lv[0]+'</span></td><td><span class="st"><span class="led"></span>connected</span></td>';
  tb.appendChild(tr);});

/* ---------- topología de la portada ---------- */
var NS='http://www.w3.org/2000/svg';
var core={id:'core',x:260,y:240,w:150,h:64,t:'HUGO-R1',s:'core · 10.0.0.1'};
var N=[
  {id:'sobre-mi',x:86,y:64,t:'About me',s:'VLAN 10'},
  {id:'habilidades',x:260,y:64,t:'Skills',s:'VLAN 20'},
  {id:'proyectos',x:434,y:64,t:'Projects',s:'VLAN 30'},
  {id:'trayectoria',x:434,y:240,t:'Experience',s:'VLAN 40'},
  {id:'ayuda',x:434,y:416,t:'Help',s:'VLAN 50'},
  {id:'apps',x:260,y:416,t:'Apps',s:'VLAN 60'},
  {id:'contacto',x:86,y:416,t:'Contact',s:'VLAN 99'},
  {id:'consola',x:86,y:240,t:'Console',s:'CLI'}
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
  if(!isCore){host=el('a',{href:(n.id==='contacto'||n.id==='consola')?'#'+n.id:'/en/'+SL[n.id]+'/','aria-label':n.t+' ('+n.s+')'});
    /* zona táctil invisible 16 px más ancha por cada lado: en el móvil el equipo se ve igual pero se pulsa mejor */
    host.appendChild(el('rect',{'class':'hit',x:n.x-w/2-16,y:n.y-h/2-16,width:w+32,height:h+32,rx:12}));host.appendChild(g);
    var go=function(){burst(n);setTimeout(function(){var d=document.getElementById(n.id);if(d&&(n.id==='contacto'||n.id==='consola'))d.scrollIntoView({behavior:reduce?'auto':'smooth'});else location.href='/en/'+SL[n.id]+'/';},reduce?0:380);};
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
for(var i=1;i<=S;i++){(function(i){var b=document.createElement('button');b.type='button';b.setAttribute('aria-label','Slide '+i);
  b.innerHTML='<img src="/asti-'+pad(i)+'.jpg" alt="" loading="lazy">';b.onclick=function(){k=i-1;show();};th.appendChild(b);})(i);}
function show(){img.src='/asti-'+pad(k+1)+'.jpg';cnt.textContent=(k+1)+' / '+S;
  [].forEach.call(th.children,function(b,j){b.classList.toggle('on',j===k);if(j===k&&b.scrollIntoView)b.scrollIntoView({block:'nearest',inline:'center'});});}
$('#prev').onclick=function(){k=(k+S-1)%S;show();};
$('#next').onclick=function(){k=(k+1)%S;show();};
$('#dlg-asti').addEventListener('keydown',function(e){if(e.key==='ArrowRight'){k=(k+1)%S;show();}if(e.key==='ArrowLeft'){k=(k+S-1)%S;show();}});
function openDlg(name){var d=document.getElementById('dlg-'+name);if(!d){location.href='/en/projects/?abrir='+name;return;}if(name==='asti'){k=0;show();}if(d.showModal)d.showModal();else d.setAttribute('open','');}
document.querySelectorAll('[data-open]').forEach(function(b){b.addEventListener('click',function(){openDlg(b.dataset.open);});});
document.querySelectorAll('[data-close]').forEach(function(b){b.addEventListener('click',function(){b.closest('dialog').close();});});
document.querySelectorAll('dialog').forEach(function(d){d.addEventListener('click',function(e){if(e.target===d)d.close();});});

/* ---------- copiar ---------- */
document.querySelectorAll('[data-copy]').forEach(function(b){b.addEventListener('click',function(){
  var e=document.getElementById(b.dataset.copy),t=e.textContent.trim();
  function sel(){var r=document.createRange();r.selectNodeContents(e);var s=getSelection();s.removeAllRanges();s.addRange(r);b.textContent='Selected';}
  try{navigator.clipboard.writeText(t).then(function(){b.textContent='Copied ✓';setTimeout(function(){b.textContent='Copy';},1800);},sel);}catch(x){sel();}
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
function echo(c){out('<span class="c">guest@HUGO-R1:~$</span> <span class="w">'+esc(c)+'</span>');}
function go(id,label){out('<span class="d">→ opening '+label+'…</span>');setTimeout(function(){var d=document.getElementById(id);if(d)d.scrollIntoView({behavior:reduce?'auto':'smooth'});else location.href=(id==='consola'?'/en/#consola':'/en/'+SL[id]+'/');},350);}
var C={
  help:function(){out([
    '<span class="w">Available commands</span>',
    '  <span class="c">whoami</span>                   who I am',
    '  <span class="c">show version</span>             quick facts',
    '  <span class="c">show ip interface brief</span>  my skills',
    '  <span class="c">projects</span>                 list of projects',
    '  <span class="c">project &lt;n&gt;</span>              open a project (1-8)',
    '  <span class="c">cv</span>                       download my CV (PDF)',
    '  <span class="c">traceroute</span>               my journey',
    '  <span class="c">show interfaces</span>          my skills and their evidence',
    '  <span class="c">show inventory</span>           projects, labs and CV',
    '  <span class="c">subnet &lt;ip/prefix&gt;</span>       work out a subnet',
    '  <span class="c">history</span>                  commands you have typed',
    '  <span class="c">help &lt;command&gt;</span>           help for one command',
    '  <span class="c">certifications</span>           courses and achievements',
    '  <span class="c">contact</span>                  how to reach me',
    '  <span class="c">ping hugo</span>                am I available?',
    '  <span class="c">sudo hire</span>                …',
    '  <span class="c">clear</span>                    clear the screen'].join('\n'));},
  whoami:function(){out('<span class="w">Hugo González García</span>\n2nd-year ASIR student at <a href="https://www.digitechfp.com" target="_blank" rel="noopener">Digitech FP Madrid</a>.\nNetworks, systems and databases. Finalist in the ASTI Robotics Challenge 2026.');},
  'show version':function(){out('Hugo González García, version <span class="w">ASIR 2nd year · Digitech FP Madrid</span>\nuptime is <span class="a">'+uptime()+'</span>\nLanguages: Spanish (native), English B2 · Madrid · Driving licence B\nStatus: <span class="g">available for an internship</span>');},
  'show ip interface brief':function(){var s='<span class="d">Interface   Area              Status    Protocol</span>\n';
    IFS.forEach(function(r){s+=(r[0]+'      ').slice(0,12)+(r[1]+'                  ').slice(0,18)+'<span class="g">up        up</span>\n';});out(s.replace(/\n$/,''));},
  projects:function(){out(['<span class="d">#  Project                         Area</span>','1  Robotics Masters (finalist)     robotics','2  La Casa Antigua 1899            web','3  Triggers for a shop            databases','4  Enterprise network (PT)        networks','5  PowerShell + AI user creation   systems','6  Packet Tracer labs              networks · cybersecurity','7  Security and high availability cybersecurity','8  ReservaHoteles (Docker)         databases · deployment','','Type <span class="c">project 1</span> to open one.'].join('\n'));},
  traceroute:function(){var h=[['1','Science Baccalaureate','2019-21'],['2','ASIR · Digitech FP','2025-27'],['3','ASTI Challenge finalist','2026'],['4','Cisco Cybersecurity','2026'],['5','AWS Skill Builder (IAM, S3)','2026']],i=0;
    out('traceroute to future.company.com, 30 hops max');
    (function nx(){if(i<h.length){out(' '+h[i][0]+'  '+(h[i][1]+'                          ').slice(0,28)+'<span class="a">'+h[i][2]+'</span>');i++;setTimeout(nx,reduce?0:220);}
      else out(' 6  <span class="a">* * *</span>  Request timed out. Your company? → <span class="c">contact</span>');})();},
  certifications:function(){out('<span class="g">✓</span> ASTI Robotics Challenge finalist (10th edition, 2026)  <a href="https://astichallenge.com/asti-robotics-challenge-x/" target="_blank" rel="noopener">[verify]</a>\n<span class="g">✓</span> Introduction to Cybersecurity · Cisco Networking Academy  <a href="https://www.credly.com/badges/9e4b54c9-1e8d-414b-a5e9-50c37e8c5df9" target="_blank" rel="noopener">[verify]</a>\n<span class="a">…</span> Cybersecurity Essentials · Cisco Networking Academy · in progress\n<span class="g">✓</span> Introduction to AWS IAM · AWS Skill Builder (100/100)\n<span class="g">✓</span> Introduction to Amazon S3 · AWS Skill Builder (100/100)\n<span class="a">…</span> Higher Vocational Diploma in ASIR · in progress (2027)');},
  contact:function(){out('Email     <span class="w">agarhugo21@gmail.com</span>\nPhone     <span class="w">+34 620 591 880</span>\nLinkedIn  <a href="https://www.linkedin.com/in/hugo-gonz%C3%A1lez-garc%C3%ADa-54010b175/" target="_blank" rel="noopener">Hugo González García</a>\nGitHub    <a href="https://github.com/agarhugo21-cmd" target="_blank" rel="noopener">agarhugo21-cmd</a>');},
  'ping hugo':function(){out('Sending 5, 100-byte ICMP Echos to hugo, timeout is 2 seconds:');var r=document.createElement('div');r.className='ln g';scr.appendChild(r);var n=0;
    var iv=setInterval(function(){r.textContent+='!';n++;scr.scrollTop=scr.scrollHeight;if(n===5){clearInterval(iv);out('Success rate is <span class="g">100 percent (5/5)</span>. Hugo is available.');}},reduce?0:200);},
  'sudo hire':function(){out('[sudo] password for recruiter: ********');setTimeout(function(){out('<span class="g">Access granted.</span> Good call.');go('contacto','contact');},reduce?0:600);},
  sudo:function(){out('<span class="r">Usage:</span> sudo hire');},
  clear:function(){scr.innerHTML='';},
  ls:function(){out('<span class="c">about/</span>  <span class="c">skills/</span>  <span class="c">projects/</span>  <span class="c">experience/</span>  <span class="c">help/</span>  <span class="c">apps/</span>  <span class="c">contact/</span>  cv.txt');},
  'cat cv.txt':function(){C.whoami();C.certifications();},
  date:function(){out(new Date().toLocaleString('en-GB'));},
  exit:function(){out('<span class="d">Connection to hugo-r1 closed… just kidding, keep looking around.</span>');},
  enable:function(){out('<span class="d">You are already in privileged mode. Try</span> <span class="c">show running-config</span>');},
  'show running-config':function(){out('<span class="d">!</span>\nhostname HUGO-R1\n<span class="d">!</span>\ninterface Networks\n description Cisco IOS · OSPF · EIGRP · VLAN\n no shutdown\n<span class="d">!</span>\ninterface Systems\n description Windows Server · AD · Linux\n no shutdown\n<span class="d">!</span>\ninterface Databases\n description MySQL · Oracle\n no shutdown\n<span class="d">!</span>\nend');}
};
C.about=function(){go('sobre-mi','about me');};C['sobre-mi']=C.about;C.skills=C['show ip interface brief'];C.habilidades=C.skills;
C.experience=C.traceroute;C.trayectoria=C.traceroute;C.proyectos=C.projects;C.contacto=C.contact;C.certificaciones=C.certifications;C['sudo contratar']=C['sudo hire'];C.cv=C['cat cv.txt'];C.cv=function(){out('Downloading CV… <a href="/CV-Hugo-Gonzalez-Garcia-EN.pdf" download>CV-Hugo-Gonzalez-Garcia-EN.pdf</a>');location.href='/CV-Hugo-Gonzalez-Garcia-EN.pdf';};C['show projects']=C.projects;C['show skills']=C['show ip interface brief'];C['show contact']=C.contact;C['show run']=C['show running-config'];C['sh ip int br']=C['show ip interface brief'];C.ping=C['ping hugo'];
/* ---------- comandos añadidos: interfaces, inventario, subredes, historial y ayuda ---------- */
function pad(s,n){s=String(s);while(s.length<n)s+=' ';return s;}
var LVL={labs:'Used in labs and coursework',solida:'Confident',aprendiendo:'Learning',b2:'B2 level'};
C['show interfaces']=function(){var s='';IFS.forEach(function(r){
  s+='<span class="w">'+r[0]+'</span> <span class="g">is up, line protocol is up</span>\n  Area: '+esc(r[1])+'\n  Skills: '+r[2].map(esc).join(', ')+'\n  Level: '+(LVL[r[3]]||r[3])+'\n';
  s+='  Shown in: '+(r[4]?r[4].map(function(e){return '<a href="'+e[1]+'">'+esc(e[0])+'</a>';}).join(' · '):'<span class="d">no published project yet</span>')+'\n\n';});
  out(s.replace(/\n+$/,''));};
C['show inventory']=function(){out('<span class="d">'+pad('#',3)+pad('NAME',34)+'DESCR</span>'+'\n'+pad('1',3)+pad('Robotics Masters',34)+'<span class="d">ASTI 2026 finalist robot · Arduino and Python</span>'+'\n'+pad('2',3)+pad('La Casa Antigua 1899',34)+'<span class="d">website for a fictional restaurant</span>'+'\n'+pad('3',3)+pad('Triggers for a shop',34)+'<span class="d">MySQL · 10 triggers</span>'+'\n'+pad('4',3)+pad('Company network',34)+'<span class="d">Packet Tracer · 8 departments and 10 VLANs</span>'+'\n'+pad('5',3)+pad('PowerShell + AI user creation',34)+'<span class="d">first-term ASO final project: AD users from a CSV</span>'+'\n'+pad('6',3)+pad('ReservaHoteles',34)+'<span class="d">booking app in Docker</span>'+'\n'+pad('7',3)+pad('Packet Tracer labs',34)+'<span class="d">10 labs with their .pkt file</span>'+'\n'+pad('8',3)+pad('Security and high availability',34)+'<span class="d">6 assignments: Nmap, malware, PKI, cryptography</span>'+'\n\nCV in PDF: <a href="/CV-Hugo-Gonzalez-Garcia-EN.pdf" download>English</a> · <a href="/CV-Hugo-Gonzalez-Garcia.pdf" download>Spanish</a>\nOpen any of them with <span class="c">project &lt;n&gt;</span>.');};
C.history=function(){if(!hist.length){out('<span class="d">You have not typed any commands yet.</span>');return;}out(hist.map(function(h,i){return pad(i+1,4)+esc(h);}).join('\n'));};
C.subnet=function(arg){if(!arg){out('<span class="r">Usage:</span> subnet 192.168.10.0/26  or  subnet 192.168.10.0 255.255.255.192');return;}
  if(!window.Subred){out('<span class="d">More detail in the <a href="/en/tools/">subnet calculator</a>.</span>');return;}
  try{var r=window.Subred.calc(arg);
    out(pad('Network',11)+'<span class="w">'+r.network+'/'+r.prefix+'</span>\n'+pad('Broadcast',11)+r.broadcast+'\n'+pad('Hosts',11)+r.first+' – '+r.last+'  <span class="d">('+r.hosts+' usable)</span>\n'+pad('Mask',11)+r.mask+'\n'+pad('Wildcard',11)+r.wildcard+'\n<span class="d">More detail in the <a href="/en/tools/">subnet calculator</a>.</span>');
  }catch(e){out('<span class="r">% '+esc(e.message)+'</span>');}};
var HELP={"whoami": "Who I am, in two lines.", "show version": "Quick facts: studies, languages and availability.", "show ip interface brief": "My areas of knowledge as an interface table.", "show interfaces": "Each area with its technologies, level and where I show it.", "show inventory": "Projects, labs and CV.", "projects": "Numbered list of projects. Open them with project <n>.", "cv": "Download my CV in PDF.", "subnet": "Works out network, broadcast, hosts, mask and wildcard. Example: subnet 10.0.0.0/30", "traceroute": "My journey, hop by hop.", "certifications": "Courses and achievements with a link to verify them.", "contact": "Email, phone, LinkedIn and GitHub.", "ping hugo": "Check whether I am available.", "history": "Commands you have typed. Use the arrow keys to repeat them.", "clear": "Clear the screen (Ctrl+L also works)."};
C.robot=function(){out('<span class="c">'+"         .---------.\n         |  o   o  |   ( beep )\n         |   ___   |\n         '---|_|---'\n       .-----------.\n   [O]=|  ARDUINO  |=[O]\n   [O]=|  MEGA2560 |=[O]\n       '-----------'".replace(/</g,'&lt;')+'</span>\nASTI Robotics Challenge 2026 finalist with Robotics Masters.\nMecanum wheels: it moves in any direction. I programmed it.');};
var PJ=[function(){openDlg('asti');},function(){window.open(REST_URL,'_blank','noopener');out('<span class="d">If it does not open:</span> <a href="'+REST_URL+'" target="_blank" rel="noopener">open the restaurant website</a>');},function(){openDlg('sql');},function(){openDlg('redes');},function(){location.href='/en/projects/#p5';},function(){location.href='/en/projects/#laboratorios';},function(){location.href='/en/projects/#seguridad';},function(){openDlg('hoteles');}];
function run(raw){var c=raw.trim().replace(/\s+/g,' ');echo(c);if(!c)return;var l=c.toLowerCase();
  if(c){hist.push(c);hi=hist.length;}
  var m=l.match(/^(?:project|proyecto)\s+(\d)$/);
  if(m){var n=+m[1];if(n>=1&&n<=PJ.length){out('<span class="d">→ opening project '+n+'…</span>');PJ[n-1]();}else out('<span class="r">% Project not found.</span> Use a number from 1 to '+PJ.length+'.');return;}
  if(/^echo /.test(l)){out(esc(c.slice(5)));return;}
  var sa=c.match(/^subnet(?:\s+(.+))?$/i);if(sa){C.subnet(sa[1]);return;}
  var hx=l.match(/^help\s+(.+)$/);if(hx){var k=hx[1].trim();out(HELP[k]?'<span class="c">'+esc(k)+'</span>  '+esc(HELP[k]):'No help for that command. Type <span class="c">help</span> to see the list.');return;}
  if(C[l]){C[l]();return;}
  out('<span class="r">% Invalid input detected at \'^\' marker.</span>\n<span class="d">Unknown command: "'+esc(c)+'". Type</span> <span class="c">help</span>');
}
form.addEventListener('submit',function(e){e.preventDefault();run(inp.value);inp.value='';});
var ALL=['help','whoami','show version','show ip interface brief','projects','traceroute','certifications','contact','ping hugo','sudo hire','clear','ls','cat cv.txt','date','exit','enable','show running-config','about','skills','experience','cv','show projects','show skills','show contact','show interfaces','show inventory','history','subnet'].concat(['project 1','project 2','project 3','project 4','project 5','project 6','project 7','project 8']);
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
out('<span class="d">HUGO-R1 · Cisco-style IOS · connected from '+(location.hostname||'local')+'</span>');
out('Welcome. Type <span class="c">help</span> to see the commands.');
try{var ab=new URLSearchParams(location.search).get('abrir');if(ab&&document.getElementById('dlg-'+ab))setTimeout(function(){openDlg(ab);},400);}catch(e){}
})();
