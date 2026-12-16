/* ios.js — CLI de Cisco IOS simulada para practicar ACL (sin DOM) */
var IOS = (function () {
  var NN = (typeof N !== 'undefined') ? N : require('./net.js');
  function E(k, i, msg) { this.k = k; this.i = i; this.msg = msg; }
  function tok(line) { var r = [], re = /\S+/g, m; while ((m = re.exec(line))) r.push({ t: m[0], i: m.index }); return r; }
  function kw(t, list) {
    t = String(t).toLowerCase();
    if (list.indexOf(t) >= 0) return t;
    var m = list.filter(function (k) { return k.indexOf(t) === 0; });
    return m.length === 1 ? m[0] : m.length > 1 ? '?amb' : null;
  }
  function K(T, i, list) {
    if (i >= T.length) throw new E('inc', i);
    var k = kw(T[i].t, list);
    if (k === '?amb') throw new E('amb', i);
    if (!k) throw new E('inv', i);
    return k;
  }
  var PROMPT = { user: '>', priv: '#', config: '(config)#', 'if': '(config-if)#', subif: '(config-subif)#', line: '(config-line)#', std: '(config-std-nacl)#', ext: '(config-ext-nacl)#', v6: '(config-ipv6-acl)#' };
  var CFG = ['access-list', 'no', 'ip', 'ipv6', 'interface', 'line', 'hostname', 'end', 'exit', 'do'];
  var HELP = {
    user: [['enable', 'Pasar al modo privilegiado'], ['show', 'Ver información (show access-lists…)'], ['exit', 'Salir']],
    priv: [['configure terminal', 'Entrar en configuración global'], ['show access-lists', 'Ver las ACL y sus coincidencias'], ['show running-config', 'Ver la configuración'], ['show ip interface [brief]', 'Ver qué ACL hay en cada interfaz'], ['clear access-list counters', 'Poner a cero los contadores'], ['copy running-config startup-config', 'Guardar'], ['disable', 'Volver a modo usuario']],
    config: [['access-list <nº> permit|deny …', 'ACL numerada (1-99 estándar, 100-199 extendida)'], ['ip access-list standard|extended <nombre>', 'ACL con nombre'], ['ipv6 access-list <nombre>', 'ACL IPv6'], ['interface <nombre>', 'Entrar en una interfaz (vlan 10, g0/0/0.2…)'], ['line vty 0 4', 'Líneas de acceso remoto'], ['no …', 'Borrar algo'], ['do <comando>', 'Ejecutar un comando de modo privilegiado'], ['end / exit', 'Salir']],
    'if': [['ip access-group <acl> in|out', 'Aplicar ACL IPv4 a la interfaz'], ['ipv6 traffic-filter <acl> in|out', 'Aplicar ACL IPv6 a la interfaz'], ['no ip access-group <acl> in|out', 'Quitar la ACL'], ['exit / end', 'Salir']],
    line: [['access-class <acl> in', 'Filtrar quién entra por SSH/Telnet (IPv4)'], ['ipv6 access-class <acl> in', 'Lo mismo para IPv6'], ['no access-class <acl> in', 'Quitarla'], ['exit / end', 'Salir']],
    std: [['[sec] permit|deny <origen> [wildcard]', 'Ej.: permit 192.168.10.0 0.0.0.255'], ['remark <texto>', 'Comentario'], ['no <sec>', 'Borrar una línea'], ['exit', 'Salir']],
    ext: [['[sec] permit|deny <prot> <origen> <destino> [eq puerto]', 'Ej.: deny tcp host 10.0.0.2 any eq www'], ['remark <texto>', 'Comentario'], ['no <sec>', 'Borrar una línea'], ['exit', 'Salir']],
    v6: [['permit|deny <prot> <origen> <destino> [eq puerto]', 'Ej.: permit ipv6 2001:DB8:1::/64 any'], ['no <sec> / no permit …', 'Borrar una línea'], ['exit', 'Salir']]
  };
  HELP.subif = HELP['if'];

  function Cli(sc, devName, st, hooks) {
    this.sc = sc; this.d = NN.dev(sc, devName); this.name = devName; this.st = st;
    this.h = hooks || {}; this.mode = 'user'; this.ctx = null; this.out = [];
  }
  var P = Cli.prototype;
  P.ds = function () { return this.st.devs[this.name]; };
  P.prompt = function () { return this.ds().host + PROMPT[this.mode]; };
  P.p = function (s) { this.out.push(s); };
  P.coach = function (m, k) { if (k === 'w' && !this.quiet) this.out.push('  ↳ Aviso: ' + m); if (this.h.coach) this.h.coach(this.name + ': ' + m, k || 'i'); };
  P.changed = function () { if (this.h.change) this.h.change(); };

  P.exec = function (line) {
    this.out = [];
    var pl = this.prompt().length;
    var raw = line.replace(/\s+$/, '');
    if (!raw.trim()) return '';
    if (/\?$/.test(raw)) { this.help(raw.slice(0, -1)); return this.out.join('\n'); }
    var pipe = null, pi = raw.indexOf('|');
    if (pi > 0) { pipe = raw.slice(pi + 1).trim(); raw = raw.slice(0, pi); }
    var T = tok(raw);
    try { this.run(T, 0, pipe); }
    catch (e) {
      if (!(e instanceof E)) throw e;
      if (e.k === 'inv') { var col = e.i < T.length ? T[e.i].i : raw.length; this.p(new Array(pl + col + 1).join(' ') + '^'); this.p("% Invalid input detected at '^' marker."); }
      else if (e.k === 'inc') this.p('% Incomplete command.');
      else if (e.k === 'amb') this.p('% Ambiguous command:  "' + raw.trim() + '"');
      else this.p(e.msg);
      if (e.hint && !this.quiet) { this.p('  ↳ Ayuda: ' + e.hint); if (this.h.coach) this.h.coach(this.name + ': ' + e.hint, 'w'); }
    }
    return this.out.join('\n');
  };

  var DESC = { clear: 'Poner a cero (contadores)', copy: 'Copiar un archivo en otro', disable: 'Salir del modo privilegiado', ping: 'Enviar mensajes de eco', write: 'Guardar la configuración', interfaces: 'Estado de las interfaces', version: 'Versión del sistema', resequence: 'Renumerar las líneas de una ACL', counters: 'Contadores de coincidencias', 'startup-config': 'Configuración guardada', 'running-config': 'Configuración actual', enable: 'Pasar a modo privilegiado (#)', configure: 'Entrar en configuración', terminal: 'Configurar desde este terminal', show: 'Ver información', 'access-lists': 'Lista de ACL', 'access-list': 'Crear o ver una ACL', interface: 'Entrar en una interfaz', line: 'Líneas de consola/VTY', no: 'Borrar o desactivar', end: 'Volver a modo #', exit: 'Salir un nivel', do: 'Ejecutar un comando de modo #', ip: 'Comandos IPv4', ipv6: 'Comandos IPv6', standard: 'ACL estándar (solo origen)', extended: 'ACL extendida (origen, destino, puerto)', 'access-group': 'Aplicar una ACL a la interfaz', 'access-class': 'Aplicar una ACL a las líneas VTY', 'traffic-filter': 'Aplicar una ACL IPv6 a la interfaz', permit: 'Permitir', deny: 'Bloquear', remark: 'Comentario', any: 'Cualquier dirección', host: 'Una sola dirección', eq: 'Puerto igual a', range: 'Rango de puertos', gt: 'Puerto mayor que', lt: 'Puerto menor que', neq: 'Puerto distinto de', ip_: '', tcp: 'Protocolo TCP', udp: 'Protocolo UDP', icmp: 'Protocolo ICMP (ping)', in: 'Tráfico que entra', out: 'Tráfico que sale', vty: 'Líneas de acceso remoto (SSH/Telnet)', 'running-config': 'Configuración actual', 'startup-config': 'Configuración guardada', established: 'Solo respuestas TCP', log: 'Registrar coincidencias', echo: 'Petición de ping', 'echo-reply': 'Respuesta de ping', www: 'HTTP (80)', ftp: 'FTP control (21)', 'ftp-data': 'FTP datos (20)', telnet: 'Telnet (23)', smtp: 'Correo SMTP (25)', domain: 'DNS (53)', tftp: 'TFTP (69)', snmp: 'SNMP (161)', snmptrap: 'SNMP trap (162)', pop3: 'POP3 (110)', bootps: 'DHCP servidor (67)', bootpc: 'DHCP cliente (68)' };
  P.help = function (raw) {
    var endsSpace = /\s$/.test(raw) || raw === '';
    var W = raw.trim() ? raw.trim().split(/\s+/) : [];
    var part = endsSpace ? '' : W.pop();
    var list = this.cands(W).filter(function (k) { return k.toLowerCase().indexOf(part.toLowerCase()) === 0; });
    var self = this;
    if (!list.length) {
      var prev = (W[W.length - 1] || '').toLowerCase();
      if (prev === 'host' || /^(any)$/.test(prev) === false && (this.mode === 'std' || this.mode === 'ext' || /access-list \d/.test(raw))) this.p('  A.B.C.D   Dirección IP' + (this.mode === 'std' ? ' (y opcionalmente su wildcard)' : ' (+ wildcard, o usa host/any)'));
      else if (W.length && /^(access-group|access-class|traffic-filter)$/.test(prev)) this.p('  WORD      Nombre o número de la ACL');
      else if (/^(no )?access-list$/i.test(W.join(' ').trim()) && (this.mode === 'config')) this.p(['  <1-99>            IP standard access list', '  <100-199>         IP extended access list', '  <1300-1999>       IP standard access list (expanded range)', '  <2000-2699>       IP extended access list (expanded range)'].join('\n'));
      else this.p('  <cr>');
      return;
    }
    if (!part && W.length && !this.cands(W.slice(0, -1)).length && false) return;
    list.forEach(function (k) { self.p('  ' + (k + '                    ').slice(0, 20) + (DESC[k] || '')); });
  };

  /* ---------- autocompletar (Tab) y ayuda (?) ---------- */
  P.cands = function (W, mode) {
    mode = mode || this.mode;
    var n = W.length, w = W.map(function (x) { return x.toLowerCase(); }), self = this;
    var full = function (x, list) { var k = kw(x, list); return k && k !== '?amb' ? k : x; };
    if (mode === 'user' || mode === 'priv') {
      var top = mode === 'user' ? ['enable', 'exit', 'ping', 'show'] : ['clear', 'configure', 'copy', 'disable', 'exit', 'ping', 'show', 'write'];
      if (n === 0) return top;
      var c = full(w[0], top);
      if (c === 'configure') return n === 1 ? ['terminal'] : [];
      if (c === 'copy') return n === 1 ? ['running-config'] : n === 2 ? ['startup-config'] : [];
      if (c === 'clear') return n === 1 ? ['access-list'] : n === 2 ? ['counters'] : [];
      if (c === 'show') {
        var sh = ['access-lists', 'interfaces', 'ip', 'ipv6', 'running-config', 'startup-config', 'version'];
        if (n === 1) return mode === 'user' ? ['access-lists', 'ip', 'ipv6', 'version'] : sh;
        var s1 = full(w[1], sh);
        if (s1 === 'ip') return n === 2 ? ['access-lists', 'interface'] : n === 3 && full(w[2], ['interface']) === 'interface' ? ['brief'].concat(this.d.ifs.map(function (f) { return f.n; })) : [];
        if (s1 === 'ipv6') return n === 2 ? ['access-list', 'interface'] : [];
        if (s1 === 'access-lists' && n === 2) return Object.keys(this.ds().acls);
        if (s1 === 'running-config' && n === 2) return ['|'];
        if (w[2] === '|' && n === 3) return ['begin', 'exclude', 'include', 'section'];
      }
      return [];
    }
    var cfg = ['access-list', 'do', 'end', 'exit', 'hostname', 'interface', 'ip', 'ipv6', 'line', 'no'];
    var aclNames = Object.keys(this.ds().acls);
    if (mode === 'config') {
      if (n === 0) return cfg;
      var c0 = full(w[0], cfg);
      if (c0 === 'do') return this.cands(W.slice(1), 'priv');
      if (c0 === 'ip') return n === 1 ? ['access-list', 'routing'] : n === 2 ? ['extended', 'standard'] : n === 3 ? aclNames : [];
      if (c0 === 'ipv6') return n === 1 ? ['access-list', 'unicast-routing'] : n === 2 ? aclNames : [];
      if (c0 === 'interface') return n === 1 ? this.d.ifs.map(function (f) { return f.n; }) : [];
      if (c0 === 'line') return n === 1 ? ['console', 'vty'] : n === 2 ? (full(w[1], ['vty', 'console']) === 'vty' ? ['0'] : ['0']) : n === 3 ? ['4', '15'] : [];
      if (c0 === 'no') return n === 1 ? ['access-list', 'ip', 'ipv6'] : full(w[1], ['ip', 'ipv6']) === 'ip' ? (n === 2 ? ['access-list'] : n === 3 ? ['extended', 'standard'] : n === 4 ? aclNames : []) : n === 2 ? (w[1] === 'access-list' ? aclNames : ['access-list']) : n === 3 ? aclNames : [];
      if (c0 === 'access-list') {
        if (n === 1) return [];
        if (n === 2) return ['deny', 'permit', 'remark'];
        var num = +W[1], std = (num >= 1 && num <= 99) || (num >= 1300 && num <= 1999);
        return this.aceCands(W.slice(3), std ? 'std' : 'ext');
      }
      return [];
    }
    if (mode === 'if' || mode === 'subif') {
      var il = ['description', 'do', 'end', 'exit', 'ip', 'ipv6', 'no', 'shutdown'];
      if (n === 0) return il;
      var c1 = full(w[0], il), o = 0;
      if (c1 === 'do') return this.cands(W.slice(1), 'priv');
      if (c1 === 'no') { if (n === 1) return ['ip', 'ipv6', 'shutdown']; o = 1; c1 = full(w[1], ['ip', 'ipv6', 'shutdown']); }
      if (c1 === 'ip') return n === 1 + o ? ['access-group', 'address'] : n === 2 + o ? aclNames : n === 3 + o ? ['in', 'out'] : [];
      if (c1 === 'ipv6') return n === 1 + o ? ['traffic-filter'] : n === 2 + o ? aclNames : n === 3 + o ? ['in', 'out'] : [];
      if (!o && cfg.indexOf(c1) >= 0) return this.cands(W, 'config');
      return [];
    }
    if (mode === 'line') {
      var ll = ['access-class', 'do', 'end', 'exit', 'ipv6', 'login', 'no', 'password', 'transport'];
      if (n === 0) return ll;
      var c2 = full(w[0], ll), o2 = 0;
      if (c2 === 'do') return this.cands(W.slice(1), 'priv');
      if (c2 === 'no') { if (n === 1) return ['access-class', 'ipv6']; o2 = 1; c2 = full(w[1], ['access-class', 'ipv6']); }
      if (c2 === 'access-class') return n === 1 + o2 ? aclNames : n === 2 + o2 ? ['in', 'out'] : [];
      if (c2 === 'ipv6') return n === 1 + o2 ? ['access-class'] : n === 2 + o2 ? aclNames : n === 3 + o2 ? ['in', 'out'] : [];
      if (c2 === 'login') return n === 1 ? ['local'] : [];
      if (c2 === 'transport') return n === 1 ? ['input'] : n === 2 ? ['all', 'none', 'ssh', 'telnet'] : [];
      return [];
    }
    /* dentro de una ACL */
    var al = ['deny', 'do', 'end', 'exit', 'no', 'permit', 'remark'];
    var start = /^\d+$/.test(W[0] || '') ? 1 : 0;
    if (n === start) return al;
    var c3 = full(w[start], al);
    if (c3 === 'do') return this.cands(W.slice(start + 1), 'priv');
    if (c3 === 'permit' || c3 === 'deny') return this.aceCands(W.slice(start + 1), mode === 'std' ? 'std' : mode === 'v6' ? 'v6' : 'ext');
    if (c3 === 'no' && n === start + 1) return ['deny', 'permit'];
    if (cfg.indexOf(c3) >= 0 && c3 !== 'no') return this.cands(W, 'config');
    return [];
  };
  P.aceCands = function (W, kind) {
    var n = W.length, w = W.map(function (x) { return x.toLowerCase(); });
    var addr = ['any', 'host'];
    if (kind === 'std') return n === 0 ? addr : (w[n - 1] === 'host' ? [] : n <= 2 ? ['log'] : []);
    if (n === 0) return kind === 'v6' ? ['icmp', 'ipv6', 'tcp', 'udp'] : ['icmp', 'ip', 'tcp', 'udp'];
    var proto = kw(w[0], kind === 'v6' ? NN.PROTO6 : NN.PROTO4);
    var prev = w[n - 1], prev2 = w[n - 2];
    var ports = proto === 'tcp' ? Object.keys(NN.TCP) : proto === 'udp' ? Object.keys(NN.UDP) : [];
    if (['eq', 'neq', 'gt', 'lt', 'range'].indexOf(prev) >= 0) return ports;
    if (prev2 === 'range') return ports;
    if (prev === 'host') return [];
    var afterAddr = ['any', 'host'];
    if (proto === 'tcp' || proto === 'udp') afterAddr = afterAddr.concat(['eq', 'gt', 'lt', 'neq', 'range']);
    if (proto === 'tcp') afterAddr.push('established');
    if (proto === 'icmp') afterAddr = afterAddr.concat(['echo', 'echo-reply']);
    return n === 1 ? addr : afterAddr.concat(['log']);
  };
  P.complete = function (line) {
    var endsSpace = /\s$/.test(line) || line === '';
    var W = line.trim() ? line.trim().split(/\s+/) : [];
    var part = endsSpace ? '' : W.pop();
    var list = this.cands(W).filter(function (k) { return k.toLowerCase().indexOf(part.toLowerCase()) === 0; });
    if (!part) return { line: line, list: list };
    if (list.length === 1) return { line: W.concat([list[0]]).join(' ') + ' ', list: [] };
    if (list.length > 1) {
      var pre = list[0];
      list.forEach(function (k) { while (k.toLowerCase().indexOf(pre.toLowerCase()) !== 0) pre = pre.slice(0, -1); });
      if (pre.length > part.length) return { line: W.concat([pre]).join(' '), list: list };
    }
    return { line: line, list: list };
  };

  P.run = function (T, i, pipe) {
    var m = this.mode;
    if (m === 'user' || m === 'priv') return this.execMode(T, i, pipe);
    if (m === 'config') return this.config(T, i);
    var sub = m === 'if' || m === 'subif' ? this.ifMode : m === 'line' ? this.lineMode : this.aclMode;
    var first = kw(T[i].t, this.subList());
    if (first && first !== '?amb') return sub.call(this, T, i);
    if (/^\d+$/.test(T[i].t) && (m === 'std' || m === 'ext' || m === 'v6')) return sub.call(this, T, i);
    var c = kw(T[i].t, CFG);
    if (c && c !== '?amb') { this.mode = 'config'; this.ctx = null; return this.config(T, i); }
    return sub.call(this, T, i);
  };
  P.subList = function () {
    var m = this.mode;
    if (m === 'if' || m === 'subif') return ['ip', 'ipv6', 'no', 'shutdown', 'description', 'exit', 'end', 'do', 'encapsulation', 'switchport'];
    if (m === 'line') return ['access-class', 'ipv6', 'no', 'login', 'transport', 'password', 'exec-timeout', 'exit', 'end', 'do', 'ip'];
    return ['permit', 'deny', 'remark', 'no', 'exit', 'end', 'do', 'sequence'];
  };

  /* ---------- modo EXEC ---------- */
  P.execMode = function (T, i, pipe) {
    var priv = this.mode === 'priv';
    var list = priv ? ['configure', 'show', 'clear', 'copy', 'write', 'disable', 'enable', 'exit', 'logout', 'ping', 'end'] : ['enable', 'show', 'exit', 'logout', 'ping'];
    var c = K(T, i, list);
    if (c === 'enable') { this.mode = 'priv'; return; }
    if (c === 'disable') { this.mode = 'user'; return; }
    if (c === 'exit' || c === 'logout') { this.mode = 'user'; this.p('\n' + this.ds().host + ' con0 is now available\n\nPress RETURN to get started.'); return; }
    if (c === 'end') throw new E('inv', i);
    if (c === 'configure') {
      if (i + 1 < T.length) K(T, i + 1, ['terminal']);
      this.mode = 'config'; this.p('Enter configuration commands, one per line.  End with CNTL/Z.'); return;
    }
    if (c === 'show') return this.show(T, i + 1, pipe, priv);
    if (c === 'clear') {
      var s = K(T, i + 1, ['access-list', 'ipv6']);
      if (s === 'access-list') { K(T, i + 2, ['counters']); return this.clear(T[i + 3] && T[i + 3].t); }
      K(T, i + 2, ['access-list']); return this.clear(T[i + 3] && T[i + 3].t);
    }
    if (c === 'copy') { K(T, i + 1, ['running-config']); K(T, i + 2, ['startup-config']); this.p('Destination filename [startup-config]? \nBuilding configuration...\n[OK]'); return; }
    if (c === 'write') { this.p('Building configuration...\n[OK]'); return; }
    if (c === 'ping') { this.p('% [Laboratorio] Las pruebas de tráfico se hacen desde los PC (pestaña de cada PC).'); return; }
  };
  P.clear = function (name) {
    var ds = this.ds();
    Object.keys(ds.acls).forEach(function (n) { if (!name || n === name) ds.acls[n].aces.forEach(function (e) { e.hits = 0; }); });
    this.changed();
  };

  /* ---------- show ---------- */
  P.show = function (T, i, pipe, priv) {
    var c = K(T, i, ['access-lists', 'ip', 'ipv6', 'running-config', 'startup-config', 'interfaces', 'version']);
    var lines = [];
    if (c === 'access-lists') lines = this.showAcl(T[i + 1] && T[i + 1].t, 'all');
    else if (c === 'ip') {
      var s = K(T, i + 1, ['access-lists', 'interface', 'route']);
      if (s === 'access-lists') lines = this.showAcl(T[i + 2] && T[i + 2].t, 4);
      else if (s === 'interface') lines = this.showIpInt(T, i + 2);
      else lines = ['% [Laboratorio] El enrutamiento ya funciona; aquí solo se practican las ACL.'];
    } else if (c === 'ipv6') {
      var s6 = K(T, i + 1, ['access-list', 'interface']);
      if (s6 === 'access-list') lines = this.showAcl(T[i + 2] && T[i + 2].t, 6);
      else lines = this.showV6Int();
    } else if (c === 'running-config' || c === 'startup-config') {
      if (!priv) throw new E('inv', i);
      lines = this.runCfg();
      if (T[i + 1] && kw(T[i + 1].t, ['interface']) === 'interface') { var ifn = this.ifName(T, i + 2); var ix0 = lines.indexOf('interface ' + ifn), body = []; for (var q = ix0 + 1; ix0 >= 0 && q < lines.length && /^ /.test(lines[q]); q++) body.push(lines[q]); lines = ['Building configuration...', '', 'Current configuration : ' + (40 + body.join('').length) + ' bytes', '!', 'interface ' + ifn].concat(body, ['end']); }
    } else if (c === 'interfaces') lines = this.showIpInt([{ t: 'brief' }], 0);
    else lines = ['Cisco IOS Software, Version 15.0 (Laboratorio ACL)'];
    if (pipe) lines = this.filter(lines, pipe);
    this.p(lines.join('\n'));
  };
  P.filter = function (lines, pipe) {
    var T = tok(pipe); if (!T.length) return lines;
    var k = kw(T[0].t, ['include', 'exclude', 'section', 'begin']);
    var pat = T.slice(1).map(function (x) { return x.t; }).join(' ').toLowerCase();
    if (k === 'include') return lines.filter(function (l) { return l.toLowerCase().indexOf(pat) >= 0; });
    if (k === 'exclude') return lines.filter(function (l) { return l.toLowerCase().indexOf(pat) < 0; });
    if (k === 'begin') { var ix = lines.findIndex(function (l) { return l.toLowerCase().indexOf(pat) >= 0; }); return ix < 0 ? [] : lines.slice(ix); }
    if (k === 'section') {
      var out = [], on = false;
      lines.forEach(function (l) {
        if (!/^\s/.test(l)) on = l.toLowerCase().indexOf(pat) >= 0;
        if (on && l !== '!') out.push(l);
      });
      return out;
    }
    return lines;
  };
  P.sortedAcls = function () {
    var a = this.ds().acls;
    return Object.keys(a).map(function (k) { return a[k]; }).sort(function (x, y) {
      if (x.fam !== y.fam) return x.fam - y.fam;
      if (x.numbered !== y.numbered) return x.numbered ? -1 : 1;
      if (x.numbered) return (+x.name) - (+y.name);
      return x.name < y.name ? -1 : 1;
    });
  };
  P.showAcl = function (name, fam) {
    var out = [];
    this.sortedAcls().forEach(function (acl) {
      if (name && acl.name !== name) return;
      if (fam !== 'all' && acl.fam !== fam) return;
      var head = acl.fam === 6 ? 'IPv6 access list ' : (acl.type === 'standard' ? 'Standard IP access list ' : 'Extended IP access list ');
      out.push(head + acl.name);
      acl.aces.forEach(function (e) {
        if (e.act === 'remark') return;
        var h = e.hits ? ' (' + e.hits + ' match(es))' : '';
        if (acl.fam === 6) out.push('    ' + NN.aceTxt(acl, e) + h + ' sequence ' + e.seq);
        else out.push('    ' + e.seq + ' ' + NN.aceShow(acl, e) + h);
      });
    });
    return out;
  };
  P.showIpInt = function (T, i) {
    var d = this.d, ds = this.ds(), out = [];
    if (i < T.length && kw(T[i].t, ['brief']) === 'brief') {
      out.push('Interface              IP-Address      OK? Method Status                Protocol');
      d.ifs.forEach(function (f) { out.push((f.n.length >= 23 ? f.n + ' ' : (f.n + '                         ').slice(0, 23)) + (f.ip + '                ').slice(0, 16) + 'YES manual up                    up'); });
      return out;
    }
    var only = null;
    if (i < T.length) { only = this.ifName(T, i); }
    d.ifs.forEach(function (f) {
      if (only && f.n !== only) return;
      var b = ds.ifb[f.n] || {};
      out.push(f.n + ' is up, line protocol is up');
      out.push('  Internet address is ' + f.ip + '/' + f.len);
      out.push('  Broadcast address is 255.255.255.255');
      out.push('  Outgoing access list is ' + (b.out || 'not set'));
      out.push('  Inbound  access list is ' + (b['in'] || 'not set'));
    });
    if (only && !out.length) out.push('% [Laboratorio] Esa interfaz no existe en esta práctica.');
    return out;
  };
  P.showV6Int = function () {
    var d = this.d, ds = this.ds(), out = [];
    d.ifs.forEach(function (f) {
      if (!f.ip6) return;
      var b = ds.ifb[f.n] || {};
      out.push(f.n + '  [up/up]'); out.push('    ' + f.ip6 + '/' + (f.len6 || 64));
      if (b.in6) out.push('    Inbound access list ' + b.in6);
      if (b.out6) out.push('    Outgoing access list ' + b.out6);
    });
    return out.length ? out : ['% [Laboratorio] Este equipo no tiene IPv6 en esta práctica.'];
  };
  P.runCfg = function () {
    var d = this.d, ds = this.ds(), L = [];
    L.push('Building configuration...', '', 'Current configuration : ' + (1180 + Object.keys(ds.acls).length * 160) + ' bytes', '!', 'version 15.0', '!', 'hostname ' + ds.host, '!');
    if (d.kind === 'ms') L.push('ip routing', '!');
    if (d.ifs.some(function (f) { return f.ip6; })) L.push('ipv6 unicast-routing', '!');
    L.push('username admin privilege 15 secret 5 $1$mERr$hx5rVt7rPNoS4wqbXKX7m0', '!', 'ip domain-name laboratorio.local', '!');
    d.ifs.forEach(function (f) {
      var b = ds.ifb[f.n] || {};
      L.push('interface ' + f.n);
      if (f.n.indexOf('.') > 0) L.push(' encapsulation dot1Q ' + f.n.split('.')[1]);
      L.push(' ip address ' + f.ip + ' ' + NN.s(NN.mask(f.len)));
      if (f.ip6) L.push(' ipv6 address ' + f.ip6 + '/' + (f.len6 || 64));
      if (b['in']) L.push(' ip access-group ' + b['in'] + ' in');
      if (b.out) L.push(' ip access-group ' + b.out + ' out');
      if (b.in6) L.push(' ipv6 traffic-filter ' + b.in6 + ' in');
      if (b.out6) L.push(' ipv6 traffic-filter ' + b.out6 + ' out');
      L.push('!');
    });
    var acls = this.sortedAcls();
    acls.forEach(function (acl) {
      if (acl.fam !== 4 || !acl.numbered) return;
      acl.aces.forEach(function (e) { L.push('access-list ' + acl.name + ' ' + NN.aceTxt(acl, e)); });
    });
    if (acls.some(function (a) { return a.fam === 4 && a.numbered; })) L.push('!');
    acls.forEach(function (acl) {
      if (acl.fam === 4 && acl.numbered) return;
      L.push(acl.fam === 6 ? 'ipv6 access-list ' + acl.name : 'ip access-list ' + acl.type + ' ' + acl.name);
      acl.aces.forEach(function (e) { L.push(' ' + NN.aceTxt(acl, e)); });
      L.push('!');
    });
    L.push('line con 0', '!', 'line vty 0 4');
    if (ds.vty['in']) L.push(' access-class ' + ds.vty['in'] + ' in');
    if (ds.vty.in6) L.push(' ipv6 access-class ' + ds.vty.in6 + ' in');
    if (ds.vty.out) L.push(' access-class ' + ds.vty.out + ' out');
    L.push(' login local', ' transport input ssh', 'line vty 5 15', ' login local', ' transport input ssh', '!', 'end');
    return L;
  };

  /* ---------- configuración global ---------- */
  P.config = function (T, i) {
    var c = K(T, i, CFG);
    var ds = this.ds();
    if (c === 'end') { this.mode = 'priv'; return; }
    if (c === 'exit') { this.mode = 'priv'; return; }
    if (c === 'do') { if (i + 1 >= T.length) throw new E('inc', i + 1); var m = this.mode; this.mode = 'priv'; try { this.execMode(T, i + 1); } finally { if (this.mode === 'priv' || this.mode === 'user') this.mode = m; } return; }
    if (c === 'hostname') { if (i + 1 >= T.length) throw new E('inc', i + 1); ds.host = T[i + 1].t; this.changed(); return; }
    if (c === 'access-list') return this.numbered(T, i + 1);
    if (c === 'ip') {
      var s = K(T, i + 1, ['access-list', 'routing', 'domain-name', 'ssh', 'route', 'default-gateway', 'dhcp', 'nat']);
      if (s !== 'access-list') { if (s === 'routing') return; this.p('% [Laboratorio] Eso ya está configurado: esta práctica es solo de ACL.'); return; }
      if (i + 2 < T.length && kw(T[i + 2].t, ['resequence']) === 'resequence') return this.reseq(T, i + 3);
      if (i + 2 < T.length && !kw(T[i + 2].t, ['standard', 'extended'])) { var et = new E('inv', i + 2); et.hint = 'Falta decir el TIPO de ACL: ip access-list extended ' + T[i + 2].t + '  (o standard).'; throw et; }
      var ty = K(T, i + 2, ['standard', 'extended']);
      if (i + 3 >= T.length) throw new E('inc', i + 3);
      return this.enterAcl(ty, T[i + 3].t, T, i + 3);
    }
    if (c === 'ipv6') {
      var s6 = K(T, i + 1, ['access-list', 'unicast-routing', 'route']);
      if (s6 !== 'access-list') return;
      if (i + 2 >= T.length) throw new E('inc', i + 2);
      return this.enterAcl('ipv6', T[i + 2].t, T, i + 2);
    }
    if (c === 'interface') {
      var n = this.ifName(T, i + 1);
      if (!this.d.ifs.some(function (f) { return f.n === n; })) { this.p('% [Laboratorio] ' + n + ' no tiene IP en esta práctica. Interfaces con IP: ' + this.d.ifs.map(function (f) { return f.n; }).join(', ')); return; }
      this.mode = n.indexOf('.') > 0 ? 'subif' : 'if'; this.ctx = n; return;
    }
    if (c === 'line') {
      var l = K(T, i + 1, ['vty', 'console', 'aux']);
      if (l === 'vty') {
        if (i + 2 >= T.length) throw new E('inc', i + 2);
        if (!/^\d+$/.test(T[i + 2].t) || +T[i + 2].t > 15) throw new E('inv', i + 2);
        if (i + 3 < T.length && (!/^\d+$/.test(T[i + 3].t) || +T[i + 3].t > 15)) throw new E('inv', i + 3);
        this.mode = 'line'; this.ctx = 'vty'; return;
      }
      if (i + 2 >= T.length) throw new E('inc', i + 2);
      this.mode = 'line'; this.ctx = 'con'; return;
    }
    if (c === 'no') return this.noGlobal(T, i + 1);
  };
  P.ifName = function (T, i) {
    if (i >= T.length) throw new E('inc', i);
    var s = T.slice(i).map(function (x) { return x.t; }).join('').toLowerCase();
    var m = s.match(/^([a-z-]+)([\d\/.]+)$/);
    if (!m) throw new E('inv', i);
    var types = [['vlan', 'Vlan'], ['gigabitethernet', 'GigabitEthernet'], ['fastethernet', 'FastEthernet'], ['ethernet', 'Ethernet'], ['loopback', 'Loopback']];
    var c = types.filter(function (t) { return t[0].indexOf(m[1]) === 0; });
    if (c.length !== 1) throw new E('inv', i);
    return c[0][1] + m[2];
  };
  P.aclRange = function (n) {
    if ((n >= 1 && n <= 99) || (n >= 1300 && n <= 1999)) return 'standard';
    if ((n >= 100 && n <= 199) || (n >= 2000 && n <= 2699)) return 'extended';
    return null;
  };
  P.getOrCreate = function (name, type, numbered, ti) {
    var ds = this.ds(), a = ds.acls[name];
    if (a) {
      if (a.type !== type) { var e = new E('msg', ti, '% Access-list type conflicts with prior definition'); e.hint = 'Ya existe una ACL "' + name + '" de otro tipo (' + a.type + '). Bórrala con "no ..." o usa otro nombre.'; throw e; }
      return a;
    }
    a = { name: name, type: type, fam: type === 'ipv6' ? 6 : 4, numbered: numbered, aces: [] };
    ds.acls[name] = a;
    this.coach('creada la ACL ' + (type === 'ipv6' ? 'IPv6' : type === 'standard' ? 'estándar' : 'extendida') + ' ' + name + '.', 'i');
    return a;
  };
  P.enterAcl = function (type, name, T, ti) {
    var numbered = /^\d+$/.test(name);
    if (numbered && type !== 'ipv6') {
      var r = this.aclRange(+name);
      if (r !== type) { var e = new E('inv', ti); e.hint = 'El número ' + name + ' no vale para una ACL ' + (type === 'standard' ? 'estándar (1-99, 1300-1999)' : 'extendida (100-199, 2000-2699)') + '.'; throw e; }
    }
    this.getOrCreate(name, type, numbered && type !== 'ipv6', ti);
    this.mode = type === 'standard' ? 'std' : type === 'extended' ? 'ext' : 'v6';
    this.ctx = name; this.changed();
  };
  P.reseq = function (T, i) {
    if (i >= T.length) throw new E('inc', i);
    var ds = this.ds(), name = T[i].t, acl = ds.acls[name];
    var st = 10, inc = 10;
    if (i + 1 < T.length) { if (!/^\d+$/.test(T[i + 1].t) || +T[i + 1].t < 1 || +T[i + 1].t > 2147483647) throw new E('inv', i + 1); st = +T[i + 1].t; }
    if (i + 2 < T.length) { if (!/^\d+$/.test(T[i + 2].t) || +T[i + 2].t < 1 || +T[i + 2].t > 2147483647) throw new E('inv', i + 2); inc = +T[i + 2].t; }
    if (i + 1 >= T.length || i + 2 >= T.length) throw new E('inc', T.length);
    if (!acl || acl.fam === 6) throw new E('msg', 0, '% Access list ' + name + ' does not exist');
    acl.aces.forEach(function (e, k) { e.seq = st + k * inc; });
    this.coach('líneas de ' + name + ' renumeradas: empiezan en ' + st + ' y van de ' + inc + ' en ' + inc + '. Así puedes meter líneas en medio con un número intermedio.');
    this.changed();
  };
  P.numbered = function (T, i) {
    if (i >= T.length) throw new E('inc', i);
    if (!/^\d+$/.test(T[i].t)) throw new E('inv', i);
    var n = +T[i].t, type = this.aclRange(n);
    if (!type) { var e = new E('inv', i); e.hint = 'Los números válidos son 1-99 y 1300-1999 (estándar) y 100-199 y 2000-2699 (extendida).'; throw e; }
    var act = K(T, i + 1, ['permit', 'deny', 'remark']);
    var ds = this.ds();
    var exists = ds.acls[T[i].t];
    if (act === 'remark') {
      var acl0 = this.getOrCreate(T[i].t, type, true, i);
      this.addAce(acl0, { act: 'remark', text: T.slice(i + 2).map(function (x) { return x.t; }).join(' ') }, null); this.changed(); return;
    }
    var ace = type === 'standard' ? this.parseStd(T, i + 2, act) : this.parseExt(T, i + 2, act, 4);
    var acl = this.getOrCreate(T[i].t, type, true, i);
    if (!exists && !acl.aces.length) { /* nueva */ }
    this.addAce(acl, ace, null);
    this.changed();
  };
  P.noGlobal = function (T, i) {
    var c = K(T, i, ['access-list', 'ip', 'ipv6', 'hostname', 'interface']);
    var ds = this.ds(), name;
    if (c === 'access-list') { if (i + 1 >= T.length) throw new E('inc', i + 1); name = T[i + 1].t; if (i + 2 < T.length) { var e = new E('inv', i + 2); e.hint = 'Con las ACL numeradas, "no access-list N permit…" borra la ACL ENTERA en IOS. Para borrar una sola línea usa "ip access-list extended N" y luego "no <secuencia>".'; throw e; } }
    else if (c === 'ip') { K(T, i + 1, ['access-list']); K(T, i + 2, ['standard', 'extended']); if (i + 3 >= T.length) throw new E('inc', i + 3); name = T[i + 3].t; }
    else if (c === 'ipv6') { K(T, i + 1, ['access-list']); if (i + 2 >= T.length) throw new E('inc', i + 2); name = T[i + 2].t; }
    else return;
    if (ds.acls[name]) {
      delete ds.acls[name];
      var where = this.usedAt(name);
      this.coach('borrada la ACL ' + name + '.' + (where.length ? ' Ojo: sigue referenciada en ' + where.join(', ') + '; sin la ACL eso deja pasar todo.' : ''), where.length ? 'w' : 'i');
      this.changed();
    }
  };
  P.usedAt = function (name) {
    var ds = this.ds(), r = [];
    Object.keys(ds.ifb).forEach(function (n) { var b = ds.ifb[n]; ['in', 'out', 'in6', 'out6'].forEach(function (k) { if (b[k] === name) r.push(n + ' (' + k.replace('6', ' IPv6') + ')'); }); });
    if (ds.vty['in'] === name || ds.vty.in6 === name) r.push('line vty');
    return r;
  };

  /* ---------- interfaz ---------- */
  P.ifMode = function (T, i) {
    var c = K(T, i, this.subList());
    var b = this.ds().ifb[this.ctx];
    if (c === 'exit') { this.mode = 'config'; this.ctx = null; return; }
    if (c === 'end') { this.mode = 'priv'; this.ctx = null; return; }
    if (c === 'do') return this.config(T, i);
    if (c === 'shutdown' || c === 'description' || c === 'switchport' || c === 'encapsulation') return;
    var neg = false;
    if (c === 'no') { neg = true; i++; c = K(T, i, ['ip', 'ipv6', 'shutdown', 'description']); if (c === 'shutdown' || c === 'description') return; }
    var v6 = c === 'ipv6';
    var s = K(T, i + 1, v6 ? ['traffic-filter', 'address', 'enable', 'ospf'] : ['access-group', 'address', 'helper-address', 'ospf', 'nat']);
    if (s !== 'access-group' && s !== 'traffic-filter') { this.p('% [Laboratorio] Las direcciones y el enrutamiento ya están hechos: aquí solo se aplican ACL.'); return; }
    var j = i + 2, name = null;
    if (j >= T.length) throw new E('inc', j);
    var maybeDir = kw(T[j].t, ['in', 'out']);
    if (neg && maybeDir && maybeDir !== '?amb' && j === T.length - 1) { /* no ip access-group in */ }
    else { name = T[j].t; j++; }
    var dir = K(T, j, ['in', 'out']);
    if (j + 1 < T.length) throw new E('inv', j + 1);
    var key = dir + (v6 ? '6' : '');
    if (neg) {
      if (b[key] && (!name || b[key] === name)) { this.coach('quitada la ACL ' + b[key] + ' de ' + this.ctx + ' (' + dir + ').'); delete b[key]; this.changed(); }
      return;
    }
    var acl = this.ds().acls[name];
    if (acl && acl.fam !== (v6 ? 6 : 4)) { var e = new E('msg', j, '% Access list ' + name + ' is not ' + (v6 ? 'an IPv6' : 'an IPv4') + ' access list'); e.hint = v6 ? 'ipv6 traffic-filter solo admite ACL IPv6.' : 'Para una ACL IPv6 en una interfaz se usa "ipv6 traffic-filter NOMBRE in|out".'; throw e; }
    if (b[key] && b[key] !== name) this.coach('la ACL ' + name + ' SUSTITUYE a ' + b[key] + ' en ' + this.ctx + ' (' + dir + '): solo cabe una ACL por interfaz, sentido y protocolo.', 'w');
    b[key] = name;
    if (!acl) this.coach('has aplicado ' + name + ' en ' + this.ctx + ' pero esa ACL aún no existe: mientras no la crees, deja pasar todo.', 'w');
    else {
      this.coach('ACL ' + name + ' aplicada en ' + this.ctx + ' (' + dir + ').', 'ok');
      var has = acl.aces.some(function (x) { return x.act === 'permit'; });
      if (!has && acl.aces.length) this.coach(name + ' no tiene ningún permit: con el deny implícito del final bloquea TODO el tráfico de esa interfaz.', 'w');
    }
    this.changed();
  };

  /* ---------- line vty ---------- */
  P.lineMode = function (T, i) {
    var c = K(T, i, this.subList());
    var vty = this.ds().vty;
    if (c === 'exit') { this.mode = 'config'; this.ctx = null; return; }
    if (c === 'end') { this.mode = 'priv'; this.ctx = null; return; }
    if (c === 'do') return this.config(T, i);
    if (c === 'login' || c === 'transport' || c === 'password' || c === 'exec-timeout') return;
    if (c === 'ip') {
      var nx = T[i + 1] ? String(T[i + 1].t).toLowerCase() : '', e0 = new E('inv', i);
      e0.hint = nx && 'access-class'.indexOf(nx) === 0
        ? 'Sobra el "ip": en IPv4 se escribe solo "access-class NOMBRE in". (En IPv6 sí lleva delante "ipv6": "ipv6 access-class NOMBRE in".)'
        : nx && 'access-group'.indexOf(nx) === 0
          ? 'En las líneas VTY no se usa "ip access-group" (eso es para interfaces): se usa "access-class NOMBRE in".'
          : 'En las líneas VTY la ACL se aplica con "access-class NOMBRE in" (sin "ip").';
      throw e0;
    }
    var neg = false;
    if (c === 'no') { neg = true; i++; c = K(T, i, ['access-class', 'ipv6', 'login', 'transport', 'password']); if (c !== 'access-class' && c !== 'ipv6') return; }
    var v6 = false;
    if (c === 'ipv6') { v6 = true; i++; K(T, i, ['access-class', 'traffic-filter']); if (kw(T[i].t, ['access-class', 'traffic-filter']) === 'traffic-filter') { var e1 = new E('inv', i); e1.hint = 'En las líneas VTY se usa "ipv6 access-class", no traffic-filter.'; throw e1; } }
    var j = i + 1, name = null;
    if (j >= T.length) throw new E('inc', j);
    var md = kw(T[j].t, ['in', 'out']);
    if (neg && md && md !== '?amb' && j === T.length - 1) { } else { name = T[j].t; j++; }
    var dir = K(T, j, ['in', 'out']);
    if (this.ctx !== 'vty') { this.coach('access-class solo tiene sentido en las líneas VTY (line vty 0 4).', 'w'); return; }
    var key = dir === 'in' ? (v6 ? 'in6' : 'in') : (v6 ? 'out6' : 'out');
    if (neg) { if (vty[key]) { this.coach('quitada la ACL ' + vty[key] + ' de las líneas VTY.'); delete vty[key]; this.changed(); } return; }
    vty[key] = name;
    var acl = this.ds().acls[name];
    if (!acl) this.coach('access-class ' + name + ' aplicada, pero la ACL aún no existe: hasta crearla entra cualquiera.', 'w');
    else {
      if (acl.fam !== (v6 ? 6 : 4)) this.coach('la ACL ' + name + ' es ' + (acl.fam === 6 ? 'IPv6: usa "ipv6 access-class".' : 'IPv4: usa "access-class" sin ipv6.'), 'w');
      else this.coach('ACL ' + name + ' aplicada a las líneas VTY (' + dir + ').', 'ok');
      if (dir === 'out') this.coach('"out" en las VTY filtra las conexiones que salen DESDE el equipo; para controlar quién entra es "in".', 'w');
    }
    this.changed();
  };

  /* ---------- modo ACL ---------- */
  P.aclMode = function (T, i) {
    var acl = this.ds().acls[this.ctx];
    if (!acl) { this.mode = 'config'; this.ctx = null; throw new E('msg', i, '% [Laboratorio] La ACL ya no existe.'); }
    var seq = null;
    if (/^\d+$/.test(T[i].t)) { seq = +T[i].t; if (seq < 1 || seq > 2147483647) throw new E('inv', i); i++; }
    var c = K(T, i, this.subList());
    if (seq != null && (c !== 'permit' && c !== 'deny' && c !== 'remark')) throw new E('inv', i);
    if (c === 'exit') { this.mode = 'config'; this.ctx = null; return; }
    if (c === 'end') { this.mode = 'priv'; this.ctx = null; return; }
    if (c === 'do') return this.config(T, i);
    if (c === 'sequence') { if (i + 1 >= T.length || !/^\d+$/.test(T[i + 1].t)) throw new E('inc', i + 1); seq = +T[i + 1].t; i += 2; c = K(T, i, ['permit', 'deny', 'remark']); }
    if (c === 'remark') { this.addAce(acl, { act: 'remark', text: T.slice(i + 1).map(function (x) { return x.t; }).join(' ') }, seq); this.changed(); return; }
    if (c === 'no') {
      if (i + 1 >= T.length) throw new E('inc', i + 1);
      if (/^\d+$/.test(T[i + 1].t) || kw(T[i + 1].t, ['sequence']) === 'sequence') {
        var n = /^\d+$/.test(T[i + 1].t) ? +T[i + 1].t : +((T[i + 2] || {}).t);
        var ix = acl.aces.findIndex(function (x) { return x.seq === n; });
        if (ix >= 0) { this.coach('borrada la línea ' + n + ' de ' + acl.name + '.'); acl.aces.splice(ix, 1); this.changed(); }
        return;
      }
      var a2 = K(T, i + 1, ['permit', 'deny', 'remark']);
      var probe = acl.type === 'standard' ? this.parseStd(T, i + 2, a2) : this.parseExt(T, i + 2, a2, acl.fam);
      var txt = NN.aceTxt(acl, probe);
      var k = acl.aces.findIndex(function (x) { return x.act !== 'remark' && NN.aceTxt(acl, x) === txt; });
      if (k >= 0) { this.coach('borrada la línea ' + acl.aces[k].seq + ' de ' + acl.name + '.'); acl.aces.splice(k, 1); this.changed(); }
      return;
    }
    var ace = acl.type === 'standard' ? this.parseStd(T, i + 1, c) : this.parseExt(T, i + 1, c, acl.fam);
    if (ace.seq6 != null) seq = ace.seq6;
    this.addAce(acl, ace, seq);
    this.changed();
  };
  P.catchAll = function (acl, e) {
    if (e.act === 'remark') return false;
    if (acl.type === 'standard') return !!e.src.any;
    return (e.proto === 'ip' || e.proto === 'ipv6') && e.src.any && e.dst.any && !e.sp && !e.dp && !e.est;
  };
  P.addAce = function (acl, e, seq) {
    var txt = NN.aceTxt(acl, e);
    if (e.act !== 'remark' && acl.aces.some(function (x) { return x.act !== 'remark' && NN.aceTxt(acl, x) === txt; })) { this.coach('esa línea ya existe en ' + acl.name + ': no se añade dos veces.', 'w'); return; }
    if (seq != null) { if (acl.aces.some(function (x) { return x.seq === seq; })) throw new E('msg', 0, '% Duplicate sequence number'); }
    else seq = acl.aces.reduce(function (m, x) { return Math.max(m, x.seq); }, 0) + 10;
    e.seq = seq; e.hits = 0;
    acl.aces.push(e); acl.aces.sort(function (a, b) { return a.seq - b.seq; });
    if (e.act === 'remark') return;
    var self = this;
    if (acl.type === 'extended' && e.act === 'deny' && (e.proto === 'tcp' || e.proto === 'udp') && !e.dp) this.coach('la línea "' + txt + '" no tiene puerto: bloquea TODO el ' + e.proto.toUpperCase() + ' (web, FTP, correo…), no un solo servicio. El servicio se pone al final con eq.', 'w');
    if (e.dp && e.dp.op === 'eq') { var known = [20, 21, 22, 23, 25, 53, 67, 68, 69, 80, 110, 123, 143, 161, 162, 443, 514]; if (known.indexOf(e.dp.p1) < 0) this.coach('"eq ' + e.dp.p1 + '" significa PUERTO ' + e.dp.p1 + ', y ese puerto no es de ningún servicio de la práctica. Si querías una IP, va en el destino (host o red + wildcard). Puertos: FTP 20-21, Telnet 23, SMTP 25, DNS 53, TFTP 69, HTTP 80, SNMP 161-162.', 'w'); }
    if (acl.fam !== 6) ['src', 'dst'].forEach(function (k) { var o = e[k]; if (o && !o.any) self.checkNet(o, k === 'src' ? 'origen' : 'destino'); });
    var before = acl.aces.filter(function (x) { return x.seq < e.seq && self.catchAll(acl, x); })[0];
    if (before) this.coach('la línea ' + seq + ' (' + txt + ') NUNCA se usará: la ' + before.seq + ' (' + NN.aceTxt(acl, before) + ') ya atrapa todo antes. Bórrala ("no ' + before.seq + '") y vuelve a ponerla al final.', 'w');
    else if (this.catchAll(acl, e)) {
      var after = acl.aces.filter(function (x) { return x.seq > e.seq && x.act !== 'remark'; });
      if (after.length) this.coach('detrás de "' + txt + '" hay líneas que nunca se usarán (' + after.map(function (x) { return x.seq; }).join(', ') + ').', 'w');
    }
  };

  /* avisa si una dirección de la ACL no cae en ninguna red de la topología (p. ej. 192.163.33.0 en vez de 192.168.33.0) */
  P.checkNet = function (o, rol) {
    var nets = [];
    this.sc.devs.forEach(function (d) { d.ifs.forEach(function (f) { if (f.ip) { var m = NN.mask(f.len); nets.push({ a: (NN.ip(f.ip) & m) >>> 0, m: m, len: f.len }); } }); });
    var fixed = ~o.w >>> 0;
    var hit = nets.some(function (n) { var both = (fixed & n.m) >>> 0; return (((o.a ^ n.a) & both) >>> 0) === 0; });
    if (hit) return;
    var oc = function (x) { return [x >>> 24, (x >>> 16) & 255, (x >>> 8) & 255, x & 255]; };
    var mine = oc(o.a), best = null, bd = 9;
    nets.forEach(function (n) { var t = oc(n.a), d = 0; for (var i = 0; i < 4; i++) if (t[i] !== mine[i]) d++; if (d < bd) { bd = d; best = n; } });
    this.coach('el ' + rol + ' ' + NN.s(o.a) + ' no pertenece a ninguna red de esta topología, así que esa línea no afectará a ningún equipo.' + (best && bd <= 1 ? ' ¿Querías poner ' + NN.s(best.a) + ' (red /' + best.len + ')? Revisa si hay una errata en algún número.' : ' Revisa la tabla de direccionamiento.'), 'w');
  };

  /* ---------- parseo de líneas ---------- */
  P.addr4 = function (T, i, std) {
    if (i >= T.length) throw new E('inc', i);
    var k = kw(T[i].t, ['any', 'host']);
    if (k === 'any') return [{ any: true }, i + 1];
    if (k === 'host') {
      if (i + 1 >= T.length) throw new E('inc', i + 1);
      var h = NN.ip(T[i + 1].t); if (h == null) throw new E('inv', i + 1);
      return [{ a: h, w: 0 }, i + 2];
    }
    var a = NN.ip(T[i].t);
    if (a == null) {
      var e = new E('inv', i);
      if (/^\d+\.\d+\.\d+\.\d+\/\d+$/.test(T[i].t)) e.hint = 'En las ACL IPv4 no se usa /prefijo: escribe la red y su wildcard (ej.: 192.168.10.0 0.0.0.255).';
      throw e;
    }
    var w = i + 1 < T.length ? NN.ip(T[i + 1].t) : null;
    if (w == null) {
      if (std) return [{ a: a, w: 0 }, i + 1];
      var e2 = new E(i + 1 >= T.length ? 'inc' : 'inv', i + 1);
      e2.hint = 'En una extendida, tras una IP va su wildcard (o usa "host ' + T[i].t + '" para un solo equipo).';
      throw e2;
    }
    if (((w & (w + 1)) >>> 0) !== 0 && /^(0|255)\./.test(T[i + 1].t)) {
      var len2 = /\.0\.0\.0$/.test(T[i].t) ? 8 : /\.0\.0$/.test(T[i].t) ? 16 : 24;
      if (/^255\./.test(T[i + 1].t)) this.coach(T[i + 1].t + ' es una MÁSCARA, no una wildcard. IOS la acepta sin quejarse, pero la usa como wildcard y la línea casi nunca coincidirá con lo que querías. Para /' + len2 + ' es ' + NN.s((~NN.mask(len2)) >>> 0) + '.', 'w');
      else this.coach('la wildcard ' + T[i + 1].t + ' no es contigua (no corresponde a ninguna máscara). IOS la acepta y compara bit a bit, pero en el examen casi seguro que querías ' + NN.s((~NN.mask(len2)) >>> 0) + '.', 'w');
      var na2 = (a & ~w) >>> 0;
      return [{ a: na2, w: w }, i + 2];
    }
    if (((w & (w + 1)) >>> 0) !== 0) {
      var ew = new E('inv', i + 1);
      var len = /\.0\.0\.0$/.test(T[i].t) ? 8 : /\.0\.0$/.test(T[i].t) ? 16 : 24;
      ew.hint = /^255\./.test(T[i + 1].t)
        ? T[i + 1].t + ' es una MÁSCARA. En las ACL va la WILDCARD (al revés): para /' + len + ' sería ' + NN.s((~NN.mask(len)) >>> 0) + '.'
        : 'Has puesto dos direcciones seguidas (' + T[i].t + ' ' + T[i + 1].t + '). Detrás de una red tiene que ir su WILDCARD. Si la red es /' + len + ', escribe: ' + T[i].t + ' ' + NN.s((~NN.mask(len)) >>> 0) + '  y después el destino.';
      throw ew;
    }
    if (/^255\.255\./.test(T[i + 1].t) && w !== 0xffffffff) this.coach('¿' + T[i + 1].t + ' es una máscara? En las ACL va la WILDCARD (255.255.255.255 − máscara).', 'w');
    var na = (a & ~w) >>> 0;
    if (na !== a) this.coach('IOS guarda ' + NN.s(na) + ' en vez de ' + NN.s(a) + ': los bits que marca la wildcard ' + NN.s(w) + ' se ignoran. Revisa si era lo que querías.', 'w');
    return [{ a: na, w: w }, i + 2];
  };
  P.addr6 = function (T, i) {
    if (i >= T.length) throw new E('inc', i);
    var k = kw(T[i].t, ['any', 'host']);
    if (k === 'any') return [{ any: true }, i + 1];
    if (k === 'host') {
      if (i + 1 >= T.length) throw new E('inc', i + 1);
      var h = NN.ip6(T[i + 1].t); if (h == null) throw new E('inv', i + 1);
      return [{ a: h, l: 128, t: T[i + 1].t.toUpperCase() }, i + 2];
    }
    var m = T[i].t.match(/^([0-9a-fA-F:]+)\/(\d{1,3})$/);
    if (!m || +m[2] > 128 || NN.ip6(m[1]) == null) { var e = new E('inv', i); if (NN.ip(T[i].t) != null) e.hint = 'Esto es una ACL IPv6: las direcciones van como 2001:DB8:ACAD:10::/64.'; throw e; }
    var l = +m[2], a = NN.ip6(m[1]) & NN.m6(l);
    return [{ a: a, l: l, t: m[1].toUpperCase() }, i + 1];
  };
  P.port = function (T, i, proto) {
    if (i >= T.length) return [null, i];
    var op = kw(T[i].t, ['eq', 'neq', 'gt', 'lt', 'range']);
    if (!op || op === '?amb') return [null, i];
    if (proto !== 'tcp' && proto !== 'udp') { var e0 = new E('inv', i); e0.hint = 'Los puertos (eq, range…) solo se ponen con tcp o udp.'; throw e0; }
    var self = this;
    function val(j) {
      if (j >= T.length) throw new E('inc', j);
      var t = T[j].t;
      if (/^\d+$/.test(t)) { var n = +t; if (n > 65535) throw new E('inv', j); return n; }
      var tbl = proto === 'tcp' ? NN.TCP : NN.UDP, k = kw(t, Object.keys(tbl));
      if (k && k !== '?amb') return tbl[k];
      var e = new E('inv', j), other = proto === 'tcp' ? NN.UDP : NN.TCP, lo = t.toLowerCase();
      if (other[lo] != null) e.hint = '"' + lo + '" es un puerto ' + (proto === 'tcp' ? 'UDP' : 'TCP') + ': la línea tiene que empezar por "' + (proto === 'tcp' ? 'deny udp' : 'deny tcp') + '".';
      else if (lo === 'ssh') e.hint = 'IOS no tiene la palabra "ssh": usa "eq 22".';
      else if (lo === 'https') e.hint = 'IOS no tiene la palabra "https": usa "eq 443".';
      else if (lo === 'http') e.hint = 'Para HTTP la palabra es "www" (o "eq 80").';
      else if (lo === 'dns') e.hint = 'Para DNS la palabra es "domain" (o "eq 53").';
      throw e;
    }
    if (op === 'range') { var a = val(i + 1), b = val(i + 2); if (a > b) throw new E('inv', i + 2); return [{ op: op, p1: a, p2: b }, i + 3]; }
    return [{ op: op, p1: val(i + 1) }, i + 2];
  };
  P.parseStd = function (T, i, act) {
    if (i >= T.length) throw new E('inc', i);
    var lower = T[i].t.toLowerCase();
    if (['ip', 'tcp', 'udp', 'icmp'].indexOf(lower) >= 0) { var e = new E('inv', i); e.hint = 'Una ACL ESTÁNDAR solo mira el origen: no lleva protocolo ni destino (ej.: permit 192.168.10.0 0.0.0.255).'; throw e; }
    var r = this.addr4(T, i, true), j = r[1], log = false;
    if (j < T.length) { if (kw(T[j].t, ['log']) === 'log') { log = true; j++; } }
    if (j < T.length) {
      var e2 = new E('inv', j);
      e2.hint = 'Una ACL estándar solo admite el origen. Si necesitas destino o puerto, usa una extendida.';
      throw e2;
    }
    return { act: act, src: r[0], log: log };
  };
  P.parseExt = function (T, i, act, fam) {
    if (i >= T.length) throw new E('inc', i);
    var proto, t = T[i].t;
    if (/^\d+$/.test(t)) { var n = +t; if (n > 255) throw new E('inv', i); proto = { 1: 'icmp', 6: 'tcp', 17: 'udp' }[n] || ('p' + n); }
    else {
      proto = kw(t, fam === 6 ? NN.PROTO6 : NN.PROTO4);
      if (!proto || proto === '?amb') {
        var e = new E('inv', i);
        if (fam === 4 && t.toLowerCase() === 'ipv6') e.hint = 'Esta ACL es IPv4: el protocolo "todo" es "ip".';
        else if (fam === 6 && t.toLowerCase() === 'ip') e.hint = 'En IPv6 el protocolo "todo" se escribe "ipv6".';
        else if (NN.ip(t) != null || t.toLowerCase() === 'any' || t.toLowerCase() === 'host') e.hint = 'Falta el protocolo: en una extendida va justo después de permit/deny (ip, tcp, udp o icmp).';
        throw e;
      }
    }
    var A0 = fam === 6 ? this.addr6.bind(this) : this.addr4.bind(this);
    var A = function (TT, k, what) {
      try { return A0(TT, k, false); }
      catch (er) {
        if (er instanceof E && !er.hint) er.hint = k >= TT.length
          ? 'Falta el ' + what + '. Puede ser: any (cualquiera) · host 1.2.3.4 (un equipo) · red + wildcard (ej.: 192.168.10.0 0.0.0.255).'
          : 'Aquí tiene que ir el ' + what + ': any, host 1.2.3.4, o red + wildcard.';
        throw er;
      }
    };
    var r = A(T, i + 1, 'ORIGEN'), src = r[0], j = r[1];
    var sp = this.port(T, j, proto); j = sp[1];
    var r2 = A(T, j, 'DESTINO'), dst = r2[0]; j = r2[1];
    var dp = this.port(T, j, proto); j = dp[1];
    var ace = { act: act, proto: proto, src: src, sp: sp[0], dst: dst, dp: dp[0], est: false, icmp: null, log: false };
    while (j < T.length) {
      var opts = ['log'];
      if (proto === 'tcp') opts.push('established');
      if (proto === 'icmp') opts = opts.concat(Object.keys(NN.ICMP));
      if (fam === 6) opts.push('sequence');
      var k = kw(T[j].t, opts);
      if (!k || k === '?amb') {
        var e3 = new E('inv', j);
        if (/^\d+\.\d+\.\d+\.\d+$/.test(T[j].t) && !dp[0]) e3.hint = 'Sobra una dirección: ¿pusiste una máscara/wildcard detrás de "host"? "host" ya significa una sola IP.';
        else if (kw(T[j].t, ['eq', 'range', 'gt', 'lt']) && proto !== 'tcp' && proto !== 'udp') e3.hint = 'Solo tcp y udp llevan puertos.';
        throw e3;
      }
      if (k === 'log') ace.log = true;
      else if (k === 'established') ace.est = true;
      else if (k === 'sequence') { if (j + 1 >= T.length || !/^\d+$/.test(T[j + 1].t)) throw new E('inc', j + 1); ace.seq6 = +T[j + 1].t; j++; }
      else ace.icmp = NN.ICMP[k];
      j++;
    }
    return ace;
  };

  return { Cli: Cli, tok: tok };
})();
if (typeof module !== 'undefined') module.exports = IOS;
