/* net.js — direcciones, ACL y recorrido de paquetes (sin DOM) */
var N = {};
N.ip = function (s) {
  if (typeof s !== 'string') return null;
  var p = s.split('.'); if (p.length !== 4) return null;
  var n = 0;
  for (var i = 0; i < 4; i++) { if (!/^\d{1,3}$/.test(p[i])) return null; var v = +p[i]; if (v > 255) return null; n = n * 256 + v; }
  return n >>> 0;
};
N.s = function (n) { return [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.'); };
N.mask = function (l) { return l === 0 ? 0 : (0xffffffff << (32 - l)) >>> 0; };
N.ip6 = function (s) {
  if (!s || !/^[0-9a-fA-F:]+$/.test(s)) return null;
  var parts = s.split('::'); if (parts.length > 2) return null;
  var h = parts[0] ? parts[0].split(':') : [];
  var t = parts.length === 2 && parts[1] ? parts[1].split(':') : [];
  if (parts.length === 1 && h.length !== 8) return null;
  var miss = 8 - h.length - t.length;
  if (parts.length === 2 && miss < 1) return null;
  var all = h.concat(new Array(parts.length === 2 ? miss : 0).fill('0'), t);
  var v = 0n;
  for (var i = 0; i < all.length; i++) { if (!/^[0-9a-fA-F]{1,4}$/.test(all[i])) return null; v = (v << 16n) + BigInt(parseInt(all[i], 16)); }
  return v;
};
N.m6 = function (l) { var full = (1n << 128n) - 1n; return l === 0 ? 0n : full ^ ((1n << BigInt(128 - l)) - 1n); };
N.in6 = function (a, net, l) { var m = N.m6(l); return (a & m) === (net & m); };
N.fam = function (s) { return String(s).indexOf(':') >= 0 ? 6 : 4; };
N.parse = function (s) { return N.fam(s) === 6 ? N.ip6(s) : N.ip(s); };

N.TCP = { bgp: 179, chargen: 19, daytime: 13, domain: 53, echo: 7, finger: 79, ftp: 21, 'ftp-data': 20, gopher: 70, hostname: 101, irc: 194, lpd: 515, nntp: 119, pop2: 109, pop3: 110, smtp: 25, sunrpc: 111, tacacs: 49, talk: 517, telnet: 23, time: 37, uucp: 540, whois: 43, www: 80 };
N.UDP = { biff: 512, bootpc: 68, bootps: 67, discard: 9, domain: 53, echo: 7, isakmp: 500, nameserver: 42, 'netbios-dgm': 138, 'netbios-ns': 137, ntp: 123, rip: 520, snmp: 161, snmptrap: 162, sunrpc: 111, syslog: 514, tacacs: 49, talk: 517, tftp: 69, time: 37, who: 513, xdmcp: 177 };
N.ICMP = { echo: 8, 'echo-reply': 0, unreachable: 3, 'time-exceeded': 11, redirect: 5 };
N.PROTO4 = ['ip', 'tcp', 'udp', 'icmp', 'ospf', 'eigrp', 'gre', 'esp', 'ahp', 'igmp', 'pim'];
N.PROTO6 = ['ipv6', 'tcp', 'udp', 'icmp', 'ospf'];
N.pname = function (proto, p) {
  var t = proto === 'tcp' ? N.TCP : proto === 'udp' ? N.UDP : {};
  var pref = { 53: 'domain', 7: 'echo' };
  if (pref[p] && t[pref[p]] === p) return pref[p];
  for (var k in t) if (t[k] === p) return k;
  return String(p);
};

/* ---------- coincidencias ---------- */
N.mA = function (o, ip, fam) {
  if (o.any) return true;
  if (fam === 6) return N.in6(ip, o.a, o.l);
  return (((ip ^ o.a) & ~o.w) >>> 0) === 0;
};
N.mP = function (sp, p) {
  if (p == null) return false;
  switch (sp.op) {
    case 'eq': return p === sp.p1; case 'neq': return p !== sp.p1;
    case 'gt': return p > sp.p1; case 'lt': return p < sp.p1;
    case 'range': return p >= sp.p1 && p <= sp.p2;
  }
  return false;
};
N.match = function (acl, e, pk) {
  if (e.act === 'remark') return false;
  if (acl.type === 'standard') return N.mA(e.src, pk.src, 4);
  if (e.proto !== 'ip' && e.proto !== 'ipv6' && e.proto !== pk.proto) return false;
  if (!N.mA(e.src, pk.src, acl.fam) || !N.mA(e.dst, pk.dst, acl.fam)) return false;
  if (e.sp && !N.mP(e.sp, pk.sport)) return false;
  if (e.dp && !N.mP(e.dp, pk.dport)) return false;
  if (e.est && !(pk.proto === 'tcp' && pk.ack)) return false;
  if (e.icmp != null && pk.icmp !== e.icmp) return false;
  return true;
};
N.evalAcl = function (acl, pk, count) {
  var es = acl.aces.filter(function (e) { return e.act !== 'remark'; });
  if (!es.length) return { act: 'permit', empty: true };
  for (var i = 0; i < es.length; i++) {
    if (N.match(acl, es[i], pk)) { if (count) es[i].hits = (es[i].hits || 0) + 1; return { act: es[i].act, e: es[i] }; }
  }
  return { act: 'deny', implicit: true };
};

/* ---------- texto canónico de cada línea ---------- */
N.aTxt = function (o, fam, std) {
  if (o.any) return 'any';
  if (fam === 6) return o.l === 128 ? 'host ' + o.t : o.t + '/' + o.l;
  if (o.w === 0) return std ? N.s(o.a) : 'host ' + N.s(o.a);
  return N.s(o.a) + ' ' + N.s(o.w);
};
N.pTxt = function (sp, proto) {
  if (!sp) return '';
  if (sp.op === 'range') return 'range ' + N.pname(proto, sp.p1) + ' ' + N.pname(proto, sp.p2);
  return sp.op + ' ' + N.pname(proto, sp.p1);
};
N.aceTxt = function (acl, e) {
  if (e.act === 'remark') return 'remark ' + e.text;
  if (acl.type === 'standard') return e.act + ' ' + N.aTxt(e.src, 4, true) + (e.log ? ' log' : '');
  var ic = '';
  if (e.icmp != null) { for (var k in N.ICMP) if (N.ICMP[k] === e.icmp) ic = k; }
  return [e.act, e.proto, N.aTxt(e.src, acl.fam), N.pTxt(e.sp, e.proto), N.aTxt(e.dst, acl.fam), N.pTxt(e.dp, e.proto), ic, e.est ? 'established' : '', e.log ? 'log' : '']
    .filter(Boolean).join(' ');
};
N.aceShow = function (acl, e) {
  if (acl.type === 'standard' && !e.src.any && e.src.w !== 0)
    return e.act + ' ' + N.s(e.src.a) + ', wildcard bits ' + N.s(e.src.w) + (e.log ? ' log' : '');
  return N.aceTxt(acl, e);
};

/* ---------- topología ---------- */
N.locate = function (sc, ip, fam) {
  var i, j, d, f;
  for (i = 0; i < sc.devs.length; i++) {
    d = sc.devs[i];
    for (j = 0; j < d.ifs.length; j++) {
      f = d.ifs[j];
      if (fam === 4 && f.ip && N.ip(f.ip) === ip) return { dev: d.name, ifn: f.n, self: true };
      if (fam === 6 && f.ip6 && N.ip6(f.ip6) === ip) return { dev: d.name, ifn: f.n, self: true };
    }
  }
  for (i = 0; i < sc.devs.length; i++) {
    d = sc.devs[i];
    for (j = 0; j < d.ifs.length; j++) {
      f = d.ifs[j]; if (f.link) continue;
      if (fam === 4 && f.ip) { var m = N.mask(f.len); if (((ip & m) >>> 0) === ((N.ip(f.ip) & m) >>> 0)) return { dev: d.name, ifn: f.n }; }
      if (fam === 6 && f.ip6 && N.in6(ip, N.ip6(f.ip6), f.len6 || 64)) return { dev: d.name, ifn: f.n };
    }
  }
  return null;
};
N.dev = function (sc, name) { return sc.devs.filter(function (d) { return d.name === name; })[0]; };
N.link = function (sc, a, b) {
  var d = N.dev(sc, a);
  for (var j = 0; j < d.ifs.length; j++) if (d.ifs[j].link === b) return d.ifs[j].n;
  return null;
};
N.hops = function (sc, sL, dL) {
  var c = [];
  if (!sL.self) c.push([sL.dev, sL.ifn, 'in']);
  /* el tráfico que genera el propio router no pasa por sus ACL de salida (como en IOS) */
  if (sL.dev !== dL.dev) { if (!sL.self) c.push([sL.dev, N.link(sc, sL.dev, dL.dev), 'out']); c.push([dL.dev, N.link(sc, dL.dev, sL.dev), 'in']); }
  if (!dL.self && !(sL.self && sL.dev === dL.dev)) c.push([dL.dev, dL.ifn, 'out']);
  return c;
};
N.flow = function (sc, st, hops, pk, count) {
  var steps = [];
  for (var i = 0; i < hops.length; i++) {
    var h = hops[i], ds = st.devs[h[0]], b = (ds.ifb[h[1]] || {});
    var key = h[2] + (pk.fam === 6 ? '6' : '');
    var name = b[key];
    if (!name) continue;
    var acl = ds.acls[name];
    if (!acl || acl.fam !== pk.fam) { steps.push({ dev: h[0], ifn: h[1], dir: h[2], acl: name, missing: !acl }); continue; }
    var r = N.evalAcl(acl, pk, count);
    var s = { dev: h[0], ifn: h[1], dir: h[2], acl: name, r: r };
    steps.push(s);
    if (r.act === 'deny') return { ok: false, steps: steps, block: s };
  }
  return { ok: true, steps: steps };
};

N.SVC = { ping: ['icmp'], ftp: ['tcp', 21], 'ftp-data': ['tcp', 20], tftp: ['udp', 69], http: ['tcp', 80], https: ['tcp', 443], smtp: ['tcp', 25], snmp: ['udp', 161], snmptrap: ['udp', 162], dns: ['udp', 53], telnet: ['tcp', 23], ssh: ['tcp', 22] };

/* Intenta una conexión completa (ida, servicio y vuelta) */
N.conn = function (sc, st, src, dst, svc, count) {
  var fam = N.fam(src);
  if (N.fam(dst) !== fam) return { ok: false, stage: 'fam' };
  var a = N.parse(src), b = N.parse(dst);
  if (a == null || b == null) return { ok: false, stage: 'bad' };
  var sL = N.locate(sc, a, fam), dL = N.locate(sc, b, fam);
  if (!sL) return { ok: false, stage: 'nosrc' };
  if (!dL) return { ok: false, stage: 'noroute' };
  var sv = N.SVC[svc], proto = sv[0], port = sv[1];
  var pk = { fam: fam, src: a, dst: b, proto: proto, sport: proto === 'icmp' ? null : 49200, dport: proto === 'icmp' ? null : port, icmp: proto === 'icmp' ? 8 : null, ack: false };
  var f = N.flow(sc, st, N.hops(sc, sL, dL), pk, count);
  if (!f.ok) return { ok: false, stage: 'fwd', f: f, sL: sL, dL: dL };
  var vty = null;
  if (dL.self) {
    if (svc === 'telnet') return { ok: false, stage: 'transport', f: f, dL: dL };
    if (svc === 'ssh') {
      var ds = st.devs[dL.dev], cname = ds.vty[fam === 6 ? 'in6' : 'in'];
      if (cname) {
        var acl = ds.acls[cname];
        if (acl && acl.fam === fam) {
          var r = N.evalAcl(acl, pk, count);
          vty = { acl: cname, r: r, dev: dL.dev };
          if (r.act === 'deny') return { ok: false, stage: 'vty', f: f, vty: vty, dL: dL };
        }
      }
    } else if (svc !== 'ping') return { ok: false, stage: 'noservice', f: f, dL: dL };
  }
  var rp = { fam: fam, src: b, dst: a, proto: proto, sport: proto === 'icmp' ? null : port, dport: proto === 'icmp' ? null : 49200, icmp: proto === 'icmp' ? 0 : null, ack: proto === 'tcp' };
  var r2 = N.flow(sc, st, N.hops(sc, dL, sL), rp, count);
  if (!r2.ok) return { ok: false, stage: 'rev', f: f, r: r2, vty: vty, dL: dL };
  return { ok: true, f: f, r: r2, vty: vty, dL: dL };
};

N.newState = function (sc) {
  var st = { devs: {} };
  sc.devs.forEach(function (d) {
    var ifb = {}; d.ifs.forEach(function (f) { ifb[f.n] = {}; });
    st.devs[d.name] = { host: d.name, acls: {}, ifb: ifb, vty: {} };
  });
  return st;
};
N.ser = function (st) { return JSON.stringify(st, function (k, v) { return typeof v === 'bigint' ? { __b: v.toString() } : v; }); };
N.deser = function (s) { return JSON.parse(s, function (k, v) { return v && typeof v === 'object' && v.__b != null ? BigInt(v.__b) : v; }); };
if (typeof module !== 'undefined') module.exports = N;
