'use strict';
/* ================= ctl: visor de eventos (invitado) y centro de control del hipervisor (anfitrión) ================= */

/* ---------- Visor de eventos dentro de cada VM ---------- */
const EVLOGS=['Aplicación','Seguridad','Sistema','Windows PowerShell'];
const EVI={Error:'s_err','Advertencia':'s_warn','Información':'s_info'};
KINDS.eventvwr={title:'Visor de eventos',icon:'tools',single:1,size:[820,470],init:(n,w)=>{w.f.log=w.f.log||'Sistema';w.f.lvl=w.f.lvl||'';w.f.sel=0},
  render:(n,w)=>{const L=S.hv[n].ev.filter(v=>v.log===w.f.log&&(!w.f.lvl||v.lvl===w.f.lvl));const sel=L[w.f.sel]||L[0];const cnt=k=>S.hv[n].ev.filter(v=>v.log===k).length;
    return`<div class="evw"><div class="evtree" role="tree"><div class="evh">${ico('tools')}Visor de eventos (local)</div><div class="evh2">Registros de Windows</div>${EVLOGS.map(k=>`<div class="evn ${k===w.f.log?'on':''}" role="treeitem" data-a="evlog" data-v="${esc(k)}">${ico('rec')}${esc(k)} <small>(${cnt(k)})</small></div>`).join('')}</div>
    <div class="evmain"><div class="evbar"><b>${esc(w.f.log)}</b> · Número de eventos: ${L.length}<span style="flex:1"></span><label>Filtrar nivel: <select data-f="lvl" data-rr="1"><option value="">Todos</option>${['Error','Advertencia','Información'].map(k=>`<option ${w.f.lvl===k?'selected':''}>${k}</option>`).join('')}</select></label></div>
    <div class="box evlist" data-keep="evl"><table class="lv"><thead><tr><th>Nivel</th><th>Fecha y hora</th><th>Origen</th><th>Id. del evento</th></tr></thead><tbody>${L.slice(0,250).map((v,i)=>`<tr class="${v===sel?'sel':''}" data-a="evsel" data-i="${i}"><td>${ico(EVI[v.lvl]||'s_info')}${esc(v.lvl)}</td><td>${esc(fdate(v.t))}</td><td>${esc(v.src)}</td><td>${v.id}</td></tr>`).join('')||'<tr><td colspan="4" style="color:#666;padding:8px">No hay eventos en este registro.</td></tr>'}</tbody></table></div>
    <div class="evdet">${sel?`<div class="evdt"><b>Evento ${sel.id}, ${esc(sel.src)}</b></div><div class="evmsg">${esc(sel.msg)}</div><div class="evgrid"><span>Nombre de registro:</span><span>${esc(sel.log)}</span><span>Origen:</span><span>${esc(sel.src)}</span><span>Registrado:</span><span>${esc(fdate(sel.t))}</span><span>Nivel:</span><span>${esc(sel.lvl)}</span><span>Equipo:</span><span>${esc(n+(S.m[n].domain&&!S.m[n].pend?'.'+S.m[n].domain:''))}</span></div>`:''}</div></div></div>`}};
ACT.evlog=c=>{c.w.f.log=c.d.v;c.w.f.sel=0;render()};ACT.evsel=c=>{c.w.f.sel=+c.d.i;render()};

/* ---------- Centro de control ---------- */
const CTL={open:false,tab:'hv',f:{vm:'',res:'',src:'',q:''},raf:0,arm:{}};
const RES={OK:'ok',WARN:'warn',ERROR:'err',INFO:'info'};
const PCOL={ICMP:'#2e9d3e',DNS:'#7b4fd1',DHCP:'#e08a00',LDAP:'#0078d4',Kerberos:'#c42b1c',WinRM:'#00838f',SMB:'#6b7785',TCP:'#6b7785',GC:'#0078d4',ADWS:'#0078d4'};
CTL.show=tab=>{CTL.open=true;if(tab)CTL.tab=tab;document.getElementById('ctl').hidden=false;document.body.classList.add('ctlopen');CTL.render(true);const t=document.querySelector('#ctl [aria-selected=true]');t&&t.focus()};
CTL.hide=()=>{CTL.open=false;document.getElementById('ctl').hidden=true;document.body.classList.remove('ctlopen');cancelAnimationFrame(CTL.raf);CTL.raf=0;const b=document.querySelector('[data-ctl="'+CTL.tab+'"]');b&&b.focus()};
CTL.kick=()=>{if(CTL.open&&CTL.tab==='topo'&&!CTL.raf)CTL.loop()};
const TABS=[['hv','Hipervisor'],['topo','Topología y tráfico'],['aud','Auditoría'],['mode','Modo y evaluación'],['rep','Informe']];
CTL.render=(force)=>{if(!CTL.open)return;const el=document.getElementById('ctl');const ae=document.activeElement;const fid=ae&&el.contains(ae)?ae.id:null;let selS=null;try{selS=ae.selectionStart}catch(e){}
  const body={hv:CTL.hvHTML,topo:CTL.topoHTML,aud:CTL.audHTML,mode:()=>EVAL.modeHTML(),rep:()=>EVAL.repHTML()}[CTL.tab]();
  const html=`<div class="ctlbox"><div class="ctlhead"><h2 id="ctlTitle">Centro de control del laboratorio</h2><div class="ctltabs" role="tablist">${TABS.map(([k,t])=>`<button role="tab" aria-selected="${k===CTL.tab}" data-ct="${k}">${t}</button>`).join('')}</div><button class="ctlx" data-cx="1" aria-label="Cerrar (Esc)" title="Cerrar (Esc)">✕</button></div><div class="ctlbody" id="ctlBody">${body}</div></div>`;
  if(html===CTL.sig&&!force)return;const sc=document.getElementById('ctlBody');const top=sc?sc.scrollTop:0;el.innerHTML=html;CTL.sig=html;const nb_=document.getElementById('ctlBody');if(nb_&&!force)nb_.scrollTop=top;
  if(fid){const t=document.getElementById(fid);if(t){t.focus();try{if(selS!=null)t.setSelectionRange(selS,selS)}catch(e){}}}
  if(CTL.tab==='topo')CTL.loop()};

/* --- pestaña hipervisor --- */
const stBadge=s=>`<span class="pw ${{Encendida:'on',Apagada:'off',Suspendida:'sav'}[s]||'tr'}">${s}</span>`;
CTL.hvHTML=()=>{const snaps=HV.snaps();
  const rows=VMS.map(n=>{const h=S.hv[n],v=HV.vnic(n),st=HV.state(n),cpu=HV.cpu(n),mem=HV.mem(n);const on=h.power==='on',off=h.power==='off',sav=h.power==='saved',busy=S.screen[n]==='boot';
    return`<tr><th scope="row"><button class="lnk" data-hvgo="${n}" title="Conectar a la consola de ${n}">${n}</button><small>${isSrv(n)?'Windows Server 2012 R2':'Windows 10 Pro'}</small></th><td>${stBadge(st)}</td>
    <td><div class="meter" role="meter" aria-valuenow="${cpu}" aria-valuemin="0" aria-valuemax="100" aria-label="CPU ${n}"><i style="width:${cpu}%"></i></div>${cpu} % · ${off?`<select id="cpu${n}" data-hw="cpu" data-vm="${n}" aria-label="vCPU de ${n}">${[1,2,4].map(x=>`<option ${x===h.cpu?'selected':''}>${x}</option>`).join('')}</select>`:h.cpu} vCPU</td>
    <td><div class="meter" role="meter" aria-valuenow="${mem}" aria-valuemin="0" aria-valuemax="${h.ram}" aria-label="RAM ${n}"><i style="width:${Math.round(mem/h.ram*100)}%"></i></div>${mem.toLocaleString('es-ES')} / ${off?`<select id="ram${n}" data-hw="ram" data-vm="${n}" aria-label="RAM de ${n}">${[1024,2048,4096,8192].map(x=>`<option value="${x}" ${x===h.ram?'selected':''}>${x}</option>`).join('')}</select>`:h.ram.toLocaleString('es-ES')} MB</td>
    <td>${HV.uptime(n)}</td><td class="mono">${v.mac}<br><span class="${v.apipa?'apipa':''}">${esc(v.ip||'sin IP')}${v.ip?'/'+(MASKS.includes(v.mask)?maskLen(v.mask):16):''}</span>${v.apipa?' <b class="apipa">APIPA</b>':''}<br><small>${v.link?'Conectado':'Sin enlace'} · ${esc(VSWITCH)}</small></td>
    <td class="acts">${off||sav?`<button class="b ok" data-hv="start" data-vm="${n}">▶ ${sav?'Reanudar':'Iniciar'}</button>`:''}${on&&!busy?`<button class="b" data-hv="shutdown" data-vm="${n}">Apagar</button><button class="b" data-hv="reset" data-vm="${n}">Reiniciar</button><button class="b" data-hv="suspend" data-vm="${n}">Suspender</button>`:''}${!off?`<button class="b bad" data-hv="turnoff" data-vm="${n}" title="Corta la energía sin apagar el sistema (como desenchufar)">${CTL.arm['off'+n]?'¿Seguro?':'Desconectar'}</button>`:''}</td></tr>`}).join('');
  return`<p class="lead">Las tres máquinas se ejecutan en un hipervisor simulado conectadas a la <b>${esc(VSWITCH)}</b> (adaptador 1 · Intel PRO/1000 MT Desktop · ${typeof C!=='undefined'?C.net+'/24':''}), sin salida a Internet. La CPU y la RAM solo se pueden cambiar con la máquina apagada, como en VirtualBox.</p>
  <div class="tblw"><table class="ct"><thead><tr><th>Máquina</th><th>Estado</th><th>CPU</th><th>Memoria</th><th>Actividad</th><th>Adaptador virtual (vNIC)</th><th>Acciones</th></tr></thead><tbody>${rows}</tbody></table></div>
  <div class="cgrid"><section class="cc"><h3>Instantáneas (puntos de control)</h3><p class="mut">Guardan el estado completo de las 3 máquinas: red, dominio, AD, DHCP, sesiones y registros. Restaurar no borra la auditoría.</p>
   <form class="row" data-snapform="1"><input id="snapName" maxlength="60" placeholder="Nombre, p. ej. «Antes de promover SRV1»" aria-label="Nombre de la instantánea"><button class="b pri" type="submit">Crear instantánea</button></form>
   <ul class="snaps">${snaps.map(s=>`<li><div><b>${esc(s.name)}</b><small>${esc(fdate(s.ts))} · ${esc(s.sum||'')}</small></div><span><button class="b" data-snap="restore" data-id="${s.id}">${CTL.arm['r'+s.id]?'¿Restaurar? Pulsa otra vez':'Restaurar'}</button><button class="b bad" data-snap="del" data-id="${s.id}">${CTL.arm['d'+s.id]?'¿Eliminar?':'Eliminar'}</button></span></li>`).join('')||'<li class="mut">Aún no hay instantáneas.</li>'}</ul></section>
  <section class="cc"><h3>Exportar / importar el laboratorio</h3><p class="mut">Lleva tu laboratorio a otro equipo o entrégaselo a tu profesor. El JSON incluye el estado de las 3 VM, la auditoría, el modo y (opcionalmente) las instantáneas.</p>
   <div class="row"><button class="b pri" data-io="exp">Exportar JSON</button><button class="b" data-io="exp0">Exportar sin instantáneas</button><label class="b filel">Importar JSON…<input type="file" accept="application/json,.json" data-io="imp" hidden></label></div>
   <h3 style="margin-top:14px">Reiniciar todo</h3><p class="mut">Vuelve a las 3 máquinas recién instaladas (sin IP fija, sin dominio). Crea antes una instantánea si quieres conservar lo hecho.</p><button class="b bad" data-io="reset">${CTL.arm.reset?'¿Borrar todo? Pulsa otra vez':'Reiniciar laboratorio'}</button></section></div>`};

/* --- pestaña topología --- */
const NODEP={SRV1:[110,70],SRV2:[330,70],CLIENTE:[550,70]};const SWP=[330,250];
CTL.health=n=>{const h=S.hv[n];if(h.power!=='on')return['off',h.power==='saved'?'Suspendida':'Apagada'];if(S.screen[n]==='boot')return['warn','Arrancando'];const e=net(n);
  if(!e.ip)return['bad','Sin dirección IP'];if(e.apipa)return['bad','APIPA: el DHCP no responde'];if(!sameNet(e.ip,'192.168.10.0','255.255.255.0'))return['bad','Fuera de la red 192.168.10.0/24'];
  const ds=dnsList(n);if(S.m.SRV1.dc&&!ds.some(d=>dnsOk(d,n)))return['warn','El DNS no apunta al controlador de dominio'];if(S.m[n].pend)return['warn','Reinicio pendiente'];return['ok','Correcto']};
CTL.topoSVG=()=>{const node=n=>{const[x,y]=NODEP[n];const e=net(n),m=S.m[n],[hk,ht]=CTL.health(n);const roles=[m.dc?'DC · DNS · GC':'',S.dhcp.on===n?'DHCP'+(S.dhcp.auth?'':' (sin autorizar)'):'',!isSrv(n)?'Win 10 Pro':''].filter(Boolean).join(' · ')||(isSrv(n)?'Servidor':'');
    return`<g class="nd ${hk}" transform="translate(${x-95},${y-48})" data-hvgo="${n}" role="button" tabindex="0" aria-label="${n}: ${esc(ht)}"><rect width="190" height="112" rx="10"/><circle class="hd" cx="172" cy="16" r="7"/><text x="12" y="22" class="t1">${n}</text><text x="12" y="40" class="t2">${esc(roles)}</text><text x="12" y="58" class="t3 ${e.apipa?'apipa':''}">${esc(e.ip||'sin IP')}${e.ip?' /'+(MASKS.includes(e.mask)?maskLen(e.mask):16):''}${S.m[n].mode==='dhcp'?' (DHCP)':''}</text><text x="12" y="74" class="t2">DNS: ${esc(dnsList(n).join(', ')||'ninguno')}</text><text x="12" y="90" class="t2">${esc(m.domain&&!m.pend?m.domain:m.pend?'reinicio pendiente':'WORKGROUP')}</text><text x="12" y="104" class="t2 hl">${esc(ht.length>34?ht.slice(0,33)+'…':ht)}</text></g>`};
  const link=n=>{const[x,y]=NODEP[n];const v=HV.vnic(n);const e=net(n);const good=v.link&&e.ip&&!e.apipa;return`<path class="lk ${good?'up':v.link?'deg':'down'}" d="M${x} ${y+64} L${SWP[0]} ${SWP[1]-18}"/>`};
  return`<svg viewBox="0 0 660 330" class="topo" role="img" aria-label="Topología de red en vivo"><defs><filter id="glow"><feGaussianBlur stdDeviation="2"/></filter></defs>${VMS.map(link).join('')}<g transform="translate(${SWP[0]-80},${SWP[1]-18})"><rect width="160" height="36" rx="6" class="sw"/><text x="80" y="16" class="swt">vSwitch LAN-Formacion</text><text x="80" y="29" class="swt2">192.168.10.0/24</text></g>${VMS.map(node).join('')}<g id="pk"></g><text x="330" y="318" class="leg" text-anchor="middle">Dominio ${esc(S.forest||'(sin crear)')} · Ámbito DHCP ${S.dhcp.scope?esc(S.dhcp.scope.start+' – '+S.dhcp.scope.end)+(S.dhcp.scope.active?'':' (inactivo)'):'(sin ámbito)'}</text></svg>`};
CTL.topoHTML=()=>`<div class="topow">${CTL.topoSVG()}<div class="legend">${Object.entries({ICMP:'ping',DNS:'resolución',DHCP:'concesiones',LDAP:'directorio',Kerberos:'autenticación',WinRM:'remoto'}).map(([k,v])=>`<span><i style="background:${PCOL[k]}"></i>${k} <small>${v}</small></span>`).join('')}<span><i class="lost"></i>sin respuesta</span></div></div>
  <p class="mut">Genera tráfico desde las consolas: <code>ping</code>, <code>nslookup</code>, <code>ipconfig /renew</code>, un inicio de sesión con FORMACION\\…, <code>Get-ADUser</code>… Pulsa un equipo para conectarte a él.</p>
  <h3>Captura de tráfico <small class="mut">(últimos ${Math.min(60,HV.traffic.length)} paquetes)</small><button class="b sm" data-io="clrpk" style="margin-left:8px">Vaciar</button></h3><div class="tblw cap"><table class="ct mono"><thead><tr><th>Hora</th><th>Origen</th><th>Destino</th><th>Protocolo</th><th>Información</th></tr></thead><tbody>${HV.traffic.slice(0,60).map(p=>`<tr class="${p.ok?'':'lost'}"><td>${new Date(p.t).toLocaleTimeString('es-ES')}</td><td>${esc(p.a==='*'?'0.0.0.0':p.a+' '+p.sip)}</td><td>${esc(p.b==='*'?'255.255.255.255 (difusión)':p.b?p.b+' '+p.dip:'— sin respuesta')}</td><td><b style="color:${PCOL[p.proto]||'#555'}">${p.proto}</b></td><td>${esc(p.info)}</td></tr>`).join('')||'<tr><td colspan="5" class="mut">Todavía no hay tráfico.</td></tr>'}</tbody></table></div>`;
CTL.loop=()=>{cancelAnimationFrame(CTL.raf);const step=()=>{const g=document.querySelector('#ctl #pk');if(!g||!CTL.open||CTL.tab!=='topo'){CTL.raf=0;return}const now=Date.now();const D=1300;const live=HV.traffic.filter(p=>now-p.t<D);
    const pos=(a,t)=>{const[x,y]=NODEP[a];const p1=[x,y+64],p2=[SWP[0],SWP[1]-18];return[p1[0]+(p2[0]-p1[0])*t,p1[1]+(p2[1]-p1[1])*t]};
    g.innerHTML=live.map(p=>{const k=(now-p.t)/D;const col=PCOL[p.proto]||'#555';const dots=[];
      if(k<.5){if(p.a!=='*'&&NODEP[p.a])dots.push(pos(p.a,k*2))}else{const t=1-(k-.5)*2;const dests=p.b==='*'?VMS.filter(z=>z!==p.a&&HV.vnic(z).link):p.b&&NODEP[p.b]&&p.ok?[p.b]:[];if(!dests.length&&!p.ok)dests.push(null);dests.forEach(d=>dots.push(d?pos(d,t):[SWP[0]+(Math.random()-.5)*6,SWP[1]-18]))}
      return dots.map(([x,y])=>`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="6" fill="${p.ok?col:'#999'}" stroke="#fff" stroke-width="1.5"${p.ok?'':' stroke-dasharray="2 2"'}><title>${esc(p.proto+': '+p.info)}</title></circle>`).join('')}).join('');
    CTL.raf=live.length?requestAnimationFrame(step):0};CTL.raf=requestAnimationFrame(step)};

/* --- pestaña auditoría --- */
CTL.audRows=()=>{const f=CTL.f;const q=lc(f.q);return S.audit.filter(a=>(!f.vm||a.vm===f.vm)&&(!f.res||a.res===f.res)&&(!f.src||a.src===f.src)&&(!q||lc(a.act+' '+a.user+' '+a.detail).includes(q)))};
CTL.audHTML=()=>{const R=CTL.audRows();const c=k=>S.audit.filter(a=>a.res===k).length;const f=CTL.f;
  return`<p class="lead">Cada acción queda registrada con hora, máquina, usuario, origen (interfaz gráfica, consola, hipervisor) y resultado. Dentro de cada máquina tienes además el <b>Visor de eventos</b> (Win+X › Visor de eventos o <code>eventvwr.msc</code>).</p>
  <div class="stats"><span class="st ok">OK ${c('OK')}</span><span class="st warn">Avisos ${c('WARN')}</span><span class="st err">Errores ${c('ERROR')}</span><span class="st info">Info ${c('INFO')}</span></div>
  <div class="row filt"><label>Máquina <select id="fvm" data-af="vm"><option value="">Todas</option>${[...VMS,'HOST'].map(v=>`<option ${f.vm===v?'selected':''} value="${v}">${v==='HOST'?'Hipervisor':v}</option>`).join('')}</select></label>
   <label>Severidad <select id="fres" data-af="res"><option value="">Todas</option>${['OK','WARN','ERROR','INFO'].map(v=>`<option ${f.res===v?'selected':''}>${v}</option>`).join('')}</select></label>
   <label>Origen <select id="fsrc" data-af="src"><option value="">Todos</option>${[['GUI','Interfaz gráfica'],['CLI','Consola CMD/PS'],['HV','Hipervisor'],['EVAL','Evaluador']].map(([v,t])=>`<option value="${v}" ${f.src===v?'selected':''}>${t}</option>`).join('')}</select></label>
   <label class="grow">Buscar <input id="fq" data-af="q" value="${esc(f.q)}" placeholder="texto, comando, usuario…" type="search"></label><button class="b" data-io="csv">Exportar CSV</button></div>
  <div class="tblw aud"><table class="ct"><thead><tr><th>Hora</th><th>Máquina</th><th>Usuario</th><th>Origen</th><th>Acción / comando</th><th>Resultado</th></tr></thead><tbody>${R.slice(0,400).map(a=>`<tr><td class="mono">${esc(fdate(a.ts))}</td><td>${esc(a.vm==='HOST'?'Hipervisor':a.vm)}</td><td>${esc(a.user)}</td><td>${{GUI:'GUI',CLI:'Consola',HV:'Hipervisor',EVAL:'Evaluador'}[a.src]||esc(a.src)}</td><td class="${a.src==='CLI'?'mono':''}">${esc(a.act)}${a.detail?`<div class="mut">${esc(a.detail)}</div>`:''}</td><td><span class="res ${RES[a.res]}">${a.res}</span></td></tr>`).join('')||'<tr><td colspan="6" class="mut">No hay entradas con estos filtros.</td></tr>'}</tbody></table></div>${R.length>400?`<p class="mut">Mostrando 400 de ${R.length}. Usa los filtros o exporta a CSV.</p>`:''}`};
CTL.csv=()=>{const q=v=>'"'+String(v??'').replace(/"/g,'""')+'"';download('auditoria-formacion-'+stamp()+'.csv','﻿'+['Fecha y hora;Máquina;Usuario;Origen;Acción;Resultado;Detalle',...CTL.audRows().map(a=>[fdate(a.ts),a.vm,a.user,a.src,a.act,a.res,a.detail].map(q).join(';'))].join('\r\n'),'text/csv')};

/* --- eventos del panel --- */
const armBtn=(k,go)=>{if(CTL.arm[k]){delete CTL.arm[k];go();return}CTL.arm={[k]:1};CTL.render(true);setTimeout(()=>{if(CTL.arm[k]){delete CTL.arm[k];CTL.render(true)}},3500)};
document.addEventListener('click',ev=>{const box=document.getElementById('ctl');const hb=ev.target.closest('[data-ctl]');if(hb){CTL.show(hb.dataset.ctl);return}if(!box||!box.contains(ev.target))return;
  if(ev.target===box||ev.target.closest('[data-cx]')){CTL.hide();return}
  const t=ev.target.closest('[data-ct],[data-hv],[data-hvgo],[data-snap],[data-io],[data-ev]');if(!t)return;
  if(t.dataset.ct){CTL.tab=t.dataset.ct;CTL.render(true);document.querySelector('#ctl [aria-selected=true]').focus();return}
  if(t.dataset.hvgo){S.cur=t.dataset.hvgo;CTL.hide();render();$('#screen').focus({preventScroll:true});return}
  if(t.dataset.hv){const n=t.dataset.vm,a=t.dataset.hv;if(a==='turnoff')return armBtn('off'+n,()=>{HV.turnoff(n);CTL.render(true)});HV[a](n);CTL.render(true);return}
  if(t.dataset.snap){const id=t.dataset.id;if(t.dataset.snap==='restore')armBtn('r'+id,()=>{HV.snapRestore(id);CTL.render(true)});else armBtn('d'+id,()=>{HV.snapDelete(id);CTL.render(true)});return}
  if(t.dataset.io){const a=t.dataset.io;if(a==='exp')HV.exportLab(true);if(a==='exp0')HV.exportLab(false);if(a==='csv')CTL.csv();if(a==='clrpk'){HV.traffic.length=0;CTL.render(true)}
    if(a==='reset')armBtn('reset',()=>{EVAL.resetLab();CTL.render(true)});return}
  if(t.dataset.ev&&EVAL.click)EVAL.click(t,ev)});
document.addEventListener('submit',ev=>{if(ev.target.closest('[data-snapform]')){ev.preventDefault();HV.snapCreate($('#snapName').value);CTL.render(true)}else if(ev.target.closest('#ctl')){ev.preventDefault();EVAL.submit&&EVAL.submit(ev.target)}});
document.addEventListener('change',ev=>{const t=ev.target;if(!t.closest||!t.closest('#ctl'))return;if(t.dataset.hw){if(HV.setHw(t.dataset.vm,t.dataset.hw,t.value))toast(t.dataset.vm+': hardware actualizado.','o');CTL.render(true)}
  if(t.dataset.io==='imp'&&t.files[0]){HV.importLab(t.files[0]);t.value='';CTL.render(true)}if(t.dataset.af&&t.tagName==='SELECT'){CTL.f[t.dataset.af]=t.value;CTL.render()}if(t.dataset.eo&&EVAL.opt)EVAL.opt(t)});
document.addEventListener('input',ev=>{const t=ev.target;if(t.closest&&t.closest('#ctl')&&t.dataset.af==='q'){CTL.f.q=t.value;CTL.render()}});
document.addEventListener('keydown',ev=>{const box=document.getElementById('ctl');
  if(CTL.open&&ev.key==='Escape'){ev.preventDefault();CTL.hide();return}
  if(CTL.open&&ev.key==='Tab'&&box){const fs=[...box.querySelectorAll('button,select,input,[tabindex="0"],label.filel')].filter(x=>!x.hidden&&x.offsetParent);if(!fs.length)return;const i=fs.indexOf(document.activeElement);if(ev.shiftKey&&i<=0){ev.preventDefault();fs[fs.length-1].focus()}else if(!ev.shiftKey&&i===fs.length-1){ev.preventDefault();fs[0].focus()}}
  if(CTL.open&&(ev.key==='Enter'||ev.key===' ')&&ev.target.dataset&&ev.target.dataset.hvgo&&ev.target.tagName==='g'){ev.preventDefault();ev.target.dispatchEvent(new MouseEvent('click',{bubbles:true}))}
  if(ev.altKey&&!ev.ctrlKey&&!ev.metaKey){const k=ev.key.toLowerCase();const map={};
    if(map[k]){ev.preventDefault();CTL.open&&CTL.tab===map[k]?CTL.hide():CTL.show(map[k]);return}
    if(['1','2','3'].includes(k)){ev.preventDefault();S.cur=VMS[+k-1];if(CTL.open)CTL.hide();render();$('#screen').focus({preventScroll:true});return}
  }},true);
setInterval(()=>{if(CTL.open)CTL.render()},1500);
