/* gen.js — genera ejercicios de ACL distintos cada vez (sin DOM) */
var GEN = (function () {
  var NN = (typeof N !== 'undefined') ? N : require('./net.js');
  function rng(seed) { var s = (seed >>> 0) || 1; return function () { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  function mk(seed) {
    var r = rng(seed);
    var R = { f: r };
    R.int = function (a, b) { return a + Math.floor(r() * (b - a + 1)); };
    R.pick = function (a) { return a[Math.floor(r() * a.length)]; };
    R.chance = function (p) { return r() < p; };
    R.shuffle = function (a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
    return R;
  }
  var SV = {
    ftp: { lab: 'FTP', proto: 'tcp', spec: 'range 20 ftp', probes: ['ftp', 'ftp-data'], port: 'TCP 20 y 21' },
    tftp: { lab: 'TFTP', proto: 'udp', spec: 'eq tftp', probes: ['tftp'], port: 'UDP 69' },
    http: { lab: 'HTTP', proto: 'tcp', spec: 'eq www', probes: ['http'], port: 'TCP 80 → palabra www' },
    https: { lab: 'HTTPS', proto: 'tcp', spec: 'eq 443', probes: ['https'], port: 'TCP 443 (sin palabra clave)' },
    smtp: { lab: 'SMTP (correo)', proto: 'tcp', spec: 'eq smtp', probes: ['smtp'], port: 'TCP 25' },
    snmp: { lab: 'SNMP', proto: 'udp', spec: 'range 161 162', probes: ['snmp', 'snmptrap'], port: 'UDP 161 y 162' },
    dns: { lab: 'DNS', proto: 'udp', spec: 'eq domain', probes: ['dns'], port: 'UDP 53 → palabra domain' },
    telnet: { lab: 'Telnet', proto: 'tcp', spec: 'eq telnet', probes: ['telnet'], port: 'TCP 23' },
    ssh: { lab: 'SSH', proto: 'tcp', spec: 'eq 22', probes: ['ssh'], port: 'TCP 22 (sin palabra clave)' }
  };
  /* protocolo y puerto para los enunciados */
  var PP = { ftp: 'TCP 20-21', tftp: 'UDP 69', http: 'TCP 80', https: 'TCP 443', smtp: 'TCP 25', snmp: 'UDP 161-162', dns: 'UDP 53', telnet: 'TCP 23', ssh: 'TCP 22' };
  var NMP = { ftp: 'FTP', tftp: 'TFTP', http: 'HTTP', https: 'HTTPS', smtp: 'SMTP', snmp: 'SNMP', dns: 'DNS', telnet: 'Telnet', ssh: 'SSH' };
  function LP(s) { return NMP[s] + ' (' + PP[s] + ')'; }
  var PING = 'ping (ICMP echo)';
  function list(a) { return a.length === 1 ? a[0] : a.slice(0, -1).join(', ') + ' y ' + a[a.length - 1]; }
  function wc(len) { return NN.s((~NN.mask(len)) >>> 0); }
  function blocks(lo, hi) {
    if (lo === 1) lo = 0;
    var out = [];
    while (lo <= hi) {
      var size = 1;
      while (lo % (size * 2) === 0 && lo + size * 2 - 1 <= hi) size *= 2;
      out.push([lo, size]); lo += size;
    }
    return out;
  }

  function build(seed, opts) {
    var R = mk(seed); opts = opts || {};
    var level = opts.level || 'normal', focus = opts.focus || 'mix';
    var fixFocus = focus === 'fix'; if (fixFocus) focus = 'mix';
    if (focus === 'v6' || focus === 'dual') focus = 'std'; /* sin ACL IPv6: el SSH solo se practica en IPv4 */
    /* --- qué se pide --- */
    var extTypes = ['hostRange', 'netRange', 'hostNet', 'netNet'];
    var reqTypes = [], nExt, wantVty;
    if (level === 'facil') { nExt = 1; wantVty = false; }
    else if (level === 'normal') { if (R.chance(0.5)) { nExt = 2; wantVty = false; } else { nExt = 1; wantVty = true; } }
    else { nExt = 2; wantVty = true; }
    if (focus === 'ext') { nExt = level === 'facil' ? 1 : level === 'normal' ? 2 : 3; wantVty = false; }
    if (focus === 'std') { nExt = level === 'examen' ? 1 : 0; wantVty = true; }
    if (focus === 'v6') { nExt = level === 'facil' ? 0 : 1; wantVty = true; }
    if (focus === 'dual') { nExt = level === 'examen' ? 2 : level === 'facil' ? 0 : 1; wantVty = true; }
    var placeFocus = focus === 'place';
    if (placeFocus) { nExt = level === 'facil' ? 1 : 2; wantVty = false; }
    var pool = R.shuffle(level === 'facil' ? ['hostNet', 'netNet', 'hostNet', 'hostRange', 'netNet'] : extTypes);
    if (placeFocus) pool = level === 'facil' ? ['onlyNet'] : R.shuffle(['stdIf', 'onlyNet', 'stdIf']).slice(0, 2);
    for (var i = 0; i < nExt; i++) reqTypes.push(pool[i % pool.length]);
    var vtyType = null;
    if (wantVty) vtyType = focus === 'v6' ? 'vty6' : focus === 'std' ? 'vty4' : focus === 'dual' ? 'dual' : (R.chance(0.3) ? 'vty4' : (R.chance(0.35), 'vty4'));
    if (!reqTypes.length && !vtyType) vtyType = 'vty4';

    /* --- topología --- */
    var kind = R.chance(0.55) ? 'ms' : 'r';
    var plan = kind === 'r' && R.chance(0.5) && reqTypes.length <= 2 ? 'vlsm' : 'v24';
    if (kind === 'ms' && reqTypes.length <= 2 && vtyType !== 'vty6' && vtyType !== 'dual' && R.chance(0.35)) plan = 'v23';
    var v6 = vtyType === 'vty6' || vtyType === 'dual' || (plan === 'v24' && R.chance(0.25));
    if (plan !== 'v24' && v6) plan = 'v24';
    var dn = kind === 'ms' ? R.pick([['MS1', 'MS2', 'MS3'], ['SW1', 'SW2', 'SW3'], ['L3-A', 'L3-B', 'L3-C']]) : R.pick([['R1', 'R2', 'R3'], ['RT1', 'RT2', 'RT3']]);
    var vlans = [], devs = [];
    var gwHigh = R.chance(0.5);
    if (plan === 'v24') {
      var base = R.pick(['192.168', '192.168', '172.' + R.int(16, 31), '10.' + R.int(1, 200)]);
      var ids = R.chance(0.5) ? [10, 20, 30, 40, 50, 60, 70, 80, 90] : R.shuffle([2, 3, 4, 5, 11, 12, 15, 21, 22, 25, 31, 33, 40, 44, 55, 60, 66, 77, 88, 99]).slice(0, 9).sort(function (a, b) { return a - b; });
      if (R.chance(0.5)) ids = R.shuffle(ids);
      for (var k = 0; k < 9; k++) {
        var vid = ids[k], net = NN.ip(base + '.' + vid + '.0');
        vlans.push({ vid: vid, dev: dn[Math.floor(k / 3)], net: net, len: 24, gw: net + (gwHigh ? 254 : 1), v6: v6 ? '2001:DB8:ACAD:' + vid + '::' : null });
      }
    } else if (plan === 'v23') {
      var b2 = '172.' + R.int(16, 31);
      var nb2 = NN.ip(b2 + '.0.0');
      var subs2 = [[0, 23], [512, 23], [1024, 23], [1536, 23], [2048, 27], [2080, 27]];
      var vids2 = R.shuffle([10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110]).slice(0, 6);
      var order2 = R.shuffle([0, 1, 2, 3, 4, 5]);
      for (var q2 = 0; q2 < 6; q2++) {
        var sb2 = subs2[order2[q2]], sz2 = Math.pow(2, 32 - sb2[1]);
        vlans.push({ vid: vids2[q2], dev: dn[Math.floor(q2 / 2)], net: nb2 + sb2[0], len: sb2[1], gw: nb2 + sb2[0] + (gwHigh ? sz2 - 2 : 1) });
      }
      vlans.sort(function (a, b) { return a.dev < b.dev ? -1 : a.dev > b.dev ? 1 : a.net - b.net; });
      var b3 = b2 + '.8';
    } else {
      var b3 = '192.168.' + R.int(1, 200);
      var nb = NN.ip(b3 + '.0');
      var subs = [[0, 26], [64, 26], [128, 26], [192, 28], [208, 28], [224, 28]];
      var vids = R.shuffle([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 20, 30]).slice(0, 6);
      var order = R.shuffle([0, 1, 2, 3, 4, 5]);
      for (var q = 0; q < 6; q++) {
        var sb = subs[order[q]];
        vlans.push({ vid: vids[q], dev: dn[Math.floor(q / 2)], net: nb + sb[0], len: sb[1], gw: nb + sb[0] + 1 });
      }
      vlans.sort(function (a, b) { return a.dev < b.dev ? -1 : a.dev > b.dev ? 1 : a.net - b.net; });
    }
    vlans.forEach(function (v) { v.size = Math.pow(2, 32 - v.len); v.v6gw = v.v6 ? v.v6 + (gwHigh ? '254' : '1') : null; });
    var linkBase = plan === 'v23' ? NN.ip(b3 + '.64') : plan === 'vlsm' ? NN.ip(b3 + '.240') : NN.ip(R.pick(['192.168.100.0', '10.0.0.0', '172.31.255.0']));
    var pairs = [[0, 1], [0, 2], [1, 2]];
    dn.forEach(function (name, di) {
      var ifs = vlans.filter(function (v) { return v.dev === name; }).map(function (v) {
        v.ifn = kind === 'ms' ? 'Vlan' + v.vid : 'GigabitEthernet0/0/0.' + v.vid;
        return { n: v.ifn, ip: NN.s(v.gw), len: v.len, ip6: v.v6gw, len6: 64, vid: v.vid };
      });
      pairs.forEach(function (p, pi) {
        var side = p.indexOf(di); if (side < 0) return;
        var other = dn[p[1 - side]];
        var ifn = kind === 'ms' ? 'GigabitEthernet0/' + (ifs.filter(function (f) { return f.link; }).length + 1) : 'GigabitEthernet0/0/' + (ifs.filter(function (f) { return f.link; }).length + 1);
        ifs.push({ n: ifn, ip: NN.s(linkBase + pi * 4 + 1 + side), len: 30, link: other });
      });
      devs.push({ name: name, kind: kind, ifs: ifs });
    });
    var sc = { seed: seed, level: level, focus: focus, kind: kind, plan: plan, v6: v6, devs: devs, vlans: vlans, reqs: [], pcs: [] };
    var H = function (v, off) { return NN.s(v.net + off); };
    var H6 = function (v, off) { return v.v6 + String(off); };
    var NET = function (v) { return NN.s(v.net) + '/' + v.len; };
    var safe = function (v, off) { if (v.net + off === v.gw) off += 1; return off; };

    /* --- reparto de VLAN --- */
    var dests = [], origins = [];
    function freeVlan(excl) { var c = vlans.filter(function (v) { return excl.indexOf(v) < 0; }); return c.length ? R.pick(c) : null; }
    var usedNames = {};
    function aclName(dev, type, hint) {
      var key;
      for (var t = 0; t < 20; t++) {
        key = type === 'std' ? R.pick(['SSH_ADMIN', 'SSH_ADMIN', 'ADMIN_SSH']) : type === 'v6' ? R.pick(['ADMIN-SSH6', 'SSH_ADMIN6']) : R.pick(['ACL_1', 'ACL1', 'ACL_2', 'ACL2', 'ACL_8_1', 'ACL_8_2']);
        if (type === 'v6') key = key.replace(/^\d+$/, 'ADMIN-SSH6');
        if (!usedNames[dev + key]) { usedNames[dev + key] = 1; return key; }
      }
      return 'ACL_X' + R.int(10, 99);
    }
    function placeTxt(dev, ifn, dir, why) {
      if (level === 'facil') return 'Aplícala en ' + dev + ', interfaz ' + ifn + ', de ' + (dir === 'in' ? 'entrada (in)' : 'salida (out)') + '.';
      if (level === 'normal') return why;
      return 'Aplícala donde corresponda.';
    }
    function fmtTxt(name, type, dev) {
      var num = /^\d+$/.test(name);
      var t = type === 'std' ? 'estándar' : type === 'v6' ? 'IPv6' : 'extendida';
      return num ? 'Usa en ' + dev + ' la ACL ' + t + ' numerada ' + name + '.' : 'Crea en ' + dev + ' la ACL ' + t + ' con nombre ' + name + '.';
    }
    function aclHeader(name, type) {
      if (/^\d+$/.test(name)) return null;
      return type === 'v6' ? 'ipv6 access-list ' + name : 'ip access-list ' + (type === 'std' ? 'standard ' : 'extended ') + name;
    }
    function aclBody(name, type, lines) {
      var h = aclHeader(name, type);
      if (!h) return lines.map(function (l) { return 'access-list ' + name + ' ' + l; });
      return [h].concat(lines.map(function (l) { return ' ' + l; }), [' exit']);
    }

    function stdIf(A, B) {
      var C = freeVlan([A, B]);
      var name;
      for (var g0 = 0; g0 < 20; g0++) { name = R.pick(['BLOQUEO_' + A.vid, 'STD_VLAN' + B.vid, String(R.int(10, 99)), String(R.int(10, 99))]); if (!usedNames[B.dev + name]) break; }
      usedNames[B.dev + name] = 1;
      var req = { type: 'stdIf', dev: B.dev, crit: [], sol: {}, hints: [], acl: name, aclType: 'standard', ifn: B.ifn, dir: 'out', org: A, dst: B };
      var srcProbe = [H(A, safe(A, 1)), H(A, A.size - 2 === A.gw - A.net ? A.size - 3 : A.size - 2)];
      var inside = [H(B, safe(B, 1)), H(B, B.size - 3 === B.gw - B.net ? B.size - 4 : B.size - 3)];
      var cIp = H(C, safe(C, 10 % C.size));
      var srcTxt = NN.s(A.net) + ' ' + wc(A.len);
      req.title = 'Estándar en una interfaz: aislar una red';
      req.based = 'Variante nueva (estándar cerca del destino)';
      req.text = R.pick(['Ningún equipo de la VLAN ' + A.vid + ' (' + NET(A) + ') puede comunicarse con la VLAN ' + B.vid + ' (' + NET(B) + '): se bloquea TODO el tráfico. La VLAN ' + A.vid + ' debe seguir llegando al resto de redes, y el resto de redes a la VLAN ' + B.vid + '.',
        'Aísla la VLAN ' + B.vid + ' (' + NET(B) + ') de la VLAN ' + A.vid + ' (' + NET(A) + '): nada de la ' + A.vid + ' puede llegar a ella. Todo lo demás debe seguir funcionando.']);
      req.fmt = 'Usa una ACL ESTÁNDAR ' + (/^\d+$/.test(name) ? 'numerada ' + name : 'con nombre ' + name) + ' en ' + B.dev + '. ' + placeTxt(B.dev, B.ifn, 'out', 'Piensa bien dónde: una estándar solo mira el origen.');
      var L = ['deny ' + srcTxt, 'permit any'];
      req.sol[B.dev] = aclBody(name, 'std', L).concat(['interface ' + B.ifn, ' ip access-group ' + name + ' out', ' exit']);
      req.hints.push('Solo importa el ORIGEN (toda la VLAN ' + A.vid + ') y se bloquea todo el tráfico → basta una ACL estándar. Regla: la estándar, lo más cerca posible del DESTINO. Si la pusieras de entrada en la VLAN ' + A.vid + ', esa VLAN tampoco podría llegar a ninguna otra red. Por eso va en ' + B.dev + ' ' + B.ifn + ' de SALIDA (out).');
      req.hints.push('Red ' + NET(A) + ' → ' + srcTxt + '. Después, "permit any": sin él, el deny implícito cortaría también al resto de redes que van hacia la VLAN ' + B.vid + '.');
      req.hints.push(null);
      var c = req.crit;
      c.push({ t: 'Existe la ACL estándar ' + name + ' en ' + B.dev, f: { k: 'acl', dev: B.dev, name: name, type: 'standard' } });
      c.push({ t: 'La VLAN ' + A.vid + ' ya no llega a la VLAN ' + B.vid + ' (ni ping ni web)', f: { k: 'blk', src: srcProbe, dst: inside, svc: ['ping', 'http'] } });
      c.push({ t: 'Otra red (VLAN ' + C.vid + ') sí llega a la VLAN ' + B.vid, base: 1, f: { k: 'ok', src: [cIp], dst: inside, svc: ['ping'] } });
      c.push({ t: 'La VLAN ' + A.vid + ' sigue llegando a otras redes (VLAN ' + C.vid + ')', base: 1, f: { k: 'ok', src: srcProbe, dst: [cIp], svc: ['ping'] } });
      c.push({ t: 'Aplicada en ' + B.dev + ' ' + B.ifn + ' de salida', f: { k: 'bind', dev: B.dev, ifn: B.ifn, dir: 'out', name: name } });
      req.ex = 'Ningún equipo de la VLAN ' + A.vid + ' puede comunicarse con la VLAN ' + B.vid + ' (todo el tráfico); el resto debe seguir funcionando.';
      req.exFmt = 'ACL estándar ' + (/^\d+$/.test(name) ? 'numerada ' : 'con nombre ') + name + ' en ' + B.dev + '.';
      req.pcs = [srcProbe[0], inside[0], cIp];
      req.g = { t: 'stdIf', srcLabel: 'la VLAN ' + A.vid, dstLabel: 'la VLAN ' + B.vid, srcAcl: srcTxt, svcs: [] };
      req.demo = { blk: [srcProbe[0], inside[0], 'ping'], ok: [srcProbe[0], cIp, 'ping'] };
      sc.reqs.push(req);
    }
    var roles = reqTypes.map(function () {
      var A, B, guard = 0;
      do {
        A = freeVlan(dests.concat(origins)); B = freeVlan(dests.concat(origins, [A]));
        guard++;
      } while (guard < 30 && (A && B && A.dev === B.dev && R.chance(0.7)));
      if (A && B) { origins.push(A); dests.push(B); }
      return [A, B];
    });
    reqTypes.forEach(function (t, ri) {
      var A = roles[ri][0], B = roles[ri][1];
      if (!A || !B) return;
      if (t === 'stdIf') return stdIf(A, B);
      var req = { type: t, dev: A.dev, crit: [], sol: {}, hints: [] };
      var svcs = R.shuffle(['ftp', 'tftp', 'http', 'smtp', 'snmp', 'dns', 'telnet']).slice(0, t === 'ping' || t === 'onlyNet' ? 1 : level === 'facil' ? 1 : R.int(1, 3));
      if (t === 'ping') svcs = [];
      if (t === 'onlyNet') svcs = [R.pick(['http', 'https', 'ftp', 'telnet'])];
      var name = aclName(A.dev, 'ext', t === 'onlyNet' ? 'WEB' : (svcs[0] ? svcs[0].toUpperCase() : 'ICMP'));
      req.acl = name; req.aclType = 'extended';
      var hostOrigin = t === 'hostRange' || t === 'hostNet';
      var oh = hostOrigin ? safe(A, R.pick([2, 3, 5, 10, 20, 25, 33].filter(function (x) { return x < A.size - 4; }))) : null;
      var srcTxt = hostOrigin ? 'host ' + H(A, oh) : NN.s(A.net) + ' ' + wc(A.len);
      var srcProbe = hostOrigin ? [H(A, oh)] : [H(A, safe(A, 1)), H(A, A.size - 2 === A.gw - A.net ? A.size - 3 : A.size - 2)];
      var otherSrc = hostOrigin ? H(A, safe(A, oh + 1 === A.gw - A.net ? oh + 2 : oh + 1)) : null;
      var C = freeVlan([A, B]);
      if (!hostOrigin) otherSrc = H(C, safe(C, 10 % C.size));
      var Dv = vlans.filter(function (v) { return dests.indexOf(v) < 0 && v !== A && v !== B; });
      var D = Dv.length ? R.pick(Dv) : null;
      var lo, hi, dstBlocks, dstTxt, inside, outside = [];
      if (t === 'hostRange' || t === 'netRange') {
        var mx = Math.min(B.size - 3, 60);
        lo = R.pick([0, 1, 1, 0, B.size >= 64 ? 8 * R.int(1, 3) : 0]);
        do { hi = R.int(lo + 5, Math.max(lo + 6, mx)); } while ((hi - (lo === 1 ? 0 : lo) + 1) & (hi - (lo === 1 ? 0 : lo)) && false);
        if (hi > B.size - 3) hi = B.size - 3;
        dstBlocks = blocks(lo, hi).map(function (b) { return b[1] === 1 ? 'host ' + H(B, b[0]) : H(B, b[0]) + ' ' + NN.s(b[1] - 1); });
        var first = lo === 0 ? 1 : lo;
        inside = [H(B, safe(B, first)), H(B, Math.floor((first + hi) / 2) === B.gw - B.net ? Math.floor((first + hi) / 2) + 1 : Math.floor((first + hi) / 2)), H(B, hi === B.gw - B.net ? hi - 1 : hi)];
        outside.push(H(B, safe(B, hi + 1)));
        if (lo > 1) outside.push(H(B, lo - 1));
        var last = NN.s(B.net + hi).split('.').pop(), fst = NN.s(B.net + lo).split('.').pop();
        dstTxt = R.pick([
          'las direcciones de la ' + NN.s(B.net + lo) + ' a la ' + NN.s(B.net + hi) + ' (ambas incluidas)',
          (lo === 0 ? 'las ' + (hi + 1) + ' primeras direcciones (de la .' + fst + ' a la .' + last + ')' : 'los equipos de la .' + fst + ' a la .' + last)
        ]) + ' de la VLAN ' + B.vid + ' (' + NET(B) + ')';
      } else if (t === 'onlyNet') {
        var so = safe(B, R.pick([10, 11, 12, 20, 21]) % (B.size - 2) || 5);
        dstBlocks = ['host ' + H(B, so)];
        inside = [H(B, so)]; outside = [H(B, safe(B, so + 1))];
        dstTxt = 'el servidor ' + H(B, so) + ' (VLAN ' + B.vid + ')';
      } else {
        dstBlocks = [NN.s(B.net) + ' ' + wc(B.len)];
        inside = [H(B, safe(B, 1)), H(B, B.size - 3 === B.gw - B.net ? B.size - 4 : B.size - 3)];
        dstTxt = 'la VLAN ' + B.vid + ' (' + NET(B) + ')';
        if (D) outside.push(H(D, safe(D, 10 % D.size)));
      }
      req.dst = B; req.org = A;
      var svLabs = svcs.map(LP);
      var srcName = hostOrigin ? 'el equipo ' + H(A, oh) : 'la VLAN ' + A.vid + ' (' + NET(A) + ')';
      var lines = [];
      var txt;
      if (t === 'ping') {
        txt = R.pick(['Los equipos de ' + srcName + ' no deben poder hacer ' + PING + ' a ' + dstTxt + '. El resto del tráfico entre ambas redes sí debe funcionar.',
          'Impide el ' + PING + ' desde ' + srcName + ' hacia ' + dstTxt + ' sin cortar ningún otro servicio.']);
        dstBlocks.forEach(function (d) { lines.push('deny icmp ' + srcTxt + ' ' + d + ' echo'); });
      } else if (t === 'onlyNet') {
        var s0 = svcs[0];
        txt = R.pick(['Solo ' + srcName + ' puede acceder por ' + LP(s0) + ' a ' + dstTxt + '. Ninguna otra red puede usar ' + SV[s0].lab + ' con ese servidor, pero todo lo demás debe seguir funcionando.',
          'El servicio ' + LP(s0) + ' de ' + dstTxt + ' es exclusivo de ' + srcName + '. Al resto de redes se les niega solo ese servicio.']);
        lines.push('permit ' + SV[s0].proto + ' ' + srcTxt + ' ' + dstBlocks[0] + ' ' + SV[s0].spec);
        lines.push('deny ' + SV[s0].proto + ' any ' + dstBlocks[0] + ' ' + SV[s0].spec);
      } else {
        txt = R.pick([
          srcName.charAt(0).toUpperCase() + srcName.slice(1) + ' no puede usar ' + list(svLabs) + ' con ' + dstTxt + '.',
          'Impide que ' + srcName + ' acceda por ' + list(svLabs) + ' a ' + dstTxt + '.',
          'Bloquea ' + list(svLabs) + ' desde ' + srcName + ' hacia ' + dstTxt + '. El resto del tráfico debe seguir funcionando.']);
        svcs.forEach(function (s) { dstBlocks.forEach(function (d) { lines.push('deny ' + SV[s].proto + ' ' + srcTxt + ' ' + d + ' ' + SV[s].spec); }); });
      }
      lines.push('permit ip any any');
      var ifDev = t === 'onlyNet' ? B.dev : A.dev, ifn = t === 'onlyNet' ? B.ifn : A.ifn, dir = t === 'onlyNet' ? 'out' : 'in';
      req.dev = ifDev; req.ifn = ifn; req.dir = dir;
      if (t === 'onlyNet') { usedNames[ifDev + name] = 1; }
      req.text = txt;
      var NM = { ftp: 'FTP', tftp: 'TFTP', http: 'HTTP', smtp: 'SMTP', snmp: 'SNMP', dns: 'DNS', telnet: 'Telnet' };
      var sn = svcs.map(LP);
      var ni = sn.length === 1 ? sn[0] : sn.slice(0, -1).join(', ') + ' ni ' + sn[sn.length - 1];
      var rg = (t === 'hostRange' || t === 'netRange') ? (lo === 0 ? 'las ' + (hi + 1) + ' primeras IP' : 'las IP de la ' + NN.s(B.net + lo) + ' a la ' + NN.s(B.net + hi)) : '';
      req.ex = ({ hostRange: list(sn) + ' de ' + (hostOrigin ? H(A, oh) : '') + ' a ' + rg + ' de la VLAN ' + B.vid,
        netRange: 'La VLAN ' + A.vid + ' no puede usar ' + ni + ' hacia ' + rg + ' de la VLAN ' + B.vid,
        hostNet: 'Se bloquea ' + list(sn) + ' del equipo ' + (hostOrigin ? H(A, oh) : '') + ' hacia la red de la VLAN ' + B.vid,
        netNet: 'La VLAN ' + A.vid + ' no puede usar ' + ni + ' hacia la VLAN ' + B.vid })[t] + '.';
      req.exFmt = 'ACL extendida con nombre ' + name + ' en ' + ifDev + '.';
      req.fmt = fmtTxt(name, 'ext', ifDev) + ' ' + placeTxt(ifDev, ifn, dir, t === 'onlyNet' ? 'Piensa bien dónde: afecta a TODOS los orígenes menos uno.' : 'Aplícala lo más cerca posible del origen.');
      req.title = ({ hostRange: 'Host → rango de direcciones', netRange: 'Red → rango de direcciones', hostNet: 'Host → red completa', netNet: 'Red → red', ping: 'Bloquear solo el ping', onlyNet: 'Servicio exclusivo de una red' })[t];
      req.based = ({ hostRange: 'Como la Práctica 1 (ACL_1)', netRange: 'Como la Práctica 1 (ACL de la VLAN 50)', hostNet: 'Como la Práctica 2 (ACL1)', netNet: 'Como el Simulacro 1', ping: 'Variante nueva', onlyNet: 'Variante nueva (ACL de salida)' })[t];
      req.sol[ifDev] = aclBody(name, 'ext', lines).concat(['interface ' + ifn, ' ip access-group ' + name + ' ' + dir, ' exit']);
      /* pistas */
      var an = 'Origen: ' + (hostOrigin ? 'un solo equipo → host ' + H(A, oh) : 'toda la red ' + NET(A) + ' → ' + srcTxt) + '. Destino: ' + dstTxt + '. ';
      an += t === 'ping' ? 'Servicio: ping = protocolo icmp (tipo echo). ' : 'Servicio: ' + svcs.map(function (s) { return SV[s].lab + ' = ' + SV[s].port; }).join(' · ') + '. ';
      an += 'Tipo: extendida, porque hay destino' + (t === 'ping' ? ' y protocolo.' : ' y puerto.') + ' ';
      an += t === 'onlyNet' ? 'Dónde: como afecta a muchos orígenes, se pone UNA vez cerca del destino: ' + B.dev + ' ' + B.ifn + ' de SALIDA (out).' : 'Dónde: cerca del origen → ' + A.dev + ' ' + A.ifn + ' de entrada (in).';
      req.hints.push(an);
      var wtxt = (hostOrigin ? '' : 'Red ' + NET(A) + ' → wildcard ' + wc(A.len) + '. ');
      if (t === 'hostRange' || t === 'netRange') wtxt += 'El rango ' + NN.s(B.net + lo) + '–' + NN.s(B.net + hi) + (dstBlocks.length > 1 ? ' no cabe en una sola wildcard: ' + dstBlocks.join('  +  ') + '. Hace falta una línea deny por cada trozo y por cada servicio.' : ' es un bloque exacto: ' + dstBlocks[0] + '.') + (lo === 1 ? ' (Incluir la .0 no molesta: es la dirección de red.)' : '');
      else if (t === 'onlyNet') wtxt += 'El orden importa: primero el permit de la red autorizada, luego el deny de ese servicio para any, y al final permit ip any any.';
      else wtxt += 'Red ' + NET(B) + ' → wildcard ' + wc(B.len) + '.';
      req.hints.push(wtxt + ' No olvides el permit ip any any final.');
      req.hints.push(null);
      /* criterios */
      var c = req.crit;
      c.push({ t: 'Existe la ACL extendida ' + name + ' en ' + ifDev, f: { k: 'acl', dev: ifDev, name: name, type: 'extended' } });
      if (t === 'onlyNet') {
        var s1 = svcs[0];
        c.push({ t: 'Desde ' + C.vid + ' (otra VLAN) ya no hay ' + SV[s1].lab + ' al servidor', f: { k: 'blk', src: [H(C, safe(C, 10 % C.size))], dst: inside, svc: SV[s1].probes } });
        var E2 = vlans.filter(function (v) { return v !== A && v !== B && v !== C; });
        if (E2.length) { var Ex = R.pick(E2); c.push({ t: 'Desde la VLAN ' + Ex.vid + ' tampoco', f: { k: 'blk', src: [H(Ex, safe(Ex, 10 % Ex.size))], dst: inside, svc: SV[s1].probes } }); }
        c.push({ t: 'La VLAN ' + A.vid + ' sí puede usar ' + SV[s1].lab + ' con el servidor', base: 1, f: { k: 'ok', src: srcProbe, dst: inside, svc: SV[s1].probes } });
        c.push({ t: 'El resto sigue funcionando (ping al servidor, ' + SV[s1].lab + ' a otro equipo de la VLAN ' + B.vid + ')', base: 1, f: { k: 'ok', src: [H(C, safe(C, 10 % C.size))], dst: inside, svc: ['ping'], and: { src: [H(C, safe(C, 10 % C.size))], dst: outside, svc: SV[s1].probes } } });
      } else if (t === 'ping') {
        c.push({ t: 'El ping de ' + (hostOrigin ? H(A, oh) : 'la VLAN ' + A.vid) + ' a la VLAN ' + B.vid + ' ya no funciona', f: { k: 'blk', src: srcProbe, dst: inside, svc: ['ping'] } });
        c.push({ t: 'Pero HTTP y FTP entre ambas redes siguen funcionando', base: 1, f: { k: 'ok', src: srcProbe, dst: inside, svc: ['http', 'ftp'] } });
        c.push({ t: 'Otras redes sí pueden hacer ping a la VLAN ' + B.vid, base: 1, f: { k: 'ok', src: [otherSrc], dst: inside, svc: ['ping'] } });
      } else {
        svcs.forEach(function (s) {
          c.push({ t: SV[s].lab + ' bloqueado hacia los equipos ' + inside.map(function (x) { return '.' + x.split('.').pop(); }).join(', ') + ' (IP de prueba dentro del destino)', f: { k: 'blk', src: srcProbe, dst: inside, svc: SV[s].probes } });
        });
        if (outside.length) c.push({ t: (t === 'hostRange' || t === 'netRange' ? 'El rango es exacto: los equipos ' + outside.map(function (x) { return '.' + x.split('.').pop(); }).join(' y ') + ' (fuera del rango) no se bloquean' : 'Otra red (' + outside[0] + ') no se ve afectada'), base: 1, f: { k: 'ok', src: srcProbe, dst: outside, svc: SV[svcs[0]].probes } });
        c.push({ t: 'Solo afecta a ' + (hostOrigin ? H(A, oh) : 'la VLAN ' + A.vid) + ': ' + otherSrc + ' sí puede', base: 1, f: { k: 'ok', src: [otherSrc], dst: inside.slice(0, 1), svc: SV[svcs[0]].probes } });
        var others = ['ping', 'http', 'ftp', 'dns'].filter(function (s) { return svcs.indexOf(s) < 0; }).slice(0, 2);
        c.push({ t: 'El resto del tráfico pasa (' + others.join(', ') + ')', base: 1, f: { k: 'ok', src: srcProbe, dst: inside.slice(0, 1), svc: others } });
      }
      c.push({ t: 'Aplicada en ' + ifDev + ' ' + ifn + ' de ' + (dir === 'in' ? 'entrada' : 'salida'), f: { k: 'bind', dev: ifDev, ifn: ifn, dir: dir, name: name } });
      req.pcs = [srcProbe[0], inside[0]].concat(outside.slice(0, 1), [otherSrc]);
      req.g = { t: t, hostOrigin: hostOrigin, srcLabel: srcName, srcAcl: srcTxt, srcLen: A.len, dstLabel: dstTxt, dstAcl: dstBlocks, dstLen: B.len, svcs: svcs };
      req.demo = t === 'onlyNet' ? { blk: [otherSrc, inside[0], svcs[0]], ok: [srcProbe[0], inside[0], svcs[0]] }
        : t === 'ping' ? { blk: [srcProbe[0], inside[0], 'ping'], ok: [srcProbe[0], inside[0], 'http'] }
        : { blk: [srcProbe[0], inside[0], svcs[0]], ok: [srcProbe[0], inside[0], 'ping'] };
      sc.reqs.push(req);
    });

    /* --- VTY --- */
    if (vtyType) {
      var X = R.pick(devs), xd = X.name;
      var xv = vlans.filter(function (v) { return v.dev === xd && dests.indexOf(v) < 0; })[0] || vlans.filter(function (v) { return v.dev === xd; })[0];
      var allowN = R.int(1, Math.min(3, vlans.length - 2));
      var allowed = R.shuffle(vlans).slice(0, allowN);
      var denied = vlans.filter(function (v) { return allowed.indexOf(v) < 0; });
      var dual = vtyType === 'dual', dualBase = dual ? R.pick(['SSH_ADMIN', 'SSH_ADMIN', 'ADMIN_SSH']) : null;
      if (dual) { usedNames[xd + dualBase] = 1; usedNames[xd + dualBase + '6'] = 1; }
      (dual ? ['vty4', 'vty6'] : [vtyType]).forEach(function (vtyType) {
      var target = vtyType === 'vty6' ? xv.v6gw : NN.s(xv.gw);
      var req2 = { type: vtyType, dev: xd, crit: [], sol: {}, hints: [] };
      var nm = dual ? (vtyType === 'vty6' ? dualBase + '6' : dualBase) : aclName(xd, vtyType === 'vty6' ? 'v6' : 'std', 'SSH');
      req2.acl = nm; req2.aclType = vtyType === 'vty6' ? 'ipv6' : 'standard';
      var adminHost = null;
      if (false) {
        var hv = R.pick(denied); var off = safe(hv, R.int(2, Math.min(40, hv.size - 3)));
        adminHost = { v: hv, ip: H(hv, off), nb: H(hv, safe(hv, off + 1 === hv.gw - hv.net ? off + 2 : off + 1)) };
      }
      var nets = allowed.map(function (v) { return vtyType === 'vty6' ? v.v6 + '/64' : NET(v); });
      req2.title = vtyType === 'vty6' ? 'Acceso SSH por IPv6 a ' + xd : 'Quién puede entrar por SSH a ' + xd;
      req2.based = vtyType === 'vty6' ? 'Como la Práctica 2 (ADMIN-SSH6)' : 'Como la Práctica 3 (SSH_ADMIN)';
      req2.text = vtyType === 'vty6'
        ? R.pick(['Por IPv6, solo ' + (nets.length > 1 ? 'las redes ' : 'la red ') + list(nets) + (nets.length > 1 ? ' pueden' : ' puede') + ' administrar ' + xd + ' por SSH (TCP 22).', 'Limita el acceso SSH (TCP 22) por IPv6 de ' + xd + ' a ' + list(nets) + '.'])
        : R.pick(['Solo ' + (nets.length > 1 ? 'las redes ' : 'la red ') + list(nets) + (adminHost ? ' y el PC del administrador ' + adminHost.ip : '') + (nets.length > 1 || adminHost ? ' pueden' : ' puede') + ' conectarse por SSH (TCP 22) a ' + xd + '.',
          'Restringe el acceso remoto por SSH (TCP 22) a ' + xd + ': únicamente ' + list(nets.concat(adminHost ? ['el equipo ' + adminHost.ip] : [])) + '.']);
      req2.fmt = fmtTxt(nm, vtyType === 'vty6' ? 'v6' : 'std', xd) + (level === 'facil' ? ' Aplícala a las líneas VTY con ' + (vtyType === 'vty6' ? 'ipv6 access-class' : 'access-class') + '.' : '');
      var L = allowed.map(function (v) { return vtyType === 'vty6' ? 'permit ipv6 ' + v.v6 + '/64 any' : 'permit ' + NN.s(v.net) + ' ' + wc(v.len); });
      if (adminHost) L.push('permit host ' + adminHost.ip);
      var vtyLines = ['line vty 0 15', vtyType === 'vty6' ? ' ipv6 access-class ' + nm + ' in' : ' access-class ' + nm + ' in', ' exit'];
      req2.sol[xd] = aclBody(nm, vtyType === 'vty6' ? 'v6' : 'std', L).concat(vtyLines);
      req2.hints.push('Solo importa QUIÉN se conecta (el origen), así que ' + (vtyType === 'vty6' ? 'basta una ACL IPv6 con "permit ipv6 <red>/64 any".' : 'es una ACL ESTÁNDAR: solo permit + origen.') + ' No se aplica en una interfaz: va en "line vty 0 15" con ' + (vtyType === 'vty6' ? '"ipv6 access-class NOMBRE in"' : '"access-class NOMBRE in"') + '. El resto queda bloqueado por el deny implícito, no hace falta escribirlo.');
      req2.hints.push(vtyType === 'vty6' ? 'En IPv6 no hay wildcard: se escribe el prefijo, p. ej. ' + nets[0] + '.' : allowed.map(function (v) { return '/' + v.len + ' → ' + NN.s(v.net) + ' ' + wc(v.len); }).join(' · ') + (adminHost ? ' · un solo PC → "permit host ' + adminHost.ip + '" (o la IP sola)' : ''));
      req2.hints.push(null);
      var c2 = req2.crit;
      c2.push({ t: 'Existe la ACL ' + (vtyType === 'vty6' ? 'IPv6 ' : 'estándar ') + nm + ' en ' + xd, f: { k: 'acl', dev: xd, name: nm, type: req2.aclType } });
      var mk4 = function (v, a) { return vtyType === 'vty6' ? H6(v, a) : H(v, a); };
      allowed.forEach(function (v) {
        c2.push({ t: nets[allowed.indexOf(v)] + ' puede entrar por SSH', base: 1, f: { k: 'ok', src: [mk4(v, safe(v, 2)), mk4(v, v.size - 2 === v.gw - v.net ? v.size - 3 : v.size - 2)], dst: [target], svc: ['ssh'] } });
      });
      var dpk = R.shuffle(denied).slice(0, 2).filter(function (v) { return !adminHost || v !== adminHost.v; });
      if (!dpk.length) dpk = denied.slice(0, 1);
      c2.push({ t: 'Las demás redes no entran (' + dpk.map(function (v) { return 'VLAN ' + v.vid; }).join(', ') + ')', f: { k: 'blk', src: dpk.map(function (v) { return mk4(v, safe(v, 5)); }), dst: [target], svc: ['ssh'] } });
      if (adminHost) {
        c2.push({ t: 'El PC del administrador ' + adminHost.ip + ' entra', base: 1, f: { k: 'ok', src: [adminHost.ip], dst: [target], svc: ['ssh'] } });
        c2.push({ t: 'Pero su vecino ' + adminHost.nb + ' no', f: { k: 'blk', src: [adminHost.nb], dst: [target], svc: ['ssh'] } });
      }
      c2.push({ t: 'Aplicada en line vty con ' + (vtyType === 'vty6' ? 'ipv6 access-class' : 'access-class') + ' (in)', f: { k: 'vty', dev: xd, key: vtyType === 'vty6' ? 'in6' : 'in', name: nm } });
      c2.push({ t: 'No está aplicada en ninguna interfaz', base: 1, f: { k: 'notif', dev: xd, name: nm } });
      req2.target = target;
      var one = allowed.length === 1, vl = list(allowed.map(function (v) { return String(v.vid); }));
      req2.ex = vtyType === 'vty6' ? 'Por IPv6, solo ' + (one ? 'la red de administración (VLAN ' + vl + ') puede' : 'las redes de administración (VLAN ' + vl + ') pueden') + ' entrar por SSH (TCP 22) a ' + xd + '.'
        : 'Solo ' + (one ? 'la VLAN de administración (' + vl + ') puede' : 'las VLAN de administración (' + vl + ') pueden') + ' entrar por SSH (TCP 22) a ' + xd + '.';
      req2.exFmt = 'ACL ' + (vtyType === 'vty6' ? 'IPv6' : 'estándar') + ' con nombre ' + nm + ' en ' + xd + '.';
      req2.g = { t: vtyType, nets: nets, allowed: allowed.map(function (v) { return { net: NN.s(v.net), len: v.len, wc: wc(v.len), mask: NN.s(NN.mask(v.len)), v6: v.v6 }; }), admin: adminHost ? adminHost.ip : null };
      req2.demo = { ok: [mk4(allowed[0], safe(allowed[0], 2)), target, 'ssh'], blk: [mk4(dpk[0], safe(dpk[0], 5)), target, 'ssh'] };
      req2.pcs = [mk4(allowed[0], safe(allowed[0], 2)), mk4(dpk[0], safe(dpk[0], 5))].concat(adminHost ? [adminHost.ip, adminHost.nb] : []);
      if (dual) {
        var vl2 = list(allowed.map(function (v) { return String(v.vid); })), pl = allowed.length > 1;
        var n4 = list(allowed.map(function (v) { return NET(v); })), n6 = list(allowed.map(function (v) { return v.v6 + '/64'; }));
        req2.dual = true;
        req2.based = 'Como la Práctica 3 (SSH_ADMIN + SSH_ADMIN6)';
        if (vtyType === 'vty4') {
          req2.title = 'SSH en IPv4 e IPv6 a ' + xd + ' · 1/2: IPv4';
          req2.text = 'Los PC tienen IPv4 e IPv6. Solo ' + (pl ? 'las VLAN de administración (' + vl2 + ') pueden' : 'la VLAN de administración (' + vl2 + ') puede') + ' entrar por SSH (TCP 22) a ' + xd + ', tanto por IPv4 como por IPv6. Este apartado es la parte IPv4: ' + n4 + '.';
          req2.ex = 'Solo ' + (pl ? 'las VLAN de administración (' + vl2 + ') pueden' : 'la VLAN de administración (' + vl2 + ') puede') + ' entrar por SSH (TCP 22) a ' + xd + ', por IPv4 y por IPv6. Parte IPv4.';
          req2.hints.splice(2, 0, 'Es la mitad de un requisito doble: en el apartado siguiente harás la ACL IPv6 ' + dualBase + '6. Las dos van en la misma "line vty 0 15".');
        } else {
          req2.title = 'SSH en IPv4 e IPv6 a ' + xd + ' · 2/2: IPv6';
          req2.text = 'Parte IPv6 del mismo requisito: por IPv6, solo ' + (pl ? 'las redes ' + n6 + ' pueden' : 'la red ' + n6 + ' puede') + ' entrar por SSH (TCP 22) a ' + xd + '. Si solo pones la ACL IPv4, por IPv6 sigue entrando cualquiera.';
          req2.ex = 'Mismo requisito por IPv6: solo ' + (pl ? 'las VLAN de administración (' + vl2 + ') pueden' : 'la VLAN de administración (' + vl2 + ') puede') + ' entrar por SSH (TCP 22) a ' + xd + '. Parte IPv6.';
          req2.hints.splice(2, 0, 'Una ACL no puede mezclar IPv4 e IPv6: esta es otra ACL distinta (' + dualBase + '6) y se aplica en la misma line vty con "ipv6 access-class ' + dualBase + '6 in", junto a "access-class ' + dualBase + ' in".');
        }
      }
      sc.reqs.push(req2);
      });
    }

    if (fixFocus) breakAll(sc, R);
    /* --- PCs --- */
    var seen = {}, pcs = [];
    function addPc(ip) {
      if (!ip || seen[ip]) return;
      var fam = NN.fam(ip), a = NN.parse(ip), v = null;
      vlans.forEach(function (x) {
        if (fam === 4 && ((a & NN.mask(x.len)) >>> 0) === x.net) v = x;
        if (fam === 6 && x.v6 && NN.in6(a, NN.ip6(x.v6 + '0'), 64)) v = x;
      });
      if (!v) return;
      var v4 = fam === 4 ? ip : null, v6a = fam === 6 ? ip : null;
      var twin = pcs.filter(function (p) { return p.vlan === v.vid && ((v4 && !p.ip && p.ip6) || (v6a && !p.ip6)); })[0];
      if (fam === 6) { var off6 = parseInt(ip.split(':').pop(), 10); var ip4 = H(v, off6); var ex = pcs.filter(function (p) { return p.ip === ip4; })[0]; if (ex) { ex.ip6 = ip; seen[ip] = 1; return; } v4 = ip4; }
      seen[ip] = 1; if (v4) seen[v4] = 1;
      var off = NN.ip(v4) - v.net;
      pcs.push({ ip: v4, ip6: v6a || (v.v6 ? H6(v, off) : null), len: v.len, gw: NN.s(v.gw), gw6: v.v6gw, vlan: v.vid, dev: v.dev });
      if (twin) { }
    }
    sc.reqs.forEach(function (r) { (r.pcs || []).forEach(addPc); });
    vlans.forEach(function (v) { if (!pcs.some(function (p) { return p.vlan === v.vid; })) addPc(H(v, safe(v, 10 % v.size))); });
    pcs.sort(function (a, b) { return a.dev < b.dev ? -1 : a.dev > b.dev ? 1 : NN.ip(a.ip) - NN.ip(b.ip); });
    pcs.forEach(function (p, i) { p.name = 'PC' + (i + 1); });
    sc.pcs = pcs;
    sc.id = String(seed % 100000).padStart(5, '0');
    return sc;
  }

  /* --- modo «Encuentra el fallo»: se estropea la solución de cada apartado --- */
  var isAce = function (l) { return /^\s*(permit|deny)\b/.test(l) || /^access-list \d+ (permit|deny)/.test(l); };
  var NUMP = { 'eq www': 'eq 80', 'range 20 ftp': 'range 20 21', 'eq smtp': 'eq 25', 'eq telnet': 'eq 23', 'eq tftp': 'eq 69', 'eq domain': 'eq 53', 'eq 443': 'eq 443', 'range 161 162': 'range 161 162' };
  function aclHead(r) { return /^\d+$/.test(r.acl) ? null : (r.aclType === 'ipv6' ? 'ipv6 access-list ' : 'ip access-list ' + r.aclType + ' ') + r.acl; }
  function rebuild(r, body) { var h = aclHead(r); return [h ? 'no ' + h : 'no access-list ' + r.acl].concat(body.filter(function (l) { return !/^\s*(interface|ip access-group|line vty|access-class|ipv6 access-class|exit)\b/.test(l.trim()) || /^(ip|ipv6) access-list/.test(l.trim()); }).filter(function (l) { return l.trim() !== 'exit'; })); }
  function faults(sc, r, R) {
    var dev = Object.keys(r.sol)[0], sol = r.sol[dev], F = [];
    var vty = !r.ifn, ag = vty ? null : sol.findIndex(function (l) { return /access-group/.test(l); });
    var body = function () { return rebuild(r, sol); };
    if (!vty) {
      var od = r.dir === 'in' ? 'out' : 'in';
      F.push({ k: 'dir', cat: 'Mira en qué SENTIDO está aplicada la ACL.', d: 'La ACL está aplicada de ' + (od === 'in' ? 'entrada (in)' : 'salida (out)') + ' en ' + r.ifn + ', y el tráfico que hay que filtrar va en el otro sentido: tiene que ser ' + r.dir + '.',
        pre: sol.map(function (l) { return /access-group/.test(l) ? l.replace(/ (in|out)$/, ' ' + od) : l; }), fix: ['interface ' + r.ifn, ' no ip access-group ' + r.acl + ' ' + od, ' ip access-group ' + r.acl + ' ' + r.dir, ' exit'] });
      var others = N_dev(sc, dev).ifs.filter(function (f) { return f.n !== r.ifn && !sc.reqs.some(function (q) { return q.ifn === f.n && q.dev === dev; }); });
      if (others.length) { var wi = R.pick(others).n; F.push({ k: 'iface', cat: 'Comprueba en qué INTERFAZ está aplicada (show ip interface).', d: 'La ACL está aplicada en ' + wi + ', pero va en ' + r.ifn + '.',
        pre: sol.map(function (l) { return l.trim() === 'interface ' + r.ifn ? 'interface ' + wi : l; }), fix: ['interface ' + wi, ' no ip access-group ' + r.acl + ' ' + r.dir, ' exit', 'interface ' + r.ifn, ' ip access-group ' + r.acl + ' ' + r.dir, ' exit'] }); }
      var wn = /_/.test(r.acl) ? r.acl.replace('_', '') : /^\d+$/.test(r.acl) ? String(+r.acl + 1) : r.acl + '_1';
      F.push({ k: 'name', cat: 'Compara el NOMBRE de la ACL con el que se usa al aplicarla.', d: 'En la interfaz se aplicó "' + wn + '", que no existe (una ACL inexistente deja pasar todo). El nombre correcto es ' + r.acl + '.',
        pre: sol.map(function (l) { return /access-group/.test(l) ? l.replace(' ' + r.acl + ' ', ' ' + wn + ' ') : l; }), fix: ['interface ' + r.ifn, ' no ip access-group ' + wn + ' ' + r.dir, ' ip access-group ' + r.acl + ' ' + r.dir, ' exit'] });
    } else {
      F.push({ k: 'vtyapp', cat: 'Revisa si la ACL está realmente aplicada en las líneas VTY.', d: 'La ACL existe pero no está aplicada en line vty: falta "access-class ' + r.acl + ' in".',
        pre: sol.filter(function (l) { return !/access-class/.test(l); }), fix: ['line vty 0 15', (r.aclType === 'ipv6' ? ' ipv6 access-class ' : ' access-class ') + r.acl + ' in', ' exit'] });
      if (r.aclType !== 'ipv6') F.push({ k: 'vtyout', cat: 'Mira el SENTIDO de access-class.', d: 'Está puesta como "access-class ' + r.acl + ' out", que filtra las conexiones que SALEN del equipo. Para limitar quién entra por SSH es "in".',
        pre: sol.map(function (l) { return /access-class/.test(l) ? l.replace(/ in$/, ' out') : l; }), fix: ['line vty 0 15', ' no access-class ' + r.acl + ' out', ' access-class ' + r.acl + ' in', ' exit'] });
    }
    var aces = sol.filter(isAce), lastP = sol.map(function (l, i) { return [l, i]; }).filter(function (x) { return /permit (ip|ipv6) any any|permit any\s*$/.test(x[0]); }).pop();
    if (lastP && !vty) F.push({ k: 'noperm', cat: 'Lee la ACL de arriba abajo: ¿qué pasa con el tráfico que no coincide con ninguna línea?', d: 'Falta la última línea "' + lastP[0].trim().replace(/^access-list \d+ /, '') + '": sin ella, el deny implícito bloquea todo lo demás.',
      pre: sol.filter(function (l, i) { return i !== lastP[1]; }), fix: body() });
    if (lastP && aces.length > 1) { var fi = sol.findIndex(isAce); F.push({ k: 'order', cat: 'El ORDEN de las líneas importa: manda la primera que coincide.', d: 'La línea "' + lastP[0].trim().replace(/^access-list \d+ /, '') + '" está la primera, así que deja pasar todo y las demás nunca se usan. Tiene que ir al final.',
      pre: sol.filter(function (l, i) { return i !== lastP[1]; }).reduce(function (a, l, i) { if (i === fi) a.push(lastP[0]); a.push(l); return a; }, []), fix: body() }); }
    var wl = sol.findIndex(function (l) { return isAce(l) && /\b0\.0\.(0\.(3|7|15|31|63|127|255)|1\.255|3\.255)\b/.test(l); });
    if (wl >= 0) { var m = sol[wl].match(/\b0\.0\.(?:0\.(?:3|7|15|31|63|127|255)|1\.255|3\.255)\b/)[0]; var wcv = m.split('.').map(Number), mask = wcv.map(function (x) { return 255 - x; }).join('.');
      var bad = R.chance(0.5) ? mask : (wcv[3] > 3 && wcv[2] === 0 ? '0.0.0.' + ((wcv[3] + 1) / 2 - 1) : mask);
      F.push({ k: 'wc', cat: 'Revisa las WILDCARD (255.255.255.255 − máscara).', d: 'En la línea "' + sol[wl].trim().replace(/^access-list \d+ /, '') + '" la wildcard debería ser ' + m + ' y está puesta ' + bad + (bad === mask ? ' (eso es la máscara, no la wildcard).' : ' (solo cubre la mitad de la red).'),
        pre: sol.map(function (l, i) { return i === wl ? l.replace(m, bad) : l; }), fix: body() }); }
    var pl = sol.findIndex(function (l) { return isAce(l) && /deny (tcp|udp) /.test(l) && Object.keys(NUMP).some(function (k) { return l.indexOf(' ' + k) > 0; }); });
    if (pl >= 0) { var ln = sol[pl]; Object.keys(NUMP).forEach(function (k) { ln = ln.replace(' ' + k, ' ' + NUMP[k]); }); var wrongP = /deny tcp /.test(ln) ? 'udp' : 'tcp'; ln = ln.replace(/deny (tcp|udp) /, 'deny ' + wrongP + ' ');
      F.push({ k: 'proto', cat: 'Comprueba el PROTOCOLO de cada servicio (¿TCP o UDP?).', d: 'La línea del servicio usa ' + wrongP + ', pero ese servicio va por ' + (wrongP === 'tcp' ? 'udp' : 'tcp') + '.',
        pre: sol.map(function (l, i) { return i === pl ? ln : l; }), fix: body() }); }
    var hl = sol.findIndex(function (l) { return isAce(l) && /host \d+\.\d+\.\d+\.\d+/.test(l) && /deny/.test(l); });
    if (hl >= 0) { var hm = sol[hl].match(/host (\d+\.\d+\.\d+\.)(\d+)/); var nh = hm[1] + (+hm[2] < 250 ? +hm[2] + 1 : +hm[2] - 1);
      F.push({ k: 'host', cat: 'Compara cada dirección de la ACL con la del enunciado, número a número.', d: 'Pone "host ' + nh + '" y el enunciado habla de ' + hm[1] + hm[2] + '.',
        pre: sol.map(function (l, i) { return i === hl ? l.replace(hm[0], 'host ' + nh) : l; }), fix: body() }); }
    return F;
  }
  function N_dev(sc, name) { return sc.devs.filter(function (d) { return d.name === name; })[0]; }
  function breakAll(sc, R) {
    var IOSm = typeof IOS !== 'undefined' ? IOS : require('./ios.js');
    var pre = {};
    var stOf = function (cfg) { var st = NN.newState(sc); Object.keys(cfg).forEach(function (d) { var c = new IOSm.Cli(sc, d, st, {}); c.quiet = true; ['enable', 'configure terminal'].concat(cfg[d], ['end']).forEach(function (l) { c.exec(l); }); }); return st; };
    sc.reqs.forEach(function (r, ri) {
      var dev = Object.keys(r.sol)[0], F = R.shuffle(faults(sc, r, R)), pick = null;
      for (var i = 0; i < F.length && !pick; i++) { var cfg = {}; cfg[dev] = F[i].pre; if (!grade(sc, stOf(cfg))[ri].done) pick = F[i]; }
      if (!pick) pick = F[0];
      r.fault = { k: pick.k, cat: pick.cat, d: pick.d };
      r.fixSol = {}; r.fixSol[dev] = pick.fix;
      pre[dev] = (pre[dev] || []).concat(pick.pre);
      r.orig = r.text;
      r.title = 'Encuentra el fallo · ' + r.title;
      r.text = 'Ya está configurado en ' + dev + ', pero NO funciona como se pedía: «' + r.orig + '»';
      r.fmt = 'Investiga con show access-lists, show ip interface y show running-config, prueba el tráfico desde los PC y corrige solo lo que esté mal.';
      r.hints = ['Pista: ' + pick.cat, 'El fallo: ' + pick.d, null];
      r.based = 'Modo «Encuentra el fallo»';
      r.ex = 'Arregla en ' + dev + ': ' + r.ex;
    });
    sc.pre = pre; sc.fix = true;
  }

  /* --- corrección --- */
  function check(sc, st, f) {
    var NNc = NN;
    if (f.k === 'acl') { var a = st.devs[f.dev].acls[f.name]; return !!a && a.type === f.type; }
    if (f.k === 'bind') return (st.devs[f.dev].ifb[f.ifn] || {})[f.dir] === f.name && !!st.devs[f.dev].acls[f.name];
    if (f.k === 'vty') return st.devs[f.dev].vty[f.key] === f.name && !!st.devs[f.dev].acls[f.name];
    if (f.k === 'notif') { var ifb = st.devs[f.dev].ifb; return !Object.keys(ifb).some(function (n) { var b = ifb[n]; return b['in'] === f.name || b.out === f.name || b.in6 === f.name || b.out6 === f.name; }); }
    var want = f.k === 'ok';
    var all = function (g) {
      return g.src.every(function (s) { return g.dst.every(function (d) { return g.svc.every(function (sv) { return NNc.conn(sc, st, s, d, sv, false).ok === want; }); }); });
    };
    return all(f) && (!f.and || all(f.and));
  }
  function grade(sc, st) {
    return sc.reqs.map(function (r) {
      var res = r.crit.map(function (c) { return check(sc, st, c.f); });
      var done = res.every(Boolean);
      var part = !done && r.crit.some(function (c, i) { return !c.base && res[i]; });
      return { res: res, done: done, part: part };
    });
  }

  /* --- retos rápidos --- */
  function subDrill(R) {
    for (var w0 = 0; w0 < 5; w0++) R.f();
    var q, a, opts, why, k = R.int(0, 6);
    var l = R.int(18, 30), base = R.pick([[192, 168, R.int(0, 255)], [172, R.int(16, 31), R.int(0, 255)], [10, R.int(0, 255), R.int(0, 255)]]);
    var ip = (((base[0] * 256 + base[1]) * 256 + base[2]) * 256 + R.int(1, 254)) >>> 0;
    if (l < 24) ip = (ip & 0xffff0000 | (R.int(0, 255) << 8) | R.int(1, 254)) >>> 0;
    var m = NN.mask(l), net = (ip & m) >>> 0, bc = (net | (~m >>> 0)) >>> 0, size = Math.pow(2, 32 - l);
    var S_ = NN.s, near = function (x) { return [S_((x + size) >>> 0), S_((x - size) >>> 0 > 0 ? (x - size) >>> 0 : (x + 2 * size) >>> 0)]; };
    if (k === 0) { q = '¿Cuál es la dirección de RED de ' + S_(ip) + '/' + l + '?'; a = S_(net); opts = [a, S_(bc), S_((net + 1) >>> 0)].concat(near(net).slice(0, 1)); why = 'Se hace un AND de la IP con la máscara ' + S_(m) + '. Los bloques son de ' + size + ' direcciones, así que la red empieza en ' + a + '.'; }
    else if (k === 1) { q = '¿Cuál es la dirección de BROADCAST de ' + S_(ip) + '/' + l + '?'; a = S_(bc); opts = [a, S_(net), S_((bc - 1) >>> 0)].concat(near(bc).slice(0, 1)); why = 'Red ' + S_(net) + ' + ' + size + ' direcciones − 1 = ' + a + ' (la última del bloque).'; }
    else if (k === 2) { q = '¿Cuántos equipos (hosts útiles) caben en una red /' + l + '?'; a = String(size - 2); opts = [a, String(size), String(size / 2 - 2), String(size * 2 - 2)]; why = '2^(32−' + l + ') = ' + size + ' direcciones, menos la de red y la de broadcast = ' + a + '.'; }
    else if (k === 3) { var hosts = R.pick([5, 10, 12, 25, 30, 50, 60, 100, 120, 200, 250, 500, 1000]); var need = 32 - Math.ceil(Math.log2(hosts + 2)); q = 'VLSM: una VLAN necesita ' + hosts + ' equipos. ¿Qué prefijo es el más pequeño que vale?'; a = '/' + need; opts = [a, '/' + (need + 1), '/' + (need - 1), '/' + (need - 2)]; why = 'Hace falta 2^n − 2 ≥ ' + hosts + ' → n = ' + (32 - need) + ' bits de host (' + (Math.pow(2, 32 - need) - 2) + ' equipos) → /' + need + '. Con /' + (need + 1) + ' solo caben ' + (Math.pow(2, 31 - need) - 2) + '.'; }
    else if (k === 4) { q = '¿Qué máscara corresponde a /' + l + '?'; a = S_(m); opts = [a, wc(l), S_(NN.mask(Math.min(30, l + 1))), S_(NN.mask(l - 1))]; why = '/' + l + ' son ' + l + ' unos seguidos: ' + a + '.'; }
    else if (k === 5) { q = 'Primer y último host útil de ' + S_(net) + '/' + l + ':'; a = S_((net + 1) >>> 0) + ' – ' + S_((bc - 1) >>> 0); opts = [a, S_(net) + ' – ' + S_(bc), S_((net + 1) >>> 0) + ' – ' + S_(bc), S_((net + 2) >>> 0) + ' – ' + S_((bc - 2) >>> 0)]; why = 'El primero es red + 1 y el último, broadcast − 1 (' + S_(bc) + ' − 1).'; }
    else { var l2 = R.int(25, 28), sub = Math.pow(2, l2 - 24); q = 'Divides 192.168.' + base[2] + '.0/24 en subredes /' + l2 + '. ¿Cuántas subredes salen y de cuántas direcciones?'; a = sub + ' subredes de ' + (256 / sub); opts = [a, (sub * 2) + ' subredes de ' + (128 / sub), (sub / 2) + ' subredes de ' + (512 / sub), sub + ' subredes de ' + (256 / sub - 2)]; why = 'Se toman ' + (l2 - 24) + ' bits prestados → 2^' + (l2 - 24) + ' = ' + sub + ' subredes; cada una tiene 2^' + (32 - l2) + ' = ' + (256 / sub) + ' direcciones (' + (256 / sub - 2) + ' útiles).'; }
    var u = []; opts.forEach(function (o) { if (u.indexOf(o) < 0) u.push(o); });
    return { q: q, a: a, opts: R.shuffle(u), why: why };
  }
  function drill(seed, topic) {
    var R0 = mk(seed);
    if (topic === 'sub' || (topic === 'all' && R0.chance(0.5))) return subDrill(R0);
    var R = mk(seed), t = R.int(0, 6), q, opts, a, why;
    if (t === 4) t = 3;
    if (t === 0) {
      var l = R.int(16, 30), m = NN.s(NN.mask(l));
      q = '¿Wildcard de una red /' + l + ' (máscara ' + m + ')?'; a = wc(l);
      opts = [a, m, wc(Math.min(30, l + 1)), wc(Math.max(16, l - 1))];
      why = '255.255.255.255 − ' + m + ' = ' + a + '.';
    } else if (t === 1) {
      var s = R.pick(['ftp', 'tftp', 'http', 'smtp', 'snmp', 'dns', 'telnet']); var sv = SV[s];
      q = '¿Cómo se escribe ' + sv.lab + ' en una ACL extendida?'; a = sv.proto + ' … ' + sv.spec;
      var alt = R.shuffle(Object.keys(SV).filter(function (k) { return k !== s; })).slice(0, 2).map(function (k) { return SV[k].proto + ' … ' + SV[k].spec; });
      opts = [a, (sv.proto === 'tcp' ? 'udp' : 'tcp') + ' … ' + sv.spec].concat(alt);
      why = sv.lab + ' = ' + sv.port + '.';
    } else if (t === 2) {
      var l2 = R.pick([26, 27, 28, 29]), n3 = R.int(1, 250), off = R.int(0, Math.pow(2, 32 - l2) > 64 ? 3 : 255 / Math.pow(2, 32 - l2) - 1 | 0) * Math.pow(2, 32 - l2);
      var net = NN.ip('192.168.' + n3 + '.0') + off, size = Math.pow(2, 32 - l2);
      q = '¿Qué direcciones cubre 192.168.' + n3 + '.' + (off) + ' ' + wc(l2) + '?';
      a = '.' + off + ' a .' + (off + size - 1);
      opts = [a, '.' + off + ' a .' + (off + size), '.' + off + ' a .' + (off + size / 2 - 1), '.' + (off + 1) + ' a .' + (off + size - 2)];
      why = 'La wildcard ' + wc(l2) + ' deja libres ' + size + ' direcciones a partir de la .' + off + '.';
      void net;
    } else if (t === 3) {
      var std = R.chance(0.5);
      q = '¿Dónde se coloca una ACL ' + (std ? 'estándar' : 'extendida') + '?';
      a = std ? 'Cerca del destino' : 'Cerca del origen';
      opts = ['Cerca del origen', 'Cerca del destino', 'En el router del ISP', 'Da igual'];
      why = std ? 'Solo mira el origen: si la pones cerca de él, bloquearías ese origen hacia todas partes.' : 'Así el tráfico prohibido se descarta antes de recorrer la red.';
    } else if (t === 4) {
      var std2 = R.chance(0.5);
      q = '¿Qué números puede tener una ACL ' + (std2 ? 'estándar' : 'extendida') + '?';
      a = std2 ? '1-99 y 1300-1999' : '100-199 y 2000-2699';
      opts = ['1-99 y 1300-1999', '100-199 y 2000-2699', '200-299', '1-199'];
      why = 'Estándar 1-99 (1300-1999 ampliado); extendida 100-199 (2000-2699 ampliado).';
    } else if (t === 5) {
      var vty = R.chance(0.5);
      q = vty ? '¿Con qué comando se aplica una ACL a las líneas VTY?' : '¿Con qué comando se aplica una ACL a una interfaz?';
      a = vty ? 'access-class NOMBRE in' : 'ip access-group NOMBRE in|out';
      opts = ['access-class NOMBRE in', 'ip access-group NOMBRE in|out', 'ip access-class NOMBRE in', 'access-list NOMBRE in'];
      why = 'access-GROUP en interfaces, access-CLASS en line vty.';
    } else {
      var k = R.int(0, 2);
      var Qs = [['Una ACL solo tiene "deny tcp any any eq telnet". ¿Qué pasa con el ping?', 'Se bloquea (deny implícito)', ['Pasa', 'Se bloquea (deny implícito)', 'Solo pasa la respuesta', 'Depende de la interfaz'], 'Sin permit al final, todo lo que no coincide cae en el deny implícito.'],
        ['Línea 10: permit ip any any · Línea 20: deny tcp any any eq www. ¿Se bloquea HTTP?', 'No: la línea 10 coincide antes', ['Sí', 'No: la línea 10 coincide antes', 'Solo de entrada', 'Solo si se aplica out'], 'Manda la primera coincidencia; la 20 nunca se lee.'],
        ['¿Cuántas ACL IPv4 puede tener una interfaz a la vez?', 'Una de entrada y una de salida', ['Una de entrada y una de salida', 'Una en total', 'Todas las que quieras', 'Dos de entrada'], 'Regla de las 3 P: una por protocolo, por sentido y por interfaz.']];
      q = Qs[k][0]; a = Qs[k][1]; opts = Qs[k][2]; why = Qs[k][3];
    }
    var u = []; opts.forEach(function (o) { if (u.indexOf(o) < 0) u.push(o); });
    return { q: q, a: a, opts: R.shuffle(u), why: why };
  }

  return { build: build, grade: grade, check: check, drill: drill, SV: SV, blocks: blocks };
})();
if (typeof module !== 'undefined') module.exports = GEN;
