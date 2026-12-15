/* Consentimiento de cookies · hugogonzalezgarcia.es
   La web no usa cookies propias ni analítica. El único servicio que puede dejar cookies
   es hCaptcha (antibots del formulario), así que solo se carga si el visitante lo permite.
   La elección se guarda en localStorage («hgg-consent») y se puede cambiar desde el pie. */
(function(){
  var KEY='hgg-consent', VER=1;
  var EN=(document.documentElement.lang||'').slice(0,2)==='en';
  var T=EN?{
    title:'Cookies',
    text:'This site uses no cookies of its own and no analytics. The contact and review forms use <b>hCaptcha</b> to stop spam bots, and hCaptcha may set third-party cookies. Do you allow it?',
    accept:'Allow',reject:'Reject',config:'Settings',
    pTitle:'Cookie settings',
    nec:'Strictly necessary',necD:'Remembers this choice in your browser (local storage). It is not a cookie and it is never sent anywhere.',always:'Always on',
    hc:'hCaptcha (contact and review forms)',hcD:'Checks that whoever sends the form is a person. It is only loaded if you allow it, and it receives your IP address and technical data from your browser.',
    save:'Save',more:'More information',policy:'/en/privacy/#cookies',
    gate:'To send the form you need the hCaptcha check, which may set third-party cookies.',gateBtn:'Enable the check',
    link:'Cookies',hl:'en'
  }:{
    title:'Cookies',
    text:'Esta web no usa cookies propias ni analítica. Los formularios de contacto y de opiniones usan <b>hCaptcha</b> para frenar a los bots, y hCaptcha puede usar cookies de terceros. ¿Lo permites?',
    accept:'Permitir',reject:'Rechazar',config:'Configurar',
    pTitle:'Configuración de cookies',
    nec:'Estrictamente necesarias',necD:'Recuerda esta elección en tu navegador (almacenamiento local). No es una cookie y no se envía a ningún sitio.',always:'Siempre activas',
    hc:'hCaptcha (formularios de contacto y opiniones)',hcD:'Comprueba que quien envía el formulario es una persona. Solo se carga si lo permites, y recibe tu dirección IP y datos técnicos de tu navegador.',
    save:'Guardar',more:'Más información',policy:'/privacidad/#cookies',
    gate:'Para enviar el formulario hace falta la verificación de hCaptcha, que puede usar cookies de terceros.',gateBtn:'Activar verificación',
    link:'Cookies',hl:'es'
  };
  function get(){try{var c=JSON.parse(localStorage.getItem(KEY));return c&&c.v===VER?c:null;}catch(e){return null;}}
  function set(hc){var prev=get();try{localStorage.setItem(KEY,JSON.stringify({v:VER,hcaptcha:!!hc,t:new Date().toISOString()}));}catch(e){}
    if(prev&&prev.hcaptcha&&!hc&&window.hcaptcha){location.reload();return;}apply();}
  function allowed(){var c=get();return !!(c&&c.hcaptcha);}

  /* ---------- hCaptcha solo con permiso ---------- */
  var loaded=false;
  function loadCaptcha(){
    if(loaded)return;loaded=true;
    document.querySelectorAll('.hc-gate').forEach(function(g){g.remove();});
    document.querySelectorAll('.h-captcha').forEach(function(h){h.hidden=false;});
    var s=document.createElement('script');s.src='https://js.hcaptcha.com/1/api.js?hl='+T.hl;s.async=true;s.defer=true;document.head.appendChild(s);
  }
  function gate(){
    document.querySelectorAll('.h-captcha').forEach(function(h){
      if(h.previousElementSibling&&h.previousElementSibling.classList.contains('hc-gate'))return;
      h.hidden=true;
      var g=document.createElement('div');g.className='hc-gate';
      g.innerHTML='<p>'+T.gate+'</p><button type="button" class="btn">'+T.gateBtn+'</button>';
      g.querySelector('button').addEventListener('click',function(){set(true);});
      h.parentNode.insertBefore(g,h);
    });
  }
  function apply(){
    if(!document.querySelector('.h-captcha'))return;
    if(allowed())loadCaptcha();else gate();
  }

  /* ---------- aviso y panel ---------- */
  var bn;
  var back=null;
  function closeBanner(){if(bn){bn.remove();bn=null;if(back&&back.focus)back.focus();back=null;}}
  function banner(){
    if(bn)return;
    back=document.activeElement;
    bn=document.createElement('div');bn.className='ck-bar';bn.setAttribute('role','dialog');bn.setAttribute('aria-modal','true');bn.setAttribute('aria-label',T.title);bn.tabIndex=-1;
    bn.innerHTML='<p><b class="ck-t">'+T.title+'</b> '+T.text+' <a href="'+T.policy+'">'+T.more+'</a></p>'+
      '<div class="ck-acts"><button type="button" class="btn" data-ck="config">'+T.config+'</button><button type="button" class="btn" data-ck="reject">'+T.reject+'</button><button type="button" class="btn" data-ck="accept">'+T.accept+'</button></div>';
    bn.addEventListener('click',function(e){var b=e.target.closest('[data-ck]');if(!b)return;
      var a=b.dataset.ck;if(a==='accept'){set(true);closeBanner();}else if(a==='reject'){set(false);closeBanner();}else panel();});
    bn.addEventListener('keydown',function(e){
      if(e.key==='Escape'){closeBanner();return;}
      if(e.key==='Tab'){var f=bn.querySelectorAll('a,button'),first=f[0],last=f[f.length-1];   /* el foco no sale del aviso */
        if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
        else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}
    });
    document.body.appendChild(bn);
    var ok=bn.querySelector('[data-ck="accept"]');setTimeout(function(){if(ok&&bn)ok.focus();},0);
  }
  var dl;
  function panel(){
    if(!dl){
      dl=document.createElement('dialog');dl.className='ck-dlg';dl.setAttribute('aria-label',T.pTitle);
      dl.innerHTML='<div class="vw"><header><span>'+T.pTitle+'</span><button class="x" type="button" data-x>✕</button></header><div class="ck-body">'+
        '<div class="ck-row"><div><b>'+T.nec+'</b><p>'+T.necD+'</p></div><span class="ck-on">'+T.always+'</span></div>'+
        '<label class="ck-row"><div><b>'+T.hc+'</b><p>'+T.hcD+'</p></div><input type="checkbox" class="ck-sw" id="ck-hc"></label>'+
        '<div class="ck-ft"><a href="'+T.policy+'">'+T.more+'</a><span><button type="button" class="btn" data-ck="reject">'+T.reject+'</button> <button type="button" class="btn pri" data-ck="save">'+T.save+'</button></span></div></div></div>';
      dl.addEventListener('click',function(e){
        if(e.target===dl||e.target.closest('[data-x]')){dl.close();return;}
        var b=e.target.closest('[data-ck]');if(!b)return;
        set(b.dataset.ck==='save'?dl.querySelector('#ck-hc').checked:false);closeBanner();dl.close();
      });
      document.body.appendChild(dl);
    }
    dl.querySelector('#ck-hc').checked=allowed();
    if(dl.showModal)dl.showModal();else dl.setAttribute('open','');
  }
  window.hggCookies=panel;

  function init(){
    apply();
    document.querySelectorAll('[data-cookies]').forEach(function(a){a.addEventListener('click',function(e){e.preventDefault();panel();});});
    /* Sin consentimiento no se carga nada de terceros, así que el aviso no aparece al entrar:
       solo cuando alguien empieza a usar un formulario que necesita hCaptcha. */
    if(!get())document.querySelectorAll('form').forEach(function(f){
      if(!f.querySelector('.h-captcha'))return;
      f.addEventListener('focusin',function once(){f.removeEventListener('focusin',once);if(!get())banner();});
    });
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
