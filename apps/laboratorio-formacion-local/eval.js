'use strict';
/* ================= eval: modos de uso, rúbrica, averías inyectadas, orden lógico e informe ================= */
const EVAL={};
const MODEN={guided:'Guiado / práctica',exam:'Examen cronometrado',ts:'Troubleshooting'};
const W=[14,10,12,6,14,10,16,10,8];
EVAL.H1=['Un controlador de dominio necesita una dirección que no cambie nunca: empieza por la red de SRV1 antes de tocar roles.',
 'Todos los equipos deben estar en 192.168.10.0/24 y usar como DNS al futuro controlador de dominio (no la puerta de enlace ni un DNS público).',
 'Para unirse, el equipo busca en DNS el registro SRV del dominio. Sin DNS correcto, la unión falla aunque haya ping.',
 'El Administrador del servidor de SRV1 puede gestionar otros servidores del dominio si los agregas a su grupo.',
 'Primero el contenedor (la OU), después los objetos dentro de ella. Fíjate en el ámbito y tipo del grupo.',
 'La delegación se concede a un grupo sobre una OU concreta; el usuario hereda los permisos por pertenecer al grupo.',
 'En un dominio, un servidor DHCP no reparte IP hasta que está autorizado en AD. El ámbito tiene que estar activo y entregar el DNS.',
 'El cliente debe estar en «automático». Libera y renueva la concesión y revisa qué servidor DHCP te la dio.',
 'La consola DHCP guarda su base de datos; tú decides en qué carpeta y después compruebas que restaurar funciona.'];
EVAL.WHY=['Si promueves con IP dinámica, el registro A y los SRV del dominio apuntarán a una IP que puede cambiar: los clientes dejarán de encontrar el DC, Kerberos y LDAP. Por eso el asistente avisa si no hay IP estática.',
 'Active Directory depende por completo del DNS: los clientes localizan el DC con _ldap._tcp.dc._msdcs.formacion.local. Un DNS externo (8.8.8.8) no conoce esa zona interna.',
 'Unir crea la cuenta de equipo en AD y establece un canal seguro (secreto compartido). El reinicio es obligatorio para que Netlogon y la directiva se apliquen.',
 'Los grupos de servidores permiten administración centralizada (roles, servicios, eventos) vía WinRM desde una sola consola.',
 'Las OU permiten aplicar GPO y delegar administración. Un grupo global de seguridad agrupa usuarios del dominio para asignarles permisos.',
 'Delegar en un grupo y no en usuarios sueltos es buena práctica: altas y bajas se gestionan cambiando la pertenencia al grupo, no las ACL.',
 'La autorización evita servidores DHCP «piratas» en el dominio. La opción 006 hace que los clientes usen el DNS del dominio; sin ella reciben IP pero no encuentran el DC.',
 'ipconfig /all confirma de dónde viene la configuración. Si ves 169.254.x.x (APIPA), ningún DHCP respondió: revisa autorización, ámbito, filtros y conectividad.',
 'La base dhcp.mdb contiene ámbitos, reservas y concesiones. Una copia en carpeta propia permite recuperarte de un error o de reinstalar el servidor.'];
EVAL.TOPIC=['IP estática y promoción a DC (Install-ADDSForest)','Direccionamiento IPv4 y configuración del cliente DNS','Unión al dominio, registros SRV y canal seguro','Administrador del servidor y grupos de servidores','Objetos de AD: OU, usuarios, grupos (ámbitos) y equipos','Delegación de control y permisos sobre OU','Rol DHCP: autorización, ámbitos, opciones, reservas y filtros','Diagnóstico de cliente DHCP (ipconfig, APIPA, DORA)','Copia de seguridad y restauración de DHCP'];

/* ---------- averías ---------- */
const FAULTS={
 dns_srv2:{t:'DNS de SRV2 mal apuntado',sym:'Desde SRV2 no se resuelve formacion.local y las consolas del dominio fallan.',inj:()=>{S.m.SRV2.dns='8.8.8.8'},ok:()=>dnsList('SRV2')[0]==='192.168.10.1'},
 dhcp_auth:{t:'Servidor DHCP no autorizado en AD',sym:'CLIENTE ha arrancado con una dirección 169.254.x.x.',inj:()=>{S.dhcp.auth=false},ok:()=>S.dhcp.auth&&!!S.dhcp.leases.CLIENTE},
 dhcp_006:{t:'Ámbito sin la opción 006 (DNS)',sym:'CLIENTE tiene una IP de 192.168.10.x pero no encuentra el dominio ni puede iniciar sesión con cuentas nuevas.',inj:()=>{S.dhcp.scope.dns=[]},ok:()=>(S.dhcp.scope.dns||[]).includes('192.168.10.1')&&((S.dhcp.leases.CLIENTE||{}).dnsl||[]).includes('192.168.10.1')},
 dhcp_dns_bad:{t:'Opción 006 apuntando a un DNS equivocado',sym:'CLIENTE recibe IP por DHCP, pero nslookup formacion.local agota el tiempo de espera.',inj:()=>{S.dhcp.scope.dns=['192.168.10.254']},ok:()=>(S.dhcp.scope.dns||[])[0]==='192.168.10.1'&&((S.dhcp.leases.CLIENTE||{}).dnsl||[])[0]==='192.168.10.1'},
 mac_deny:{t:'Filtro Denegar bloqueando a CLIENTE',sym:'CLIENTE no recibe IP; la consola DHCP no registra su concesión.',inj:()=>{S.dhcp.deny.push({mac:nmac(MAC.CLIENTE),desc:'Equipo sospechoso'});S.dhcp.denyOn=true},ok:()=>!S.dhcp.deny.some(f=>nmac(f.mac)===nmac(MAC.CLIENTE))&&!!S.dhcp.leases.CLIENTE},
 scope_off:{t:'Ámbito DHCP desactivado',sym:'Ningún equipo en automático recibe dirección desde esta mañana.',inj:()=>{S.dhcp.scope.active=false},ok:()=>!!(S.dhcp.scope&&S.dhcp.scope.active&&S.dhcp.leases.CLIENTE)},
 dhcp_dyn:{t:'Servidor DHCP sin IP estática',sym:'SRV2 aparece con una IP extraña y nadie recibe concesiones.',inj:()=>{const m=S.m.SRV2;m.mode='dhcp';m.ip='';m.mask='';m.dns=''},ok:()=>S.m.SRV2.mode==='static'&&S.m.SRV2.ip==='192.168.10.2'&&!!S.dhcp.leases.CLIENTE},
 user_dis:{t:'Cuenta de usuario deshabilitada',sym:'ana.lopez no puede iniciar sesión: «Tu cuenta se ha deshabilitado».',inj:()=>{const u=findUser('ana.lopez');if(u)u.enabled=false},ok:()=>!!(findUser('ana.lopez')||{}).enabled},
 deleg_ou:{t:'Delegación en la ubicación incorrecta',sym:'ana.lopez (G_Ventas_m) recibe «Acceso denegado» al restablecer contraseñas en Ventas.',inj:()=>{S.deleg=[{ou:'CN=Users',who:['G_Ventas_m'],tasks:['reset'],mode:'common'}]},ok:()=>S.deleg.some(x=>lc(x.ou)==='ou=ventas'&&x.who.some(v=>lc(v)==='g_ventas_m')&&x.tasks.some(t=>['reset','users','full'].includes(t)))},
 member_out:{t:'Usuario fuera del grupo delegado',sym:'ana.lopez no puede restablecer contraseñas en Ventas aunque la delegación parece correcta.',inj:()=>{const g=S.obj.find(o=>o.type==='group'&&o.name==='G_Ventas_m');if(g)g.members=g.members.filter(x=>lc(x)!=='ana.lopez')},ok:()=>!!(S.obj.find(o=>o.type==='group'&&o.name==='G_Ventas_m')||{members:[]}).members.some(x=>lc(x)==='ana.lopez')},
 pend:{t:'Falta reiniciar tras unir al dominio',sym:'En CLIENTE no se puede iniciar sesión con FORMACION\\…; whoami muestra cliente\\usuario.',inj:()=>{S.m.CLIENTE.pend=true;S.sess.CLIENTE={u:'Usuario',d:'CLIENTE'};S.lastUser.CLIENTE='Usuario'},ok:()=>!S.m.CLIENTE.pend&&S.m.CLIENTE.domain===DOMN}};

/* ---------- laboratorio resuelto (base del modo troubleshooting) ---------- */
EVAL.solved=()=>{const keep=S;S=fresh();const m=S.m;
  Object.assign(m.SRV1,{mode:'static',ip:'192.168.10.1',mask:'255.255.255.0',gw:'',dns:'127.0.0.1',domain:DOMN,roles:['ADDS','DNS'],feats:['RSAT-ADDS','RSAT-DNS','GPMC'],dc:true,pool:['SRV1','SRV2']});
  S.forest=DOMN;seedAD();
  Object.assign(m.SRV2,{mode:'static',ip:'192.168.10.2',mask:'255.255.255.0',gw:'',dns:'192.168.10.1',domain:DOMN,roles:['DHCP'],feats:['RSAT-DHCP','RSAT-ADDS']});
  Object.assign(m.CLIENTE,{mode:'dhcp',domain:DOMN});
  S.obj.push({type:'computer',name:'SRV2',cont:'CN=Computers',os:'Windows Server 2012 R2 Standard'},{type:'computer',name:'CLIENTE',cont:'CN=Computers',os:'Windows 10 Pro'},
   {type:'ou',name:'Ventas',cont:'',prot:true,created:Date.now()},{type:'user',name:'Ana Lopez',given:'Ana',sur:'Lopez',disp:'Ana Lopez',sam:'ana.lopez',upn:'ana.lopez',cont:'OU=Ventas',enabled:true,pass:'Abc123.',created:Date.now()},
   {type:'group',name:'G_Ventas_m',pre:'G_Ventas_m',cont:'OU=Ventas',scope:'Global',cat:'Seguridad',members:['ana.lopez'],created:Date.now()},{type:'computer',name:'PC-VENTAS01',cont:'OU=Ventas',os:'',created:Date.now()});
  S.deleg=[{ou:'OU=Ventas',who:['G_Ventas_m'],tasks:['reset'],mode:'common'}];S.sg=[{on:'SRV1',name:'Servidores Formacion',members:['SRV1','SRV2']}];
  Object.assign(S.dhcp,{on:'SRV2',auth:true,scope:{name:'Formacion',desc:'',start:'192.168.10.100',end:'192.168.10.200',mask:'255.255.255.0',net:'192.168.10.0',ex:[],delay:0,days:8,gw:[],dns:['192.168.10.1'],dom:DOMN,active:true},
   resv:[{name:'IMPRESORA-01',ip:'192.168.10.150',mac:'00155D0A0150',desc:'Impresora de Ventas',types:'Ambos'}],deny:[{mac:'00155D0A0199',desc:'Portátil no autorizado'}],denyOn:true,t0:Date.now()});
  const nbx=nb();VMS.forEach(n=>{S.sess[n]={u:'Administrador',d:nbx};S.screen[n]='desk'});S.lastUser={SRV1:nbx+'\\Administrador',SRV2:nbx+'\\Administrador',CLIENTE:nbx+'\\Administrador'};
  renew('CLIENTE');vfs('SRV2').push('c:\\copiadhcp');S.dhcp.bk['c:\\copiadhcp']=JSON.parse(JSON.stringify({scope:S.dhcp.scope,resv:S.dhcp.resv,allow:S.dhcp.allow,deny:S.dhcp.deny,allowOn:S.dhcp.allowOn,denyOn:S.dhcp.denyOn,leases:S.dhcp.leases}));S.dhcp.didBk=true;S.dhcp.didRs=true;
  ['fsmo','ping:SRV2:SRV1','ns:SRV2','ping:CLIENTE:SRV1','ns:CLIENTE','sysdm:SRV2','sysdm:CLIENTE','small','adget','leases','pingdhcp','denied'].forEach(markVer);S.anaReset=true;S.seenAll=true;
  S.ord={promote:{t:Date.now(),ok:true},'join:SRV2':{ok:true},'join:CLIENTE':{ok:true},dhcp:{ok:true},issues:[]};
  const res=S;S=keep;return res};

/* ---------- orden lógico ---------- */
EVAL.issue=(k,msgT,why)=>{const o=S.ord;o.issues=o.issues||[];if(o.issues.some(x=>x.k===k))return;o.issues.push({k,t:Date.now(),msg:msgT,why});AUD.add({vm:k.split(':')[1]||'SRV1',src:'EVAL',user:'Evaluador',act:'Orden incorrecto: '+msgT,res:'WARN'});if(S.mode.k==='guided')toast('Orden: '+msgT,'w')};
EVAL.watch=()=>{const o=S.ord,m=S.m,d=S.dhcp;
  if(!o.promote&&m.SRV1.dc){o.promote={t:Date.now(),ok:m.SRV1.mode==='static'};if(!o.promote.ok)EVAL.issue('promote:SRV1','SRV1 se promovió a controlador de dominio sin IP estática previa.','El DC registra en DNS la IP que tiene al promoverse.')}
  ['SRV2','CLIENTE'].forEach(x=>{if(!o['join:'+x]&&m[x].domain&&!m[x].dc){const ok=!!(S.ver||{})['ns:'+x];o['join:'+x]={t:Date.now(),ok};if(!ok)EVAL.issue('join:'+x,HN(x)+' se unió al dominio sin comprobar antes la resolución DNS (nslookup '+S.forest+').','Comprobar DNS antes de unir es el paso de diagnóstico que pide el enunciado.')}});
  if(!o.dhcp&&d.on){o.dhcp={t:Date.now(),ok:m[d.on].mode==='static'};if(!o.dhcp.ok)EVAL.issue('dhcp:'+d.on,'Rol DHCP instalado en '+d.on+' antes de darle IP estática.','Un servidor DHCP debe tener IP fija para que los clientes lo encuentren de forma estable.')}
  if(!o.scopeNoAuth&&d.scope&&d.scope.active&&d.on&&m[d.on].domain&&!d.auth&&o.dhcp){o.scopeNoAuth=1}
  if(S.mode.k==='exam'&&!S.mode.done&&S.mode.dur&&Date.now()-S.mode.t0>=S.mode.dur)EVAL.finish(true)};

/* ---------- rúbrica ---------- */
EVAL.score=()=>{const ch=checks();const rows=ch.map((c,i)=>{const s=c.s.filter(x=>x[0]).length,v=(c.v||[]).filter(x=>x[0]).length,sv=(c.v||[]).length;const pts=W[i]*(sv?0.8*s/c.s.length+0.2*v/sv:s/c.s.length);return{i,t:c.t,s,sn:c.s.length,v,vn:sv,pts:Math.round(pts*10)/10,max:W[i],done:s===c.s.length}});
  const iss=(S.ord.issues||[]);const pen=Math.min(15,iss.length*3);const raw=rows.reduce((a,r)=>a+r.pts,0);
  let fz=null;if(S.mode.k==='ts'&&S.faults){const L=S.faults.map(k=>({k,t:FAULTS[k].t,sym:FAULTS[k].sym,ok:!!FAULTS[k].ok()}));fz={L,ok:L.filter(x=>x.ok).length}}
  const total=fz?Math.max(0,Math.round(((fz.ok/fz.L.length)*70+raw*0.3-pen)*10)/10):Math.max(0,Math.round((raw-pen)*10)/10);
  return{rows,raw:Math.round(raw*10)/10,pen,iss,total,nota:Math.round(total)/10,done:rows.filter(r=>r.done).length,fz,vOk:rows.reduce((a,r)=>a+r.v,0),vAll:rows.reduce((a,r)=>a+r.vn,0)}};
EVAL.elapsed=()=>((S.mode.done&&S.mode.t1)||Date.now())-S.mode.t0;
const fdur=ms=>{const s=Math.max(0,Math.floor(ms/1000));const h=Math.floor(s/3600),mm=Math.floor(s%3600/60),ss=s%60;return(h?h+' h ':'')+String(mm).padStart(h?2:1,'0')+' min '+String(ss).padStart(2,'0')+' s'};
const fclock=ms=>{const s=Math.max(0,Math.ceil(ms/1000));const p=x=>String(x).padStart(2,'0');return(s>=3600?Math.floor(s/3600)+':':'')+p(Math.floor(s%3600/60))+':'+p(s%60)};

/* ---------- cambio de modo ---------- */
EVAL.autoSnap=label=>{const L=HV.snaps();if(L.length>=12)HV.saveSnaps(L.slice(0,11));HV.snapCreate(label)};
EVAL.resetLab=()=>{const audit=S.audit,mode=S.mode.k==='ts'?{k:'guided',t0:Date.now(),hintLv:{},hintsUsed:0}:S.mode;S=fresh();S.audit=audit;S.mode=mode;S.lastUser={SRV1:'Administrador',SRV2:'Administrador',CLIENTE:'Usuario'};VMS.forEach(n=>{UI.vm[n]={wins:[],z:10,ctx:null,start:false,pop:null,lf:{},boot:'',login:null}});
  AUD.add({vm:'HOST',src:'HV',user:'Hipervisor',act:'Laboratorio reiniciado: 3 máquinas recién instaladas',res:'WARN'});render()};
EVAL.start=(k,opt={})=>{const now=Date.now();EVAL.autoSnap('Automática · antes de «'+MODEN[k]+'»');
  if(k==='guided'){S.mode={k,t0:now,hintLv:{},hintsUsed:0};S.hints=true;S.faults=null}
  if(k==='exam'){S.mode={k:'guided',t0:now};S.faults=null;EVAL.resetLab();S.mode={k,t0:now,dur:opt.min*60000,hide:!!opt.hide,done:false,hintLv:{},hintsUsed:0};S.hints=!opt.hide;S.faults=null}
  if(k==='ts'){let ids=opt.ids&&opt.ids.length?opt.ids:null;if(!ids){const pool=Object.keys(FAULTS).filter(x=>!(x==='dhcp_006'&&false));ids=[];const groups=[['dns_srv2'],['dhcp_auth','dhcp_006','dhcp_dns_bad','mac_deny','scope_off','dhcp_dyn'],['user_dis','deleg_ou','member_out'],['pend']];const g=groups.sort(()=>Math.random()-.5);for(const gr of g){if(ids.length>=opt.n)break;ids.push(gr[Math.floor(Math.random()*gr.length)])}void pool}
    const audit=S.audit;HV.mute=true;S=EVAL.solved();HV.mute=false;S.audit=audit;VMS.forEach(n=>{UI.vm[n]={wins:[],z:10,ctx:null,start:false,pop:null,lf:{},boot:'',login:null}});
    ids.forEach(id=>FAULTS[id].inj());if(ids.includes('dhcp_dyn')){delete S.dhcp.leases.SRV2}delete S.dhcp.leases.CLIENTE;renew('CLIENTE');
    S.mode={k,t0:now,hintLv:{},hintsUsed:0,dur:opt.min?opt.min*60000:0,done:false};S.faults=ids;S.hints=false;HV.traffic.length=0}
  AUD.add({vm:'HOST',src:'EVAL',user:'Evaluador',act:'Modo iniciado: '+MODEN[k]+(k==='exam'?' · '+opt.min+' min'+(opt.hide?' · sin pistas':''):k==='ts'?' · '+S.faults.length+' incidencia(s)':''),res:'INFO'});
  toast(k==='exam'?'Examen iniciado: '+opt.min+' minutos. ¡Suerte!':k==='ts'?'Escenario de averías cargado: lee las incidencias en la hoja.':'Modo guiado activado.','o');render();CTL.render(true)};
EVAL.finish=(auto)=>{if(S.mode.done)return;S.mode.done=true;S.mode.t1=Date.now();const sc=EVAL.score();AUD.add({vm:'HOST',src:'EVAL',user:'Evaluador',act:(auto?'Tiempo agotado. ':'Entregado. ')+MODEN[S.mode.k]+': nota '+sc.nota.toFixed(1).replace('.',',')+' / 10',res:'INFO'});
  if(document.activeElement)document.activeElement.blur();toast(auto?'Tiempo agotado: el examen se ha entregado automáticamente. Tienes la nota a la derecha.':'Examen entregado. Tienes la nota a la derecha.','o');S.sheet=true;render();const sh=$('#sheet');sh&&sh.scrollIntoView({behavior:'smooth',block:'start'})};

/* ---------- hoja de examen: añadidos ---------- */
EVAL.sheetTop=()=>{const md=S.mode;if(md.k==='guided')return'';const sc=EVAL.score();let h=`<div class="card modec"><h2>Modo: ${esc(MODEN[md.k])}${md.done?' · entregado':''}</h2>`;
  if(md.k==='exam'){const left=md.dur-EVAL.elapsed();h+=`<div class="big ${left<300000&&!md.done?'urg':''}">${md.done?'Nota: '+sc.nota.toFixed(1).replace('.',',')+' / 10':'Quedan '+fclock(left)}</div><div class="mut">${md.hide?'Pistas ocultas · ':''}Diagnóstico en vivo desactivado. La rúbrica se calcula sola.</div>${md.done?`<div class="mut">Tiempo empleado: ${fdur(EVAL.elapsed())} · ${sc.done}/9 apartados${sc.pen?' · penalización por orden −'+sc.pen:''}</div><table class="ct rub">${sc.rows.map(r=>`<tr class="${r.done?'ok':''}"><td>${r.i+1}. ${esc(r.t)}</td><td>${String(r.pts).replace('.',',')}/${r.max}</td></tr>`).join('')}</table>${sc.iss.length?`<ul class="iss">${sc.iss.map(x=>`<li>${esc(x.msg)}</li>`).join('')}</ul>`:''}<div class="exb"><button class="b pri" data-ev="rep-open">Ver informe imprimible</button><button class="b" data-ev="rep-html">Descargar</button><button class="b" data-ev="exit">Volver a práctica</button></div>`:`<button class="b pri" data-ev="finish">Entregar examen</button>`}`}
  else if(md.k==='ts'&&sc.fz){h+=`<div class="mut">Los 9 apartados estaban terminados, pero alguien ha tocado la configuración. Diagnostica con ipconfig, nslookup, el Visor de eventos y las consolas, y repara sin romper lo demás.</div><ol class="inc">${sc.fz.L.map(x=>`<li class="${x.ok?'ok':''}"><b>${x.ok?'Resuelta':'Abierta'}:</b> ${esc(x.sym)}${x.ok?` <i>(${esc(x.t)})</i>`:''}</li>`).join('')}</ol>${sc.fz.ok===sc.fz.L.length&&sc.done===9?'<div class="okmsg">¡Todas las incidencias resueltas y el laboratorio sigue completo!</div>':''}`}
  else h+=`<div class="mut">Pistas progresivas y explicación técnica en cada apartado. Cambia a examen o averías desde <button class="lnk" data-ctl="mode">Modo y evaluación</button>.</div>`;
  return h+`</div>`};
EVAL.hintHTML=(i,c,all)=>{if(all)return'';const md=S.mode;if(md.k==='exam'&&md.hide||md.k==='ts'||!S.hints)return'';const lv=(md.hintLv||{})[i]||0;
  return`<div class="hints">${lv>=1?`<p class="hint"><b>Pista 1:</b> ${esc(EVAL.H1[i])}</p>`:''}${lv>=2?`<p class="hint"><b>Pista 2 (pasos):</b> ${esc(c.h)}</p>`:''}${lv<2?`<button class="lnk" data-hint="${i}">${lv?'Ver la siguiente pista (pasos)':'Necesito una pista'}</button>`:''}${md.k==='guided'?`<details class="why"><summary>¿Por qué?</summary><p>${esc(EVAL.WHY[i])}</p></details>`:''}</div>`};
document.addEventListener('click',ev=>{const t=ev.target.closest('[data-hint]');if(!t)return;const i=+t.dataset.hint;S.mode.hintLv=S.mode.hintLv||{};S.mode.hintLv[i]=(S.mode.hintLv[i]||0)+1;S.mode.hintsUsed=(S.mode.hintsUsed||0)+1;AUD.add({vm:'HOST',src:'EVAL',user:'Alumno',act:'Pista '+S.mode.hintLv[i]+' consultada en el apartado '+(i+1),res:'INFO'});render()});

/* ---------- pestaña Modo ---------- */
EVAL.modeHTML=()=>{const md=S.mode;const sc=EVAL.score();
  const rub=`<table class="ct"><thead><tr><th>Criterio</th><th>Estado</th><th>Comprob.</th><th>Puntos</th></tr></thead><tbody>${sc.rows.map(r=>`<tr><td>${r.i+1}. ${esc(r.t)}</td><td>${r.s}/${r.sn}</td><td>${r.v}/${r.vn}</td><td><b>${String(r.pts).replace('.',',')}</b> / ${r.max}</td></tr>`).join('')}${sc.pen?`<tr class="pen"><td colspan="3">Penalización por orden lógico (${sc.iss.length} × 3, máx. 15)</td><td>−${sc.pen}</td></tr>`:''}${sc.fz?`<tr><td colspan="3">Incidencias resueltas (70 % de la nota en troubleshooting)</td><td>${sc.fz.ok}/${sc.fz.L.length}</td></tr>`:''}<tr class="tot"><td colspan="3">Total</td><td>${String(sc.total).replace('.',',')} / 100 · <b>${sc.nota.toFixed(1).replace('.',',')}</b></td></tr></tbody></table>`;
  return`<p class="lead">Modo actual: <b>${esc(MODEN[md.k])}</b> · tiempo ${fdur(EVAL.elapsed())}${md.k==='exam'&&!md.done?' · quedan '+fclock(md.dur-EVAL.elapsed()):''}. Al cambiar de modo se crea antes una instantánea automática, así que no pierdes nada.</p>
  ${md.k==='exam'&&!md.done?`<div class="cc warnbox"><b>Examen en curso.</b> <button class="b pri" data-ev="finish">${CTL.arm.fin?'¿Entregar ya? Pulsa otra vez':'Entregar examen'}</button></div>`:''}
  <div class="modes"><section class="cc ${md.k==='guided'?'cur':''}"><h3>1 · Guiado / práctica</h3><p>Pistas en dos niveles, explicación del «por qué» técnico y diagnóstico en vivo. Conserva tu laboratorio actual.</p><button class="b pri" data-ev="guided">Activar modo guiado</button></section>
  <section class="cc ${md.k==='exam'?'cur':''}"><h3>2 · Examen cronometrado</h3><p>Laboratorio desde cero, temporizador y rúbrica automática por criterio. Sin diagnóstico en vivo.</p><form class="row" data-examform="1"><label>Duración <select id="exMin">${[[60,'1 h'],[90,'1 h 30 min'],[120,'2 h (como el examen)'],[150,'2 h 30 min'],[180,'3 h']].map(([x,t])=>`<option ${x===120?'selected':''} value="${x}">${t}</option>`).join('')}</select></label><label><input type="checkbox" id="exHide" checked> Ocultar pistas</label><button class="b pri" type="submit">Empezar examen</button></form></section>
  <section class="cc ${md.k==='ts'?'cur':''}"><h3>3 · Troubleshooting (averías)</h3><p>Se carga el laboratorio resuelto con fallos realistas inyectados. Tienes los síntomas; encuentra la causa y repárala.</p><form class="row" data-tsform="1"><label>Incidencias <select id="tsN"><option>1</option><option selected>2</option><option>3</option><option>4</option></select></label><button class="b pri" type="submit">Generar escenario aleatorio</button></form>
   <details><summary>Elegir averías concretas</summary><div class="flist">${Object.entries(FAULTS).map(([k,f])=>`<label><input type="checkbox" data-fz="${k}"> ${esc(f.t)}</label>`).join('')}</div><button class="b" data-ev="tspick">Cargar las seleccionadas</button></details></section></div>
  <h3>Rúbrica en vivo</h3>${md.k==='exam'&&!md.done?'<p class="mut">Durante el examen la puntuación detallada se oculta. Se mostrará al entregar.</p>':rub}
  ${sc.iss.length?`<h3>Orden lógico</h3><ul class="iss">${sc.iss.map(x=>`<li><b>${esc(x.msg)}</b> <span class="mut">${esc(x.why||'')}</span></li>`).join('')}</ul>`:''}`};
EVAL.click=t=>{const a=t.dataset.ev;if(a==='guided')EVAL.start('guided');if(a==='finish')armBtn('fin',()=>EVAL.finish(false));
  if(a==='tspick'){const ids=[...document.querySelectorAll('#ctl [data-fz]:checked')].map(x=>x.dataset.fz);if(!ids.length)return toast('Marca al menos una avería.','e');const ok=[];ids.forEach(x=>{if(!(['dhcp_006','dhcp_dns_bad'].every(y=>ids.includes(y))&&x==='dhcp_dns_bad'))ok.push(x)});EVAL.start('ts',{ids:ok})}
  if(a==='rep-open')EVAL.openReport();if(a==='rep-html')download('informe-examen-aso-'+stamp()+'.html',EVAL.reportDoc(),'text/html');if(a==='rep-json')download('informe-examen-aso-'+stamp()+'.json',JSON.stringify(EVAL.reportData(),null,1))};
EVAL.submit=f=>{if(f.dataset.examform){if(S.mode.k==='exam'&&!S.mode.done&&!confirm('Hay un examen en curso. ¿Empezar uno nuevo?'))return;EVAL.start('exam',{min:+$('#exMin').value,hide:$('#exHide').checked})}if(f.dataset.tsform)EVAL.start('ts',{n:+$('#tsN').value})};

/* ---------- informe ---------- */
EVAL.reportData=()=>{const sc=EVAL.score();const A=S.audit;const since=A.filter(a=>a.ts>=S.mode.t0);const errs=since.filter(a=>a.res==='ERROR');const top={};errs.forEach(e=>{const k=e.act.replace(/\s+/g,' ').slice(0,140);top[k]=(top[k]||0)+1});
  const rec=[];sc.rows.forEach(r=>{if(!r.done)rec.push('Repasa: '+EVAL.TOPIC[r.i]+' (apartado '+(r.i+1)+', '+r.s+'/'+r.sn+').');else if(r.v<r.vn)rec.push('Apartado '+(r.i+1)+' hecho pero sin verificar del todo: acostúmbrate a comprobar ('+(checks()[r.i].v||[]).filter(x=>!x[0]).map(x=>x[1]).join('; ')+').')});
  sc.iss.forEach(x=>rec.push('Orden: '+x.msg+' '+(x.why||'')));if(sc.fz)sc.fz.L.filter(x=>!x.ok).forEach(x=>rec.push('Incidencia sin resolver: «'+x.sym+'» — estudia: '+x.t+'.'));
  if(errs.length>8)rec.push('Muchos errores ('+errs.length+'): antes de cada cambio, comprueba el estado con ipconfig /all, nslookup y el Visor de eventos.');if((S.mode.hintsUsed||0)>6)rec.push('Has usado '+S.mode.hintsUsed+' pistas: repite el laboratorio en modo examen para afianzar.');if(!rec.length)rec.push('¡Excelente! Prueba el modo troubleshooting con 3 o 4 averías.');
  return{generado:new Date().toISOString(),modo:MODEN[S.mode.k],inicio:new Date(S.mode.t0).toISOString(),tiempo:fdur(EVAL.elapsed()),entregado:!!S.mode.done,porcentaje:Math.round(sc.done/9*100),nota:sc.nota,puntos:sc.total,
   tareas:sc.rows.map(r=>({apartado:r.i+1,titulo:r.t,estado:r.s+'/'+r.sn,comprobaciones:r.v+'/'+r.vn,puntos:r.pts,max:r.max,superado:r.done})),
   comprobaciones:checks().map((c,i)=>({apartado:i+1,items:c.s.map(x=>({ok:!!x[0],texto:x[1]})),verificacion:(c.v||[]).map(x=>({ok:!!x[0],texto:x[1]}))})),
   incidencias:sc.fz?sc.fz.L:null,orden:sc.iss.map(x=>x.msg),penalizacion:sc.pen,pistas:S.mode.hintsUsed||0,
   actividad:{comandos:since.filter(a=>a.src==='CLI').length,accionesGUI:since.filter(a=>a.src==='GUI').length,errores:errs.length,avisos:since.filter(a=>a.res==='WARN').length},erroresFrecuentes:Object.entries(top).sort((a,b)=>b[1]-a[1]).slice(0,8).map(([t,n])=>({veces:n,error:t})),recomendaciones:rec}};
EVAL.repHTML=()=>{const r=EVAL.reportData();return`<div class="repsum"><div class="kpi"><b>${r.porcentaje} %</b><span>completado</span></div><div class="kpi"><b>${r.nota.toFixed(1).replace('.',',')}</b><span>nota / 10</span></div><div class="kpi"><b>${esc(r.tiempo)}</b><span>tiempo</span></div><div class="kpi"><b>${r.actividad.errores}</b><span>errores</span></div><div class="kpi"><b>${r.actividad.comandos}</b><span>comandos</span></div></div>
  <div class="row"><button class="b pri" data-ev="rep-open">Abrir informe imprimible (PDF)</button><button class="b" data-ev="rep-html">Descargar HTML</button><button class="b" data-ev="rep-json">Descargar JSON</button></div>
  <h3>Comprobaciones</h3><ul class="replist">${r.tareas.map(t=>`<li class="${t.superado?'ok':''}"><b>${t.apartado}. ${esc(t.titulo)}</b> — ${t.estado} · verificación ${t.comprobaciones}${S.mode.k==='exam'&&!S.mode.done?'':' · '+String(t.puntos).replace('.',',')+'/'+t.max+' pts'}</li>`).join('')}</ul>
  ${r.erroresFrecuentes.length?`<h3>Errores más frecuentes</h3><ul>${r.erroresFrecuentes.map(e=>`<li>${e.veces} × ${esc(e.error)}</li>`).join('')}</ul>`:''}<h3>Recomendaciones de estudio</h3><ul>${r.recomendaciones.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`};
EVAL.reportDoc=()=>{const r=EVAL.reportData();const li=(ok,t)=>`<li class="${ok?'ok':'ko'}">${ok?'✔':'✘'} ${esc(t)}</li>`;
  return`<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>Informe · Laboratorio examen ASO (RA1)</title><style>body{font:14px/1.5 "Segoe UI",system-ui,Arial,sans-serif;color:#1b1f24;max-width:900px;margin:24px auto;padding:0 20px}h1{font-size:22px;margin:0}h2{font-size:16px;border-bottom:2px solid #0067c0;padding-bottom:3px;margin-top:22px}.meta{color:#5d6670}.k{display:flex;gap:10px;flex-wrap:wrap;margin:14px 0}.k div{border:1px solid #d3d9e0;border-radius:8px;padding:8px 14px;min-width:110px}.k b{display:block;font-size:22px}table{width:100%;border-collapse:collapse}th,td{border:1px solid #d3d9e0;padding:4px 8px;text-align:left;vertical-align:top}th{background:#eef2f6}ul{padding-left:18px}li.ok{color:#1e6b33}li.ko{color:#a3261a}.t li{list-style:none;margin-left:-18px}.btn{padding:8px 14px;border-radius:6px;border:0;background:#0067c0;color:#fff;font:inherit;cursor:pointer}@media print{.btn{display:none}body{margin:0}}</style></head><body>
  <button class="btn" onclick="print()">Imprimir / Guardar como PDF</button><h1>Informe de evaluación · Laboratorio examen ASO (RA1)</h1><p class="meta">Modo: ${esc(r.modo)} · Inicio: ${esc(fdate(r.inicio))} · Generado: ${esc(fdate(r.generado))}${r.entregado?' · Entregado':''}<br>Escenario: SRV1 (DC/DNS/GC), SRV2 (miembro/DHCP), CLIENTE (Windows 10 Pro) · 192.168.10.0/24 · formacion.local</p>
  <div class="k"><div><b>${r.porcentaje} %</b>completado</div><div><b>${r.nota.toFixed(1).replace('.',',')} / 10</b>nota (${String(r.puntos).replace('.',',')} pts)</div><div><b>${esc(r.tiempo)}</b>tiempo invertido</div><div><b>${r.actividad.errores}</b>errores</div><div><b>${r.actividad.avisos}</b>avisos</div><div><b>${r.actividad.comandos} / ${r.actividad.accionesGUI}</b>comandos / acciones GUI</div><div><b>${r.pistas}</b>pistas usadas</div></div>
  <h2>Rúbrica por criterio</h2><table><thead><tr><th>Apartado</th><th>Estado</th><th>Verificación</th><th>Puntos</th></tr></thead><tbody>${r.tareas.map(t=>`<tr><td>${t.apartado}. ${esc(t.titulo)}</td><td>${t.estado}</td><td>${t.comprobaciones}</td><td>${String(t.puntos).replace('.',',')} / ${t.max}</td></tr>`).join('')}${r.penalizacion?`<tr><td colspan="3">Penalización por orden lógico</td><td>−${r.penalizacion}</td></tr>`:''}</tbody></table>
  ${r.incidencias?`<h2>Incidencias (troubleshooting)</h2><ul class="t">${r.incidencias.map(x=>li(x.ok,x.sym+' → '+x.t)).join('')}</ul>`:''}
  <h2>Comprobaciones superadas y pendientes</h2>${r.comprobaciones.map(c=>`<p><b>Apartado ${c.apartado}</b></p><ul class="t">${c.items.map(x=>li(x.ok,x.texto)).join('')}${c.verificacion.map(x=>li(x.ok,'Verificación: '+x.texto)).join('')}</ul>`).join('')}
  ${r.orden.length?`<h2>Errores de orden lógico</h2><ul>${r.orden.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''}${r.erroresFrecuentes.length?`<h2>Errores cometidos</h2><table><thead><tr><th>Veces</th><th>Error</th></tr></thead><tbody>${r.erroresFrecuentes.map(e=>`<tr><td>${e.veces}</td><td>${esc(e.error)}</td></tr>`).join('')}</tbody></table>`:''}
  <h2>Recomendaciones de estudio</h2><ul>${r.recomendaciones.map(x=>`<li>${esc(x)}</li>`).join('')}</ul><p class="meta">Generado por el simulador de laboratorio ASIR de hugogonzalezgarcia.es</p></body></html>`};
EVAL.openReport=()=>{const u=URL.createObjectURL(new Blob([EVAL.reportDoc()],{type:'text/html'}));const w=window.open(u,'_blank');if(!w){download('informe-examen-aso-'+stamp()+'.html',EVAL.reportDoc(),'text/html');toast('El navegador bloqueó la ventana: se ha descargado el informe en HTML.','w')}AUD.add({vm:'HOST',src:'EVAL',user:'Evaluador',act:'Informe final generado',res:'INFO'})};

/* ---------- cabecera, congelación y enganche con render ---------- */
EVAL.header=()=>{const md=S.mode;const t=document.getElementById('timer');const bx=document.getElementById('bExam');if(bx&&!bx.dataset.arm)bx.textContent=md.k==='exam'&&!md.done?'Entregar examen':'Modo examen';
  if(t){if(md.k==='exam'||md.k==='ts'){const left=md.dur?md.dur-EVAL.elapsed():null;t.hidden=false;t.textContent=md.done?'Entregado':md.k==='exam'?'⏱ '+fclock(left):'⏱ '+fclock(EVAL.elapsed());t.className='timer'+(left!=null&&left<300000&&!md.done?' urg':'')}else t.hidden=true}
  const fr=md.k==='exam'&&md.done;$('#main').classList.toggle('frozen',fr)};
{const _render=render;render=function(){EVAL.watch();_render();EVAL.header();if(CTL.open)CTL.render()}}
setInterval(()=>{if(!S||!S.mode)return;EVAL.header();if(S.mode.k==='exam'&&!S.mode.done&&S.mode.dur&&EVAL.elapsed()>=S.mode.dur)EVAL.finish(true)},1000);

document.getElementById('bReset').onclick=ev=>{const b=ev.currentTarget;if(b.dataset.arm){delete b.dataset.arm;b.textContent='Reiniciar laboratorio';S.mode={k:'guided',t0:Date.now(),hintLv:{},hintsUsed:0};S.faults=null;S.ord={};EVAL.resetLab();return}b.dataset.arm=1;b.textContent='¿Borrar todo? Pulsa otra vez';setTimeout(()=>{if(b.dataset.arm){delete b.dataset.arm;b.textContent='Reiniciar laboratorio'}},3500)};

/* botón «Modo examen» y acciones de la hoja */
{const pop=$('#examPop'),bx=$('#bExam');const close=()=>{pop.hidden=true;bx.setAttribute('aria-expanded','false')};
 bx.onclick=()=>{const md=S.mode;if(md.k==='exam'&&!md.done){if(bx.dataset.arm){delete bx.dataset.arm;EVAL.finish(false);return}bx.dataset.arm=1;bx.textContent='¿Entregar? Pulsa otra vez';setTimeout(()=>{delete bx.dataset.arm;EVAL.header()},3500);return}
   pop.hidden=!pop.hidden;bx.setAttribute('aria-expanded',String(!pop.hidden));if(!pop.hidden)$('#exMin').focus()};
 $('#exCancel').onclick=()=>{close();bx.focus()};
 pop.onsubmit=ev=>{ev.preventDefault();close();EVAL.start('exam',{min:+$('#exMin').value,hide:$('#exHide').checked})};
 document.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&!pop.hidden){close();bx.focus()}});
 document.addEventListener('click',ev=>{if(!pop.hidden&&!ev.target.closest('.exw'))close();const t=ev.target.closest('#sheet [data-ev]');if(!t)return;const a=t.dataset.ev;
   if(a==='finish'){if(t.dataset.arm){EVAL.finish(false);return}t.dataset.arm=1;t.textContent='¿Entregar ya? Pulsa otra vez';setTimeout(()=>{if(document.body.contains(t)){delete t.dataset.arm;t.textContent='Entregar examen'}},3500);return}
   if(a==='exit'){S.mode={k:'guided',t0:Date.now(),hintLv:{},hintsUsed:0};S.hints=true;AUD.add({vm:'HOST',src:'EVAL',user:'Alumno',act:'Vuelta al modo práctica',res:'INFO'});render();return}
   EVAL.click(t)})}
