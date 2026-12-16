'use strict';
/* ================= hv: hipervisor, energía, instantáneas, red virtual, auditoría ================= */
const HV={traffic:[]};
const SNKEY='labFormacion3_snaps';
const VSWITCH='LAN-Formacion (conmutador privado)';

/* ---------- registro de eventos por máquina ---------- */
HV.evt=(n,lvl,src,id,text,logn)=>{if(!S.hv||!S.hv[n])return;const L=S.hv[n].ev;L.unshift({t:Date.now(),lvl,src,id,msg:text,log:logn||(src==='PowerShell'?'Windows PowerShell':/^Microsoft-Windows-Security|^Seguridad/.test(src)?'Seguridad':src==='Laboratorio'||src==='MsiInstaller'?'Aplicación':'Sistema')});if(L.length>400)L.length=400};

/* ---------- auditoría ---------- */
const AUD={ctx:null};
AUD.add=({vm,src,user,act,res,detail})=>{if(!S||!S.audit)return;vm=vm||S.cur;
  const u=user||(S.sess&&S.sess[vm]?sessLabel(vm):'—');
  S.audit.unshift({ts:Date.now(),vm,src:src||'GUI',user:u,act:String(act),res:res||'OK',detail:detail||''});if(S.audit.length>1500)S.audit.length=1500;
  if(res==='ERROR'||res==='WARN')HV.evt(vm,res==='ERROR'?'Error':'Advertencia',src==='CLI'?'PowerShell':'Laboratorio',res==='ERROR'?1000:900,act)};
AUD.fromLog=(t,k)=>{const m=String(t).match(/^(SRV1|SRV2|CLIENTE)\b/);const vm=m?m[1]:AUD.ctx?AUD.ctx.vm:S.cur;
  AUD.add({vm,src:AUD.ctx?AUD.ctx.src:'GUI',act:t,res:k==='o'?'OK':k==='e'?'ERROR':'INFO'});
  HV.evt(vm,k==='e'?'Advertencia':'Información','Laboratorio',k==='e'?901:100,t,'Aplicación')};
AUD.mask=s=>String(s).replace(/(ConvertTo-SecureString\s+(?:-String\s+)?)(["'])[^"']*\2/ig,'$1"********"').replace(/(-(?:Password|NewPassword|AccountPassword)\s+)(["'])[^"']*\2/ig,'$1"********"');

/* ---------- tráfico simulado ---------- */
const ipOfVm=n=>{const e=net(n);return e.ip||'0.0.0.0'};
HV.pkt=(proto,a,b,info,ok=true)=>{if(HV.mute)return;const p={t:Date.now(),proto,a,b,sip:a==='*'?'0.0.0.0':ipOfVm(a),dip:b==='*'?'255.255.255.255':b?ipOfVm(b):'—',info,ok};HV.traffic.unshift(p);if(HV.traffic.length>250)HV.traffic.length=250;
  if(a&&a!=='*'&&b&&b!=='*'&&ok&&S.hv[a]&&!S.hv[a].arp.includes(b)){S.hv[a].arp.push(b)}
  if(typeof CTL!=='undefined')CTL.kick()};
HV.seq=(list,gap=260)=>HV.mute?0:list.forEach((p,i)=>setTimeout(()=>HV.pkt(...p),i*gap));
const dcName=()=>S.m.SRV1.dc&&up('SRV1')?'SRV1':null;
HV.dnsQ=(x,q,ok)=>{const ds=dnsList(x)[0];const h=VMS.find(z=>ds&&(net(z).ip===ds||(z===x&&ds==='127.0.0.1')));HV.seq([['DNS',x,h||null,'Consulta estándar A '+q+(h?'':' (servidor '+(ds||'ninguno')+' inalcanzable)'),!!h],...(h&&ok?[['DNS',h,x,'Respuesta estándar A '+q,true]]:[])])};

/* ---------- energía ---------- */
HV.state=n=>{const p=S.hv[n].power;if(p==='off')return'Apagada';if(p==='saved')return'Suspendida';if(S.screen[n]==='boot')return V(n).boot==='Apagando'?'Apagando':V(n).boot==='Iniciando'?'Iniciando':'Reiniciando';return'Encendida'};
HV.start=n=>{const h=S.hv[n];if(h.power==='saved')return HV.resume(n);if(h.power!=='off')return;h.power='on';AUD.add({vm:n,src:'HV',act:'Arranque en frío de la máquina virtual',res:'OK'});SYS.restart(n,'Iniciando')};
HV.shutdown=n=>{if(S.hv[n].power!=='on'||S.screen[n]==='boot')return;AUD.add({vm:n,src:'HV',act:'Apagado ordenado solicitado desde el hipervisor',res:'OK'});SYS.restart(n,'Apagando')};
HV.turnoff=n=>{const h=S.hv[n];if(h.power==='off')return;const vm=V(n);vm.wins=[];vm.start=false;vm.ctx=null;vm.pop=null;S.sess[n]=null;S.screen[n]='lock';vm.login=null;h.power='off';
  HV.evt(n,'Error','Kernel-Power',41,'El sistema se reinició sin apagarse limpiamente primero (corte de energía desde el hipervisor).');AUD.add({vm:n,src:'HV',act:'Desconexión forzada (apagado sin cerrar el sistema)',res:'WARN'});render()};
HV.reset=n=>{if(S.hv[n].power!=='on')return;AUD.add({vm:n,src:'HV',act:'Reinicio solicitado desde el hipervisor',res:'OK'});SYS.restart(n)};
HV.suspend=n=>{const h=S.hv[n];if(h.power!=='on'||S.screen[n]==='boot')return;h.power='saved';V(n).start=false;V(n).ctx=null;HV.evt(n,'Información','Kernel-Power',42,'El sistema entra en suspensión (estado guardado por el hipervisor).');AUD.add({vm:n,src:'HV',act:'Máquina virtual suspendida (estado guardado)',res:'OK'});render()};
HV.resume=n=>{const h=S.hv[n];if(h.power!=='saved')return;h.power='on';HV.evt(n,'Información','Power-Troubleshooter',1,'El sistema se reanudó desde el estado guardado.');AUD.add({vm:n,src:'HV',act:'Máquina virtual reanudada',res:'OK'});
  if(S.m[n].mode==='dhcp'&&!S.dhcp.leases[n]&&!S.m[n].rel)renew(n);render()};
HV.setHw=(n,k,v)=>{const h=S.hv[n];if(h.power!=='off')return false;h[k]=+v;AUD.add({vm:n,src:'HV',act:`Configuración de hardware: ${k==='cpu'?'procesadores virtuales':'memoria (MB)'} = ${v}`,res:'OK'});return true};
HV.cpu=n=>{const h=S.hv[n];if(h.power!=='on')return 0;if(S.screen[n]==='boot')return 70+Math.round(Math.random()*25);const base=(S.m[n].dc?9:4)+(S.dhcp.on===n?3:0)+V(n).wins.length*2;return Math.min(95,base+Math.round(Math.random()*6))};
HV.mem=n=>{const h=S.hv[n];if(h.power==='off')return 0;const m=S.m[n];let mb=isSrv(n)?820:1150;if(m.dc)mb+=620;if(S.dhcp.on===n)mb+=90;mb+=V(n).wins.length*45;return Math.min(h.ram,mb)};
HV.uptime=n=>{const h=S.hv[n];if(h.power!=='on'||S.screen[n]==='boot')return'—';let s=Math.floor((Date.now()-h.boot0)/1000);const d=Math.floor(s/86400);s%=86400;const p=x=>String(x).padStart(2,'0');return(d?d+'.':'')+p(Math.floor(s/3600))+':'+p(Math.floor(s%3600/60))+':'+p(s%60)};
HV.offHTML=n=>{const p=S.hv[n].power;return`<div class="vmoff"><div class="vmoff-c">${p==='saved'?`<div class="vmoff-t">La máquina virtual «${n}» está en estado guardado</div><p>Su memoria y sesión se conservan. Mientras está suspendida no responde en la red (ping, DNS, DHCP…).</p><button class="vmbtn" data-a="hvstart">▶ Reanudar</button>`:`<div class="vmoff-t">La máquina virtual «${n}» está apagada</div><p>Enciéndela para trabajar con ella. Mientras está apagada, el resto de equipos no puede contactar con ella.</p><button class="vmbtn" data-a="hvstart">▶ Iniciar</button>`}</div></div>`};
ACT.hvstart=c=>HV.start(c.n);

/* ---------- red virtual: vNIC, ARP, rutas ---------- */
HV.vnic=n=>{const e=net(n);return{name:'Ethernet0',sw:VSWITCH,mac:MAC[n],ip:e.ip||'',mask:e.mask||'',gw:e.gw||'',dns:dnsList(n),link:powered(n)&&S.screen[n]!=='boot'&&!S.m[n].nicOff,apipa:!!e.apipa,mode:S.m[n].mode}};
HV.arp=n=>{const me=net(n);if(!me.ip)return[];const L=[];
  VMS.forEach(h=>{if(h===n||!reach(n,h))return;const used=S.hv[n].arp.includes(h)||(h==='SRV1'&&S.m[n].domain&&!S.m[n].pend)||(S.dhcp.leases[n]&&S.dhcp.on===h)||(n===S.dhcp.on&&S.dhcp.leases[h]);if(used)L.push({ip:net(h).ip,mac:MAC[h].toLowerCase(),t:'dinámico'})});
  const bc=me.apipa?'169.254.255.255':me.mask?nIp(ipN(netOf(me.ip,me.mask))+Math.pow(2,32-maskLen(me.mask))-1):'';
  if(bc)L.push({ip:bc,mac:'ff-ff-ff-ff-ff-ff',t:'estático'});L.push({ip:'224.0.0.22',mac:'01-00-5e-00-00-16',t:'estático'},{ip:'224.0.0.252',mac:'01-00-5e-00-00-fc',t:'estático'},{ip:'255.255.255.255',mac:'ff-ff-ff-ff-ff-ff',t:'estático'});return L};
HV.routes=n=>{const e=net(n);const R=[];if(e.gw)R.push(['0.0.0.0','0.0.0.0',e.gw,e.ip,266]);R.push(['127.0.0.0','255.0.0.0','En vínculo','127.0.0.1',306],['127.0.0.1','255.255.255.255','En vínculo','127.0.0.1',306]);
  if(e.ip&&e.mask){const nw=netOf(e.ip,e.mask);R.push([nw,e.mask,'En vínculo',e.ip,266],[e.ip,'255.255.255.255','En vínculo',e.ip,266],[nIp(ipN(nw)+Math.pow(2,32-maskLen(e.mask))-1),'255.255.255.255','En vínculo',e.ip,266])}
  R.push(['224.0.0.0','240.0.0.0','En vínculo','127.0.0.1',306]);if(e.ip)R.push(['224.0.0.0','240.0.0.0','En vínculo',e.ip,266]);R.push(['255.255.255.255','255.255.255.255','En vínculo','127.0.0.1',306]);return R};

/* ---------- sistema de archivos virtual mínimo ---------- */
HV.files=n=>{const F={};const m=S.m[n];const ev=S.hv[n].ev;
  F['c:\\windows\\debug\\netsetup.log']=ev.filter(x=>/unido|WORKGROUP|dominio/i.test(x.msg)).slice(0,20).reverse().map(x=>fdate(x.t)+' NetpDoDomainJoin: '+x.msg).join('\n')||'(sin entradas: el equipo no ha intentado unirse a un dominio)';
  if(n==='SRV1'&&m.dc)F['c:\\windows\\debug\\dcpromo.log']=`${fdate(S.ord.promote?S.ord.promote.t:Date.now())} [INFO] Promoción de ${n} como primer DC del bosque ${S.forest}\n[INFO] Instalando servidor DNS\n[INFO] Creando ntds.dit en C:\\Windows\\NTDS\n[INFO] Creando SYSVOL en C:\\Windows\\SYSVOL\n[INFO] Configurando catálogo global\n[INFO] Registrando registros SRV _ldap._tcp.dc._msdcs.${S.forest}\n[INFO] Operación completada. Reinicio requerido.`;
  if(n==='SRV1'&&m.dc){F['c:\\windows\\ntds\\ntds.dit']='(base de datos de Active Directory: archivo binario, '+(S.obj.length*48+16384)+' KB)';F['c:\\windows\\sysvol\\domain\\scripts\\leeme.txt']='Carpeta NETLOGON del dominio '+S.forest+'. Aquí irían los scripts de inicio de sesión.'}
  if(S.dhcp.on===n){F['c:\\windows\\system32\\dhcp\\dhcp.mdb']='(base de datos de DHCP: archivo binario)';F['c:\\windows\\system32\\dhcp\\dhcpsrvlog-'+['dom','lun','mar','mié','jue','vie','sáb'][new Date().getDay()]+'.log']='ID,Fecha,Hora,Descripción,Dirección IP,Nombre de host,Dirección MAC\n'+HV.traffic.filter(p=>p.proto==='DHCP'&&(p.a===n||p.b===n)).slice(0,30).reverse().map(p=>{const d=new Date(p.t);return[/ACK/.test(p.info)?10:/NAK|sin/.test(p.info)?15:11,d.toLocaleDateString('es-ES'),d.toLocaleTimeString('es-ES'),p.info,p.dip,'',''].join(',')}).join('\n');
    Object.keys(S.dhcp.bk).forEach(k=>{F[k+'\\new\\dhcp.mdb']='(copia de seguridad de la base de datos DHCP)'})}
  Object.entries(S.ufiles||{}).forEach(([k,v])=>{const i=k.indexOf('|');if(k.slice(0,i)===n)F[k.slice(i+1)]=v});
  F['c:\\usuarios\\administrador\\escritorio\\comprobaciones.ps1']='# Script de comprobación del laboratorio\nipconfig /all\nnslookup formacion.local\nTest-ComputerSecureChannel\nGet-ADDomain';
  return F};
HV.dirs=n=>{const D=new Set(dirsOf(n));Object.keys(HV.files(n)).forEach(f=>{let p=f.slice(0,f.lastIndexOf('\\'));while(p.length>2){D.add(p);p=p.slice(0,p.lastIndexOf('\\'))}});const us=new Set(['administrador',lc(S.sess[n]?S.sess[n].u:'')].concat(isSrv(n)?[]:['usuario']).filter(Boolean));us.forEach(u=>{D.add('c:\\usuarios\\'+u);['escritorio','descargas','documentos','imágenes','música','vídeos'].forEach(f=>D.add('c:\\usuarios\\'+u+'\\'+f))});['c:\\usuarios\\público','c:\\windows\\debug','c:\\windows\\temp','c:\\archivos de programa\\windows nt','c:\\archivos de programa (x86)'].forEach(x=>D.add(x));if(S.m[n].dc){['c:\\windows\\ntds','c:\\windows\\sysvol','c:\\windows\\sysvol\\domain','c:\\windows\\sysvol\\domain\\policies','c:\\windows\\sysvol\\domain\\scripts'].forEach(x=>D.add(x))}return[...D]};

/* ---------- instantáneas ---------- */
HV.snaps=()=>{try{return JSON.parse(localStorage.getItem(SNKEY))||[]}catch(e){return[]}};
HV.saveSnaps=L=>{try{localStorage.setItem(SNKEY,JSON.stringify(L));return true}catch(e){toast('No hay espacio para guardar más instantáneas en este navegador. Elimina alguna.','e');return false}};
const stateCopy=()=>{const c=JSON.parse(JSON.stringify(S));delete c.audit;delete c.traffic;delete c.mode;return c};
HV.snapCreate=name=>{const L=HV.snaps();if(L.length>=12){toast('Máximo 12 instantáneas. Elimina alguna antes de crear otra.','e');return}
  const nm=(String(name||'').trim()||'Instantánea '+(L.length+1)).slice(0,60);const sum=VMS.map(n=>n+': '+HV.state(n)).join(' · ');
  L.unshift({id:'s'+Date.now(),name:nm,ts:Date.now(),sum,data:stateCopy()});if(HV.saveSnaps(L)){AUD.add({vm:'HOST',src:'HV',act:'Instantánea creada: «'+nm+'» ('+sum+')',res:'OK',user:'Hipervisor'});toast('Instantánea «'+nm+'» creada.','o')}};
HV.applyState=(data)=>{const keep={audit:S.audit,mode:S.mode,hints:S.hints,sheet:S.sheet};S=ensureExt({...JSON.parse(JSON.stringify(data)),...keep});
  VMS.forEach(n=>{if(S.screen[n]==='boot')S.screen[n]='lock';UI.vm[n]={wins:[],z:10,ctx:null,start:false,pop:null,lf:{},boot:'',login:null};if(S.hv[n].power==='on')S.hv[n].boot0=Date.now()});S.lastUser=S.lastUser||{SRV1:'Administrador',SRV2:'Administrador',CLIENTE:'Usuario'}};
HV.snapRestore=id=>{const s=HV.snaps().find(x=>x.id===id);if(!s)return;HV.applyState(s.data);AUD.add({vm:'HOST',src:'HV',act:'Instantánea restaurada: «'+s.name+'» (del '+fdate(s.ts)+')',res:'WARN',user:'Hipervisor'});toast('Las 3 máquinas vuelven al estado de «'+s.name+'».','o');render()};
HV.snapDelete=id=>{const L=HV.snaps();const s=L.find(x=>x.id===id);HV.saveSnaps(L.filter(x=>x.id!==id));if(s)AUD.add({vm:'HOST',src:'HV',act:'Instantánea eliminada: «'+s.name+'»',res:'OK',user:'Hipervisor'})};

/* ---------- exportar / importar ---------- */
const download=(name,text,type='application/json')=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500)};
const stamp=()=>{const d=new Date(),p=x=>String(x).padStart(2,'0');return`${d.getFullYear()}${p(d.getMonth()+1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`};
HV.exportLab=(withSnaps=true)=>{const doc={formato:'laboratorio-formacion-local',version:4,exportado:new Date().toISOString(),estado:JSON.parse(JSON.stringify(S)),instantaneas:withSnaps?HV.snaps():[]};delete doc.estado.traffic;
  download('laboratorio-formacion-'+stamp()+'.json',JSON.stringify(doc,null,1));AUD.add({vm:'HOST',src:'HV',act:'Estado del laboratorio exportado a JSON'+(withSnaps?' (con instantáneas)':''),res:'OK',user:'Hipervisor'})};
HV.importLab=file=>{const r=new FileReader();r.onload=()=>{let doc;try{doc=JSON.parse(r.result)}catch(e){toast('El archivo no es un JSON válido.','e');return}
  const st=doc&&doc.formato==='laboratorio-formacion-local'?doc.estado:doc;if(!st||st.v!==3||!st.m||!VMS.every(n=>st.m[n])){toast('El archivo no contiene un estado del laboratorio Formacion.local.','e');return}
  const prevAudit=S.audit;S=ensureExt(JSON.parse(JSON.stringify(st)));S.audit=(S.audit||[]).concat(prevAudit).slice(0,1500);
  VMS.forEach(n=>{if(S.screen[n]==='boot')S.screen[n]='lock';UI.vm[n]={wins:[],z:10,ctx:null,start:false,pop:null,lf:{},boot:'',login:null}});
  if(Array.isArray(doc.instantaneas)&&doc.instantaneas.length){const L=HV.snaps();const ids=new Set(L.map(x=>x.id));HV.saveSnaps(L.concat(doc.instantaneas.filter(x=>x&&x.id&&!ids.has(x.id))).slice(0,12))}
  AUD.add({vm:'HOST',src:'HV',act:'Estado importado desde «'+file.name+'»',res:'WARN',user:'Hipervisor'});toast('Laboratorio importado desde «'+file.name+'».','o');render()};r.readAsText(file)};

/* ---------- avisos (toasts) ---------- */
function toast(text,k='i'){let box=document.getElementById('toasts');if(!box){box=document.createElement('div');box.id='toasts';box.setAttribute('role','status');box.setAttribute('aria-live','polite');document.body.appendChild(box)}
  const t=document.createElement('div');t.className='toast '+k;t.textContent=text;box.appendChild(t);setTimeout(()=>{t.classList.add('out');setTimeout(()=>t.remove(),400)},4200)}

/* ---------- ganchos sobre el motor existente ---------- */
{const _renew=renew;renew=function(n){const sv=S.dhcp.on;const r=_renew(n);
  if(sv&&up(sv)&&n!==sv){const l=S.dhcp.leases[n];HV.seq(r?[['DHCP',n,'*','DHCPDISCOVER (sin respuesta: '+r+')',false]]:[['DHCP',n,'*','DHCPDISCOVER · id '+nmac(MAC[n]).slice(-6)],['DHCP',sv,n,'DHCPOFFER '+l.ip],['DHCP',n,'*','DHCPREQUEST '+l.ip],['DHCP',sv,n,'DHCPACK '+l.ip+' · concesión '+l.days+' d']])}
  else HV.pkt('DHCP',n,'*','DHCPDISCOVER (sin respuesta: '+(r||'sin servidor')+')',false);
  if(r)HV.evt(n,'Advertencia','Dhcp-Client',1007,'El equipo ha configurado automáticamente una dirección IP (APIPA) porque no hubo respuesta de un servidor DHCP: '+r);else HV.evt(n,'Información','Dhcp-Client',50036,'Se obtuvo la concesión '+S.dhcp.leases[n].ip+' del servidor '+S.dhcp.leases[n].from+'.');return r}}
{const _auth=auth;auth=function(n,u,p,d){const r=_auth(n,u,p,d);const dc=dcName();
  if(r.ok&&r.dom){if(dc)HV.seq([['DNS',n,dc,'SRV _kerberos._tcp.'+S.forest],['Kerberos',n,dc,'AS-REQ '+r.u+'@'+S.forest.toUpperCase()],['Kerberos',dc,n,'AS-REP (TGT)'],['Kerberos',n,dc,'TGS-REQ host/'+lc(n)],['LDAP',n,dc,'searchRequest (objectClass=user) '+r.u]]);if(dc)HV.evt(dc,'Información','Microsoft-Windows-Security-Auditing',4624,'Inicio de sesión correcto: '+nb()+'\\'+r.u+' desde '+n+'.','Seguridad')}
  else if(r.err){if(dc&&r.err!=='nodc')HV.seq([['Kerberos',n,dc,'AS-REQ '+(u||'')],['Kerberos',dc,n,r.err==='dis'?'KRB-ERROR: KDC_ERR_CLIENT_REVOKED (cuenta deshabilitada)':'KRB-ERROR: KDC_ERR_PREAUTH_FAILED',false]]);
    HV.evt(dc&&r.err!=='nodc'?dc:n,'Información','Microsoft-Windows-Security-Auditing',4625,'Error de inicio de sesión para '+(u||'(vacío)')+' en '+n+': '+(r.err==='dis'?'la cuenta está deshabilitada':r.err==='nodc'?'no hay controlador de dominio disponible':'usuario o contraseña incorrectos')+'.','Seguridad');
    AUD.add({vm:n,src:'GUI',user:u||'—',act:'Inicio de sesión fallido ('+(r.err==='dis'?'cuenta deshabilitada':r.err==='nodc'?'sin controlador de dominio':'credenciales incorrectas')+')',res:'WARN'})}
  return r}}
{const _join=SYS.join;SYS.join=(n,dn,user,pass,pid,done)=>{const dc=dcName();const before=S.m[n].domain;HV.dnsQ(n,'_ldap._tcp.dc._msdcs.'+dn,!!dc);
  if(!S.ord['ns:'+n]&&!(S.ver||{})['ns:'+n])S.ord['joinTryNoNs:'+n]=1;
  _join(n,dn,user,pass,pid,done);if(S.m[n].domain&&!before&&dc)setTimeout(()=>HV.seq([['LDAP',n,dc,'bindRequest + addRequest CN='+n+',CN=Computers'],['Kerberos',n,dc,'AS-REQ (cuenta de equipo '+n+'$)'],['Kerberos',dc,n,'AS-REP']]),600)}}
{const _msg=msg;msg=function(n,o){if(o&&(o.icon==='err'||o.icon==='warn'))AUD.add({vm:n,src:AUD.ctx?AUD.ctx.src:'GUI',act:(o.title?o.title+': ':'')+String(o.text||'').split('\n').filter(Boolean)[0],res:o.icon==='err'?'ERROR':'WARN'});return _msg(n,o)}}
{const _open=openWin;openWin=function(n,kind,o={}){const K=KINDS[kind];if(K&&!K.dialog&&!o.parent&&!['msg'].includes(kind)&&!V(n).wins.some(w=>w.kind===kind))AUD.add({vm:n,src:'GUI',act:'Abre «'+(o.title||K.title||kind)+'»',res:'INFO'});return _open(n,kind,o)}}
{const _run=SHELL.run;SHELL.run=(n,w,line)=>{const x=w.d.t||n;const ps=w.kind==='ps';const before=w.d.lines.length;AUD.ctx={vm:x,src:'CLI'};
  try{_run(n,w,line)}finally{AUD.ctx=null}
  const nl=(w.d.lines||[]).slice(Math.max(0,before));const er=nl.some(l=>l.c==='er'),wa=nl.some(l=>l.c==='yl');const l=lc(String(line).trim().split(/\s+/)[0]||'');if(!l)return;
  AUD.add({vm:x,src:'CLI',act:(ps?'PS> ':'CMD> ')+AUD.mask(String(line).trim()).slice(0,200),res:er?'ERROR':wa?'WARN':w.d.ask?'INFO':'OK',detail:er?(nl.find(z=>z.c==='er').t||'').split('\n')[0].slice(0,200):''});
  if(ps)HV.evt(x,er?'Advertencia':'Información','PowerShell',er?4100:4104,'Ejecución de comando: '+AUD.mask(line).slice(0,160));
  HV.cliTraffic(x,l,line,nl,er)}}
HV.cliTraffic=(x,l,line,nl,er)=>{const words=String(line).trim().split(/\s+/);const dc=dcName();const txt=nl.map(z=>z.t).join('\n');
  if(l==='ping'||l==='test-connection'){const tgt=(words.find((v,i)=>i>0&&!v.startsWith('-'))||'');if(!tgt)return;let ip=tgt;if(!ipOk(tgt)){const r=/\[(\d+\.\d+\.\d+\.\d+)\]/.exec(txt);HV.dnsQ(x,tgt,!!r);if(!r)return;ip=r[1]}
    const h=VMS.find(z=>net(z).ip===ip&&z!==x);const ok=/Respuesta desde|Bytes/.test(txt)&&!er;const L=[];for(let i=0;i<2;i++){L.push(['ICMP',x,h||null,'Echo request → '+ip,ok||!!h]);if(ok&&h)L.push(['ICMP',h,x,'Echo reply ← '+ip,true])}if(!ok)L[L.length-1][4]=false;HV.seq(L,220);return}
  if(l==='nslookup'||l==='resolve-dnsname'){const q=words.find((v,i)=>i>0&&!v.startsWith('-'));if(q)HV.dnsQ(x,q,!er&&!/timed out|agotó/.test(txt));return}
  if(l==='ipconfig'&&/\/release/i.test(line)&&S.dhcp.on&&S.dhcp.on!==x)HV.pkt('DHCP',x,S.dhcp.on,'DHCPRELEASE');
  if(/-ad/.test(l)&&l!=='add-computer'&&dc&&!er)HV.seq([['LDAP',x,dc,'ADWS (TCP 9389) · '+words[0]],['LDAP',dc,x,'respuesta '+(/^(new|set|add|remove|enable|disable|move)-/.test(l)?'modifyResponse success':'searchResEntry')]]);
  if(l==='enter-pssession'&&!er){const t=words[words.length-1];const h=VMS.find(z=>lc(z)===lc(String(t).split('.')[0]));if(h)HV.seq([['Kerberos',x,dc||h,'TGS-REQ HTTP/'+lc(h)],['WinRM',x,h,'WS-Man (TCP 5985) sesión remota']])}
  if(l==='gpupdate'&&dc&&!er)HV.seq([['LDAP',x,dc,'búsqueda de GPO'],['SMB',x,dc,'\\\\'+S.forest+'\\SYSVOL']])};
