/* Opiniones públicas de las apps · hugogonzalezgarcia.es
   Usa giscus (https://giscus.app): cada app tiene su propio hilo en GitHub Discussions del
   repositorio de la web. Leer es público; para opinar o reaccionar hace falta cuenta de GitHub.
   giscus solo se carga cuando el visitante pulsa «Ver opiniones»; la elección se recuerda en
   localStorage («hgg-opiniones») para no volver a preguntar. */
(function(){
  var CFG={
    repo:'agarhugo21-cmd/agarhugo21-cmd.github.io',
    repoId:'R_kgDOV84rig',
    category:'Announcements',
    categoryId:'DIC_kwDOV84ris4DNhef'
  };
  var KEY='hgg-opiniones';
  var box=document.getElementById('opiniones'); if(!box) return;
  var EN=(document.documentElement.lang||'').slice(0,2)==='en';
  var APPS=[
    {term:'Opiniones · Laboratorio Formacion.local',name:'Laboratorio Formacion.local'},
    {term:'Opiniones · Laboratorio ACL',name:'Laboratorio ACL'}
  ];
  var T=EN?{
    tag:'FEEDBACK',h:'What people think of the apps',
    intro:'Have you used one of the labs? Tell others how it went: what helped you, what you would improve or what is missing. Reviews are public and anyone can read them.',
    how:'To write a review or react with an emoji you sign in with your <b>GitHub</b> account. Reviews are saved in this website\'s public GitHub repository.',
    gate:'Reviews are loaded from <b>giscus</b> and <b>GitHub</b>, which will receive your IP address and technical data from your browser.',
    btn:'Show reviews',more:'Privacy',policy:'/en/privacy/#opiniones',
    soon:'Reviews will be available very soon.',
    tab:'Reviews for',lang:'en'
  }:{
    tag:'OPINIONES',h:'Qué opina la gente de las apps',
    intro:'¿Has usado alguno de los laboratorios? Cuenta a los demás qué tal te ha ido: qué te ha servido, qué mejorarías o qué echas en falta. Las opiniones son públicas y cualquiera puede leerlas.',
    how:'Para escribir una opinión o reaccionar con un emoji se entra con una cuenta de <b>GitHub</b>. Las opiniones se guardan en el repositorio público de esta web en GitHub.',
    gate:'Las opiniones se cargan desde <b>giscus</b> y <b>GitHub</b>, que recibirán tu dirección IP y datos técnicos de tu navegador.',
    btn:'Ver opiniones',more:'Privacidad',policy:'/privacidad/#opiniones',
    soon:'Las opiniones estarán disponibles muy pronto.',
    tab:'Opiniones de',lang:'es'
  };

  var css=''+
  '#opiniones{margin-top:56px;padding-top:40px;border-top:1px solid var(--line)}'+
  '#opiniones .op-tag{display:inline-block;font:600 12px var(--mono);letter-spacing:.08em;color:var(--cyan);border:1px solid var(--cyan-deep);border-radius:6px;padding:5px 10px}'+
  '#opiniones h2{margin:14px 0 8px;font:600 clamp(24px,3.2vw,32px)/1.2 var(--body);color:var(--fg)}'+
  '#opiniones .op-intro{color:var(--fg-2);max-width:70ch;margin:0 0 6px}'+
  '#opiniones .op-how{color:var(--dim);font-size:14.5px;max-width:70ch;margin:0}'+
  '#opiniones .op-how b,#opiniones .op-gate b{color:var(--fg-2);font-weight:600}'+
  '#opiniones .op-tabs{display:flex;flex-wrap:wrap;gap:8px;margin:22px 0 0}'+
  '#opiniones .op-tabs button{font:500 13.5px var(--mono);color:var(--fg-2);background:var(--panel);border:1px solid var(--line-2);border-radius:8px;padding:9px 14px;cursor:pointer}'+
  '#opiniones .op-tabs button[aria-selected="true"]{color:var(--bg);background:var(--cyan);border-color:var(--cyan)}'+
  '#opiniones .op-panel{margin-top:14px;padding:18px 20px;border:1px solid var(--line);border-radius:12px;background:var(--bg-2);min-height:120px}'+
  '#opiniones .op-gate{display:flex;flex-wrap:wrap;gap:14px 18px;align-items:center;justify-content:space-between}'+
  '#opiniones .op-gate p{margin:0;color:var(--fg-2);font-size:14.5px;max-width:60ch}'+
  '#opiniones .op-gate a{font-size:13px}'+
  '#opiniones .op-soon{margin:0;color:var(--dim);font:500 14px var(--mono)}'+
  '#opiniones .giscus{min-height:160px}';
  var st=document.createElement('style'); st.textContent=css; document.head.appendChild(st);

  var ready=CFG.categoryId.indexOf('__')!==0;
  var cur=0;
  var tabs=APPS.map(function(a,i){
    return '<button type="button" role="tab" id="op-t'+i+'" aria-controls="op-panel" aria-selected="'+(i===0)+'" aria-label="'+T.tab+' '+a.name+'">'+a.name+'</button>';
  }).join('');
  box.innerHTML=
    '<span class="op-tag">'+T.tag+'</span>'+
    '<h2>'+T.h+'</h2>'+
    '<p class="op-intro">'+T.intro+'</p>'+
    '<p class="op-how">'+T.how+'</p>'+
    '<div class="op-tabs" role="tablist">'+tabs+'</div>'+
    '<div class="op-panel" id="op-panel" role="tabpanel" aria-labelledby="op-t0"></div>';
  var panel=box.querySelector('#op-panel');

  function allowed(){ try{return localStorage.getItem(KEY)==='1';}catch(e){return false;} }
  function remember(){ try{localStorage.setItem(KEY,'1');}catch(e){} }

  function gate(){
    if(!ready){ panel.innerHTML='<p class="op-soon">'+T.soon+'</p>'; return; }
    panel.innerHTML='<div class="op-gate"><p>'+T.gate+' <a href="'+T.policy+'">'+T.more+'</a></p>'+
      '<button type="button" class="btn pri">'+T.btn+'</button></div>';
    panel.querySelector('button').addEventListener('click',function(){ remember(); load(); });
  }

  function load(){
    panel.innerHTML='';
    var s=document.createElement('script');
    s.src='https://giscus.app/client.js';
    var attrs={
      'data-repo':CFG.repo,'data-repo-id':CFG.repoId,
      'data-category':CFG.category,'data-category-id':CFG.categoryId,
      'data-mapping':'specific','data-term':APPS[cur].term,'data-strict':'1',
      'data-reactions-enabled':'1','data-emit-metadata':'0',
      'data-input-position':'top','data-theme':'transparent_dark',
      'data-lang':T.lang,'data-loading':'lazy'
    };
    for(var k in attrs) s.setAttribute(k,attrs[k]);
    s.crossOrigin='anonymous'; s.async=true;
    panel.appendChild(s);
  }

  function show(){ (ready&&allowed())?load():gate(); }

  box.querySelectorAll('.op-tabs button').forEach(function(b,i){
    b.addEventListener('click',function(){
      if(i===cur) return;
      cur=i;
      box.querySelectorAll('.op-tabs button').forEach(function(x,j){x.setAttribute('aria-selected',String(j===i));});
      panel.setAttribute('aria-labelledby','op-t'+i);
      show();
    });
  });
  show();
})();
