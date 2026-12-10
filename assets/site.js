/* Mohamed Bouallagui — shared behaviour for index.html and index2.html */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.documentElement;

  /* ---------------- Theme ---------------- */
  const store = {
    get(){ try { return localStorage.getItem('mb-theme'); } catch { return null; } },
    set(v){ try { localStorage.setItem('mb-theme', v); } catch {} }
  };
  function applyTheme(t){
    root.dataset.theme = t;
    const meta = $('meta[name="theme-color"]');
    if (meta) meta.content = t === 'dark' ? '#0E1117' : '#F1F2F4';
    $$('.theme-toggle').forEach(b => b.setAttribute('aria-label', t === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'));
  }
  function toggleTheme(ev){
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    store.set(next);
    if (reduce) return applyTheme(next);
    if (document.startViewTransition){
      const r = ev.currentTarget.getBoundingClientRect();
      const x = r.left + r.width / 2, y = r.top + r.height / 2;
      const end = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      const vt = document.startViewTransition(() => applyTheme(next));
      vt.ready.then(() => {
        root.animate(
          { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${end}px at ${x}px ${y}px)`] },
          { duration: 620, easing: 'cubic-bezier(.2,.7,.2,1)', pseudoElement: '::view-transition-new(root)' }
        );
      });
    } else {
      root.classList.add('theme-fade');
      applyTheme(next);
      setTimeout(() => root.classList.remove('theme-fade'), 500);
    }
  }
  applyTheme(root.dataset.theme || 'light');
  $$('.theme-toggle').forEach(b => b.addEventListener('click', toggleTheme));
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', e => {
    if (!store.get()) applyTheme(e.matches ? 'dark' : 'light');
  });

  /* ---------------- Header, nav ---------------- */
  const head = $('.site-head');
  const onScroll = () => head && head.classList.toggle('scrolled', scrollY > 8);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  const nav = $('.nav'), navBtn = $('.nav-toggle');
  if (nav && navBtn){
    navBtn.addEventListener('click', () => {
      const open = nav.classList.toggle('open');
      navBtn.setAttribute('aria-expanded', open);
    });
    $$('a', nav).forEach(a => a.addEventListener('click', () => { nav.classList.remove('open'); navBtn.setAttribute('aria-expanded', false); }));
  }
  const links = $$('.nav a[href^="#"]');
  if (links.length){
    const map = new Map(links.map(a => [a.getAttribute('href').slice(1), a]));
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting){ links.forEach(a => a.removeAttribute('aria-current')); map.get(e.target.id)?.setAttribute('aria-current', 'true'); }
    }), { rootMargin: '-45% 0px -50% 0px' });
    map.forEach((_, id) => { const s = document.getElementById(id); if (s) io.observe(s); });
  }

  /* ---------------- Copy email ---------------- */
  const toast = $('.copied');
  $$('[data-copy]').forEach(b => b.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(b.dataset.copy); } catch {}
    if (toast){ toast.classList.add('show'); setTimeout(() => toast.classList.remove('show'), 1800); }
  }));

  /* ---------------- Live previews (scale 1280px sites into the frame) ---------------- */
  function fitFrames(scope = document){
    $$('.live-frame, .card .thumb', scope).forEach(box => {
      const f = $('iframe', box); if (!f || box._fit) return;
      box._fit = true;
      const fit = () => { f.style.transform = `scale(${box.clientWidth / 1280})`; };
      fit(); new ResizeObserver(fit).observe(box);
    });
  }
  fitFrames();
  $$('[data-interact]').forEach(b => b.addEventListener('click', () => {
    const fr = b.closest('.demo').querySelector('.live-frame');
    const on = fr.classList.toggle('interact');
    b.textContent = on ? 'Stop scrolling inside' : 'Scroll inside preview';
  }));

  /* ======================================================================
     DEMOS — every demo is simulated in the browser; no backend is called.
     ====================================================================== */
  const demos = {};
  const wait = ms => new Promise(r => setTimeout(r, reduce ? 0 : ms));
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;' }[c]));

  /* ---- 1. Request trace (hero) ---- */
  demos.trace = el => {
    const spans = [
      { k:'gw',    lbl:'<b>gateway</b>', l:0,  w:100, ms:'64 ms', cls:'' },
      { k:'auth',  lbl:'JWT check',             l:2,  w:9,   ms:'5 ms',  cls:'child' },
      { k:'api',   lbl:'<b>orders</b> service',        l:12, w:54,  ms:'34 ms', cls:'child' },
      { k:'tx',    lbl:'tx + outbox',       l:16, w:36,  ms:'23 ms', cls:'child2 is-db' },
      { k:'pub',   lbl:'relay to stream',     l:56, w:12,  ms:'8 ms',  cls:'child' },
      { k:'srch',  lbl:'<b>search</b> index',  l:70, w:20,  ms:'13 ms', cls:'child2' },
      { k:'fail',  lbl:'<b>search</b> index',  l:70, w:8,   ms:'503',   cls:'child2 is-fail hidden' },
      { k:'retry', lbl:'retry after backoff',        l:82, w:16,  ms:'10 ms', cls:'child2 is-retry hidden' },
      { k:'disp',  lbl:'<b>dispatch</b> rider',l:70, w:26,  ms:'17 ms', cls:'child2' },
      { k:'note',  lbl:'<b>notify</b> customer',            l:72, w:10,  ms:'6 ms',  cls:'child2' }
    ];
    const wrap = $('.spans', el), msg = $('.trace-msg', el), total = $('[data-total]', el);
    wrap.innerHTML = spans.map((s, i) => `
      <div class="span ${s.cls}" data-k="${s.k}">
        <div class="lbl">${s.lbl}</div>
        <div class="track"><div class="bar" style="--l:${s.l * .86}%;--w:${s.w * .86}%;--delay:${(s.l / 100) * 1.1 + i * .02}s"><em>${s.ms}</em></div></div>
      </div>`).join('');
    const failBox = $('input[data-fail]', el);
    const row = k => $(`[data-k="${k}"]`, wrap);
    const messages = {
      ok: 'The order and its event are saved in one transaction, then fanned out to consumers. Nothing is published that was not saved.',
      fail: 'Search returned 503. The event stays in the stream until search acknowledges it, so the retry picks it up. The order itself was never at risk.'
    };
    function run(){
      const failing = failBox.checked;
      row('srch').classList.toggle('hidden', failing);
      row('fail').classList.toggle('hidden', !failing);
      row('retry').classList.toggle('hidden', !failing);
      total.textContent = failing ? '78 ms, 1 retry' : '64 ms';
      wrap.classList.remove('run'); void wrap.offsetWidth;
      requestAnimationFrame(() => wrap.classList.add('run'));
      msg.textContent = failing ? messages.fail : messages.ok;
    }
    $('[data-replay]', el).addEventListener('click', run);
    failBox.addEventListener('change', run);
    const io = new IntersectionObserver(es => { if (es[0].isIntersecting){ run(); io.disconnect(); } });
    io.observe(el);
  };

  /* ---- 2. AI Router ---- */
  demos.router = el => {
    const aliases = {
      fast:     { model:'deepseek-v4-flash', prov:'deepseek', local:false },
      smart:    { model:'claude-sonnet-5-5', prov:'anthropic', local:false },
      creative: { model:'claude-opus-5-5',   prov:'anthropic', local:false },
      local:    { model:'qwen (Ollama)',     prov:'ollama',    local:true }
    };
    const pool = [
      { id:'anthropic-A', prov:'anthropic', w:3 }, { id:'anthropic-B', prov:'anthropic', w:1 },
      { id:'deepseek-A',  prov:'deepseek',  w:2 }, { id:'deepseek-B',  prov:'deepseek',  w:2 },
      { id:'ollama-host', prov:'ollama',    w:1 }
    ].map(k => ({ ...k, cool:0 }));
    const projects = { 'clinic-assistant':0, 'shop-support':0, 'kb-private':0 };
    let alias = 'smart', project = 'shop-support';

    const poolEl = $('.pool', el), log = $('.rt-log', el), usage = $('.usage', el);
    const priv = $('input[data-private]', el), rate = $('input[data-429]', el);

    function draw(hit){
      const now = Date.now();
      poolEl.innerHTML = pool.map(k => {
        const cool = k.cool > now, off = priv.checked && k.prov !== 'ollama';
        return `<div class="key ${cool ? 'cool' : ''} ${hit === k.id ? 'hit' : ''} ${off ? 'off' : ''}">
          <div><b>${k.id}</b> <small>weight ${k.w}</small></div>
          <span class="st">${off ? 'blocked' : cool ? `cooldown ${Math.ceil((k.cool - now) / 1000)}s` : 'ready'}</span></div>`;
      }).join('');
      const max = Math.max(1, ...Object.values(projects));
      usage.innerHTML = Object.entries(projects).map(([p, t]) => `
        <div><span>${p}</span><span class="u-bar"><i style="width:${(t / max) * 100}%"></i></span><span>${t.toLocaleString()}</span></div>`).join('');
    }
    function say(html, cls = ''){
      const p = document.createElement('p'); p.className = cls; p.innerHTML = html;
      log.appendChild(p); log.scrollTop = log.scrollHeight;
      while (log.children.length > 30) log.firstChild.remove();
    }
    function pick(prov){
      const now = Date.now();
      const ready = pool.filter(k => k.prov === prov && k.cool <= now);
      const sum = ready.reduce((a, k) => a + k.w, 0);
      let r = Math.random() * sum;
      for (const k of ready){ if ((r -= k.w) < 0) return k; }
      return null;
    }
    async function send(){
      const a = aliases[alias];
      say(`<b>${esc(project)}</b> asks for <b>${alias}</b>, mapped to ${a.model}`);
      if (priv.checked && !a.local){
        say('Refused: private mode allows local providers only. Choose the local alias.', 'bad');
        return draw();
      }
      let key = pick(a.prov);
      if (!key){ say(`No ${a.prov} key is ready. All are cooling down.`, 'warn'); return draw(); }
      draw(key.id); await wait(350);
      if (rate.checked && !a.local){
        rate.checked = false;
        key.cool = Date.now() + 30000;
        say(`${key.id} answered 429. Cooling it down for 30 s and failing over.`, 'warn');
        const next = pick(a.prov);
        if (!next){ say('No other key left for this provider.', 'bad'); return draw(); }
        key = next; draw(key.id); await wait(350);
      }
      const tokens = 300 + Math.round(Math.random() * 1500);
      projects[project] += tokens;
      say(`200 from ${key.id}, ${tokens.toLocaleString()} tokens charged to ${esc(project)}${a.local ? ', no cost (local)' : ''}`, 'ok');
      draw(key.id);
    }
    $$('[data-alias]', el).forEach(b => b.addEventListener('click', () => {
      alias = b.dataset.alias; $$('[data-alias]', el).forEach(x => x.setAttribute('aria-pressed', x === b));
    }));
    $$('[data-project]', el).forEach(b => b.addEventListener('click', () => {
      project = b.dataset.project; $$('[data-project]', el).forEach(x => x.setAttribute('aria-pressed', x === b));
    }));
    priv.addEventListener('change', () => draw());
    $('[data-send]', el).addEventListener('click', send);
    setInterval(() => { if (pool.some(k => k.cool > Date.now() - 1000)) draw(); }, 1000);
    say('Pick an alias and a client project, then send a request.');
    draw();
  };

  /* ---- 3. OCR + fraud pipeline ---- */
  demos.fraud = el => {
    const docs = {
      cheque:  { name:'Cheque',        lang:'French',  score:.18 },
      bill:    { name:'Utility bill',  lang:'Arabic',  score:.09 },
      id:      { name:'National ID',   lang:'Arabic',  score:.31 },
      altered: { name:'Altered cheque', lang:'French', score:.86 }
    };
    let doc = 'cheque', busy = false;
    const steps = $$('.fr-steps div', el), needle = $('.meter', el), out = $('.fr-out', el), down = $('input[data-down]', el);
    $$('[data-doc]', el).forEach(b => b.addEventListener('click', () => {
      doc = b.dataset.doc; $$('[data-doc]', el).forEach(x => x.setAttribute('aria-pressed', x === b));
    }));
    $('[data-run]', el).addEventListener('click', async () => {
      if (busy) return; busy = true;
      const d = docs[doc];
      steps.forEach(s => s.classList.remove('on', 'down'));
      needle.style.setProperty('--v', 0);
      out.innerHTML = `Uploading ${d.name.toLowerCase()}…`;
      steps[0].classList.add('on'); await wait(500);
      steps[1].classList.add('on'); out.innerHTML = `Tesseract reads the text. Detected language: ${d.lang}.`; await wait(700);
      if (down.checked){
        steps[2].classList.add('down');
        out.innerHTML = `<b class="wait">Scoring service is down.</b> The OCR result is still published to <b>ocr-results</b>; scoring runs again when the service is back.`;
        steps[3].classList.add('on'); busy = false; return;
      }
      steps[2].classList.add('on'); needle.style.setProperty('--v', d.score); await wait(800);
      steps[3].classList.add('on');
      out.innerHTML = d.score >= .7
        ? `Risk score <b class="flag">${d.score.toFixed(2)}</b>, above 0.7. Published to <b>fraud-alerts</b> for a reviewer.`
        : `Risk score <b class="pass">${d.score.toFixed(2)}</b>, below 0.7. Published to <b>ocr-results</b> only.`;
      busy = false;
    });
  };

  /* ---- 4. Cup & Go mobile app ---- */
  demos.cup = el => {
    const T = {
      en: { menu:'Menu', hi:'Good morning', pick:'Pickup at Lusail branch', bag:'Bag', add:'Add to bag', place:'Place order', pay:'Pay at pickup',
            size:'Size', milk:'Milk', sizes:['Small','Medium','Large'], milks:['Full fat','Oat','Almond'], back:'Back',
            steps:['Order received','Being prepared','Ready for pickup','Brought to your car'], arrived:"I have arrived", again:'Order again',
            stamps:'Stamps', added:'Added to your bag', track:'Order', reward:n => n === 1 ? '1 more stamp for a free drink' : `${n} more stamps for a free drink`, tabs:['Home','Menu','Orders','Rewards'],
            drinks:[['Spanish latte','Espresso, milk, sweet cream'],['Flat white','Double shot, silky milk'],['Iced matcha','Ceremonial matcha over ice']] },
      ar: { menu:'القائمة', hi:'صباح الخير', pick:'الاستلام من فرع لوسيل', bag:'السلة', add:'أضف إلى السلة', place:'أرسل الطلب', pay:'الدفع عند الاستلام',
            size:'الحجم', milk:'الحليب', sizes:['صغير','وسط','كبير'], milks:['كامل الدسم','شوفان','لوز'], back:'رجوع',
            steps:['تم استلام الطلب','قيد التحضير','جاهز للاستلام','في الطريق إلى سيارتك'], arrived:'وصلت', again:'اطلب مرة أخرى',
            stamps:'الأختام', added:'تمت الإضافة إلى السلة', track:'الطلب', reward:n => (n === 1 ? 'ختم واحد إضافي' : n === 2 ? 'ختمان إضافيان' : `${n} أختام إضافية`) + ' لمشروب مجاني', tabs:['الرئيسية','القائمة','الطلبات','المكافآت'],
            drinks:[['سبانيش لاتيه','إسبريسو وحليب وكريمة'],['فلات وايت','جرعتان مع حليب ناعم'],['ماتشا مثلجة','ماتشا فاخرة مع الثلج']] }
    };
    const cupIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M5 8h12l-1.2 11.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8z"/><path d="M4 8h14M8 5h8l1 3H7z"/></svg>';
    const st = { lang:'en', view:'menu', drink:0, size:1, milk:0, bag:[], step:0, stamps:5 };
    const screen = $('.screen', el);
    let timer;
    const t = () => T[st.lang];
    function toast(text){
      const n = $('.toast', screen); n.textContent = text; n.classList.add('show');
      clearTimeout(n._t); n._t = setTimeout(() => n.classList.remove('show'), 1400);
    }
    function render(){
      const L = t();
      screen.dir = st.lang === 'ar' ? 'rtl' : 'ltr';
      screen.lang = st.lang;
      let body = '';
      if (st.view === 'menu'){
        body = `<div class="strip"><b>${L.hi}</b>${L.pick}</div>` + L.drinks.map((d, i) => `
          <button class="drink" data-open="${i}"><span class="cup">${cupIcon}</span><span><b>${d[0]}</b><small>${d[1]}</small></span></button>`).join('')
          + (st.bag.length ? `<button class="app-cta" data-go="bag">${L.bag} (${st.bag.length})</button>` : '');
      } else if (st.view === 'custom'){
        const d = L.drinks[st.drink];
        body = `<button class="back" data-go="menu">${L.back}</button><div class="big-cup">${cupIcon}</div>
          <b style="font-size:16px">${d[0]}</b><div style="color:#00000080">${d[1]}</div>
          <div class="opt-title">${L.size}</div><div class="seg">${L.sizes.map((s, i) => `<button data-size="${i}" aria-pressed="${i === st.size}">${s}</button>`).join('')}</div>
          <div class="opt-title">${L.milk}</div><div class="seg">${L.milks.map((s, i) => `<button data-milk="${i}" aria-pressed="${i === st.milk}">${s}</button>`).join('')}</div>
          <button class="app-cta" data-add>${L.add}</button>`;
      } else if (st.view === 'bag'){
        body = `<button class="back" data-go="menu">${L.back}</button>` + st.bag.map(b => `
          <div class="line-item"><div><b>${L.drinks[b.d][0]}</b><small>${L.sizes[b.s]}, ${L.milks[b.m]}</small></div></div>`).join('')
          + `<div style="color:#00000080;margin-top:6px">${L.pay}</div><button class="app-cta" data-place>${L.place}</button>`;
      } else {
        body = `<div class="strip"><b>${L.track} #A-${204 + st.stamps}</b>${L.pick}</div>
          <ol class="status">${L.steps.map((s, i) => `<li class="${i <= st.step ? 'done' : ''} ${i === st.step ? 'now' : ''}">${s}</li>`).join('')}</ol>
          ${st.step === 2 ? `<button class="app-cta" data-arrive>${L.arrived}</button>` : ''}
          ${st.step === 3 ? `<button class="app-cta ghost" data-again>${L.again}</button>` : ''}
          <div class="opt-title">${L.stamps}</div><div class="stamps">${Array.from({ length:8 }, (_, i) => `<i class="${i < st.stamps ? 'on' : ''}"></i>`).join('')}</div>
          <div style="color:#00000080;font-size:11.5px;margin-top:6px">${st.stamps < 8 ? L.reward(8 - st.stamps) : ''}</div>`;
      }
      const tab = st.view === 'track' ? 2 : 1;
      screen.innerHTML = `<div class="notch"></div>
        <div class="app-top"><h5>${st.view === 'bag' ? L.bag : st.view === 'track' ? L.track : 'Cup & Go'}</h5>
        <button class="lang" data-lang aria-label="Switch app language">${st.lang === 'en' ? 'عربي' : 'EN'}</button></div>
        <div class="app-body">${body}</div>
        <div class="tabbar">${L.tabs.map((x, i) => `<span class="${i === tab ? 'on' : ''}">${x}</span>`).join('')}</div>
        <div class="toast" role="status"></div>`;
    }
    screen.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      const d = b.dataset;
      if ('lang' in d){ st.lang = st.lang === 'en' ? 'ar' : 'en'; }
      else if ('open' in d){ st.drink = +d.open; st.size = 1; st.milk = 0; st.view = 'custom'; }
      else if ('size' in d){ st.size = +d.size; }
      else if ('milk' in d){ st.milk = +d.milk; }
      else if ('go' in d){ st.view = d.go; }
      else if ('add' in d){ st.bag.push({ d:st.drink, s:st.size, m:st.milk }); st.view = 'menu'; render(); return toast(t().added); }
      else if ('place' in d){
        st.view = 'track'; st.step = 0; clearTimeout(timer);
        const tick = () => { if (st.step < 2){ st.step++; render(); timer = setTimeout(tick, reduce ? 300 : 1600); } };
        timer = setTimeout(tick, reduce ? 300 : 1400);
      }
      else if ('arrive' in d){ st.step = 3; st.stamps = Math.min(8, st.stamps + st.bag.length); st.bag = []; }
      else if ('again' in d){ st.view = 'menu'; }
      render();
    });
    render();
  };

  function initDemos(scope = document){
    $$('[data-demo]', scope).forEach(el => {
      if (el._init) return; el._init = true;
      demos[el.dataset.demo]?.(el);
    });
    fitFrames(scope);
  }
  initDemos();

  /* ---------------- Demo dialogs (short version) ---------------- */
  $$('[data-open-demo]').forEach(b => b.addEventListener('click', () => {
    const dlg = document.getElementById(b.dataset.openDemo);
    if (!dlg) return;
    dlg.showModal(); initDemos(dlg);
  }));
  $$('dialog.demo-dialog').forEach(d => {
    d.addEventListener('click', e => { if (e.target === d) d.close(); });
    $$('[data-close]', d).forEach(x => x.addEventListener('click', () => d.close()));
  });
})();

/* Tabs */
document.querySelectorAll('.tabbed').forEach(box => {
  const tabs = box.querySelectorAll('[data-tab]');
  tabs.forEach(t => t.addEventListener('click', () => {
    tabs.forEach(x => x.setAttribute('aria-selected', x === t));
    box.querySelectorAll('[data-panel]').forEach(p => p.hidden = p.dataset.panel !== t.dataset.tab);
  }));
});
