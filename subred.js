/* Calculadora de subredes IPv4 · hugogonzalezgarcia.es
   Funciona entera en el navegador: no envía nada a ningún servidor.
   window.Subred.calc('192.168.10.37/26') devuelve los datos de la subred o lanza un Error con el motivo. */
(function(){
  var EN=(document.documentElement.lang||'').slice(0,2)==='en';
  var T=EN?{
    bad:'Write an IPv4 address with a prefix (192.168.10.0/26) or with a mask (192.168.10.0 255.255.255.192).',
    ip:'The address is not valid: each of the 4 parts must be a number from 0 to 255.',
    pre:'The prefix must be a number from 0 to 32.',
    mask:'That mask is not valid: its ones must be contiguous (for example 255.255.255.192).',
    priv:'Private (RFC 1918)',pub:'Public',loop:'Loopback',link:'Link-local (APIPA)',cgn:'Shared (CGNAT, RFC 6598)',multi:'Multicast',res:'Reserved',zero:'This network',
    p2p:'point-to-point link (RFC 3021)',single:'single host'
  }:{
    bad:'Escribe una IPv4 con prefijo (192.168.10.0/26) o con máscara (192.168.10.0 255.255.255.192).',
    ip:'La dirección no es válida: cada una de las 4 partes debe ser un número de 0 a 255.',
    pre:'El prefijo debe ser un número de 0 a 32.',
    mask:'Esa máscara no es válida: sus unos tienen que ir seguidos (por ejemplo 255.255.255.192).',
    priv:'Privada (RFC 1918)',pub:'Pública',loop:'Loopback',link:'Enlace local (APIPA)',cgn:'Compartida (CGNAT, RFC 6598)',multi:'Multidifusión',res:'Reservada',zero:'Esta red',
    p2p:'enlace punto a punto (RFC 3021)',single:'un solo equipo'
  };
  function toInt(s){
    var p=String(s).trim().split('.');
    if(p.length!==4)return null;
    var n=0;
    for(var i=0;i<4;i++){if(!/^\d{1,3}$/.test(p[i]))return null;var v=+p[i];if(v>255)return null;n=n*256+v;}
    return n>>>0;
  }
  function toIp(n){return [n>>>24,(n>>>16)&255,(n>>>8)&255,n&255].join('.');}
  function bin(n){var s=(n>>>0).toString(2);while(s.length<32)s='0'+s;return s.slice(0,8)+'.'+s.slice(8,16)+'.'+s.slice(16,24)+'.'+s.slice(24);}
  function maskFromPrefix(p){return p===0?0:(0xFFFFFFFF<<(32-p))>>>0;}
  function prefixFromMask(m){
    for(var p=0;p<=32;p++)if(maskFromPrefix(p)===m)return p;
    return -1;
  }
  function kind(ip){
    var a=ip>>>24,b=(ip>>>16)&255;
    if(a===10||(a===172&&b>=16&&b<=31)||(a===192&&b===168))return T.priv;
    if(a===127)return T.loop;
    if(a===169&&b===254)return T.link;
    if(a===100&&b>=64&&b<=127)return T.cgn;
    if(a>=224&&a<=239)return T.multi;
    if(a>=240)return T.res;
    if(a===0)return T.zero;
    return T.pub;
  }
  function cls(ip){var a=ip>>>24;return a<128?'A':a<192?'B':a<224?'C':a<240?'D':'E';}
  function calc(txt){
    var s=String(txt||'').trim().replace(/\s+/g,' '),ipTxt,p;
    var m=s.match(/^(\S+)\s*\/\s*(\d{1,2})$/);
    if(m){ipTxt=m[1];p=+m[2];if(p>32)throw new Error(T.pre);}
    else{
      m=s.match(/^(\S+)\s+(\S+)$/);
      if(!m)throw new Error(T.bad);
      ipTxt=m[1];var mk=toInt(m[2]);if(mk===null)throw new Error(T.ip);
      p=prefixFromMask(mk);if(p<0)throw new Error(T.mask);
    }
    var ip=toInt(ipTxt);if(ip===null)throw new Error(T.ip);
    var mask=maskFromPrefix(p),wild=(~mask)>>>0,net=(ip&mask)>>>0,bc=(net|wild)>>>0,total=Math.pow(2,32-p);
    var first,last,hosts,note='';
    if(p===32){first=last=net;hosts=1;note=T.single;}
    else if(p===31){first=net;last=bc;hosts=2;note=T.p2p;}
    else{first=net+1;last=bc-1;hosts=total-2;}
    return {ip:toIp(ip),prefix:p,mask:toIp(mask),wildcard:toIp(wild),network:toIp(net),broadcast:toIp(bc),
      first:toIp(first),last:toIp(last),hosts:hosts,total:total,cls:cls(ip),kind:kind(ip),note:note,
      binIp:bin(ip),binMask:bin(mask),binNet:bin(net)};
  }
  window.Subred={calc:calc,toInt:toInt,toIp:toIp};

  /* ---------- interfaz de la página Herramientas ---------- */
  var f=document.getElementById('sn-form');if(!f)return;
  var inp=document.getElementById('sn-in'),out=document.getElementById('sn-out'),err=document.getElementById('sn-err');
  function esc(x){return String(x).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
  var L=EN?{net:'Network address',bc:'Broadcast',first:'First usable host',last:'Last usable host',hosts:'Usable hosts',mask:'Subnet mask',wild:'Wildcard mask',
      pre:'Prefix',cls:'Class',kind:'Type',bin:'In binary',bip:'Address',bmask:'Mask',bnet:'Network',cisco:'Ready to paste on Cisco IOS',acl:'ACL',ospf:'OSPF',dhcp:'DHCP pool',copy:'Copy',copied:'Copied',
      of:'of'}
    :{net:'Dirección de red',bc:'Broadcast',first:'Primer host',last:'Último host',hosts:'Hosts útiles',mask:'Máscara',wild:'Wildcard',
      pre:'Prefijo',cls:'Clase',kind:'Tipo',bin:'En binario',bip:'Dirección',bmask:'Máscara',bnet:'Red',cisco:'Listo para pegar en Cisco IOS',acl:'ACL',ospf:'OSPF',dhcp:'Pool DHCP',copy:'Copiar',copied:'Copiado',
      of:'de'};
  function fmt(n){return n.toLocaleString(EN?'en-GB':'es-ES');}
  function binHtml(b,p){ // bits de red resaltados
    var o='',k=0;for(var i=0;i<b.length;i++){var ch=b[i];if(ch==='.'){o+='.';continue;}o+=(k<p?'<b>'+ch+'</b>':'<i>'+ch+'</i>');k++;}return o;
  }
  function render(){
    err.textContent='';
    var r;try{r=calc(inp.value);}catch(e){out.hidden=true;err.textContent=e.message;return;}
    var rows=[[L.net,r.network+'/'+r.prefix],[L.bc,r.broadcast],[L.first,r.first],[L.last,r.last],
      [L.hosts,fmt(r.hosts)+(r.note?' · '+r.note:'')+' <span class="sn-dim">('+fmt(r.total)+' '+L.of+' '+(EN?'addresses':'direcciones')+')</span>'],
      [L.mask,r.mask],[L.wild,r.wildcard],[L.pre,'/'+r.prefix],[L.cls,r.cls],[L.kind,r.kind]];
    var dhcp=r.prefix<=30?'ip dhcp pool LAN\n network '+r.network+' '+r.mask+'\n default-router '+r.first:'';
    var cfg='access-list 10 permit '+r.network+' '+r.wildcard+'\nrouter ospf 1\n network '+r.network+' '+r.wildcard+' area 0'+(dhcp?'\n'+dhcp:'');
    out.innerHTML='<table class="sn-t"><tbody>'+rows.map(function(x){return '<tr><th scope="row">'+x[0]+'</th><td><code>'+x[1]+'</code></td></tr>';}).join('')+'</tbody></table>'+
      '<h3>'+L.bin+'</h3><div class="sn-bin"><span>'+L.bip+'</span><code>'+binHtml(r.binIp,r.prefix)+'</code><span>'+L.bmask+'</span><code>'+binHtml(r.binMask,r.prefix)+'</code><span>'+L.bnet+'</span><code>'+binHtml(r.binNet,r.prefix)+'</code></div>'+
      '<h3>'+L.cisco+'</h3><div class="sn-cfg"><pre class="code" id="sn-cfg">'+esc(cfg)+'</pre><button class="btn" type="button" id="sn-copy">'+L.copy+'</button></div>';
    out.hidden=false;
    document.getElementById('sn-copy').onclick=function(){var b=this;
      if(navigator.clipboard)navigator.clipboard.writeText(cfg).then(function(){b.textContent=L.copied;setTimeout(function(){b.textContent=L.copy;},1600);});};
    try{history.replaceState(null,'','#'+encodeURIComponent(inp.value.trim()));}catch(e){}
  }
  f.addEventListener('submit',function(e){e.preventDefault();render();});
  [].forEach.call(document.querySelectorAll('[data-sn]'),function(b){b.addEventListener('click',function(){inp.value=b.getAttribute('data-sn');render();});});
  var h=decodeURIComponent(location.hash.slice(1)||'');
  inp.value=/^[\d. /]+$/.test(h)&&h?h:'192.168.10.37/26';render();
})();
