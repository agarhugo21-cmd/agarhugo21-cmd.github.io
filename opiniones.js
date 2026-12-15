/* Opiniones de las apps · hugogonzalezgarcia.es
   - Cualquiera puede dejar una opinión sin registrarse: el formulario la envía al correo de Hugo
     con Web3Forms (con hCaptcha contra bots, que solo se carga si el visitante lo permite).
   - Nada se publica solo. Hugo revisa cada opinión y, si la aprueba, la añade a /apps/opiniones.json
     (el correo trae la línea lista para copiar y el enlace para editar el archivo en GitHub).
   - Las opiniones publicadas se pintan desde ese archivo, que está en la propia web: no se carga
     nada de terceros para leerlas. */
(function(){
  var W3F_KEY='a6db93aa-3311-4868-9f0c-7cc693b6d7f8';
  var HC_SITEKEY='50b2fe65-b00b-4b9e-ad62-3ba471098be2';
  var DATA='/apps/opiniones.json';
  var EDIT='https://github.com/agarhugo21-cmd/agarhugo21-cmd.github.io/edit/main/apps/opiniones.json';
  var box=document.getElementById('opiniones'); if(!box) return;
  var EN=(document.documentElement.lang||'').slice(0,2)==='en';
  var APPS=[{id:'formacion',name:'Laboratorio Formacion.local'},{id:'acl',name:'Laboratorio ACL'}];
  var T=EN?{
    tag:'REVIEWS',h:'What people think of the apps',
    intro:'Have you used one of the labs? Tell others how it went: what helped you, what you would improve or what is missing. No sign-up needed.',
    all:'All',none:'No reviews yet. Be the first!',noneApp:'No reviews for this lab yet. Be the first!',
    count:function(n){return n===1?'1 review':n+' reviews';},anon:'Anonymous',
    fTitle:'Leave your review',fName:'Name or nickname (optional)',fApp:'Which lab?',fStars:'Rating',
    fText:'Your review',fPh:'What did you like? What would you improve?',
    fOk:'I agree that my review and the name I typed may be <b>published on this website</b> after review. I have read the <a href="/en/privacy/#opiniones">privacy policy</a>.',
    send:'Send review',sending:'Sending…',
    sent:'Thank you! Hugo will read your review and publish it soon.',
    eFill:'Choose a rating, write your review and tick the box.',
    eCap:'Tick the verification box ("I am human") before sending.',eCapOff:'Enable the hCaptcha check (above the Send button) to be able to send.',
    eSend:'It could not be sent. Please try again in a moment.',
    note:'Reviews are checked by hand before they appear, so it may take a little while.',
    star:function(n){return n+(n===1?' star':' stars');},locale:'en-GB'
  }:{
    tag:'OPINIONES',h:'Qué opina la gente de las apps',
    intro:'¿Has usado alguno de los laboratorios? Cuenta a los demás qué tal te ha ido: qué te ha servido, qué mejorarías o qué echas en falta. No hace falta registrarse.',
    all:'Todas',none:'Todavía no hay opiniones. ¡Sé el primero en dejar la tuya!',noneApp:'Este laboratorio aún no tiene opiniones. ¡Sé el primero!',
    count:function(n){return n===1?'1 opinión':n+' opiniones';},anon:'Anónimo',
    fTitle:'Deja tu opinión',fName:'Nombre o apodo (opcional)',fApp:'¿Qué laboratorio?',fStars:'Valoración',
    fText:'Tu opinión',fPh:'¿Qué te ha gustado? ¿Qué mejorarías?',
    fOk:'Acepto que mi opinión y el nombre que he escrito se <b>publiquen en esta web</b> después de revisarlos. He leído la <a href="/privacidad/#opiniones">política de privacidad</a>.',
    send:'Enviar opinión',sending:'Enviando…',
    sent:'¡Gracias! Hugo leerá tu opinión y la publicará pronto.',
    eFill:'Elige una valoración, escribe tu opinión y marca la casilla.',
    eCap:'Marca la casilla de verificación («Soy humano») antes de enviar.',eCapOff:'Activa la verificación de hCaptcha (encima del botón Enviar) para poder enviar.',
    eSend:'No se ha podido enviar. Inténtalo de nuevo en un momento.',
    note:'Las opiniones se revisan a mano antes de aparecer, así que pueden tardar un poco.',
    star:function(n){return n+(n===1?' estrella':' estrellas');},locale:'es-ES'
  };

  var css=''+
  '#opiniones{margin-top:56px;padding-top:40px;border-top:1px solid var(--line)}'+
  '#opiniones .op-tag{display:inline-block;font:600 12px var(--mono);letter-spacing:.08em;color:var(--cyan);border:1px solid var(--cyan-deep);border-radius:6px;padding:5px 10px}'+
  '#opiniones h2{margin:14px 0 8px;font:600 clamp(24px,3.2vw,32px)/1.2 var(--body);color:var(--fg)}'+
  '#opiniones .op-intro{color:var(--fg-2);max-width:70ch;margin:0}'+
  '#opiniones .op-grid{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);gap:28px;margin-top:26px;align-items:start}'+
  '@media (max-width:900px){#opiniones .op-grid{grid-template-columns:minmax(0,1fr)}}'+
  '#opiniones .op-sum{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}'+
  '@media (max-width:520px){#opiniones .op-sum{grid-template-columns:minmax(0,1fr)}}'+
  '#opiniones .op-s{padding:14px 16px;border:1px solid var(--line);border-radius:12px;background:var(--bg-2)}'+
  '#opiniones .op-s b{display:block;font:500 13.5px var(--mono);color:var(--fg-2);margin-bottom:4px}'+
  '#opiniones .op-s .op-avg{font:600 26px var(--body);color:var(--fg);margin-right:8px}'+
  '#opiniones .op-s small{color:var(--dim);font-size:13.5px}'+
  '#opiniones .stars{color:var(--amber);letter-spacing:2px;font-size:16px;white-space:nowrap}'+
  '#opiniones .stars i{font-style:normal;color:var(--line-2)}'+
  '#opiniones .op-tabs{display:flex;flex-wrap:wrap;gap:8px;margin:18px 0 0}'+
  '#opiniones .op-tabs button{font:500 13.5px var(--mono);color:var(--fg-2);background:var(--panel);border:1px solid var(--line-2);border-radius:8px;padding:9px 14px;cursor:pointer;min-height:40px}'+
  '#opiniones .op-tabs button[aria-pressed="true"]{color:var(--bg);background:var(--cyan);border-color:var(--cyan)}'+
  '#opiniones .op-list{list-style:none;margin:14px 0 0;padding:0;display:grid;gap:12px}'+
  '#opiniones .op-list li{padding:16px 18px;border:1px solid var(--line);border-radius:12px;background:var(--bg-2)}'+
  '#opiniones .op-hd{display:flex;flex-wrap:wrap;gap:6px 12px;align-items:center;justify-content:space-between}'+
  '#opiniones .op-who{font-weight:600;color:var(--fg)}'+
  '#opiniones .op-meta{font:400 12.5px var(--mono);color:var(--dim);margin-top:2px}'+
  '#opiniones .op-txt{margin:10px 0 0;color:var(--fg-2);white-space:pre-line;overflow-wrap:anywhere}'+
  '#opiniones .op-empty{margin:14px 0 0;padding:18px;border:1px dashed var(--line-2);border-radius:12px;color:var(--dim)}'+
  '#opiniones .ay-form h3{margin:0;font-size:22px}'+
  '#opiniones .op-note{margin:-6px 0 0;font-size:14px;color:var(--dim)}'+
  '#opiniones fieldset{border:0;margin:0;padding:0;display:grid;gap:6px;min-width:0}'+
  '#opiniones legend{padding:0;font-size:16.5px;color:var(--fg-2);margin-bottom:6px}'+
  '#opiniones .op-rate{display:inline-flex;flex-direction:row-reverse;justify-content:flex-end;gap:2px}'+
  '#opiniones .op-rate input{position:absolute;opacity:0;width:1px;height:1px}'+
  '#opiniones .op-rate label{display:block;font-size:34px;line-height:1;color:var(--line-2);cursor:pointer;padding:2px 3px;transition:color .15s}'+
  '#opiniones .op-rate label:hover,#opiniones .op-rate label:hover~label,#opiniones .op-rate input:checked~label{color:var(--amber)}'+
  '#opiniones .op-rate input:focus-visible+label{outline:2px solid var(--amber);outline-offset:2px;border-radius:4px}'+
  '#opiniones .op-hp{position:absolute;left:-9999px;width:1px;height:1px;opacity:0;overflow:hidden}'+
  '#opiniones .op-cnt{justify-self:end;font:400 12px var(--mono);color:var(--dim);margin-top:-8px}';
  var st=document.createElement('style'); st.textContent=css; document.head.appendChild(st);

  function stars(n){ var r=Math.round(n),s=''; for(var i=1;i<=5;i++) s+= i<=r?'★':'<i>★</i>'; return '<span class="stars" role="img" aria-label="'+T.star(Math.round(n*10)/10)+'">'+s+'</span>'; }
  function el(tag,cls,txt){ var e=document.createElement(tag); if(cls)e.className=cls; if(txt!=null)e.textContent=txt; return e; }

  var appOpts=APPS.map(function(a){return '<option value="'+a.id+'">'+a.name+'</option>';}).join('');
  var rate=''; for(var i=5;i>=1;i--) rate+='<input type="radio" name="estrellas" id="op-r'+i+'" value="'+i+'"><label for="op-r'+i+'" title="'+T.star(i)+'"><span aria-hidden="true">★</span><span class="op-hp">'+T.star(i)+'</span></label>';

  box.innerHTML=
    '<span class="op-tag">'+T.tag+'</span>'+
    '<h2>'+T.h+'</h2>'+
    '<p class="op-intro">'+T.intro+'</p>'+
    '<div class="op-grid">'+
      '<div><div class="op-sum" id="op-sum"></div>'+
        '<div class="op-tabs" id="op-tabs" role="group"></div>'+
        '<div id="op-out" aria-live="polite"></div></div>'+
      '<form class="ay-form" id="op-form" novalidate>'+
        '<h3>'+T.fTitle+'</h3><p class="op-note">'+T.note+'</p>'+
        '<label>'+T.fName+'<input name="nombre" maxlength="40" autocomplete="nickname"></label>'+
        '<label>'+T.fApp+'<select name="app">'+appOpts+'</select></label>'+
        '<fieldset><legend>'+T.fStars+'</legend><div class="op-rate">'+rate+'</div></fieldset>'+
        '<label>'+T.fText+'<textarea name="texto" rows="5" maxlength="800" required placeholder="'+T.fPh+'"></textarea></label>'+
        '<span class="op-cnt" id="op-cnt">0/800</span>'+
        '<input type="checkbox" name="botcheck" class="op-hp" tabindex="-1" autocomplete="off" aria-hidden="true">'+
        '<label class="ay-ok"><input type="checkbox" name="acepto" required><span>'+T.fOk+'</span></label>'+
        '<div class="h-captcha" data-sitekey="'+HC_SITEKEY+'" data-theme="dark"'+(window.innerWidth<440?' data-size="compact"':'')+' style="margin:4px 0 12px;min-height:78px"></div>'+
        '<button class="btn pri" type="submit">'+T.send+'</button>'+
        '<p class="ay-msg" id="op-msg" aria-live="polite"></p>'+
      '</form>'+
    '</div>';

  /* ---------- lista pública ---------- */
  var list=[], filter='all';
  var sum=box.querySelector('#op-sum'), tabs=box.querySelector('#op-tabs'), out=box.querySelector('#op-out');
  function appName(id){ for(var i=0;i<APPS.length;i++) if(APPS[i].id===id) return APPS[i].name; return id; }
  function fmt(d){ try{ return new Date(d+'T12:00:00').toLocaleDateString(T.locale,{day:'numeric',month:'long',year:'numeric'}); }catch(e){ return d; } }
  function render(){
    sum.innerHTML='';
    APPS.forEach(function(a){
      var mine=list.filter(function(o){return o.app===a.id;}), n=mine.length;
      var avg=n?mine.reduce(function(s,o){return s+o.estrellas;},0)/n:0;
      var c=el('div','op-s'); c.appendChild(el('b',null,a.name));
      var line=el('div');
      line.innerHTML=n?'<span class="op-avg">'+avg.toFixed(1).replace('.',EN?'.':',')+'</span>'+stars(avg):stars(0);
      c.appendChild(line); c.appendChild(el('small',null,T.count(n)));
      sum.appendChild(c);
    });
    tabs.innerHTML='';
    [{id:'all',name:T.all}].concat(APPS).forEach(function(a){
      var b=el('button',null,a.name); b.type='button'; b.setAttribute('aria-pressed',String(filter===a.id));
      b.addEventListener('click',function(){ filter=a.id; render(); });
      tabs.appendChild(b);
    });
    var shown=list.filter(function(o){return filter==='all'||o.app===filter;});
    out.innerHTML='';
    if(!shown.length){ out.appendChild(el('p','op-empty',filter==='all'?T.none:T.noneApp)); return; }
    var ul=el('ul','op-list');
    shown.forEach(function(o){
      var li=el('li'), hd=el('div','op-hd'), who=el('div');
      who.appendChild(el('div','op-who',o.nombre||T.anon));
      who.appendChild(el('div','op-meta',appName(o.app)+(o.fecha?' · '+fmt(o.fecha):'')));
      hd.appendChild(who); var s=el('span'); s.innerHTML=stars(o.estrellas); hd.appendChild(s);
      li.appendChild(hd); li.appendChild(el('p','op-txt',o.texto)); ul.appendChild(li);
    });
    out.appendChild(ul);
  }
  function valid(o){ return o&&typeof o.texto==='string'&&o.texto.trim()&&APPS.some(function(a){return a.id===o.app;})&&o.estrellas>=1&&o.estrellas<=5; }
  render();
  /* Tolera comas de más o de menos entre opiniones, para poder pegarlas a mano sin preocuparse. */
  function parse(t){
    t=t.replace(/}\s*(?=\s*{)/g,'},').replace(/,(\s*[\]}])/g,'$1');
    return JSON.parse(t);
  }
  fetch(DATA+'?t='+Date.now(),{cache:'no-store'}).then(function(r){return r.text();}).then(function(t){ var j=parse(t);
    list=((j&&j.opiniones)||[]).filter(valid).map(function(o){o.estrellas=Math.round(o.estrellas);return o;})
      .sort(function(a,b){return String(b.fecha||'').localeCompare(String(a.fecha||''));});
    render();
  }).catch(function(){});

  /* ---------- formulario ---------- */
  var f=box.querySelector('#op-form'), msg=box.querySelector('#op-msg'), cnt=box.querySelector('#op-cnt');
  f.texto.addEventListener('input',function(){ cnt.textContent=f.texto.value.length+'/800'; });
  f.addEventListener('submit',function(e){
    e.preventDefault(); msg.className='ay-msg';
    var est=(f.querySelector('input[name=estrellas]:checked')||{}).value;
    if(!est||!f.texto.value.trim()||!f.acepto.checked){ msg.className='ay-msg err'; msg.textContent=T.eFill; return; }
    if(f.botcheck.checked) return;
    var cap=(window.hcaptcha&&hcaptcha.getResponse())||'';
    if(!cap){ msg.className='ay-msg err'; msg.textContent=window.hcaptcha?T.eCap:T.eCapOff; return; }
    var d=new Date(), hoy=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
    var o={app:f.app.value,nombre:f.nombre.value.trim().slice(0,40),estrellas:+est,texto:f.texto.value.trim().slice(0,800),fecha:hoy};
    var estrellas='★★★★★'.slice(0,o.estrellas)+'☆☆☆☆☆'.slice(0,5-o.estrellas);
    var b=f.querySelector('button[type=submit]'); b.disabled=true; msg.textContent=T.sending;
    fetch('https://api.web3forms.com/submit',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},
      body:JSON.stringify({access_key:W3F_KEY,'h-captcha-response':cap,
        subject:'Nueva opinión · '+appName(o.app)+' · '+estrellas,from_name:'hugogonzalezgarcia.es · opiniones',
        laboratorio:appName(o.app),valoracion:estrellas+' ('+o.estrellas+'/5)',nombre:o.nombre||'(anónimo)',opinion:o.texto,
        pagina:EN?'inglés':'español',
        como_publicarla:'Si la apruebas, abre '+EDIT+', pega la línea de abajo en una línea nueva justo debajo de "opiniones": [ y pulsa Commit changes. No hace falta poner ni quitar comas. Si no la apruebas, no hagas nada: no se publica sola.',
        linea_para_publicar:JSON.stringify(o)+','})})
    .then(function(r){return r.json();}).then(function(j){
      if(!j.success) throw 0;
      f.reset(); cnt.textContent='0/800'; msg.className='ay-msg ok'; msg.textContent=T.sent;
    }).catch(function(){ msg.className='ay-msg err'; msg.textContent=T.eSend; })
    .finally(function(){ b.disabled=false; if(window.hcaptcha) hcaptcha.reset(); });
  });
})();
