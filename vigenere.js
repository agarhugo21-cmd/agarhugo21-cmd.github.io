/* Cifrador Vigenère del proyecto de Seguridad (letras A-Z; el resto se deja igual y no consume clave) */
(function(){
  var t=document.getElementById('vg-txt'),k=document.getElementById('vg-key'),o=document.getElementById('vg-out');
  if(!t||!k||!o)return;
  var EN=(document.documentElement.lang||'').slice(0,2)==='en';
  function norm(s){return s.normalize('NFD').replace(/[̀-ͯ]/g,'').toUpperCase();}
  function run(dir){
    var key=norm(k.value).replace(/[^A-Z]/g,'');
    if(!key){o.textContent=EN?'Type a key made of letters.':'Escribe una clave con letras.';return;}
    var j=0,out='',txt=norm(t.value);
    for(var i=0;i<txt.length;i++){var c=txt.charCodeAt(i);
      if(c>=65&&c<=90){var s=key.charCodeAt(j%key.length)-65;out+=String.fromCharCode((c-65+dir*s+26)%26+65);j++;}
      else out+=txt[i];}
    o.textContent=out;
  }
  document.querySelectorAll('[data-vg]').forEach(function(b){b.addEventListener('click',function(){run(b.dataset.vg==='enc'?1:-1);});});
})();
