'use strict';
/* ================= ui: window manager, rendering, events, shared dialogs ================= */
const KINDS={},ACT={},CTXF={},WZ={};
const UI={vm:{},drag:null};
VMS.forEach(n=>UI.vm[n]={wins:[],z:10,ctx:null,start:false,pop:null,lf:{},boot:'',login:null});
const V=n=>UI.vm[n];
const winById=(n,id)=>V(n).wins.find(w=>w.id===id);
function scrSize(){const s=$('#screen');return{w:s?s.clientWidth:1000,h:s?s.clientHeight:640}}
function activeWin(n){const ws=V(n).wins.filter(w=>!w.min);return ws.sort((a,b)=>b.z-a.z)[0]||null}
function topChild(n,w){const ch=V(n).wins.filter(c=>c.parent===w.id);if(!ch.length)return w;return topChild(n,ch.sort((a,b)=>b.z-a.z)[0])}
function openWin(n,kind,o={}){const K=KINDS[kind];const vm=V(n);
  if(K.single){const ex=vm.wins.find(w=>w.kind===kind&&(!K.key||K.key(w.d)===K.key(o.d||{})));if(ex){ex.min=false;raise(n,ex);vm.start=false;vm.ctx=null;render();return ex}}
  const sc=scrSize();const sz=o.size||K.size||[600,420];
  const w={id:uid(),kind,title:o.title||K.title||'',f:o.f||{},d:o.d||{},parent:o.parent||null,min:false,max:false,cb:o.cb||null};
  w.w=Math.min(sz[0],sc.w-6);w.h=Math.min(sz[1],sc.h-46);
  const par=o.parent&&winById(n,o.parent);const cnt=vm.wins.filter(x=>!x.parent).length;
  if(par&&!par.max){w.x=Math.round(par.x+(par.w-w.w)/2);w.y=Math.round(par.y+Math.min(60,(par.h-w.h)/2))}
  else{w.x=Math.round((sc.w-w.w)/2+((cnt%6)-2)*24);w.y=Math.round((sc.h-40-w.h)/2+((cnt%6)-2)*22)}
  clampWin(w,sc);if(sc.w<640&&!K.dialog)w.max=true;
  w.z=++vm.z;vm.wins.push(w);if(K.init)K.init(n,w,o);vm.start=false;vm.ctx=null;vm.pop=null;render();return w}
function clampWin(w,sc){sc=sc||scrSize();w.x=Math.max(0,Math.min(w.x,sc.w-Math.min(w.w,sc.w)));w.y=Math.max(0,Math.min(w.y,sc.h-40-30))}
function closeWin(n,w,noRender){const vm=V(n);vm.wins.filter(c=>c.parent===w.id).forEach(c=>closeWin(n,c,true));vm.wins=vm.wins.filter(x=>x!==w);const K=KINDS[w.kind];if(K.onClose)K.onClose(n,w);if(!noRender)render()}
function raise(n,w){w.z=++V(n).z}
const isBlocked=(n,w)=>V(n).wins.some(c=>c.parent===w.id);

/* ---------- shared field helpers ---------- */
const fv=(w,k,d='')=>w.f[k]===undefined?d:w.f[k];
const inp=(w,k,a='')=>`<input class="inp" data-f="${k}" value="${esc(fv(w,k))}" ${a}>`;
const pwd=(w,k,a='')=>`<input class="inp" type="password" data-f="${k}" value="${esc(fv(w,k))}" ${a}>`;
const chk=(w,k,label,a='')=>`<label class="cb"><input type="checkbox" data-f="${k}" ${fv(w,k)?'checked':''} ${a}>${label}</label>`;
const rad=(w,k,v,label,a='')=>`<label class="rb"><input type="radio" name="${w.id}_${k}" data-f="${k}" value="${esc(v)}" ${fv(w,k)===v?'checked':''} ${a}>${label}</label>`;
const sel=(w,k,opts,a='')=>`<select class="inp" data-f="${k}" ${a}>${opts.map(o=>{const[v,t]=Array.isArray(o)?o:[o,o];return`<option value="${esc(v)}" ${fv(w,k)===v?'selected':''}>${esc(t)}</option>`}).join('')}</select>`;
function ipf(w,k,dis){const p=String(fv(w,k)).split('.');return`<span class="ipf ${dis?'dis':''}">${[0,1,2,3].map(i=>`<input data-f="${k}" data-oct="${i}" maxlength="3" inputmode="numeric" value="${esc(p[i]||'')}" ${dis?'disabled':''}>${i<3?'<span>.</span>':''}`).join('')}</span>`}
const btn=(label,a,x='')=>`<button class="btn" data-a="${a}" ${x}>${label}</button>`;
const tabsH=(w,k,list)=>`<div class="tabs">${list.map(t=>`<button class="${fv(w,k,list[0])===t?'on':''}" data-a="tab" data-k="${k}" data-v="${esc(t)}">${esc(t)}</button>`).join('')}</div>`;
ACT.tab=c=>{c.w.f[c.d.k]=c.d.v;render()};

/* ---------- message box ---------- */
function msg(n,o){const par=o.parent!==undefined?o.parent:(activeWin(n)||{}).id;const len=String(o.text).length;
  return openWin(n,'msg',{parent:par||null,title:o.title||'',d:{...o,btns:o.btns||['Aceptar']},size:[o.w||Math.min(560,Math.max(380,len*2.4)),o.h||Math.min(420,150+Math.ceil(len/62)*18)]})}
KINDS.msg={dialog:true,render:(n,w)=>`<div class="mbx">${ico('i_'+(w.d.icon||'info'),'bico')}<div class="t">${esc(w.d.text)}</div></div><div class="mbf">${w.d.btns.map((b,i)=>`<button class="btn" data-a="mbb" data-i="${i}" ${i===(w.d.def||0)?'data-def':''} ${i===w.d.btns.length-1&&w.d.btns.length>1?'data-cancel':''}>${esc(b)}</button>`).join('')}</div>`};
ACT.mbb=c=>{const w=c.w;closeWin(c.n,w,true);if(w.d.cb)w.d.cb(+c.d.i);render()};

/* ---------- credentials (Seguridad de Windows) ---------- */
function credDlg(n,parent,o){return openWin(n,'cred',{parent,title:'Seguridad de Windows',d:o,f:{u:o.user||'',p:''},size:[420,270]})}
KINDS.cred={dialog:true,render:(n,w)=>`<div style="background:#fff;margin:-10px -12px 0;padding:14px 18px;flex:1"><div style="font-size:15px;margin-bottom:4px">${esc(w.d.head||'Escriba sus credenciales')}</div><div class="note">${esc(w.d.text||'')}</div>
  <div style="display:flex;gap:12px;align-items:flex-start;margin-top:10px">${ico('shield','bico')}<div style="flex:1">${inp(w,'u','placeholder="Nombre de usuario" autocomplete="off"')}<div style="height:6px"></div>${pwd(w,'p','placeholder="Contraseña"')}${w.d.dom?`<div class="note">Dominio: ${esc(w.d.dom)}</div>`:''}</div></div></div>
  <div class="mbf"><button class="btn" data-a="credok" data-def>Aceptar</button><button class="btn" data-a="wcls" data-cancel>Cancelar</button></div>`};
ACT.credok=c=>{const w=c.w;closeWin(c.n,w,true);w.d.cb&&w.d.cb(fv(w,'u'),fv(w,'p'));render()};

/* ---------- simple prompt ---------- */
function promptDlg(n,parent,o){return openWin(n,'prompt',{parent,title:o.title,d:o,f:{v:o.value||''},size:[400,170]})}
KINDS.prompt={dialog:true,render:(n,w)=>`<div class="lbl">${esc(w.d.label)}</div>${inp(w,'v')}<div class="dbtns"><button class="btn" data-a="promptok" data-def>Aceptar</button><button class="btn" data-a="wcls" data-cancel>Cancelar</button></div>`};
ACT.promptok=c=>{const w=c.w;const v=fv(w,'v').trim();const r=w.d.cb&&w.d.cb(v);if(r===false)return;closeWin(c.n,w)};

/* ---------- folder browser ---------- */
function browseDlg(n,parent,o){return openWin(n,'browse',{parent,title:'Buscar carpeta',d:o,f:{sel:lc(o.sel||'c:\\windows\\system32\\dhcp\\backup')},size:[380,420]})}
KINDS.browse={dialog:true,render:(n,w)=>{const sel=fv(w,'sel');const fs=[...dirsOf(n)].sort();const rows=['pc',...fs].map(p=>{if(p==='pc')return`<div class="n" style="padding-left:4px">${ico('comp')}<span class="tx">Este equipo</span></div>`;
    const dep=p.split(BS).length;const nm=p==='c:'?'Disco local (C:)':p.split(BS).pop().replace(/\b\w/g,x=>x.toUpperCase());return`<div class="n ${sel===p?'sel':''}" style="padding-left:${dep*14+4}px" data-a="bsel" data-p="${esc(p)}">${ico('folder')}<span class="tx">${esc(nm)}</span></div>`}).join('');
  return`<div>${esc(w.d.text||'')}</div><div class="box tv fsb" style="margin:8px 0;flex:1;max-height:none">${rows}</div><div class="note">Carpeta: ${esc(sel.toUpperCase().slice(0,1)+sel.slice(1))}</div><div class="dbtns" style="justify-content:space-between"><button class="btn" data-a="bnew">Crear nueva carpeta</button><span style="display:flex;gap:7px"><button class="btn" data-a="bok" data-def>Aceptar</button><button class="btn" data-a="wcls" data-cancel>Cancelar</button></span></div>`}};
ACT.bsel=c=>{c.w.f.sel=c.d.p;render()};
ACT.bnew=c=>{const w=c.w;promptDlg(c.n,w.id,{title:'Nueva carpeta',label:'Nombre de la nueva carpeta:',value:'CopiaDHCP',cb:v=>{if(!v||/[\\/:*?"<>|]/.test(v)){msg(c.n,{title:'Error',text:'El nombre de archivo no es válido.',icon:'err'});return false}const p=lc(fv(w,'sel')+BS+v);if(!HV.dirs(c.n).includes(p))vfs(c.n).push(p);w.f.sel=p}})};
ACT.bok=c=>{const w=c.w;closeWin(c.n,w,true);w.d.cb&&w.d.cb(fv(w,'sel'));render()};

/* ---------- object picker ---------- */
const TYPEN={user:'Usuarios',group:'Grupos',computer:'Equipos'};
function picker(n,parent,o){const t=o.types||['user','group'];const title=o.title||('Seleccionar '+t.map(x=>TYPEN[x].toLowerCase()).join(', ').replace(/, ([^,]*)$/,' o $1'));
  return openWin(n,'picker',{parent,title,d:{...o,types:t,res:[]},f:{txt:''},size:[480,300]})}
KINDS.picker={dialog:true,render:(n,w)=>`<div class="lbl">Seleccionar este tipo de objeto:</div><div style="display:flex;gap:7px"><input class="inp" disabled value="${esc(w.d.types.map(x=>TYPEN[x]).join(', '))}"><button class="btn" data-a="nop">Tipos de objeto...</button></div>
  <div class="lbl">Desde esta ubicación:</div><div style="display:flex;gap:7px"><input class="inp" disabled value="${esc(S.forest)}"><button class="btn" data-a="nop">Ubicaciones...</button></div>
  <div class="lbl">Escriba los nombres de objeto que desea seleccionar (<span class="lnk">ejemplos</span>):</div><div style="display:flex;gap:7px"><textarea class="inp" rows="3" data-f="txt" style="${w.d.res.length?'text-decoration:underline':''}">${esc(fv(w,'txt'))}</textarea><button class="btn" data-a="pkchk" style="align-self:flex-start">Comprobar nombres</button></div>
  <div class="dbtns" style="justify-content:space-between"><button class="btn" data-a="pkadv">Opciones avanzadas...</button><span style="display:flex;gap:7px"><button class="btn" data-a="pkok" data-def>Aceptar</button><button class="btn" data-a="wcls" data-cancel>Cancelar</button></span></div>`};
function pkResolve(n,w,then){const parts=fv(w,'txt').split(/;|\n/).map(s=>s.trim()).filter(Boolean);const res=[];
  const step=i=>{if(i>=parts.length){w.d.res=res;w.f.txt=res.map(o=>o.type==='user'?`${o.name} (${o.sam}@${S.forest})`:o.name).join('; ');render();then&&then(res);return}
    const p=parts[i].replace(/\s*\(.*\)$/,'');const pool=S.obj.filter(o=>w.d.types.includes(o.type)&&o.type!=='ou');
    const ex=pool.filter(o=>lc(o.name)===lc(p)||lc(o.sam)===lc(p));const m=ex.length?ex:pool.filter(o=>lc(o.name).startsWith(lc(p))||lc(o.sam||'').startsWith(lc(p)));
    if(m.length===1){res.push(m[0]);step(i+1)}
    else if(!m.length){msg(n,{parent:w.id,title:'Nombre no encontrado',icon:'err',text:`No se encontró ningún objeto con el siguiente nombre: "${p}".\n\nCompruebe los tipos de objeto seleccionados y la ubicación, y asegúrese de que escribió correctamente el nombre del objeto.`,cb:()=>{w.f.txt=parts.filter((x,j)=>j!==i).join('; ');render()}})}
    else openWin(n,'pkmulti',{parent:w.id,title:'Se encontraron varios nombres',d:{list:m,cb:o=>{res.push(o);step(i+1)}},f:{s:0},size:[460,280]})};step(0)}
ACT.pkchk=c=>pkResolve(c.n,c.w);
ACT.pkok=c=>{const w=c.w;if(!fv(w,'txt').trim()){closeWin(c.n,w);return}pkResolve(c.n,w,res=>{if(!res.length)return;closeWin(c.n,w,true);w.d.cb&&w.d.cb(res);render()})};
ACT.pkadv=c=>{const w=c.w;openWin(c.n,'pkfind',{parent:w.id,title:w.title,d:{types:w.d.types,found:null,pw:w.id},f:{q:'',s:''},size:[520,400]})};
KINDS.pkmulti={dialog:true,render:(n,w)=>`<div>Se encontró más de un objeto que coincide con el nombre. Seleccione uno o más nombres de la lista:</div><div class="box" style="flex:1;margin:8px 0"><table class="lv"><thead><tr><th>Nombre</th><th>Correo</th><th>Descripción</th><th>En la carpeta</th></tr></thead><tbody>${w.d.list.map((o,i)=>`<tr class="${+fv(w,'s')===i?'sel':''}" data-a="pms" data-i="${i}" data-dbl="pmok">${'<td>'+ico(o.type)+esc(o.name)+'</td><td></td><td>'+esc(o.desc||'')+'</td><td>'+esc(canonical(o.cont))+'</td>'}</tr>`).join('')}</tbody></table></div><div class="dbtns"><button class="btn" data-a="pmok" data-def>Aceptar</button><button class="btn" data-a="wcls" data-cancel>Cancelar</button></div>`};
ACT.pms=c=>{c.w.f.s=+c.d.i;render()};
ACT.pmok=c=>{const w=c.w;closeWin(c.n,w,true);w.d.cb(w.d.list[+fv(w,'s')]);};
KINDS.pkfind={dialog:true,render:(n,w)=>{const f=w.d.found;return`<fieldset><legend>Consultas comunes</legend><div class="fr" style="--lw:80px"><label>Nombre:</label><div style="display:flex;gap:6px">${sel(w,'mode',[['e','Empieza por'],['c','Es exactamente']])}${inp(w,'q')}</div></div></fieldset><div style="display:flex;justify-content:flex-end;gap:7px"><button class="btn" data-a="pkfnow">Buscar ahora</button></div>
  <div class="lbl">Resultados de la búsqueda:</div><div class="box" style="flex:1">${f?`<table class="lv"><thead><tr><th>Nombre</th><th>Correo electrónico</th><th>Descripción</th><th>En la carpeta</th></tr></thead><tbody>${f.map(o=>`<tr class="${fv(w,'s')===oid(o)?'sel':''}" data-a="pkfs" data-id="${esc(oid(o))}" data-dbl="pkfok">${'<td>'+ico(o.type)+esc(o.name)+'</td><td></td><td>'+esc(o.desc||'')+'</td><td>'+esc(canonical(o.cont))+'</td>'}</tr>`).join('')}</tbody></table>`:''}</div><div class="dbtns"><button class="btn" data-a="pkfok" data-def>Aceptar</button><button class="btn" data-a="wcls" data-cancel>Cancelar</button></div>`}};
ACT.pkfnow=c=>{const w=c.w;const q=lc(fv(w,'q'));w.d.found=S.obj.filter(o=>w.d.types.includes(o.type)&&(!q||(fv(w,'mode','e')==='e'?lc(o.name).startsWith(q)||lc(o.sam||'').startsWith(q):lc(o.name)===q))).sort((a,b)=>a.name.localeCompare(b.name));render()};
ACT.pkfs=c=>{c.w.f.s=c.d.id;render()};
ACT.pkfok=c=>{const w=c.w;const o=byId(fv(w,'s'));const pw=winById(c.n,w.d.pw);closeWin(c.n,w,true);if(o&&pw){const cur=fv(pw,'txt').trim();pw.f.txt=(cur?cur+'; ':'')+o.name}render()};
ACT.nop=()=>{};

/* ---------- generic wizard ---------- */
const wzTarget=x=>x?x+(S.m[x]&&S.m[x].domain&&!S.m[x].pend?'.'+S.forest:''):'';
function wizard(n,spec,o={}){const Sx=WZ[spec];return openWin(n,'wiz',{parent:o.parent||null,title:Sx.title,d:{spec,i:0,err:'',...(o.d||{})},f:{...(Sx.f?Sx.f(n,o):{}),...(o.f||{})},size:Sx.size||[760,540]})}
const wzSteps=(n,w)=>WZ[w.d.spec].steps.filter(s=>!s.skip||!s.skip(n,w));
KINDS.wiz={render:(n,w)=>{const Sx=WZ[w.d.spec];const st=wzSteps(n,w);const i=Math.min(w.d.i,st.length-1);const s=st[i];const body=s.render(n,w);
  const last=s.last||i===st.length-1;const fin=s.fin||(last?(Sx.finLabel||'Finalizar'):null);
  const back=`<button class="btn" data-a="wzb" ${i===0||s.noBack||w.d.busy?'disabled':''}>&lt; Anterior</button>`;
  const next=fin?`<button class="btn" data-a="wzf" data-def ${w.d.busy||s.blockFin&&s.blockFin(n,w)?'disabled':''}>${fin}</button>`:`<button class="btn" data-a="wzn" data-def ${w.d.busy?'disabled':''}>Siguiente &gt;</button>`;
  const cancel=`<button class="btn" data-a="wzc" data-cancel>${s.closeLabel||'Cancelar'}</button>`;
  const err=w.d.err?`<div class="ban e">${ico('s_err')}<div>${esc(w.d.err)}</div></div>`:'';
  if(Sx.classic){if(s.welcome)return`<div class="cw"><div class="cww"><div class="side">${ICO[Sx.icon||'dom']}</div><div class="c">${body}</div></div><div class="wzf">${back}${next}${cancel}</div></div>`;
    return`<div class="cw"><div class="cwh"><div><b>${esc(s.label)}</b><span>${esc(s.sub||'')}</span></div>${ico(Sx.icon||'dom','bico')}</div><div class="cwc">${err}${body}</div><div class="wzf">${back}${next}${cancel}</div></div>`}
  const nx4=`<button class="btn" data-a="wzn" ${fin||w.d.busy?'disabled':'data-def'}>Siguiente &gt;</button>`;const fb4=`<button class="btn" data-a="wzf" ${fin&&!w.d.busy&&!(s.blockFin&&s.blockFin(n,w))?'data-def':'disabled'}>${esc(s.fin&&s.fin!=='Finalizar'?s.fin:(Sx.finLabel||'Instalar'))}</button>`;
  const skip=i===0&&Sx.skipFirst?`<label class="cb wzskip"><input type="checkbox" data-f="skipfirst" ${fv(w,'skipfirst')?'checked':''}> Omitir esta página de manera predeterminada</label>`:'';
  return`<div class="wz"><div class="wzh"><h1>${esc(s.head||s.label)}</h1><div class="tg"><b>SERVIDOR DE DESTINO</b>${esc(Sx.target?Sx.target(n,w):'')}</div></div><div class="wzm"><div class="wzn">${st.map((x,j)=>`<div class="${j===i?'on':''} ${x.dis&&x.dis(n,w)?'dis':''}">${esc(x.label)}</div>`).join('')}</div><div class="wzc">${err}${body}${skip}</div></div><div class="wzf">${back}${nx4}${fb4}${cancel}</div></div>`}};
function wzGo(n,w,d){const st=wzSteps(n,w);w.d.i=Math.max(0,Math.min(st.length-1,w.d.i+d));w.d.err='';const s=wzSteps(n,w)[w.d.i];if(s.enter)s.enter(n,w);render()}
ACT.wzb=c=>{const s=wzSteps(c.n,c.w)[c.w.d.i];if(s.back){s.back(c.n,c.w);return}wzGo(c.n,c.w,-1)};
ACT.wzn=c=>{const w=c.w;const s=wzSteps(c.n,w)[w.d.i];const e=s.v?s.v(c.n,w):'';if(e===false)return;if(e){if(WZ[w.d.spec].classic)msg(c.n,{parent:w.id,title:WZ[w.d.spec].title,text:e,icon:'err'});else{w.d.err=e;render()}return}wzGo(c.n,w,1)};
ACT.wzf=c=>{const w=c.w;const s=wzSteps(c.n,w)[w.d.i];const e=s.v?s.v(c.n,w):'';if(e===false)return;if(e){if(WZ[w.d.spec].classic)msg(c.n,{parent:w.id,title:WZ[w.d.spec].title,text:e,icon:'err'});else{w.d.err=e;render()}return}
  if(s.fin&&s.onFin){s.onFin(c.n,w);return}const r=WZ[w.d.spec].finish(c.n,w);if(r!==false)closeWin(c.n,w)};
ACT.wzc=c=>{const w=c.w;const s=wzSteps(c.n,w)[w.d.i];if(s.closeLabel&&s.closeLabel!=='Cancelar'){closeWin(c.n,w);return}
  if(WZ[w.d.spec].noConfirm||w.d.done){closeWin(c.n,w);return}msg(c.n,{parent:w.id,title:WZ[w.d.spec].title,icon:'q',text:'¿Está seguro de que desea cancelar el asistente?',btns:['Sí','No'],cb:i=>{if(i===0)closeWin(c.n,w)}})};

/* ---------- context menu ---------- */
function showCtx(n,x,y,items){const sc=scrSize();const h=items.length*24;V(n).ctx={x:Math.min(x,sc.w-230),y:Math.max(0,Math.min(y,sc.h-h-8)),items};V(n).pop=null;render()}
function ctxHTML(items,path=''){return items.map((it,i)=>{if(it==='-')return'<div class="sep"></div>';const p=path+i;
  return`<div class="mi ${it.dis?'dis':''}" ${!it.dis&&!it.sub?`data-a="mi" data-p="${p}"`:''}>${it.chk?'<span class="ck">✓</span>':''}${it.b?'<b>'+esc(it.l)+'</b>':esc(it.l)}${it.sub?'<span class="ar">▸</span><div class="ctx sub">'+ctxHTML(it.sub,p+'.')+'</div>':''}</div>`}).join('')}
ACT.mi=c=>{const vm=V(c.n);let items=vm.ctx.items,it;for(const k of c.d.p.split('.')){it=items[+k];items=it.sub}vm.ctx=null;render();if(it.f)it.f()};
const menuAt=(n,el,items)=>{const r=el.getBoundingClientRect(),s=$('#screen').getBoundingClientRect();showCtx(n,r.left-s.left,r.bottom-s.top,items)};

/* ---------- rendering ---------- */
let renderPending=false;
function render(){
  const n=S.cur;const scr=$('#screen');const ae=document.activeElement;let fk=null,selEnd=null;
  if(ae&&scr.contains(ae)){const wn=ae.closest('[data-win]');if(ae.dataset.f!==undefined)fk={w:wn&&wn.dataset.win,f:ae.dataset.f,o:ae.dataset.oct};else if(ae.dataset.term!==undefined)fk={w:wn&&wn.dataset.win,t:1};else if(ae.dataset.lf!==undefined)fk={lf:ae.dataset.lf};try{selEnd=ae.selectionStart}catch(e){}}
  const keep={};scr.querySelectorAll('[data-keep]').forEach(e=>keep[e.dataset.keep]=e.scrollTop);
  renderTabs();renderHost();scr.innerHTML=screenHTML(n);
  scr.querySelectorAll('[data-keep]').forEach(e=>{if(keep[e.dataset.keep]!==undefined)e.scrollTop=keep[e.dataset.keep]});
  scr.querySelectorAll('.term').forEach(t=>t.scrollTop=t.scrollHeight);
  let target=null;
  if(fk){if(fk.lf)target=scr.querySelector(`[data-lf="${fk.lf}"]`);else{const wq=fk.w?`[data-win="${fk.w}"] `:'';target=fk.t?scr.querySelector(wq+'[data-term]'):scr.querySelector(wq+`[data-f="${fk.f}"]`+(fk.o!==undefined?`[data-oct="${fk.o}"]`:''))}}
  if(!target){const aw=activeWin(n);if(aw){const t=scr.querySelector(`[data-win="${topChild(n,aw).id}"] [data-term]`);if(t)target=t}}
  if(!target&&UI.focusNext){target=scr.querySelector(UI.focusNext);UI.focusNext=null}
  if(target){target.focus({preventScroll:true});try{if(selEnd!=null&&target.setSelectionRange&&target.type!=='radio'&&target.type!=='checkbox')target.setSelectionRange(selEnd,selEnd)}catch(e){}}
  renderSheet();save()}
function screenHTML(n){const st=S.screen[n];
  if(!powered(n))return HV.offHTML(n);
  if(st==='boot')return SYS.bootHTML(n);
  if(st==='lock')return SYS.lockHTML(n);
  if(st==='login')return SYS.loginHTML(n);
  const vm=V(n);const aw=activeWin(n);
  const wins=vm.wins.slice().sort((a,b)=>a.z-b.z).map(w=>winHTML(n,w,aw)).join('');
  return`<div class="${isSrv(n)?'srvos':'w10'}" style="position:absolute;inset:0"><div class="desk ${isSrv(n)?'wp-srv':'wp-w10'}" data-ctx="desk"><div class="dicons"><button class="dicon" data-dbl="bin">${ICO.bin}Papelera de reciclaje</button></div></div>${wins}${vm.start?SYS.startHTML(n):''}${vm.pop?vm.pop.render():''}${SYS.taskbarHTML(n,aw)}${vm.ctx?`<div class="ctx" style="left:${vm.ctx.x}px;top:${vm.ctx.y}px">${ctxHTML(vm.ctx.items)}</div>`:''}</div>`}
function winHTML(n,w,aw){const K=KINDS[w.kind];const act=aw&&topChild(n,aw)===w;const blk=isBlocked(n,w);
  const st=w.max?'left:0;top:0;width:100%;height:calc(100% - 40px)':`left:${w.x}px;top:${w.y}px;width:${w.w}px;height:${w.h}px`;
  return`<div class="win ${K.dialog?'dlg':''} ${act?'act':''} ${w.min?'hid':''}" data-win="${w.id}" style="${st};z-index:${w.z}"><div class="tb" data-drag="1" ${K.dialog?'':'data-dbl="wmax"'}>${K.icon?`<span class="tic">${ICO[K.icon]}</span>`:''}<span class="ti">${esc(w.title)}</span>${K.dialog?'':'<button class="wmin" data-a="wmin" title="Minimizar">&#8211;</button><button class="wmax" data-a="wmax" title="Maximizar">&#9633;</button>'}<button class="wcls" data-a="wcls" title="Cerrar">&#10005;</button></div><div class="wb">${K.render(n,w)}</div>${blk?'<div class="blk" data-a="flash"></div>':''}</div>`}
ACT.wmin=c=>{c.w.min=true;render()};ACT.wmax=c=>{c.w.max=!c.w.max;render()};
ACT.wcls=c=>{const K=KINDS[c.w.kind];if(K.beforeClose&&K.beforeClose(c.n,c.w)===false)return;closeWin(c.n,c.w)};
ACT.flash=c=>{const ch=topChild(c.n,c.w);raise(c.n,ch);render()};
ACT.bin=c=>openWin(c.n,'binw');
KINDS.binw={title:'Papelera de reciclaje',icon:'recyc',single:1,size:[520,320],render:()=>`<div class="box" style="flex:1;border:0;padding:20px;color:#666">Esta carpeta está vacía.</div>`};

/* ---------- events ---------- */
function ctxOf(el,ev){const n=S.cur;const we=el&&el.closest('[data-win]');const w=we?winById(n,we.dataset.win):null;return{n,w,el,d:el?el.dataset:{},ev}}
document.addEventListener('pointerdown',ev=>{const scr=$('#screen');if(!scr.contains(ev.target))return;const n=S.cur;const vm=V(n);
  const we=ev.target.closest('[data-win]');
  if(vm.ctx&&!ev.target.closest('.ctx')){vm.ctx=null;const cx=scr.querySelector(':scope .ctx:not(.sub)');if(cx)cx.remove();if(!we){render();return}}
  if(we){const w=winById(n,we.dataset.win);if(!w)return;const aw=activeWin(n);if(!aw||topChild(n,aw)!==w){if(!isBlocked(n,w)){raise(n,w);const keepCtx=vm.ctx;vm.ctx=null;scr.querySelectorAll('.win').forEach(x=>{x.classList.toggle('act',x===we);const ww=winById(n,x.dataset.win);if(ww)x.style.zIndex=ww.z});if(keepCtx)render()}}
    const tb=ev.target.closest('[data-drag]');if(tb&&!ev.target.closest('button')&&!w.max&&ev.button===0){UI.drag={n,w,el:we,sx:ev.clientX,sy:ev.clientY,ox:w.x,oy:w.y};tb.setPointerCapture&&tb.setPointerCapture(ev.pointerId)}}
  if(vm.start&&!ev.target.closest('.startscr,.smenu,.startb,.ctx')){vm.start=false;render()}
  if(vm.pop&&!ev.target.closest('.notif,[data-popk]')){vm.pop=null;render()}});
document.addEventListener('pointermove',ev=>{const d=UI.drag;if(!d)return;const sc=scrSize();d.w.x=Math.max(-d.w.w+80,Math.min(sc.w-80,d.ox+ev.clientX-d.sx));d.w.y=Math.max(0,Math.min(sc.h-70,d.oy+ev.clientY-d.sy));d.el.style.left=d.w.x+'px';d.el.style.top=d.w.y+'px'});
document.addEventListener('pointerup',()=>{UI.drag=null});
let lastClk={sig:null,t:0};
document.addEventListener('click',ev=>{const scr=$('#screen');if(!scr.contains(ev.target))return;
  const de=ev.target.closest('[data-dbl]');if(de&&!ev.target.closest('button:not([data-dbl])')){const sig=JSON.stringify(de.dataset);const now=Date.now();if(lastClk.sig===sig&&now-lastClk.t<500){lastClk={sig:null,t:0};const f=ACT[de.dataset.dbl];if(f){f(ctxOf(de,ev));return}}else lastClk={sig,t:now}}
  const el=ev.target.closest('[data-a]');if(!el)return;if(el.disabled)return;const c=ctxOf(el,ev);const f=ACT[el.dataset.a];if(f)f(c);else console.warn('no action',el.dataset.a)});

document.addEventListener('contextmenu',ev=>{const scr=$('#screen');if(!scr.contains(ev.target))return;if(ev.target.closest('input,textarea')&&!ev.target.closest('[data-ctx]'))return;ev.preventDefault();const el=ev.target.closest('[data-ctx]');if(!el)return;const c=ctxOf(el,ev);
  if(el.dataset.selA&&ACT[el.dataset.selA])ACT[el.dataset.selA]({...c,silent:1});const items=CTXF[el.dataset.ctx]&&CTXF[el.dataset.ctx](c);if(!items||!items.length)return;const s=scr.getBoundingClientRect();showCtx(c.n,ev.clientX-s.left,ev.clientY-s.top,items)});
function onField(ev){const t=ev.target;const scr=$('#screen');if(!scr.contains(t))return;
  if(t.dataset.lf!==undefined){V(S.cur).lf[t.dataset.lf]=t.value;return}
  if(t.dataset.f===undefined)return;const c=ctxOf(t,ev);if(!c.w)return;const k=t.dataset.f;
  if(t.dataset.oct!==undefined){const box=t.closest('.ipf');const parts=[...box.querySelectorAll('input')].map(x=>x.value.replace(/\D/g,'').slice(0,3));if(t.value!==t.value.replace(/\D/g,''))t.value=t.value.replace(/\D/g,'');c.w.f[k]=parts.every(p=>p==='')?'':parts.join('.');
    if(ev.type==='input'&&(t.value.length===3)){const nx=box.querySelectorAll('input')[+t.dataset.oct+1];if(nx){nx.focus();nx.select()}}}
  else if(t.type==='checkbox')c.w.f[k]=t.checked;else if(t.type==='radio'){if(t.checked)c.w.f[k]=t.value}else c.w.f[k]=t.value;
  const ia=t.dataset.ia;if(ia&&ACT[ia])ACT[ia](c);else if(t.dataset.rr!==undefined)render()}
document.addEventListener('input',onField);document.addEventListener('change',onField);
document.addEventListener('focusin',ev=>{const t=ev.target;const scr=$('#screen');if(!scr.contains(t))return;if(t.dataset.fa){const c=ctxOf(t,ev);ACT[t.dataset.fa]&&ACT[t.dataset.fa](c)}});
document.addEventListener('keydown',ev=>{const scr=$('#screen');const t=ev.target;const n=S.cur;
  if(t.dataset&&t.dataset.term!==undefined){SHELL.key(ev);return}
  if(!scr.contains(t)&&t!==document.body)return;
  if(t.dataset&&t.dataset.oct!==undefined&&(ev.key==='.'||ev.key===',')){ev.preventDefault();const nx=t.closest('.ipf').querySelectorAll('input')[+t.dataset.oct+1];if(nx){nx.focus();nx.select()}return}
  if(t.dataset&&t.dataset.oct!==undefined&&ev.key==='Backspace'&&t.value===''&&+t.dataset.oct>0){const pv=t.closest('.ipf').querySelectorAll('input')[+t.dataset.oct-1];pv.focus();return}
  if(ev.key==='Escape'){const vm=V(n);if(vm.ctx||vm.start||vm.pop){vm.ctx=null;vm.start=false;vm.pop=null;render();return}const aw=activeWin(n);if(aw){const tw=topChild(n,aw);const b=scr.querySelector(`[data-win="${tw.id}"] [data-cancel]`);if(b)b.click()}return}
  if(ev.key==='Enter'&&t.tagName!=='TEXTAREA'&&t.tagName!=='BUTTON'){if(t.dataset&&t.dataset.lf!==undefined){ev.preventDefault();SYS.loginSubmit(n);return}const we=t.closest&&t.closest('[data-win]');if(we){const b=we.querySelector('[data-def]');if(b&&!b.disabled){ev.preventDefault();b.click()}}}});
