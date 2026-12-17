'use strict';
/* ================= core: state, network, AD, auth ================= */
const DOMN='formacion.local';
const MAC={SRV1:'08-00-27-4B-19-01',SRV2:'08-00-27-4B-19-02',CLIENTE:'08-00-27-4B-19-03'};
const VMS=['SRV1','SRV2','CLIENTE'];
const HN=n=>(typeof S!=='undefined'&&S&&S.m&&S.m[n]&&S.m[n].hn)||n;
const vmIs=(k,v)=>{const x=String(v??'').toLowerCase();return x===k.toLowerCase()||x===HN(k).toLowerCase()};
const BS='\\';
const isSrv=n=>n!=='CLIENTE';
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const lc=s=>String(s??'').toLowerCase();
const ipOk=s=>/^\d{1,3}(\.\d{1,3}){3}$/.test(s||'')&&s.split('.').every(x=>+x<=255);
const ipN=s=>s.split('.').reduce((a,b)=>a*256+ +b,0);
const nIp=n=>[Math.floor(n/16777216)%256,Math.floor(n/65536)%256,Math.floor(n/256)%256,n%256].join('.');
const MASKS=['255.0.0.0','255.128.0.0','255.192.0.0','255.224.0.0','255.240.0.0','255.248.0.0','255.252.0.0','255.254.0.0','255.255.0.0','255.255.128.0','255.255.192.0','255.255.224.0','255.255.240.0','255.255.248.0','255.255.252.0','255.255.254.0','255.255.255.0','255.255.255.128','255.255.255.192','255.255.255.224','255.255.255.240','255.255.255.248','255.255.255.252'];
const maskLen=m=>MASKS.indexOf(m)+8;
const lenMask=l=>MASKS[l-8]||'';
const sameNet=(a,b,m)=>ipOk(a)&&ipOk(b)&&ipOk(m)&&a.split('.').every((x,i)=>(+x&+m.split('.')[i])===(+b.split('.')[i]&+m.split('.')[i]));
const netOf=(ip,m)=>ip.split('.').map((x,i)=>+x&+m.split('.')[i]).join('.');
const classMask=ip=>{const a=+String(ip).split('.')[0];return a<128?'255.0.0.0':a<192?'255.255.0.0':'255.255.255.0'};
const nmac=s=>String(s||'').toUpperCase().replace(/[^0-9A-F]/g,'');
const fmac=s=>(nmac(s).match(/../g)||[]).join('-');
const complex=p=>{const pol=(typeof GP!=='undefined'&&S&&S.forest)?GP.pwPolicy():{len:7,cx:true};return String(p).length>=pol.len&&(!pol.cx||[/[a-z]/,/[A-Z]/,/\d/,/[^A-Za-z0-9]/].filter(r=>r.test(p)).length>=3)};
let _id=1;const uid=()=>'w'+(_id++);
const fdate=d=>{d=new Date(d);return d.toLocaleDateString('es-ES')+' '+d.toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit',second:'2-digit'})};
const cap=s=>s?s[0].toUpperCase()+s.slice(1):s;

/* ---------- state ---------- */
const KEY='labFormacion3';
let S;
function mkM(n){return{mode:'dhcp',ip:'',mask:'',gw:'',dns:'',dns2:'',domain:null,pend:false,roles:[],feats:[],dc:false,rel:false,notif:[],pool:[n],dview:[]}}
function fresh(){return{v:3,m:{SRV1:mkM('SRV1'),SRV2:mkM('SRV2'),CLIENTE:mkM('CLIENTE')},
  sess:{SRV1:{u:'Administrador',d:'SRV1'},SRV2:{u:'Administrador',d:'SRV2'},CLIENTE:{u:'Usuario',d:'CLIENTE'}},
  screen:{SRV1:'desk',SRV2:'desk',CLIENTE:'desk'},cur:'SRV1',forest:null,obj:[],sg:[],deleg:[],deleted:[],recycle:false,joins:{},
  dhcp:{on:null,auth:false,scope:null,resv:[],allow:[],deny:[],allowOn:false,denyOn:false,leases:{},bk:{},didBk:false,didRs:false,st:{d:0,o:0,r:0,a:0,n:0},t0:Date.now()},
  fs:['c:','c:\\perflogs','c:\\archivos de programa','c:\\usuarios','c:\\windows','c:\\windows\\system32','c:\\windows\\system32\\dhcp','c:\\windows\\system32\\dhcp\\backup'],
  log:[],hints:true,sheet:true,seenAll:false,anaReset:false,ver:{},...extFresh()}}
/* extensión v4: hipervisor, auditoría, modos de evaluación */
const HWSPEC={SRV1:{cpu:2,ram:4096,disk:60},SRV2:{cpu:2,ram:2048,disk:60},CLIENTE:{cpu:2,ram:2048,disk:50}};
function bootEv(n){const t=Date.now();const e=(d,lvl,src,id,msg,log='Sistema')=>({t:t-d,lvl,src,id,msg,log});return[e(1000,'Información','Service Control Manager',7036,'El servicio Cliente DHCP entró en estado de ejecución.'),e(2000,'Información','EventLog',6005,'Se inició el servicio Registro de eventos.'),e(2100,'Información','EventLog',6009,(n==='CLIENTE'?'Microsoft (R) Windows (R) 10.00. 19045':'Microsoft (R) Windows (R) 6.03. 9600')+' Multiprocessor Free.'),e(3000,'Información','Kernel-General',12,'El sistema operativo se inició.'),e(900,'Advertencia','Time-Service',129,'NtpClient no pudo establecer un par de dominio como origen de hora (el equipo no está en un dominio).'),e(800,'Información','Winlogon',7001,'Notificación de inicio de sesión de usuario para el Programa de experiencia del cliente.','Aplicación'),e(700,'Información','Microsoft-Windows-Security-Auditing',4624,'Se inició sesión correctamente en una cuenta: '+n+'\\'+(n==='CLIENTE'?'Usuario':'Administrador')+'.','Seguridad')]}
function extFresh(){const hv={};VMS.forEach(n=>hv[n]={power:'on',cpu:HWSPEC[n].cpu,ram:HWSPEC[n].ram,disk:HWSPEC[n].disk,arp:[],ev:bootEv(n),boot0:Date.now()});return{hv,audit:[],mode:{k:'guided',t0:Date.now(),hintLv:{},hintsUsed:0},ord:{},faults:null,traffic:[],svc:{},ufiles:{}}}
function ensureExt(x){const f=extFresh();Object.keys(f).forEach(k=>{if(x[k]===undefined||x[k]===null&&k!=='faults')x[k]=f[k]});VMS.forEach(n=>{x.hv[n]={...f.hv[n],...(x.hv[n]||{})}});x.mode={...f.mode,...x.mode};return x}
function load(){try{const x=JSON.parse(localStorage.getItem(KEY));if(x&&x.v===3)return ensureExt(x)}catch(e){}return fresh()}
S=load();VMS.forEach(n=>{if(S.screen[n]==='boot')S.screen[n]='lock'});
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
function log(t,k=''){if(typeof AUD!=='undefined')AUD.fromLog(t,k);S.log.unshift({t,k,h:new Date().toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit'})});S.log=S.log.slice(0,80)}

/* ---------- network ---------- */
const apipa=n=>'169.254.'+(40+VMS.indexOf(n)*31)+'.'+(17+VMS.indexOf(n)*50);
const powered=n=>!S.hv||!S.hv[n]||S.hv[n].power==='on';
const up=n=>S.screen[n]!=='boot'&&powered(n);
function net(n){const m=S.m[n];
  if(m.nicOff||(m.itOff&&m.itOff.v4))return{ip:'',mask:'',dns:'',dns2:'',gw:'',off:true};
  if(m.mode==='static')return{ip:m.ip,mask:m.mask,dns:m.dns,dns2:m.dns2,gw:m.gw};
  if(m.rel)return{ip:'',mask:'',dns:'',dns2:'',gw:'',rel:true};
  const l=S.dhcp.leases[n];if(l)return{ip:l.ip,mask:l.mask,dns:l.dns,dns2:'',gw:l.gw,lease:l};
  return{ip:apipa(n),mask:'255.255.0.0',dns:'',dns2:'',gw:'',apipa:true}}
function dhcpServe(n){const d=S.dhcp;
  if(!d.on)return'No hay ningún servidor DHCP en la red.';
  if(n===d.on)return'El propio servidor DHCP no puede concederse una IP a sí mismo.';
  if(!up(d.on))return'El servidor DHCP está apagado o reiniciándose.';
  if(S.svc&&S.svc[d.on+':DHCPServer']==='stop')return'El servicio Servidor DHCP está detenido en '+d.on+'.';
  const sv=S.m[d.on];if(sv.mode!=='static'||!ipOk(sv.ip))return'El servidor DHCP no tiene IP estática configurada, así que el servicio no atiende.';
  d.st.d++;
  if(sv.domain&&!d.auth)return'El servidor DHCP no está autorizado en Active Directory: no responde a los clientes.';
  const sc=d.scope;if(!sc)return'El servidor DHCP no tiene ningún ámbito.';
  if(!sc.active)return'El ámbito existe pero no está activado.';
  if(!sameNet(sv.ip,sc.start,sc.mask))return'El ámbito no pertenece a la red del servidor DHCP.';
  const mac=nmac(MAC[n]);
  if(d.denyOn&&d.deny.some(f=>nmac(f.mac)===mac))return'La MAC de este equipo está en el filtro Denegar (habilitado).';
  if(d.allowOn&&!d.allow.some(f=>nmac(f.mac)===mac))return'La lista Permitir está habilitada y este equipo no está en ella.';
  const r=d.resv.find(r=>nmac(r.mac)===mac);let ip=r?r.ip:null;
  if(!ip){const used=new Set(Object.entries(d.leases).filter(([k])=>k!==n).map(([,l])=>l.ip).concat(d.resv.map(r=>r.ip)));
    const ex=x=>sc.ex.some(e=>x>=ipN(e.a)&&x<=ipN(e.b));const old=d.leases[n];
    if(old&&ipN(old.ip)>=ipN(sc.start)&&ipN(old.ip)<=ipN(sc.end)&&!ex(ipN(old.ip))&&!used.has(old.ip))ip=old.ip;
    else for(let x=ipN(sc.start);x<=ipN(sc.end);x++){if(!ex(x)&&!used.has(nIp(x))){ip=nIp(x);break}}}
  if(!ip)return'No quedan direcciones libres en el ámbito.';
  d.st.o++;d.st.r++;d.st.a++;
  d.leases[n]={ip,mask:sc.mask,dns:(sc.dns||[])[0]||'',dnsl:sc.dns||[],gw:(sc.gw||[])[0]||'',dom:sc.dom||'',from:sv.ip,t:Date.now(),days:sc.days,resv:!!r};return''}
function renew(n){S.m[n].rel=false;const e=dhcpServe(n);if(e){delete S.dhcp.leases[n];return e}return''}
const dcIp=()=>S.m.SRV1.dc&&up('SRV1')?net('SRV1').ip:null;
const dnsList=n=>{const e=net(n);return(e.lease?e.lease.dnsl:[e.dns,e.dns2]).filter(Boolean)};
const dnsOk=(srv,n)=>{const dc=dcIp();return!!dc&&!(S.svc&&S.svc['SRV1:DNS']==='stop')&&(srv===dc||(n==='SRV1'&&srv==='127.0.0.1'))};
const registered=h=>h==='SRV1'?S.m.SRV1.dc:!!(S.m[h].domain&&!S.m[h].pend&&S.m[h].dnsReg!==false);
function resolve(n,name){const ds=dnsList(n);if(!ds.length)return{err:'nodns'};const good=ds.find(d=>dnsOk(d,n));if(!good)return{err:'noresp',srv:ds[0]};
  let q=lc(name).replace(/\.$/,'');const f=S.forest;if(q===f)return{ip:dcIp(),srv:good};
  if(q===('_ldap._tcp.dc._msdcs.'+f))return{ip:dcIp(),srv:good,srvrec:true};
  if(q.endsWith('.'+f))q=q.slice(0,-(f.length+1));if(q.includes('.'))return{err:'nx',srv:good};
  const h=VMS.find(x=>vmIs(x,q));if(!h||!registered(h))return{err:'nx',srv:good};const e=net(h);return e.ip&&!e.apipa?{ip:e.ip,srv:good}:{err:'nx',srv:good}}
const reach=(a,b)=>{const x=net(a),y=net(b);return up(b)&&!!x.ip&&!!y.ip&&sameNet(x.ip,y.ip,x.mask||'255.255.255.0')&&sameNet(x.ip,y.ip,y.mask||'255.255.255.0')};

/* ---------- AD ---------- */
const nb=()=>S.forest?S.forest.split('.')[0].toUpperCase():'';
const domDN=()=>S.forest?S.forest.split('.').map(p=>'DC='+p).join(','):'';
const ouKey=o=>'OU='+o.name+(o.cont?','+o.cont:'');
const SYSC=['CN=Builtin','CN=Computers','OU=Domain Controllers','CN=ForeignSecurityPrincipals','CN=Managed Service Accounts','CN=Users'];
const ADVC=['CN=LostAndFound','CN=Program Data','CN=System','CN=NTDS Quotas','CN=TPM Devices'];
const conts=()=>[...SYSC,...ADVC,...S.obj.filter(o=>o.type==='ou').map(ouKey)];
const contName=k=>k===''?S.forest:k.split(',')[0].slice(3);
const findCont=k=>k===''?'':conts().find(c=>lc(c)===lc(k));
const parentOf=k=>{if(k==='')return null;const i=k.indexOf(',');return i<0?'':k.slice(i+1)};
const canonical=k=>S.forest+(k?'/'+k.split(',').reverse().map(x=>x.slice(3)).join('/'):'');
function dnToCont(p){if(p==null)return null;const s=String(p).replace(/\s*,\s*/g,',');const d=lc(domDN());const l=lc(s);
  if(l===d)return'';if(!l.endsWith(','+d))return null;const r=findCont(s.slice(0,s.length-d.length-1));return r===undefined?null:r}
const oid=o=>o.type==='ou'?'ou:'+ouKey(o):'o:'+lc(o.sam||o.name);
const byId=id=>{if(!id)return null;if(id.startsWith('ou:'))return S.obj.find(o=>o.type==='ou'&&ouKey(o)===id.slice(3));return S.obj.find(o=>o.type!=='ou'&&lc(o.sam||o.name)===id.slice(2))};
const byName=n=>S.obj.find(o=>o.type!=='ou'&&(lc(o.sam)===lc(n)||lc(o.name)===lc(n)));
const findUser=s=>S.obj.find(o=>o.type==='user'&&lc(o.sam)===lc(s));
const mid=o=>o.sam||o.name;
const dnOf=o=>(o.type==='ou'?ouKey(o):'CN='+o.name+(o.cont?','+o.cont:''))+','+domDN();
function memberOf(id){const res=[];const seen=new Set();const q=[lc(id)];while(q.length){const x=q.shift();S.obj.forEach(g=>{if(g.type==='group'&&g.members.some(m=>lc(m)===x)&&!seen.has(lc(g.name))){seen.add(lc(g.name));res.push(g.name);q.push(lc(g.name))}})}return res}
const isDomAdmin=sam=>{if(!sam)return false;const o=findUser(sam);if(!o)return false;const g=memberOf(sam).map(lc);return g.includes('admins. del dominio')||g.includes('administradores')||g.includes('admins. de empresas')};
function seedAD(){const g=(name,cont,scope,desc)=>({type:'group',name,cont,scope,cat:'Seguridad',members:[],desc,sys:1});const u=(name,desc,en)=>({type:'user',name,sam:name,cont:'CN=Users',enabled:en,pass:'*',desc,sys:1});
  S.obj=[g('Administradores','CN=Builtin','Dominio local','Los administradores tienen acceso completo y sin restricciones al equipo o dominio'),g('Usuarios','CN=Builtin','Dominio local','Los usuarios no pueden hacer cambios accidentales o intencionados en el sistema'),g('Invitados','CN=Builtin','Dominio local','De forma predeterminada, los invitados tienen el mismo acceso que los miembros del grupo Usuarios'),
   g('Operadores de cuentas','CN=Builtin','Dominio local','Los miembros pueden administrar cuentas de usuarios y grupos de dominio'),g('Operadores de servidores','CN=Builtin','Dominio local','Los miembros pueden administrar controladores de dominio'),g('Operadores de copia de seguridad','CN=Builtin','Dominio local','Los operadores de copia de seguridad pueden invalidar restricciones de seguridad para hacer copias de seguridad o restaurar archivos'),g('Operadores de impresión','CN=Builtin','Dominio local','Los miembros pueden administrar impresoras de dominio'),g('Usuarios de escritorio remoto','CN=Builtin','Dominio local','A los miembros de este grupo se les concede el derecho de iniciar sesión remotamente'),g('Operadores de configuración de red','CN=Builtin','Dominio local','Los miembros de este grupo pueden tener algunos privilegios administrativos para administrar la configuración de las características de red'),
   u('Administrador','Cuenta integrada para la administración del equipo o dominio',true),u('Invitado','Cuenta integrada para el acceso como invitado al equipo o dominio',false),{...u('krbtgt','Cuenta de servicio del centro de distribución de claves',false),pass:'#'},
   g('Admins. del dominio','CN=Users','Global','Administradores designados del dominio'),g('Admins. de empresas','CN=Users','Universal','Administradores designados de la empresa'),g('Administradores de esquema','CN=Users','Universal','Administradores designados del esquema'),g('Usuarios del dominio','CN=Users','Global','Todos los usuarios del dominio'),g('Equipos del dominio','CN=Users','Global','Todas las estaciones de trabajo y servidores unidos al dominio'),g('Controladores de dominio','CN=Users','Global','Todos los controladores de dominio del dominio'),g('Invitados del dominio','CN=Users','Global','Todos los invitados del dominio'),g('Propietarios del creador de directivas de grupo','CN=Users','Global','Los miembros de este grupo pueden modificar la directiva de grupo del dominio'),g('DnsAdmins','CN=Users','Dominio local','Grupo de administradores DNS'),g('DnsUpdateProxy','CN=Users','Global','Clientes DNS que pueden realizar actualizaciones dinámicas en nombre de otros clientes'),g('Usuarios protegidos','CN=Users','Global','A los miembros de este grupo se les proporcionan protecciones adicionales contra amenazas de seguridad de autenticación'),
   {type:'computer',name:'SRV1',cont:'OU=Domain Controllers',os:'Windows Server 2012 R2 Standard',sys:1}];
  const G=n=>S.obj.find(o=>o.name===n);G('Admins. del dominio').members=['Administrador'];G('Admins. de empresas').members=['Administrador'];G('Administradores de esquema').members=['Administrador'];G('Administradores').members=['Administrador','Admins. del dominio','Admins. de empresas'];G('Controladores de dominio').members=['SRV1'];G('Usuarios').members=['Usuarios del dominio'];G('Invitados').members=['Invitado','Invitados del dominio'];G('Invitados del dominio').members=['Invitado']}

/* ---------- sessions / permissions ---------- */
const sessDomUser=n=>{const s=S.sess[n];return s&&S.forest&&s.d===nb()?s.u:null};
const isLocalAdmin=n=>{const s=S.sess[n];if(!s)return false;if(typeof SH!=='undefined'&&SH.isAdmin)return SH.isAdmin(n);if(s.d===n)return true;return isDomAdmin(s.u)};
const sessLabel=n=>{const s=S.sess[n];return s?s.d+BS+s.u:''};
const TASKMAP={reset:['reset','users','full'],cuser:['users','full'],duser:['users','full'],euser:['users','full'],cgroup:['groups','full'],dgroup:['groups','full'],member:['member','groups','full'],ccomp:['comps','full'],dcomp:['comps','full'],cou:['ous','full'],dou:['ous','full'],move:['full'],deleg:['full']};
function canAD(n,act,cont){const u=sessDomUser(n);if(!u)return false;if(isDomAdmin(u))return true;if(act==='read')return true;
  const ids=[lc(u),...memberOf(u).map(lc)];const need=TASKMAP[act]||['full'];const chain=[];let k=cont;while(k!==null&&k!==undefined){chain.push(lc(k));k=parentOf(k)}
  return S.deleg.some(d=>chain.includes(lc(d.ou))&&d.who.some(w=>ids.includes(lc(w)))&&d.tasks.some(t=>need.includes(t)))}
function parseU(s,n,def){s=String(s||'').trim();let d=def,u=s;
  if(s.includes(BS)){const i=s.indexOf(BS);d=s.slice(0,i);u=s.slice(i+1);if(d==='.')d=n}
  else if(s.includes('@')){const i=s.lastIndexOf('@');u=s.slice(0,i);d=s.slice(i+1)}
  d=String(d||'').toUpperCase();if(S.forest&&(lc(d)===lc(S.forest)||d===nb()))d=nb();return{d,u}}
const vfs=n=>{S.vfs=S.vfs||{};return S.vfs[n]=S.vfs[n]||[]};const dirsOf=n=>[...S.fs,...vfs(n)];
const DEFPW='Abc123.';const lpw=(n,u)=>(S.lpw&&S.lpw[n+':'+lc(u)])||DEFPW;
function auth(n,uStr,pass,def){const{d,u}=parseU(uStr,n,def);if(!u)return{err:'bad'};
  if(S.forest&&d===nb()){if(!S.m.SRV1.dc||!up('SRV1'))return{err:'nodc'};const o=findUser(u);if(!o||o.pass==='#'||!(o.pass==='*'?pass===DEFPW:o.pass===pass))return{err:'bad'};if(!o.enabled)return{err:'dis'};return{ok:1,dom:true,u:o.sam,d,o}}
  if(d===n&&typeof LU!=='undefined')return LU.auth(n,u,pass);if(d===n){const loc=n==='CLIENTE'?['usuario']:['administrador'];if(!loc.includes(lc(u))||pass!==lpw(n,u))return{err:'bad'};return{ok:1,dom:false,u:cap(lc(u)),d:n}}
  if(S.forest===null&&(d===nb()||d!==n))return{err:'nodc'};
  return{err:'bad'}}

/* ---------- icons ---------- */
const ICO={
 folder:'<svg viewBox="0 0 16 16"><path d="M1 3h5l1.5 1.5H15V13H1z" fill="#dcb440"/><path d="M1 5.5h14V13H1z" fill="#f4d36a"/></svg>',
 ou:'<svg viewBox="0 0 16 16"><path d="M1 3h5l1.5 1.5H15V13H1z" fill="#dcb440"/><path d="M1 5.5h14V13H1z" fill="#f4d36a"/><rect x="8" y="8" width="6" height="5" fill="#fff" stroke="#3e6fb6"/><path d="M9.2 9.8h3.6M9.2 11.4h3.6" stroke="#3e6fb6"/></svg>',
 user:'<svg viewBox="0 0 16 16"><circle cx="8" cy="4.6" r="3" fill="#e9a87c"/><path d="M2 15.5c0-4 2.7-6.2 6-6.2s6 2.2 6 6.2z" fill="#3b7bd1"/></svg>',
 userx:'<svg viewBox="0 0 16 16"><circle cx="8" cy="4.6" r="3" fill="#e9a87c"/><path d="M2 15.5c0-4 2.7-6.2 6-6.2s6 2.2 6 6.2z" fill="#3b7bd1"/><circle cx="12" cy="12" r="3.4" fill="#fff"/><path d="M10.5 12.8l2.6-2.6" stroke="#222" stroke-width="1.4"/><circle cx="12" cy="12" r="2.6" fill="none" stroke="#222" stroke-width="1"/></svg>',
 group:'<svg viewBox="0 0 16 16"><circle cx="5.2" cy="5" r="2.4" fill="#e9a87c"/><path d="M.6 14c0-3.4 2-5.2 4.6-5.2s4.6 1.8 4.6 5.2z" fill="#3b7bd1"/><circle cx="11" cy="5.8" r="2.3" fill="#f0bb92"/><path d="M6.5 15c0-3.2 2-4.9 4.5-4.9s4.4 1.7 4.4 4.9z" fill="#5fa04e"/></svg>',
 comp:'<svg viewBox="0 0 16 16"><rect x="1" y="2" width="14" height="9.5" rx="1" fill="#3d4a5a"/><rect x="2.2" y="3.2" width="11.6" height="7" fill="#58a8ec"/><path d="M5 14.5h6M8 11.5v3" stroke="#3d4a5a" stroke-width="1.6"/></svg>',
 srv:'<svg viewBox="0 0 16 16"><rect x="3.5" y="1" width="9" height="14" rx="1" fill="#55606d"/><rect x="5" y="3" width="6" height="1.5" fill="#bfc7d0"/><rect x="5" y="6" width="6" height="1.5" fill="#bfc7d0"/><circle cx="10" cy="12.3" r="1" fill="#6fdc6f"/></svg>',
 dom:'<svg viewBox="0 0 16 16"><path d="M8 1L2 4.5v7L8 15l6-3.5v-7z" fill="#3b7bd1"/><path d="M8 1v14M2 4.5l12 7M14 4.5l-12 7" stroke="#cfe3ff" stroke-width=".9"/></svg>',
 adroot:'<svg viewBox="0 0 16 16"><path d="M8 1L2 4.5v7L8 15l6-3.5v-7z" fill="#3b7bd1"/><circle cx="8" cy="8" r="3" fill="#ffd25e"/></svg>',
 query:'<svg viewBox="0 0 16 16"><path d="M1 3h5l1.5 1.5H15V13H1z" fill="#dcb440"/><path d="M1 5.5h14V13H1z" fill="#f4d36a"/><circle cx="10.5" cy="9.5" r="2.2" fill="none" stroke="#333"/><path d="M12 11l2 2" stroke="#333" stroke-width="1.4"/></svg>',
 dhcp:'<svg viewBox="0 0 16 16"><rect x="3.5" y="1" width="9" height="14" rx="1" fill="#55606d"/><rect x="5" y="3" width="6" height="1.5" fill="#bfc7d0"/><path d="M5 9h6M9 7l2 2-2 2" stroke="#7fd0ff" stroke-width="1.3" fill="none"/></svg>',
 ok:'<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="7" fill="#2e9d3e"/><path d="M4.5 8.3l2.3 2.3 4.7-5" stroke="#fff" stroke-width="1.8" fill="none"/></svg>',
 down:'<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="7" fill="#d13438"/><path d="M8 4v6M5 7.5l3 3 3-3" stroke="#fff" stroke-width="1.8" fill="none"/></svg>',
 ipv4:'<svg viewBox="0 0 16 16"><rect x="1" y="2" width="14" height="12" rx="1" fill="#2b77c9"/><text x="8" y="11.3" font-size="8" font-family="Segoe UI,Arial" font-weight="700" fill="#fff" text-anchor="middle">v4</text></svg>',
 ipv6:'<svg viewBox="0 0 16 16"><rect x="1" y="2" width="14" height="12" rx="1" fill="#7a7f87"/><text x="8" y="11.3" font-size="8" font-family="Segoe UI,Arial" font-weight="700" fill="#fff" text-anchor="middle">v6</text></svg>',
 scope:'<svg viewBox="0 0 16 16"><path d="M1 3h5l1.5 1.5H15V13H1z" fill="#dcb440"/><path d="M1 5.5h14V13H1z" fill="#f4d36a"/><circle cx="11" cy="10" r="2.6" fill="#2b77c9"/></svg>',
 scopeoff:'<svg viewBox="0 0 16 16"><path d="M1 3h5l1.5 1.5H15V13H1z" fill="#dcb440"/><path d="M1 5.5h14V13H1z" fill="#f4d36a"/><circle cx="11" cy="10" r="3" fill="#d13438"/><path d="M11 8.2v2.8M9.6 9.8l1.4 1.4 1.4-1.4" stroke="#fff" stroke-width="1.1" fill="none"/></svg>',
 pool:'<svg viewBox="0 0 16 16"><rect x="2" y="2" width="12" height="12" fill="#fff" stroke="#6a7f99"/><path d="M4 5h8M4 8h8M4 11h8" stroke="#2b77c9" stroke-width="1.3"/></svg>',
 lease:'<svg viewBox="0 0 16 16"><rect x="2" y="1.5" width="10" height="13" fill="#fff" stroke="#6a7f99"/><path d="M4 4.5h6M4 7h6M4 9.5h4" stroke="#999"/><circle cx="12" cy="12" r="3" fill="#2e9d3e"/></svg>',
 resv:'<svg viewBox="0 0 16 16"><rect x="1.5" y="3" width="13" height="10" rx="1" fill="#fff" stroke="#6a7f99"/><rect x="3" y="5" width="4" height="4" fill="#58a8ec"/><path d="M8.5 6h4.5M8.5 8.5h4.5M3 11h10" stroke="#999"/></svg>',
 opts:'<svg viewBox="0 0 16 16"><rect x="2" y="2" width="12" height="12" fill="#fff" stroke="#6a7f99"/><circle cx="5" cy="5" r="1.2" fill="#2b77c9"/><circle cx="5" cy="8" r="1.2" fill="#2b77c9"/><circle cx="5" cy="11" r="1.2" fill="#2b77c9"/><path d="M7.5 5h5M7.5 8h5M7.5 11h5" stroke="#999"/></svg>',
 filter:'<svg viewBox="0 0 16 16"><path d="M1.5 2h13L9.5 8v5.5l-3 1.5V8z" fill="#6a7f99"/></svg>',
 allow:'<svg viewBox="0 0 16 16"><path d="M1.5 2h13L9.5 8v5.5l-3 1.5V8z" fill="#6a7f99"/><circle cx="12" cy="12" r="3.3" fill="#2e9d3e"/><path d="M10.4 12.1l1.1 1.1 2-2.2" stroke="#fff" stroke-width="1.2" fill="none"/></svg>',
 deny:'<svg viewBox="0 0 16 16"><path d="M1.5 2h13L9.5 8v5.5l-3 1.5V8z" fill="#6a7f99"/><circle cx="12" cy="12" r="3.3" fill="#d13438"/><path d="M10.5 12h3" stroke="#fff" stroke-width="1.4"/></svg>',
 pol:'<svg viewBox="0 0 16 16"><rect x="3" y="1.5" width="10" height="13" fill="#fff" stroke="#6a7f99"/><path d="M5 5h6M5 7.5h6M5 10h4" stroke="#2b77c9"/></svg>',
 dns:'<svg viewBox="0 0 16 16"><rect x="3.5" y="1" width="9" height="14" rx="1" fill="#55606d"/><circle cx="8" cy="8.5" r="3.4" fill="#58a8ec"/><path d="M4.6 8.5h6.8M8 5.1c-1.6 2-1.6 4.8 0 6.8M8 5.1c1.6 2 1.6 4.8 0 6.8" stroke="#fff" stroke-width=".7" fill="none"/></svg>',
 zone:'<svg viewBox="0 0 16 16"><path d="M1 3h5l1.5 1.5H15V13H1z" fill="#dcb440"/><path d="M1 5.5h14V13H1z" fill="#f4d36a"/><circle cx="10.5" cy="9.5" r="2.6" fill="#58a8ec"/></svg>',
 rec:'<svg viewBox="0 0 16 16"><rect x="2.5" y="2" width="11" height="12" fill="#fff" stroke="#6a7f99"/><path d="M4.5 5h7M4.5 7.5h7M4.5 10h5" stroke="#999"/></svg>',
 bin:'<svg viewBox="0 0 40 40"><path d="M9 11h22l-2 25H11z" fill="#dfe9f5" stroke="#9fb6cf"/><path d="M7 8h26v3H7z" fill="#bcd0e6"/><path d="M15 15l1 17M20 15v17M25 15l-1 17" stroke="#9fb6cf"/></svg>',
 sm:'<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2" fill="#2a6ab4"/><rect x="6" y="6" width="5" height="12" fill="#fff"/><rect x="13" y="6" width="5" height="5" fill="#9fd0ff"/><rect x="13" y="13" width="5" height="5" fill="#9fd0ff"/></svg>',
 ps:'<svg viewBox="0 0 24 24"><path d="M4 4h17l-3 16H1z" fill="#2671be"/><path d="M6 8l5 4-6 4M11 16h5" stroke="#fff" stroke-width="2" fill="none"/></svg>',
 cmd:'<svg viewBox="0 0 24 24"><rect x="2" y="3" width="20" height="18" fill="#111" stroke="#888"/><path d="M5 8l4 3.5L5 15M10 16h6" stroke="#ddd" stroke-width="1.8" fill="none"/></svg>',
 netw:'<svg viewBox="0 0 24 24"><rect x="2" y="3" width="13" height="10" rx="1" fill="#3d4a5a"/><rect x="3.2" y="4.2" width="10.6" height="7.6" fill="#58a8ec"/><rect x="9" y="10" width="13" height="10" rx="1" fill="#3d4a5a"/><rect x="10.2" y="11.2" width="10.6" height="7.6" fill="#7fc3ff"/></svg>',
 adapter:'<svg viewBox="0 0 40 40"><rect x="4" y="8" width="26" height="18" rx="2" fill="#3d4a5a"/><rect x="6" y="10" width="22" height="14" fill="#58a8ec"/><path d="M14 30h6M17 26v4" stroke="#3d4a5a" stroke-width="2.4"/><path d="M28 24h8v8h-8z" fill="#7a7f87"/><path d="M30 32v4M34 32v4" stroke="#7a7f87" stroke-width="1.6"/></svg>',
 gear:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="7" fill="none" stroke="currentColor" stroke-width="3" stroke-dasharray="3.2 2.3"/><circle cx="12" cy="12" r="3.2" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>',
 win:'<svg viewBox="0 0 24 24"><path d="M2 4.6l8-1.1v7.8H2zM11 3.3l11-1.6v9.6H11zM2 12.6h8v7.9l-8-1.1zM11 12.6h11v9.7l-11-1.6z" fill="#fff"/></svg>',
 power:'<svg viewBox="0 0 24 24"><path d="M12 3v9" stroke="currentColor" stroke-width="2"/><path d="M7 6.5a7 7 0 1 0 10 0" stroke="currentColor" stroke-width="2" fill="none"/></svg>',
 flag:'<svg viewBox="0 0 24 24"><path d="M5 3v18" stroke="#333" stroke-width="1.6"/><path d="M5 4h13l-3 4 3 4H5z" fill="#f0f0f0" stroke="#333"/></svg>',
 refresh:'<svg viewBox="0 0 24 24"><path d="M19 8a8 8 0 1 0 1 6" stroke="#444" stroke-width="1.8" fill="none"/><path d="M20 3v6h-6" stroke="#444" stroke-width="1.8" fill="none"/></svg>',
 tools:'<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="15" fill="#f4d36a" stroke="#b8932a"/><path d="M7 12l3 3 6-7" stroke="#2a6ab4" stroke-width="2" fill="none"/></svg>',
 panel:'<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" fill="#fff" stroke="#3b7bd1"/><rect x="5" y="7" width="6" height="5" fill="#3b7bd1"/><rect x="13" y="7" width="6" height="5" fill="#5fa04e"/><rect x="5" y="14" width="6" height="4" fill="#e9a33a"/><rect x="13" y="14" width="6" height="4" fill="#c0504d"/></svg>',
 run:'<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" fill="#fff" stroke="#555"/><rect x="3" y="5" width="18" height="3" fill="#2a6ab4"/><path d="M7 13h10" stroke="#555" stroke-width="1.5"/></svg>',
 desk:'<svg viewBox="0 0 24 24"><rect x="2" y="4" width="20" height="13" fill="#58a8ec" stroke="#fff"/><path d="M8 21h8M12 17v4" stroke="#fff" stroke-width="2"/></svg>',
 search:'<svg viewBox="0 0 24 24"><circle cx="10" cy="10" r="6" stroke="currentColor" stroke-width="2" fill="none"/><path d="M15 15l6 6" stroke="currentColor" stroke-width="2"/></svg>',
 netok:'<svg viewBox="0 0 16 16"><rect x="1" y="3" width="9" height="7" fill="#fff"/><path d="M4 13h3M5.5 10v3" stroke="#fff" stroke-width="1.4"/><rect x="7" y="6" width="8" height="6" fill="#fff" opacity=".8"/></svg>',
 netbad:'<svg viewBox="0 0 16 16"><rect x="1" y="3" width="9" height="7" fill="#fff"/><path d="M4 13h3M5.5 10v3" stroke="#fff" stroke-width="1.4"/><path d="M11 9l4 6h-8z" fill="#f1c40f"/><path d="M11 11v2" stroke="#000"/></svg>',
 shield:'<svg viewBox="0 0 32 32"><path d="M16 2l12 4v9c0 8-5.5 13-12 15C9.5 28 4 23 4 15V6z" fill="#2a6ab4"/><path d="M16 2v28C9.5 28 4 23 4 15V6z" fill="#f0c43c"/></svg>',
 i_info:'<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="14" fill="#2a6ab4"/><rect x="14.4" y="13" width="3.2" height="10" fill="#fff"/><circle cx="16" cy="9" r="2" fill="#fff"/></svg>',
 i_warn:'<svg viewBox="0 0 32 32"><path d="M16 3l14 25H2z" fill="#f2c01e"/><rect x="14.5" y="11" width="3" height="9" fill="#000"/><circle cx="16" cy="23.5" r="1.8" fill="#000"/></svg>',
 i_err:'<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="14" fill="#d13438"/><path d="M10.5 10.5l11 11M21.5 10.5l-11 11" stroke="#fff" stroke-width="3"/></svg>',
 i_q:'<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="14" fill="#2a6ab4"/><path d="M12 12.5a4 4 0 1 1 5.6 3.6c-1.2.6-1.6 1.3-1.6 2.7v1" stroke="#fff" stroke-width="2.8" fill="none"/><circle cx="16" cy="24" r="1.8" fill="#fff"/></svg>',
 s_ok:'<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="7" fill="#2e9d3e"/><path d="M4.5 8.3l2.3 2.3 4.7-5" stroke="#fff" stroke-width="1.8" fill="none"/></svg>',
 s_warn:'<svg viewBox="0 0 16 16"><path d="M8 1l7 13H1z" fill="#f2c01e"/><path d="M8 5.5v4.5" stroke="#000" stroke-width="1.6"/><circle cx="8" cy="12" r="1" fill="#000"/></svg>',
 s_err:'<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="7" fill="#d13438"/><path d="M5 5l6 6M11 5l-6 6" stroke="#fff" stroke-width="1.8"/></svg>',
 s_info:'<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="7" fill="#2a6ab4"/><rect x="7.2" y="6.6" width="1.6" height="5" fill="#fff"/><circle cx="8" cy="4.6" r="1" fill="#fff"/></svg>',
 new_user:'<svg viewBox="0 0 16 16"><circle cx="7" cy="4.6" r="3" fill="#e9a87c"/><path d="M1 15.5c0-4 2.7-6.2 6-6.2s6 2.2 6 6.2z" fill="#3b7bd1"/><path d="M13 1v5M10.5 3.5h5" stroke="#f0a400" stroke-width="1.6"/></svg>',
 new_group:'<svg viewBox="0 0 16 16"><circle cx="5.2" cy="5" r="2.4" fill="#e9a87c"/><path d="M.6 14c0-3.4 2-5.2 4.6-5.2s4.6 1.8 4.6 5.2z" fill="#3b7bd1"/><path d="M12.5 1v5M10 3.5h5" stroke="#f0a400" stroke-width="1.6"/></svg>',
 new_ou:'<svg viewBox="0 0 16 16"><path d="M1 3h5l1.5 1.5H15V13H1z" fill="#dcb440"/><path d="M1 5.5h14V13H1z" fill="#f4d36a"/><path d="M12 6.5v5M9.5 9h5" stroke="#c25a00" stroke-width="1.6"/></svg>',
 find:'<svg viewBox="0 0 16 16"><circle cx="6.5" cy="6.5" r="4.3" fill="#e5f3ff" stroke="#2b77c9" stroke-width="1.4"/><path d="M9.6 9.6l4.6 4.6" stroke="#555" stroke-width="2"/></svg>',
 addgrp:'<svg viewBox="0 0 16 16"><circle cx="5.2" cy="5" r="2.4" fill="#e9a87c"/><path d="M.6 14c0-3.4 2-5.2 4.6-5.2s4.6 1.8 4.6 5.2z" fill="#3b7bd1"/><path d="M10 8h5M12.5 5.5L15 8l-2.5 2.5" stroke="#2e9d3e" stroke-width="1.5" fill="none"/></svg>',
 back:'<svg viewBox="0 0 16 16"><path d="M10 3L5 8l5 5" stroke="#2b77c9" stroke-width="2" fill="none"/></svg>',
 fwd:'<svg viewBox="0 0 16 16"><path d="M6 3l5 5-5 5" stroke="#2b77c9" stroke-width="2" fill="none"/></svg>',
 upl:'<svg viewBox="0 0 16 16"><path d="M1 3h5l1.5 1.5H15V13H1z" fill="#dcb440"/><path d="M8 12V7M5.5 9.5L8 7l2.5 2.5" stroke="#2b77c9" stroke-width="1.6" fill="none"/></svg>',
 tree:'<svg viewBox="0 0 16 16"><rect x="1.5" y="2.5" width="13" height="11" fill="#fff" stroke="#6a7f99"/><path d="M5.5 2.5v11" stroke="#6a7f99"/></svg>',
 props:'<svg viewBox="0 0 16 16"><rect x="2" y="1.5" width="12" height="13" fill="#fff" stroke="#6a7f99"/><path d="M4 5h8M4 8h8M4 11h5" stroke="#2b77c9"/></svg>',
 del:'<svg viewBox="0 0 16 16"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9" stroke="#d13438" stroke-width="2.2"/></svg>',
 help:'<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="6.5" fill="#2b77c9"/><path d="M6 6.3a2 2 0 1 1 2.7 1.9c-.6.3-.7.6-.7 1.3" stroke="#fff" stroke-width="1.5" fill="none"/><circle cx="8" cy="11.6" r=".9" fill="#fff"/></svg>',
 recyc:'<svg viewBox="0 0 16 16"><path d="M3 4h10l-1 10H4z" fill="#dfe9f5" stroke="#6a7f99"/><path d="M2 4h12" stroke="#6a7f99" stroke-width="1.4"/></svg>',
 key:'<svg viewBox="0 0 16 16"><circle cx="5" cy="8" r="3.2" fill="none" stroke="#c99a00" stroke-width="2"/><path d="M8 8h7M12.5 8v3M14.5 8v2" stroke="#c99a00" stroke-width="2"/></svg>'};
const ico=(k,cls='ico')=>`<span class="${cls}">${ICO[k]||''}</span>`;
ICO.computer=ICO.comp;

const markVer=k=>{S.ver=S.ver||{};S.ver[k]=1};
