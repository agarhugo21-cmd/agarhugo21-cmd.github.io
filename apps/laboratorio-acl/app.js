{
  const KEY = 'aclLab.v2';
  function freshSt() { const st = N.newState(S.sc); if (S.sc.pre) Object.keys(S.sc.pre).forEach(d => { const c = new IOS.Cli(S.sc, d, st, {}); c.quiet = true; ['enable', 'configure terminal'].concat(S.sc.pre[d], ['end']).forEach(l => c.exec(l)); }); return st; }
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const S = { opts: { level: 'facil', focus: 'mix' }, seed: 0, sc: null, st: null, sel: null, log: [], hint: {}, explain: true, sheet: true, drill: { seed: 1, ok: 0, n: 0, ans: null }, tut: { checked: false, sol: false }, mode: 'lab', lab: null, ex: { seed: 0, st: null, corr: false } };
  let terms = {}; const termsBy = {};
  const EXOPTS = { level: 'examen', focus: 'mix' };
  const ICON = {
    ms: '<svg viewBox="0 0 32 32"><rect x="2" y="9" width="28" height="14" rx="3" fill="#049fd9"/><path d="M8 14h7l-2-2M24 18h-7l2 2M8 18h5M24 14h-5" stroke="#fff" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>',
    r: '<svg viewBox="0 0 32 32"><ellipse cx="16" cy="20" rx="13" ry="5" fill="#0479a8"/><rect x="3" y="12" width="26" height="8" fill="#049fd9"/><ellipse cx="16" cy="12" rx="13" ry="5" fill="#5cc3ee"/><path d="M10 12h5M17 12h5M16 9v6" stroke="#fff" stroke-width="1.5" stroke-linecap="round"/></svg>',
    pc: '<svg viewBox="0 0 16 16"><rect x="1.5" y="2" width="13" height="9" rx="1" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M5 14h6M8 11v3" stroke="currentColor" stroke-width="1.4"/></svg>'
  };
  const LV = { facil: 'Paso a paso', normal: 'Normal', examen: 'Examen' };

  /* ---------- estado ---------- */
  function save() { try { const lab = S.mode === 'lab' ? { seed: S.seed, st: S.st } : S.lab; if (S.mode === 'exam') S.ex.st = S.st; localStorage.setItem(KEY, N.ser({ mode: S.mode, ex: { seed: S.ex.seed, st: S.ex.st, corr: S.ex.corr }, opts: S.opts, seed: lab.seed, st: lab.st, log: S.log.slice(0, 40), hint: S.hint, explain: S.explain, sheet: S.sheet, drill: S.drill, tut: S.tut })); } catch (e) { } }
  function load() {
    try {
      const j = localStorage.getItem(KEY); if (!j) return false;
      const o = N.deser(j);
      if (o.opts && (o.opts.focus === 'v6' || o.opts.focus === 'dual')) o.opts.focus = 'std';
      Object.assign(S, { opts: o.opts, seed: o.seed, log: o.log || [], hint: o.hint || {}, explain: o.explain !== false, sheet: o.sheet !== false, drill: o.drill || S.drill, tut: o.tut || { checked: false, sol: false } });
      S.sc = GEN.build(S.seed, S.opts);
      S.st = o.st && o.st.devs ? o.st : freshSt();
      S.sc.devs.forEach(d => { if (!S.st.devs[d.name]) S.st = freshSt(); });
      if (o.ex && o.ex.seed) S.ex = { seed: o.ex.seed, st: o.ex.st, corr: !!o.ex.corr };
      if (o.mode === 'exam' && S.ex.seed) { S.lab = { seed: S.seed, st: S.st, sel: null }; S.mode = 'exam'; S.sc = GEN.build(S.ex.seed, EXOPTS); S.st = S.ex.st && S.ex.st.devs ? S.ex.st : freshSt(); }
      return true;
    } catch (e) { return false; }
  }
  function newEx(seed) {
    S.seed = seed || (Math.floor(Math.random() * 1e9) + 7);
    S.sc = GEN.build(S.seed, S.opts); S.st = freshSt();
    S.log = []; S.hint = {}; terms = {}; S.tut = { checked: false, sol: false };
    S.sel = S.sc.reqs[0] ? S.sc.reqs[0].dev : S.sc.devs[0].name;
    renderAll(); save();
  }
  function coach(m, k) { S.log.unshift({ m, k }); if (S.log.length > 40) S.log.length = 40; renderLog(); }
  function changed() { if (S.mode === 'exam') { renderTopo(); if (S.ex.corr) { S.ex.corr = false; renderExam(); } save(); return; } renderTasks(); renderTopo(); save(); }
  function switchMode(m) {
    if (m === S.mode) return;
    termsBy[S.mode] = terms;
    if (S.mode === 'lab') S.lab = { seed: S.seed, st: S.st, sel: S.sel }; else { S.ex.st = S.st; S.ex.sel = S.sel; }
    S.mode = m; terms = termsBy[m] || {};
    if (m === 'lab') { S.seed = S.lab.seed; S.sc = GEN.build(S.seed, S.opts); S.st = S.lab.st; S.sel = S.lab.sel || (S.sc.reqs[0] ? S.sc.reqs[0].dev : S.sc.devs[0].name); }
    else {
      if (!S.ex.seed) { S.ex = { seed: Math.floor(Math.random() * 1e9) + 11, st: null, corr: false }; }
      S.sc = GEN.build(S.ex.seed, EXOPTS); S.st = S.ex.st && S.ex.st.devs ? S.ex.st : freshSt(); S.ex.st = S.st;
      S.sel = S.ex.sel || S.sc.reqs[0].dev;
    }
    renderAll(); save();
  }
  function newExam() {
    S.ex = { seed: Math.floor(Math.random() * 1e9) + 11, st: null, corr: false };
    S.sc = GEN.build(S.ex.seed, EXOPTS); S.st = freshSt(); S.ex.st = S.st; terms = {};
    S.sel = S.sc.reqs[0].dev; renderAll(); save();
  }

  /* ---------- topología ---------- */
  function hasAcl(name) {
    const ds = S.st.devs[name];
    return Object.values(ds.ifb).some(b => b.in || b.out || b.in6 || b.out6) || !!(ds.vty.in || ds.vty.in6);
  }
  function renderTopo() {
    const sc = S.sc;
    const kindTxt = sc.kind === 'ms' ? 'Switch capa 3' : 'Router';
    let h = '<p class="lk">' + esc(sc.devs.map(d => d.name).join(' — ')) + '<i></i>enlaces /30 entre los tres · rutas ya configuradas · usuario SSH <b>admin</b></p><div class="cols">';
    sc.devs.forEach(d => {
      const ds = S.st.devs[d.name];
      h += '<div><button class="dev" data-k="' + esc(d.name) + '" aria-current="' + (S.sel === d.name) + '">' + ICON[d.kind] + '<span><b>' + esc(ds.host) + '</b><small>' + kindTxt + '</small></span>' + (hasAcl(d.name) ? '<span class="acl">ACL</span>' : '') + '</button>';
      sc.vlans.filter(v => v.dev === d.name).forEach(v => {
        h += '<div class="vl"><b>VLAN ' + v.vid + '</b><span>' + N.s(v.net) + '/' + v.len + '</span><div class="pcs">';
        sc.pcs.filter(p => p.vlan === v.vid).forEach(p => {
          h += '<button class="pc" data-k="' + p.name + '" aria-current="' + (S.sel === p.name) + '">' + ICON.pc + p.name + ' <em>.' + p.ip.split('.').pop() + '</em></button>';
        });
        h += '</div></div>';
      });
      h += '</div>';
    });
    $('topo').innerHTML = h + '</div>';
  }

  /* ---------- terminales ---------- */
  function mkTerm(kind) {
    const wrap = document.createElement('div'); wrap.className = 'term ' + (kind === 'cli' ? 'ios' : 'cmd');
    const out = document.createElement('div');
    const line = document.createElement('label'); line.className = 'inl';
    const pr = document.createElement('span'); const inp = document.createElement('input');
    inp.spellcheck = false; inp.autocomplete = 'off'; inp.setAttribute('autocapitalize', 'off'); inp.setAttribute('aria-label', 'Escribe un comando');
    line.append(pr, inp); wrap.append(out, line);
    const t = { kind, wrap, out, pr, inp, hist: [], hi: 0 };
    wrap.addEventListener('click', () => { if (!String(window.getSelection())) inp.focus({ preventScroll: true }); });
    inp.addEventListener('keydown', e => {
      if (e.key === 'Enter') { e.preventDefault(); run(t, inp.value); }
      else if (e.key === 'Tab') {
        e.preventDefault();
        let res;
        if (t.kind === 'cli') res = t.cli.complete(inp.value);
        else { const v = inp.value, m = ['ping', 'ftp', 'tftp', 'http', 'https', 'smtp', 'snmp', 'nslookup', 'telnet', 'ssh', 'ipconfig', 'help', 'cls'].filter(k => !/\s/.test(v) && v && k.indexOf(v.toLowerCase()) === 0); res = m.length === 1 ? { line: m[0] + ' ', list: [] } : { line: v, list: m }; }
        if (res.list.length > 1) { print(t, t.pr.textContent + inp.value); print(t, res.list.join('   ')); }
        inp.value = res.line;
      }
      else if (e.key === '?' && t.kind === 'cli') {
        e.preventDefault();
        print(t, t.pr.textContent + inp.value + '?');
        const o = t.cli.exec(inp.value + '?'); if (o) print(t, o);
      }
      else if (e.key === 'ArrowUp') { e.preventDefault(); if (t.hi > 0) { t.hi--; inp.value = t.hist[t.hi]; } }
      else if (e.key === 'ArrowDown') { e.preventDefault(); if (t.hi < t.hist.length) { t.hi++; inp.value = t.hist[t.hi] || ''; } }
    });
    inp.addEventListener('paste', e => {
      const tx = (e.clipboardData || window.clipboardData).getData('text');
      if (/\n/.test(tx)) { e.preventDefault(); tx.split(/\r?\n/).forEach(l => { if (l.trim()) run(t, l); }); }
    });
    return t;
  }
  function print(t, text, cls) {
    const d = document.createElement('div'); if (cls) d.className = cls; d.textContent = text; t.out.appendChild(d);
    while (t.out.childNodes.length > 600) t.out.removeChild(t.out.firstChild);
    t.wrap.scrollTop = t.wrap.scrollHeight;
  }
  function run(t, line) {
    print(t, t.pr.textContent + line); t.inp.value = '';
    if (line.trim()) { t.hist.push(line); t.hi = t.hist.length; }
    if (t.kind === 'cli') { const o = t.cli.exec(line); if (o) print(t, o); t.pr.textContent = t.cli.prompt(); }
    else pcRun(t, line);
    if (guided() && t.kind === 'cli') renderTut();
    t.wrap.scrollTop = t.wrap.scrollHeight;
  }
  function getTerm(k) {
    if (terms[k]) return terms[k];
    const dev = N.dev(S.sc, k);
    let t;
    if (dev) {
      t = mkTerm('cli'); t.cli = new IOS.Cli(S.sc, k, S.st, { coach, change: changed }); t.cli.quiet = S.mode === 'exam';
      print(t, '\n' + k + ' con0 is now available\n\nPress RETURN to get started!\n');
      t.pr.textContent = t.cli.prompt();
    } else {
      t = mkTerm('pc'); t.pc = S.sc.pcs.find(p => p.name === k);
      print(t, 'Cisco Packet Tracer PC Command Line 1.0\nEscribe "help" para ver los comandos. Usa los botones de abajo para probar sin escribir.\n');
      t.pr.textContent = 'C:\\>';
    }
    terms[k] = t; return t;
  }

  /* ---------- pantalla ---------- */
  function renderScreen() {
    const k = S.sel, dev = N.dev(S.sc, k), t = getTerm(k), sc = S.sc;
    const box = $('screen'); box.innerHTML = '';
    const w = document.createElement('div'); w.className = 'ptw';
    if (dev) {
      w.innerHTML = '<div class="ptt"><b>' + esc(k) + '</b><small>' + (dev.kind === 'ms' ? 'Switch multicapa 3560' : 'Router ISR') + '</small></div><div class="ptabs"><span>Physical</span><span>Config</span><span class="on">CLI</span><span>Attributes</span></div>';
      const b = document.createElement('div'); b.className = 'ptb';
      b.innerHTML = '<div class="pth">IOS Command Line Interface</div>';
      b.appendChild(t.wrap);
      const q = document.createElement('div'); q.className = 'qk';
      q.innerHTML = '<span class="lb">Atajos:</span>' + ['show access-lists', 'show ip interface brief', 'show running-config | section access', 'show running-config'].map(c => '<button data-c="' + esc(c) + '">' + esc(c) + '</button>').join('') + '<button data-x="clr">Limpiar pantalla</button>';
      q.addEventListener('click', e => {
        const c = e.target.closest('button'); if (!c) return;
        if (c.dataset.x) { t.out.innerHTML = ''; t.inp.focus(); return; }
        if (t.cli.mode === 'user') run(t, 'enable');
        const cmd = c.dataset.c; run(t, t.cli.mode === 'priv' ? cmd : 'do ' + cmd); t.inp.focus();
      });
      b.appendChild(q); w.appendChild(b);
    } else {
      const p = t.pc;
      w.innerHTML = '<div class="ptt"><b>' + p.name + '</b><small>VLAN ' + p.vlan + ' · ' + p.ip + (p.ip6 ? ' · ' + esc(p.ip6) : '') + '</small></div><div class="ptabs"><span>Physical</span><span>Config</span><span class="on">Desktop</span><span>Programming</span><span>Attributes</span></div>';
      const b = document.createElement('div'); b.className = 'ptb';
      const cp = document.createElement('div'); cp.className = 'cpw';
      cp.innerHTML = '<div class="cpt"><span>Command Prompt</span><span>X</span></div>';
      cp.appendChild(t.wrap); b.appendChild(cp);
      const q = document.createElement('div'); q.className = 'qk';
      let opts = '';
      sc.pcs.filter(x => x !== p).forEach(x => { opts += '<option value="' + x.ip + '">' + x.name + ' · ' + x.ip + ' (VLAN ' + x.vlan + ')</option>'; if (x.ip6 && sc.v6) opts += '<option value="' + esc(x.ip6) + '">' + x.name + ' · ' + esc(x.ip6) + '</option>'; });
      sc.devs.forEach(d => d.ifs.filter(f => !f.link).forEach(f => { opts += '<option value="' + f.ip + '">' + d.name + ' ' + f.n + ' · ' + f.ip + '</option>'; if (f.ip6) opts += '<option value="' + esc(f.ip6) + '">' + d.name + ' ' + f.n + ' · ' + esc(f.ip6) + '</option>'; }));
      const svcs = [['ping', 'ping'], ['ftp', 'FTP'], ['tftp', 'TFTP'], ['http', 'HTTP'], ['https', 'HTTPS'], ['smtp', 'SMTP'], ['snmp', 'SNMP'], ['nslookup', 'DNS'], ['telnet', 'Telnet'], ['ssh -l admin', 'SSH']];
      q.innerHTML = '<label class="lb" for="dst">Probar hacia</label><select id="dst">' + opts + '</select>' + svcs.map(s => '<button data-c="' + s[0] + '">' + s[1] + '</button>').join('') + '<button data-x="clr">Limpiar</button>';
      q.addEventListener('click', e => {
        const c = e.target.closest('button'); if (!c) return;
        if (c.dataset.x) { t.out.innerHTML = ''; return; }
        run(t, c.dataset.c + ' ' + q.querySelector('select').value);
      });
      b.appendChild(q); w.appendChild(b);
    }
    box.appendChild(w);
    t.wrap.scrollTop = t.wrap.scrollHeight;
  }

  /* ---------- PC ---------- */
  function why(t, res) {
    if (!S.explain || S.mode === 'exam') return;
    const L = [];
    const txt = (s) => {
      if (s.missing) return s.acl + ' no existe → deja pasar';
      if (!s.r) return s.acl + ' es de otra familia (IPv4/IPv6) → no actúa';
      if (s.r.empty) return s.acl + ' está vacía → deja pasar';
      if (s.r.implicit) return s.acl + ' → ninguna línea coincide → DENY IMPLÍCITO';
      const acl = S.st.devs[s.dev].acls[s.acl];
      return s.acl + ' → línea ' + s.r.e.seq + ': ' + N.aceTxt(acl, s.r.e) + (s.r.act === 'deny' ? '  ✗' : '  ✓');
    };
    (res.f ? res.f.steps : []).forEach(s => L.push(['ida', s.dev + ' ' + s.ifn + ' (' + s.dir + ') · ' + txt(s), s.r && s.r.act === 'deny']));
    if (res.vty) { const r = res.vty.r, acl = S.st.devs[res.vty.dev].acls[res.vty.acl]; L.push(['SSH', res.vty.dev + ' line vty · access-class ' + res.vty.acl + ' → ' + (r.implicit ? 'ninguna línea coincide → DENY IMPLÍCITO' : 'línea ' + r.e.seq + ': ' + N.aceTxt(acl, r.e)), r.act === 'deny']); }
    (res.r ? res.r.steps : []).forEach(s => L.push(['vuelta', s.dev + ' ' + s.ifn + ' (' + s.dir + ') · ' + txt(s), s.r && s.r.act === 'deny']));
    if (res.stage === 'transport') L.push(['', 'El equipo solo acepta SSH (transport input ssh): Telnet se rechaza aunque ninguna ACL lo bloquee.', false]);
    if (!L.length) L.push(['', res.stage === 'noroute' ? 'Esa dirección no existe en la topología.' : 'No hay ninguna ACL en el camino.', false]);
    L.forEach(l => print(t, '  ↳ ' + (l[0] ? l[0] + ': ' : '') + l[1], l[2] ? 'sim bad' : 'sim'));
  }
  function pcRun(t, line) {
    const p = t.pc, T = line.trim().split(/\s+/), c = (T[0] || '').toLowerCase();
    const o = (s, cls) => print(t, s, cls);
    if (!c) return;
    if (c === 'help' || c === '?') { o('Comandos:\n  ipconfig            ver mi IP\n  ping <ip>           ICMP\n  ftp <ip>            FTP (TCP 21 y datos por el 20)\n  tftp <ip>           TFTP (UDP 69)\n  http <ip> / https   navegador web (TCP 80 / 443)\n  smtp <ip>           correo (TCP 25)\n  snmp <ip>           SNMP (UDP 161 y 162)\n  nslookup <ip>       consulta DNS a ese servidor (UDP 53)\n  telnet <ip>         TCP 23\n  ssh -l admin <ip>   TCP 22\n  cls                 limpiar\n(En el laboratorio todos los PC responden a todos los servicios.)'); return; }
    if (c === 'cls' || c === 'clear') { t.out.innerHTML = ''; return; }
    if (c === 'ipconfig') { o('\nFastEthernet0 Connection:(default port)\n\n   IPv6 Address....................: ' + (p.ip6 || '::') + '\n   IPv4 Address....................: ' + p.ip + '\n   Subnet Mask.....................: ' + N.s(N.mask(p.len)) + '\n   Default Gateway.................: ' + (p.gw6 ? p.gw6 + '\n                                     ' : '') + p.gw + '\n'); return; }
    const map = { ping: 'ping', ftp: 'ftp', tftp: 'tftp', http: 'http', web: 'http', https: 'https', smtp: 'smtp', snmp: 'snmp', nslookup: 'dns', dns: 'dns', telnet: 'telnet', ssh: 'ssh' };
    const svc = map[c];
    if (!svc) { o('Invalid Command.', 'bad'); return; }
    let dst = T[T.length - 1];
    if (T.length < 2 || dst === '-l') { o('Falta la dirección de destino. Ejemplo: ' + c + (c === 'ssh' ? ' -l admin ' : ' ') + p.ip, 'bad'); return; }
    dst = dst.replace(/^https?:\/\//, '');
    const fam = N.fam(dst), src = fam === 6 ? p.ip6 : p.ip;
    if (N.parse(dst) == null) { o('% Unknown host / dirección no válida: ' + dst, 'bad'); return; }
    if (!src) { o('Este PC no tiene IPv6 en esta práctica.', 'bad'); return; }
    const tryC = (s, n) => { let r; for (let i = 0; i < (n || 1); i++) r = N.conn(S.sc, S.st, src, dst, s, true); return r; };
    let r;
    if (svc === 'ping') {
      o('\nPinging ' + dst + ' with 32 bytes of data:\n');
      r = tryC('ping', 4);
      const first = r.stage === 'fwd' && r.f.block === r.f.steps[0] && r.f.steps[0] && r.f.steps[0].dir === 'in';
      const sLc = N.locate(S.sc, N.parse(src), fam), dLc = N.locate(S.sc, N.parse(dst), fam);
      const ttl = dLc && dLc.self ? (sLc && sLc.dev === dLc.dev ? 255 : 254) : (sLc && dLc && sLc.dev === dLc.dev ? 127 : 126);
      for (let i = 0; i < 4; i++) o(r.ok ? 'Reply from ' + dst + ': bytes=32 time' + (i ? '<1ms' : '=1ms') + ' TTL=' + ttl : first ? 'Reply from ' + (fam === 6 ? p.gw6 : p.gw) + ': Destination host unreachable.' : 'Request timed out.', r.ok ? 'good' : 'bad');
      o('\nPing statistics for ' + dst + ':\n    Packets: Sent = 4, Received = ' + (r.ok ? 4 : 0) + ', Lost = ' + (r.ok ? 0 : 4) + ' (' + (r.ok ? 0 : 100) + '% loss),');
    } else if (svc === 'ftp') {
      o('Trying to connect...' + dst);
      r = tryC('ftp');
      if (!r.ok) o('%Error opening ftp://' + dst + '/ (Timed out)', 'bad');
      else {
        o('Connected to ' + dst + '\n220- Welcome to PT Ftp server\nUsername:cisco\n331- Username ok, need password\nPassword:\n230- Logged in\n(passive mode On)\nftp>dir', 'good');
        const r2 = tryC('ftp-data');
        if (r2.ok) o('\nListing /ftp directory from ' + dst + ':\n0   : asa842-k8.bin        5571584\n1   : c1841-advipservicesk9-mz.124-15.T1.bin  33591768\nftp>quit\n221- Service closing control connection.', 'good');
        else { o('%Error ftp://' + dst + '/ (No se abre el canal de datos: puerto 20 bloqueado)', 'bad'); why(t, r2); o('ftp>quit'); return; }
      }
    } else if (svc === 'tftp') {
      o('tftp> get prueba.txt desde ' + dst + ' (UDP 69)');
      r = tryC('tftp'); o(r.ok ? 'Received 1024 bytes in 0.1 seconds' : '%Error: TFTP timed out', r.ok ? 'good' : 'bad');
    } else if (svc === 'http' || svc === 'https') {
      o('Web Browser → ' + svc + '://' + dst + '/');
      r = tryC(svc); o(r.ok ? '200 OK · "Cisco Packet Tracer" (página cargada)' : 'Request Timeout', r.ok ? 'good' : 'bad');
    } else if (svc === 'smtp') {
      o('Email → servidor SMTP ' + dst + ':25');
      r = tryC('smtp'); o(r.ok ? 'Sending mail... Send Success.' : 'Send Mail Failed (timed out).', r.ok ? 'good' : 'bad');
    } else if (svc === 'snmp') {
      r = tryC('snmp'); o('SNMP GET a ' + dst + ' (UDP 161): ' + (r.ok ? 'respuesta recibida' : 'Timed out'), r.ok ? 'good' : 'bad'); why(t, r);
      r = tryC('snmptrap'); o('SNMP trap a ' + dst + ' (UDP 162): ' + (r.ok ? 'entregado' : 'Timed out'), r.ok ? 'good' : 'bad');
    } else if (svc === 'dns') {
      o('Server: [' + dst + ']\nAddress: ' + dst + '\n');
      r = tryC('dns'); o(r.ok ? 'Non-authoritative answer:\nName: www.laboratorio.local\nAddress: ' + dst : 'DNS request timed out.\n    timeout was 15000 milli seconds.', r.ok ? 'good' : 'bad');
    } else if (svc === 'telnet') {
      o('Trying ' + dst + ' ...');
      r = tryC('telnet');
      if (r.ok) o('Open\n\n[Sesión Telnet simulada]\n[Connection to ' + dst + ' closed by foreign host]', 'good');
      else o(r.stage === 'transport' ? '% Connection refused by remote host' : '% Connection timed out; remote host not responding', 'bad');
    } else if (svc === 'ssh') {
      o('Trying ' + dst + ' ...');
      r = tryC('ssh');
      if (r.ok) { const dl = r.dL && r.dL.self ? S.st.devs[r.dL.dev].host : null; o('Open\nPassword:\n\n' + (dl ? dl + '>' : '[Sesión SSH simulada]') + '\n[Connection to ' + dst + ' closed by foreign host]', 'good'); }
      else o(r.stage === 'vty' ? '% Connection refused by remote host' : '% Connection timed out; remote host not responding', 'bad');
    }
    why(t, r);
  }

  /* ---------- hoja ---------- */
  function renderHead() {
    const sc = S.sc, g = GEN.grade(sc, S.st), done = g.filter(x => x.done).length;
    const tot = sc.reqs.reduce((a, r) => a + r.crit.length, 0), okc = g.reduce((a, x) => a + x.res.filter(Boolean).length, 0);
    $('pt').textContent = done + ' / ' + sc.reqs.length + ' apartados';
    $('pb').style.width = (tot ? 100 * okc / tot : 0) + '%';
    $('sub').textContent = 'Ejercicio nº ' + sc.id + ' · ' + LV[S.opts.level] + ' · ' + (sc.kind === 'ms' ? '3 switches de capa 3' : '3 routers con subinterfaces') + (sc.v6 ? ' · dual-stack' : '');
    $('win').innerHTML = done === sc.reqs.length && done ? '<div class="win">Ejercicio completado. Genera otro para seguir practicando: cada uno es distinto.</div>' : '';
    return g;
  }
  function renderEnun() {
    const sc = S.sc;
    let h = '<h2>Enunciado</h2><p>' + (sc.kind === 'ms' ? 'Tres switches multicapa enrutan entre VLAN con SVI.' : 'Tres routers enrutan las VLAN con subinterfaces 802.1Q (router-on-a-stick).') + ' ' + (sc.fix ? 'Todo el direccionamiento y el enrutamiento ya funcionan, y <b>las ACL ya están configuradas</b>, pero cada apartado tiene un fallo. Encuéntralo y corrígelo.' : 'Todo el direccionamiento y el enrutamiento ya funcionan: solo te falta configurar las ACL de cada apartado.') + '</p>';
    h += '<table class="nets"><tr><th>Equipo</th><th>VLAN</th><th>Red</th><th>Gateway</th></tr>';
    sc.vlans.forEach(v => { h += '<tr><td>' + esc(v.dev) + '</td><td>' + v.vid + '</td><td>' + N.s(v.net) + '/' + v.len + (v.v6 ? '<br>' + esc(v.v6) + '/64' : '') + '</td><td>' + N.s(v.gw).split('.').slice(-1)[0].replace(/^/, '.') + '</td></tr>'; });
    $('enun').innerHTML = h + '</table>';
  }
  function renderTasks() {
    const g = renderHead();
    $('tasks').innerHTML = S.sc.reqs.map((r, i) => {
      const lv = S.hint[i] || 0, gi = g[i];
      let h = '<div class="tk ' + (gi.done ? 'done' : gi.part ? 'part' : '') + '"><h3><span class="n">' + (i + 1) + '.</span>' + esc(r.title) + '<small>' + esc(r.based) + '</small></h3>';
      h += '<p class="tx">' + esc(r.text) + '</p><p class="fm">' + esc(r.fmt) + '</p><ul>' + r.crit.map((c, j) => '<li class="' + (gi.res[j] ? 'ok' : '') + '">' + esc(c.t) + '</li>').join('') + '</ul>';
      h += '<div class="hb">' + (lv < 3 ? '<button data-h="' + i + '">' + (r.fault ? ['Pista 1: dónde mirar', 'Pista 2: el fallo', 'Pista 3: cómo arreglarlo'] : ['Pista 1: analizar', 'Pista 2: wildcards', 'Pista 3: comandos'])[lv] + '</button>' : '') + (lv ? '<button data-hh="' + i + '">Ocultar pistas</button>' : '') + '</div>';
      if (lv) {
        h += '<div class="hint">';
        if (lv >= 1) h += '<p><b>' + (r.fault ? 'Dónde mirar' : 'Analiza') + ':</b> ' + esc(r.hints[0].replace(/^Pista: /, '')) + '</p>';
        if (lv >= 2) h += '<p><b>' + (r.fault ? 'El fallo' : 'Wildcards y orden') + ':</b> ' + esc(r.hints[1].replace(/^El fallo: /, '')) + '</p>';
        if (lv >= 3) Object.keys(r.fixSol || r.sol).forEach(d => {
          const txt = ['enable', 'configure terminal'].concat((r.fixSol || r.sol)[d], ['end']).join('\n');
          h += '<p class="dv">En ' + esc(d) + ' <button class="sb" data-cp="' + esc(txt) + '">Copiar</button> <button class="sb" data-go="' + esc(d) + '">Ir a ' + esc(d) + '</button></p><pre>' + esc(txt) + '</pre>';
        });
        h += '</div>';
      }
      return h + '</div>';
    }).join('');
  }
  function renderLog() {
    $('log').innerHTML = S.log.length ? S.log.map(l => '<div class="' + (l.k === 'w' ? 'w' : l.k === 'ok' ? 'ok' : '') + '">' + esc(l.m) + '</div>').join('') : '<div class="em">Aquí aparecerán avisos mientras configuras: wildcards mal puestas, líneas que nunca se usarán, ACL sin permit…</div>';
  }
  function renderDrill() {
    const d = GEN.drill(S.drill.seed, S.drill.topic || 'acl'), a = S.drill.ans;
    let h = '<h2>Reto rápido</h2><label class="dtop">Tema <select id="dTopic"><option value="acl"' + ((S.drill.topic || 'acl') === 'acl' ? ' selected' : '') + '>Wildcards, puertos y ACL</option><option value="sub"' + (S.drill.topic === 'sub' ? ' selected' : '') + '>Subnetting y VLSM</option><option value="all"' + (S.drill.topic === 'all' ? ' selected' : '') + '>Todo mezclado</option></select></label><p class="dq">' + esc(d.q) + '</p><div class="dopts">' + d.opts.map(o => '<button data-o="' + esc(o) + '" class="' + (a == null ? '' : o === d.a ? 'ok' : o === a ? 'no' : '') + '"' + (a != null ? ' disabled' : '') + '>' + esc(o) + '</button>').join('') + '</div>';
    if (a != null) h += '<p class="dwhy">' + (a === d.a ? '<b>Correcto.</b> ' : '<b>No.</b> ') + esc(d.why) + '</p>';
    h += '<div class="drow"><span>' + S.drill.ok + ' de ' + S.drill.n + ' bien</span><button class="sb" id="dNext">Otra pregunta</button></div>';
    $('drill').innerHTML = h;
  }
  function renderAll() {
    $('sLevel').value = S.opts.level; $('sFocus').value = S.opts.focus;
    $('bExp').setAttribute('aria-pressed', S.explain); $('bSheet').setAttribute('aria-pressed', S.sheet);
    $('main').classList.toggle('nosheet', !S.sheet);
    $('main').classList.toggle('guided', guided());
    $('main').classList.toggle('exam', S.mode === 'exam'); document.body.classList.toggle('exmode', S.mode === 'exam');
    $('mLab').setAttribute('aria-pressed', S.mode === 'lab'); $('mEx').setAttribute('aria-pressed', S.mode === 'exam');
    renderTopo(); renderScreen(); renderEnun(); renderTasks(); renderLog(); renderDrill(); renderTut(); renderExam();
  }
  function select(k) { S.sel = k; renderTopo(); renderScreen(); if (guided()) renderTut(); const t = getTerm(k); if (matchMedia('(min-width: 700px)').matches) t.inp.focus({ preventScroll: true }); }

  /* ---------- tutor paso a paso ---------- */
  const guided = () => S.mode === 'lab' && S.opts.level === 'facil' && S.opts.focus !== 'fix';
  const CMD = { ftp: 'ftp', tftp: 'tftp', http: 'http', https: 'https', smtp: 'smtp', snmp: 'snmp', dns: 'nslookup', telnet: 'telnet', ssh: 'ssh -l admin', ping: 'ping' };
  const SVN = { ftp: 'FTP', tftp: 'TFTP', http: 'HTTP (web)', https: 'HTTPS', smtp: 'SMTP (correo)', snmp: 'SNMP', dns: 'DNS', telnet: 'Telnet', ssh: 'SSH', ping: 'ping' };
  const pcBy = ip => S.sc.pcs.find(p => p.ip === ip || p.ip6 === ip);
  const code = s => '<code>' + esc(s) + '</code>';
  function shuf(a, k) { a = a.slice(); let s = (S.seed + k * 7919) >>> 0; for (let i = a.length - 1; i > 0; i--) { s = (s * 1103515245 + 12345) >>> 0; const j = s % (i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function aceLines(r) { const d = Object.keys(r.sol)[0]; return r.sol[d].map(l => l.trim()).filter(l => /^(permit|deny)\b/.test(l) || /^access-list \d+ (permit|deny)/.test(l)); }
  function chips(line, fam, std) {
    const T = line.replace(/^access-list \d+ /, '').split(/\s+/); let i = 0; const out = [];
    const push = (n, cls, lab) => { out.push([T.slice(i, i + n).join(' '), cls, lab]); i += n; };
    const addr = lab => { if (T[i] === 'any') push(1, 'c3', lab); else if (T[i] === 'host') push(2, 'c3', lab); else if (fam === 6 || std) push(T[i + 1] && /^\d+\.\d+\.\d+\.\d+$/.test(T[i + 1]) ? 2 : 1, 'c3', lab); else push(2, 'c3', lab); };
    push(1, 'c1', T[0] === 'deny' ? 'bloquear' : 'permitir');
    if (std) { addr('origen'); }
    else {
      push(1, 'c2', 'protocolo'); addr('origen'); out[out.length - 1][1] = 'c3';
      if (/^(eq|neq|gt|lt)$/.test(T[i])) push(2, 'c5', 'puerto origen'); else if (T[i] === 'range') push(3, 'c5', 'puerto origen');
      addr('destino'); out[out.length - 1][1] = 'c4';
      if (/^(eq|neq|gt|lt)$/.test(T[i])) push(2, 'c5', 'servicio'); else if (T[i] === 'range') push(3, 'c5', 'servicio');
      if (i < T.length) push(T.length - i, 'c5', 'tipo de ICMP');
    }
    return '<div class="chips">' + out.map(c => '<span class="' + c[1] + '"><b>' + esc(c[0]) + '</b><i>' + c[2] + '</i></span>').join('') + '</div>';
  }
  function canon(fam, std, line) {
    try {
      const T = IOS.tok(line.trim()); const i = T[0].t === 'access-list' ? 2 : 0;
      const c = new IOS.Cli(S.sc, S.sc.devs[0].name, S.st, {});
      const e = std ? c.parseStd(T, i + 1, T[i].t) : c.parseExt(T, i + 1, T[i].t, fam);
      return N.aceTxt({ type: std ? 'standard' : 'extended', fam }, e);
    } catch (er) { return null; }
  }
  function parseAce(fam, std, line) {
    try {
      const T = IOS.tok(line.trim()); const i = T[0].t === 'access-list' ? 2 : 0;
      const c = new IOS.Cli(S.sc, S.sc.devs[0].name, S.st, {});
      return std ? c.parseStd(T, i + 1, T[i].t) : c.parseExt(T, i + 1, T[i].t, fam);
    } catch (er) { return null; }
  }
  function rangeTxt(o, fam) {
    if (o.any) return 'cualquier dirección (any)';
    if (fam === 6) return o.t + '/' + o.l;
    if (o.w === 0) return 'solo el equipo ' + N.s(o.a);
    const n = o.w + 1;
    return 'de la ' + N.s(o.a) + ' a la ' + N.s(o.a + o.w) + ' (' + n + ' direcciones)';
  }
  const sameA = (x, y) => (x.any && y.any) || (!x.any && !y.any && x.a === y.a && x.w === y.w && x.l === y.l);
  const sameP = (x, y) => (!x && !y) || (x && y && x.op === y.op && x.p1 === y.p1 && x.p2 === y.p2);
  function diagnose(r) {
    const dev = Object.keys(r.sol)[0], ds = S.st.devs[dev], out = [];
    const fam = r.aclType === 'ipv6' ? 6 : 4, std = r.aclType === 'standard';
    const acl = ds.acls[r.acl];
    if (!acl) {
      const other = Object.keys(ds.acls);
      out.push(other.length ? 'No existe ninguna ACL llamada ' + r.acl + ' en ' + dev + '. Has creado ' + other.join(', ') + ': el nombre tiene que ser exactamente ' + r.acl + ' (mayúsculas incluidas).' : 'Todavía no has creado la ACL ' + r.acl + ' en ' + dev + '.');
      return out;
    }
    const mine = acl.aces.filter(e => e.act !== 'remark');
    const want = aceLines(r).map(l => parseAce(fam, std, l)).filter(Boolean);
    want.forEach(w => {
      const wt = N.aceTxt(acl, w);
      if (mine.some(m => N.aceTxt(acl, m) === wt)) return;
      if (std) {
        const near = mine.find(m => m.act === w.act);
        out.push('Falta la línea "' + wt + '".' + (near && !sameA(near.src, w.src) ? ' Tu línea "' + N.aceTxt(acl, near) + '" deja entrar ' + rangeTxt(near.src, fam) + ', y había que dejar entrar ' + rangeTxt(w.src, fam) + '.' : ''));
        return;
      }
      if (w.proto === 'ip' && w.src.any && w.dst.any) { out.push('Falta "permit ip any any" al final. Sin esa línea, el deny invisible del final bloquea TODO lo demás (ping, web, etc.).'); return; }
      const near = mine.find(m => m.act === w.act && m.proto === w.proto && sameP(m.dp, w.dp)) || mine.find(m => m.act === w.act && sameP(m.dp, w.dp)) || mine.find(m => m.act === w.act && m.proto !== 'ip');
      if (!near) { out.push('Falta la línea "' + wt + '".'); return; }
      const why = [];
      if (near.proto !== w.proto) why.push('el protocolo: has puesto ' + near.proto + ' y este servicio va por ' + w.proto);
      if (!sameA(near.src, w.src)) why.push('el ORIGEN: has puesto "' + N.aTxt(near.src, fam) + '", que significa ' + rangeTxt(near.src, fam) + '; el enunciado pide ' + rangeTxt(w.src, fam) + (w.src.w === 0 && !w.src.any ? ' → se escribe "host ' + N.s(w.src.a) + '"' : ' → se escribe "' + N.aTxt(w.src, fam) + '"'));
      if (!sameA(near.dst, w.dst)) why.push('el DESTINO: has puesto "' + N.aTxt(near.dst, fam) + '" (' + rangeTxt(near.dst, fam) + '); hacía falta "' + N.aTxt(w.dst, fam) + '" (' + rangeTxt(w.dst, fam) + ')');
      if (!sameP(near.dp, w.dp)) why.push('el PUERTO: has puesto "' + (N.pTxt(near.dp, near.proto) || 'ninguno') + '" y hacía falta "' + N.pTxt(w.dp, w.proto) + '"');
      out.push('Tu línea "' + N.aceTxt(acl, near) + '" está mal en ' + why.join('; y en ') + '. Bórrala (dentro de la ACL: no ' + near.seq + ') y escribe: "' + wt + '".');
    });
    const shadow = mine.findIndex(m => (m.proto === 'ip' || m.proto === 'ipv6') && m.src.any && m.dst.any && m.act === 'permit');
    if (shadow >= 0 && shadow < mine.length - 1) out.push('Tienes líneas DETRÁS de "permit ip any any": nunca se usan, porque el permit ya deja pasar todo antes. El permit tiene que ser la última.');
    if (r.ifn) {
      const b = ds.ifb[r.ifn] || {};
      if (b[r.dir] !== r.acl) {
        const where = []; Object.keys(ds.ifb).forEach(n => ['in', 'out'].forEach(k => { if (ds.ifb[n][k] === r.acl) where.push(n + ' ' + k); }));
        out.push(where.length ? 'La has aplicado en ' + where.join(', ') + ', pero va en ' + r.ifn + ' ' + r.dir + '.' : 'Falta aplicarla: interface ' + r.ifn + ' → ip access-group ' + r.acl + ' ' + r.dir + '.');
      }
    } else {
      const k = fam === 6 ? 'in6' : 'in';
      if (ds.vty[k] !== r.acl) out.push('Falta aplicarla en las líneas VTY: line vty 0 15 → ' + (fam === 6 ? 'ipv6 access-class ' : 'access-class ') + r.acl + ' in.');
    }
    return out;
  }
  function buildTut(r) {
    const steps = [], g = r.g, vty = r.type === 'vty4' || r.type === 'vty6', v6 = r.type === 'vty6';
    const lines = aceLines(r), dev = Object.keys(r.sol)[0];
    steps.push({ k: 'info', t: 'Qué te piden', h: '<p class="big">' + esc(r.text) + '</p><p>' + esc(r.fmt) + '</p><p>' + (vty
      ? 'Aquí no se bloquea tráfico entre PCs: se decide <b>quién puede entrar por SSH al ' + (S.sc.kind === 'ms' ? 'switch' : 'router') + ' ' + esc(dev) + '</b>. Lo haremos en 4 pasos cortos.'
      : 'Toda ACL extendida se saca contestando 4 preguntas: <b>¿quién envía?</b>, <b>¿a quién?</b>, <b>¿qué servicio?</b> y <b>¿dónde la pongo?</b> Vamos una a una; no tienes que saber nada antes.') + '</p>', btn: 'Empezar' });
    if (!vty) {
      const onlyNet = g.t === 'onlyNet';
      steps.push({ k: 'quiz', t: '¿Quién envía?', q: onlyNet ? '¿Quién es el ÚNICO que sí puede usar el servicio?' : '¿Quién ENVÍA el tráfico que hay que bloquear? (el origen)', opts: [g.srcLabel, g.dstLabel, 'Cualquier equipo'], a: g.srcLabel,
        why: (g.hostOrigin ? 'Es un solo equipo, así que en la ACL se escribe ' + code(g.srcAcl) + '. La palabra <b>host</b> significa «solo esta IP».' : 'Es una red entera, así que se escribe la red y su wildcard: ' + code(g.srcAcl) + '.') + (onlyNet ? ' Para los demás usaremos ' + code('any') + ' (cualquiera).' : '') });
      if (!g.hostOrigin) {
        const w = N.s((~N.mask(g.srcLen)) >>> 0), m = N.s(N.mask(g.srcLen));
        steps.push({ k: 'quiz', t: 'La wildcard', q: 'La red es /' + g.srcLen + ' (máscara ' + m + '). En las ACL no va la máscara sino la wildcard. ¿Cuál es?', opts: [w, m, N.s((~N.mask(Math.min(30, g.srcLen + 1))) >>> 0)], a: w,
          why: 'Truco: a 255.255.255.255 le restas la máscara, octeto a octeto → ' + code(w) + '. Un 0 significa «este trozo tiene que coincidir»; un 255, «me da igual».' });
      }
      steps.push({ k: 'quiz', t: '¿A quién va?', q: '¿A QUIÉN va dirigido ese tráfico? (el destino)', opts: [g.dstLabel, g.srcLabel, 'A internet'], a: g.dstLabel,
        why: g.dstAcl.length > 1 ? 'Ese rango no cabe en una sola wildcard, así que se parte en trozos: ' + g.dstAcl.map(code).join(' + ') + '. Cada trozo será una línea. No te agobies: en el examen basta con ir cogiendo el bloque más grande que empiece donde estás.' : 'En la ACL se escribe ' + code(g.dstAcl[0]) + '.' });
      if (g.t === 'ping') steps.push({ k: 'quiz', t: '¿Qué servicio?', q: 'El ping, ¿qué protocolo usa?', opts: ['icmp', 'tcp', 'udp', 'ip'], a: 'icmp', why: 'El ping es ICMP. Para bloquear solo el ping se escribe ' + code('deny icmp … echo') + ' (echo = la petición de ping).' });
      else {
        const s = g.svcs[0], sv = GEN.SV[s];
        steps.push({ k: 'quiz', t: '¿Qué servicio?', q: '¿Cómo se escribe ' + sv.lab + ' en la línea de la ACL?', opts: [sv.proto + ' … ' + sv.spec, (sv.proto === 'tcp' ? 'udp' : 'tcp') + ' … ' + sv.spec, 'ip … eq ' + s], a: sv.proto + ' … ' + sv.spec,
          why: sv.lab + ' = ' + sv.port + '. Va con ' + code(sv.proto) + ' después de deny, y ' + code(sv.spec) + ' al final.' + (g.svcs.length > 1 ? ' Los otros servicios del enunciado: ' + g.svcs.slice(1).map(x => GEN.SV[x].lab + ' → ' + code(GEN.SV[x].proto + ' … ' + GEN.SV[x].spec)).join(', ') + '.' : '') });
      }
      steps.push({ k: 'info', t: 'Montamos las líneas', h: '<p>Con tus respuestas, cada línea queda así (cada color es una de tus respuestas):</p>' + lines.map(l => chips(l, 4, false)).join('') +
        '<p>' + (g.t === 'onlyNet' ? 'El <b>orden</b> importa: primero se permite a la red autorizada, luego se niega el servicio a todos (any) y al final se deja pasar todo lo demás.' : 'La última línea, ' + code('permit ip any any') + ', es obligatoria: al final de toda ACL hay un «deny invisible» que, sin ella, bloquearía TODO lo demás.') + '</p>', btn: 'Entendido' });
      const inO = r.ifn + ' de entrada (in) en ' + r.dev;
      const optsW = onlyNet ? [r.ifn + ' de salida (out) en ' + r.dev, 'La interfaz del origen, de entrada (in)', 'En line vty'] : [inO, 'La interfaz del destino, de salida (out)', 'En line vty'];
      steps.push({ k: 'quiz', t: '¿Dónde se pone?', q: '¿Dónde aplicas la ACL?', opts: optsW, a: optsW[0],
        why: onlyNet ? 'Afecta a TODAS las redes menos una, así que se pone una sola vez justo antes de llegar al servidor: de SALIDA (out) en la interfaz de su VLAN.' : 'Regla: la extendida, lo más cerca del origen. El tráfico ENTRA al ' + (S.sc.kind === 'ms' ? 'switch' : 'router') + ' por la interfaz de su VLAN, así que es <b>in</b> en ' + code(r.ifn) + '.' });
    } else {
      steps.push({ k: 'quiz', t: '¿Qué importa aquí?', q: 'Para decidir quién entra por SSH, ¿qué tiene que mirar el ' + (S.sc.kind === 'ms' ? 'switch' : 'router') + '?', opts: ['Solo QUIÉN se conecta (el origen)', 'El origen, el destino y el puerto', 'Solo el puerto 22'], a: 'Solo QUIÉN se conecta (el origen)',
        why: v6 ? 'Solo importa el origen. En IPv6 se escribe ' + code('permit ipv6 <red>/64 any') + '.' : 'Solo importa el origen, así que basta una ACL <b>estándar</b>: cada línea es ' + code('permit') + ' + la red que puede entrar.' });
      if (!v6) {
        const a0 = g.allowed[0];
        steps.push({ k: 'quiz', t: 'La wildcard', q: 'La red ' + a0.net + '/' + a0.len + ' tiene máscara ' + a0.mask + '. ¿Qué wildcard va en la ACL?', opts: [a0.wc, a0.mask, N.s((~N.mask(Math.min(30, a0.len + 2))) >>> 0)], a: a0.wc, why: '255.255.255.255 − ' + a0.mask + ' = ' + code(a0.wc) + '.' });
      }
      steps.push({ k: 'info', t: 'Montamos las líneas', h: '<p>Una línea por cada red (o equipo) que puede entrar:</p>' + lines.map(l => chips(l, v6 ? 6 : 4, !v6)).join('') + '<p>No hace falta escribir ningún deny: lo que no aparece queda bloqueado por el «deny invisible» del final.</p>', btn: 'Entendido' });
      const o2 = ['En line vty 0 15, con ' + (v6 ? 'ipv6 access-class' : 'access-class') + ' … in', 'En la interfaz de la VLAN, con ip access-group', 'En la interfaz del PC'];
      steps.push({ k: 'quiz', t: '¿Dónde se pone?', q: '¿Dónde se aplica esta ACL?', opts: o2, a: o2[0], why: 'Las conexiones SSH/Telnet llegan a las líneas virtuales (VTY). Ahí se usa ' + code(v6 ? 'ipv6 access-class' : 'access-class') + '; ' + code('ip access-group') + ' es solo para interfaces.' });
    }
    steps.push({ k: 'type', t: 'Escríbelo en ' + dev, dev });
    steps.push({ k: 'test', t: 'Compruébalo' });
    steps.push({ k: 'done', t: '¡Hecho!' });
    return steps;
  }
  function typeList(r) {
    const dev = Object.keys(r.sol)[0], cli = getTerm(dev).cli, ds = S.st.devs[dev];
    const acl = ds.acls[r.acl], std = r.aclType === 'standard', fam = r.aclType === 'ipv6' ? 6 : 4;
    const L = [{ c: 'enable', w: 'Pasa a modo privilegiado: el final del prompt cambia de > a #.', ok: () => cli.mode !== 'user' },
    { c: 'configure terminal', w: 'Entra en la configuración: verás (config)#.', ok: () => ['user', 'priv'].indexOf(cli.mode) < 0 }];
    r.sol[dev].map(l => l.trim()).filter(l => l && l !== 'exit').forEach(l => {
      if (/^(ip|ipv6) access-list /.test(l)) L.push({ c: l, w: 'Crea la ACL y entra dentro de ella. A partir de aquí cada línea que escribas se añade a la lista.', ok: () => !!ds.acls[r.acl] });
      else if (/^(access-list \d+ )?(permit|deny)/.test(l)) {
        const cn = canon(fam, std, l);
        L.push({ c: l, w: /permit ip any any/.test(l) ? 'Deja pasar todo lo demás (sin esto, el deny invisible lo bloquearía todo).' : (/^(access-list \d+ )?deny/.test(l) ? 'Una regla de bloqueo.' : 'Una regla que deja pasar.') + (/^access-list/.test(l) ? ' En las numeradas se escribe directamente en (config)#.' : ''), ok: () => { const a = ds.acls[r.acl]; return !!a && a.aces.some(x => x.act !== 'remark' && N.aceTxt(a, x) === cn); } });
      }
      else if (/^interface /.test(l)) L.push({ c: l, w: 'Entra en la interfaz donde se aplica (puedes escribirlo aunque sigas dentro de la ACL).', ok: () => (cli.mode === 'if' || cli.mode === 'subif') && cli.ctx === l.slice(10) });
      else if (/access-group/.test(l)) L.push({ c: l, w: 'Aplica la ACL. Sin esto, la ACL existe pero no hace nada.', ok: () => (ds.ifb[r.ifn] || {})[r.dir] === r.acl });
      else if (/^line vty/.test(l)) L.push({ c: l, w: 'Entra en las líneas de acceso remoto (SSH).', ok: () => cli.mode === 'line' });
      else if (/access-class/.test(l)) L.push({ c: l, w: 'Aplica la ACL a las conexiones que ENTRAN (in) por SSH.', ok: () => ds.vty[fam === 6 ? 'in6' : 'in'] === r.acl });
    });
    const done = new Array(L.length).fill(false);
    let later = false;
    for (let i = L.length - 1; i >= 0; i--) { done[i] = later || L[i].ok(); if (done[i]) later = true; }
    return { L, done, dev };
  }
  function renderTut() {
    if (!guided()) { $('tut').innerHTML = ''; return; }
    const r = S.sc.reqs[0]; if (!r) return;
    const g = r.g, vty = !r.ifn, dev = Object.keys(r.sol)[0];
    const row = (k, v) => '<tr><th>' + k + '</th><td>' + v + '</td></tr>';
    let h = '<h2>Ejercicio</h2><table class="tfacts">';
    if (!vty) {
      h += row('Origen', g.hostOrigin ? 'el equipo <b>' + esc(g.srcAcl.replace('host ', '')) + '</b>' : 'la red <b>' + esc(g.srcLabel.replace(/^la /, '')) + '</b>');
      h += row('Destino', esc(g.dstLabel.replace(/^la /, '')));
      h += row('Bloquear', g.t === 'ping' ? '<b>ping</b> (protocolo ICMP)' : g.svcs.map(x => '<b>' + esc(GEN.SV[x].lab) + '</b> (' + esc(GEN.SV[x].port.replace(/ →.*| \(.*/, '')) + ')').join(' y '));
      h += row('Lo demás', 'tiene que seguir funcionando');
      h += row('ACL', '<b>' + esc(r.acl) + '</b> (' + (/^\d+$/.test(r.acl) ? 'extendida numerada' : 'extendida con nombre') + ')');
      h += row('Dónde', '<b>' + esc(r.dev) + '</b>, interfaz <b>' + esc(r.ifn) + '</b>, de ' + (r.dir === 'in' ? 'entrada (in)' : 'salida (out)'));
    } else {
      h += row('Equipo', '<b>' + esc(dev) + '</b> (acceso por SSH)');
      h += row('Solo entran', g.nets.map(n => '<b>' + esc(n) + '</b>').join(', ') + (g.admin ? ' y el equipo <b>' + esc(g.admin) + '</b>' : ''));
      h += row('El resto', 'no puede entrar');
      h += row('ACL', '<b>' + esc(r.acl) + '</b> (' + (r.aclType === 'ipv6' ? 'IPv6' : 'estándar') + ')');
      h += row('Dónde', 'en las líneas <b>vty</b> (acceso remoto)');
    }
    h += '</table><p>Escribe los comandos en la consola de <b>' + esc(dev) + '</b> y pulsa <b>Comprobar</b>.</p><div class="tnav">';
    if (S.sel !== dev) h += '<button class="sb" data-dev="' + esc(dev) + '">Abrir la consola de ' + esc(dev) + '</button>';
    h += '<button class="tgo" data-t="check">Comprobar</button></div>';
    if (S.tut.checked) {
      const gr = GEN.grade(S.sc, S.st)[0];
      if (gr.done) {
        h += '<div class="twhy ok"><b>¡Perfecto, está bien!</b> La ACL hace exactamente lo que pedía.</div>';
        if (r.demo) { const pc = pcBy(r.demo.blk[0]); h += '<p>Si quieres verlo con tus ojos: <button class="sb" data-test="blk">Enviar ' + SVN[r.demo.blk[2]] + ' desde ' + esc(pc.name) + '</button> (debe salir bloqueado).</p>'; }
        h += '<div class="tnav"><button class="tgo" data-t="again">Siguiente ejercicio</button></div>';
      } else {
        const dg = diagnose(r);
        h += '<div class="twhy no"><b>Todavía no.</b> ' + (dg.length ? 'Esto es lo que tienes mal:<ul>' + dg.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' : 'Falla esta comprobación:<ul>' + r.crit.filter((c, j) => !gr.res[j]).map(c => '<li>' + esc(c.t) + '</li>').join('') + '</ul>') + '</div>';
        if (!S.tut.sol) h += '<div class="tnav"><button class="tgo" data-t="sol">Ver la solución paso a paso</button></div>';
      }
    }
    if (S.tut.sol) {
      const tl = typeList(r);
      h += '<h3 class="tsh">Solución paso a paso</h3><p>En verde, lo que ya tienes bien. Escribe lo que falta (en rojo) y vuelve a pulsar Comprobar.</p><ol class="tsol">';
      tl.L.forEach((x, i) => {
        const ace = /^(access-list \d+ )?(permit|deny)/.test(x.c);
        h += '<li class="' + (tl.done[i] ? 'd' : 'x') + '"><code>' + esc(x.c) + '</code><span>' + esc(x.w) + '</span>' + (ace ? chips(x.c, r.aclType === 'ipv6' ? 6 : 4, r.aclType === 'standard') : '') + '</li>';
      });
      h += '</ol>';
    }
    h += '<div class="tback"><button class="sb" data-t="again">Saltar: otro ejercicio</button></div>';
    $('tut').innerHTML = h;
    document.querySelectorAll('.dev,.pc').forEach(b => b.classList.toggle('go', b.dataset.k === dev && S.sel !== dev));
  }
  $('tut').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const r = S.sc.reqs[0];
    if (b.dataset.t === 'check') S.tut.checked = true;
    else if (b.dataset.t === 'sol') S.tut.sol = true;
    else if (b.dataset.t === 'again') { newEx(); return; }
    else if (b.dataset.dev) select(b.dataset.dev);
    else if (b.dataset.test) { const x = r.demo[b.dataset.test], pc = pcBy(x[0]); select(pc.name); run(getTerm(pc.name), CMD[x[2]] + ' ' + x[1]); }
    renderTut(); save();
  });

  /* ---------- PRÁCTICA EXAMEN ACLS ---------- */
  function exScore(r, gi) {
    const ok = gi.res.filter(Boolean).length, real = r.crit.some((c, j) => !c.base && gi.res[j]);
    return real ? ok / r.crit.length : 0;
  }
  function fmt(n) { return (Math.round(n * 100) / 100).toFixed(2).replace(/\.?0+$/, '').replace('.', ','); }
  function renderExam() {
    if (S.mode !== 'exam') { $('exam').innerHTML = ''; return; }
    const sc = S.sc, n = sc.reqs.length, pts = 10 / n;
    $('sub').textContent = 'Examen nº ' + sc.id + ' · ' + (sc.kind === 'ms' ? '3 switches de capa 3' : '3 routers con subinterfaces') + (sc.v6 ? ' · dual-stack' : '') + ' · sin pistas';
    let h = '<h2>PRÁCTICA EXAMEN ACLS</h2><p class="exid">Examen nº ' + sc.id + ' · ' + n + ' apartados · nota sobre 10</p>';
    h += '<p>Como en el examen: configura las ACL en la consola de cada equipo, sin pistas ni avisos. Puedes probar el tráfico desde los PC. Cuando acabes, pulsa <b>Corregir examen</b>.</p>';
    let g = null, nota = 0;
    if (S.ex.corr) { g = GEN.grade(sc, S.st); sc.reqs.forEach((r, i) => { nota += exScore(r, g[i]) * pts; }); h += '<div class="nota ' + (nota >= 5 ? 'ok' : 'no') + '">Nota: <b>' + fmt(nota) + '</b> / 10</div>'; }
    h += '<ol class="exq">' + sc.reqs.map((r, i) => {
      let li = '<li><p class="big">' + esc(r.ex) + '</p><p class="fm">' + esc(r.exFmt) + ' <span>(' + fmt(pts) + ' puntos)</span></p>';
      if (g) {
        const gi = g[i], sco = exScore(r, gi) * pts;
        li += '<p class="sc ' + (gi.done ? 'ok' : sco ? 'pa' : 'no') + '">' + (gi.done ? 'Correcto' : sco ? 'A medias' : 'Mal') + ': ' + fmt(sco) + ' de ' + fmt(pts) + '</p>';
        if (!gi.done) {
          const dg = diagnose(r);
          li += '<ul class="exc">' + r.crit.map((c, j) => '<li class="' + (gi.res[j] ? 'ok' : 'x') + '">' + esc(c.t) + '</li>').join('') + '</ul>';
          if (dg.length) li += '<div class="twhy no"><b>Qué tienes mal:</b><ul>' + dg.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul></div>';
        }
        const dev = Object.keys(r.sol)[0];
        li += '<details' + (gi.done ? '' : ' open') + '><summary>Solución</summary><pre>' + esc(['! ' + dev + ': ' + r.ex].concat(r.sol[dev].filter(l => l.trim() !== 'exit')).join('\n')) + '</pre></details>';
      }
      return li + '</li>';
    }).join('') + '</ol>';
    h += '<div class="tnav"><button class="tgo" data-x="corr">' + (S.ex.corr ? 'Volver a corregir' : 'Corregir examen') + '</button><button class="sb" data-x="new">Nuevo examen</button></div>';
    $('exam').innerHTML = h;
  }
  $('exam').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.x === 'corr') { S.ex.corr = true; renderExam(); save(); }
    else if (b.dataset.x === 'new') newExam();
  });
  $('mLab').addEventListener('click', () => switchMode('lab'));
  $('mEx').addEventListener('click', () => switchMode('exam'));

  /* ---------- eventos ---------- */
  $('topo').addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (b) select(b.dataset.k); });
  $('tasks').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.h != null) { const i = +b.dataset.h; S.hint[i] = Math.min(3, (S.hint[i] || 0) + 1); renderTasks(); save(); }
    else if (b.dataset.hh != null) { S.hint[+b.dataset.hh] = 0; renderTasks(); save(); }
    else if (b.dataset.cp != null) { try { navigator.clipboard.writeText(b.dataset.cp).then(() => { b.textContent = 'Copiado'; }, () => { b.textContent = 'No se pudo copiar'; }); } catch (er) { b.textContent = 'No se pudo copiar'; } }
    else if (b.dataset.go) select(b.dataset.go);
  });
  $('drill').addEventListener('change', e => { if (e.target.id === 'dTopic') { S.drill.topic = e.target.value; S.drill.seed = Math.floor(Math.random() * 1e9) + 1; S.drill.ans = null; renderDrill(); save(); } });
  $('drill').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'dNext') { S.drill.seed = Math.floor(Math.random() * 1e9) + 1; S.drill.ans = null; }
    else if (b.dataset.o != null && S.drill.ans == null) { S.drill.ans = b.dataset.o; S.drill.n++; if (b.dataset.o === GEN.drill(S.drill.seed, S.drill.topic || 'acl').a) S.drill.ok++; }
    renderDrill(); save();
  });
  $('bNew').addEventListener('click', () => { S.opts = { level: $('sLevel').value, focus: $('sFocus').value }; newEx(); });
  $('bReset').addEventListener('click', () => { if (S.mode === 'exam') { S.st = freshSt(); S.ex.st = S.st; S.ex.corr = false; terms = {}; renderAll(); save(); return; } S.st = freshSt(); S.log = []; terms = {}; S.tut = { checked: false, sol: false }; renderAll(); save(); });
  $('bExp').addEventListener('click', () => { S.explain = !S.explain; $('bExp').setAttribute('aria-pressed', S.explain); save(); });
  $('bSheet').addEventListener('click', () => { S.sheet = !S.sheet; $('bSheet').setAttribute('aria-pressed', S.sheet); $('main').classList.toggle('nosheet', !S.sheet); save(); });

  if (load()) { S.sel = S.sc.reqs[0] ? S.sc.reqs[0].dev : S.sc.devs[0].name; renderAll(); }
  else newEx();
}
