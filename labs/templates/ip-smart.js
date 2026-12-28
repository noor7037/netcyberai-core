// Template: Smart street light. The child moves daylight and the threshold, and switches the network. The sensor reads
// the light, sends it, the controller compares and commands the lamp. Without the network the lamp keeps its state.
// Config: { start: 0-100 daylight, limit: 10-90 }
(function () {
  const { esc } = window.NCA_LIB;
  const t2 = (en, hi) => ({ en, hi });
  function validate(c) { return c && c.start >= 0 && c.start <= 100 && c.limit >= 10 && c.limit <= 90 ? [] : ['start 0-100 and limit 10-90']; }
  function keys() { return { targets: ['darker', 'lighter', 'limit:up', 'limit:down', 'net', 'again'], events: ['on', 'off', 'limit', 'offline', 'online', 'stuck'] }; }
  const css = `
.ipsmart > * { flex: 0 0 auto; }
.ipsmart { display: flex; flex-direction: column; gap: 10px; padding: 12px; color: var(--ink); font-family: var(--font-body, sans-serif); }
.ipsmart svg { width: 100%; max-width: 420px; align-self: center; background: #FFFDF9; border: 1.5px solid #E7E1D6; border-radius: 18px; }
.ipsmart svg [data-key] { cursor: pointer; }
.ipsmart svg [data-key]:focus-visible { outline: 3px solid #0F766E; }
.ipsmart button { min-height: 44px; min-width: 44px; border-radius: 14px; border: 1.5px solid var(--line); background: var(--surface); color: var(--ink); padding: 6px 12px; font: inherit; font-weight: 700; cursor: pointer; }
.ipsmart button[aria-pressed="true"] { border-color: #0F766E; background: #E4F3EA; color: #1C1B1A; }
.ipsmart-row { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; }
.ipsmart-note { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--sunk); font-weight: 600; min-height: 44px; }
@media (prefers-reduced-motion: reduce) { .ipsmart * { animation: none !important; transition: none !important; } }
`;

  function mount(root, c, api) {
    const t = (x) => esc(api.t(x));
    let dead = false, note = null;
    const say = (x) => { note = x; };
    const btn = (key, label, on) => `<button type="button" data-key="${key}"${on === undefined ? '' : ` aria-pressed="${on}"`}>${label}</button>`;
    const hot = (key, label) => `data-key="${key}" role="button" tabindex="0" aria-label="${t(label)}"`;
    const txt = (x, y, s, o = {}) => `<text x="${x}" y="${y}" font-size="${o.s || 14}" font-weight="${o.w || 700}" text-anchor="${o.a || 'middle'}" fill="${o.f || '#1C1B1A'}">${typeof s === 'string' ? esc(s) : t(s)}</text>`;
    const view = (h, label, body, buttons, first) => `<div class="ipsmart"><svg viewBox="0 0 340 ${h}" role="group" aria-label="${t(label)}">${body}</svg>${buttons}<p class="ipsmart-note" aria-live="polite">${t(note || first)}</p></div>`;
    let light = c.start, limit = c.limit, net = true, lamp = c.start < c.limit;
    const settle = () => { const want = light < limit; if (!net) return want === lamp ? [] : ['stuck']; if (want === lamp) return []; lamp = want; return [want ? 'on' : 'off']; };
    function render() {
      const sky = light > 60 ? '#E3EEF9' : light > 30 ? '#FBE6E3' : '#3b3766', fg = light > 30 ? '#1C1B1A' : '#FFFDF9';
      const body = `<rect x="6" y="6" width="328" height="180" rx="14" fill="${sky}" style="transition:fill .5s"/><circle cx="52" cy="${170 - light * 1.3}" r="16" fill="#E8702A"/><rect x="6" y="186" width="328" height="14" fill="#8a8278"/>` +
        `<path d="M230 186V66Q230 50 252 50H262" fill="none" stroke="#4a4340" stroke-width="7"/><path d="M252 50h24l-4 14h-16z" fill="#4a4340"/>` + (lamp ? `<path d="M256 64L212 186H316L272 64Z" fill="#FBF1D3" opacity=".75"/><circle cx="264" cy="66" r="6" fill="#E8702A"/>` : '') +
        `<rect x="218" y="96" width="24" height="18" rx="4" fill="#0F766E"/>` + txt(196, 110, t2('sensor', 'सेंसर'), { s: 12, f: fg }) +
        txt(86, 30, t2(`daylight ${light}`, `रोशनी ${light}`), { s: 15, f: fg }) + txt(86, 50, t2(`switch on below ${limit}`, `${limit} से कम पर चालू`), { s: 12, f: fg }) +
        txt(170, 224, lamp ? t2('lamp: ON', 'बत्ती: चालू') : t2('lamp: OFF', 'बत्ती: बंद'), { s: 16 }) + txt(170, 246, net ? t2('network: connected', 'नेटवर्क: जुड़ा') : t2('network: cut', 'नेटवर्क: कटा'), { s: 13, f: net ? '#0F766E' : '#B42318' });
      return view(258, t2('A street with a smart light', 'स्मार्ट बत्ती वाली सड़क'), body,
        `<div class="ipsmart-row">${btn('darker', t(t2('Darker', 'अँधेरा बढ़ाओ')))}${btn('lighter', t(t2('Brighter', 'उजाला बढ़ाओ')))}${btn('limit:down', t(t2('Limit −', 'सीमा −')))}${btn('limit:up', t(t2('Limit +', 'सीमा +')))}${btn('net', t(t2('Network', 'नेटवर्क')), net)}${btn('again', t(t2('Start again', 'फिर से')))}</div>`,
        t2('Make it evening and watch the lamp.', 'शाम करो और बत्ती को देखो।'));
    }
    function act(k) {
      if (k === 'again') { light = c.start; limit = c.limit; net = true; lamp = light < limit; say(null); return []; }
      if (k === 'net') { net = !net; const out = net ? ['online', ...settle()] : ['offline']; say(net ? t2('Connected again. The controller gets the reading and acts.', 'फिर जुड़ गया। कंट्रोलर को आँकड़ा मिला और उसने काम किया।') : t2('The sensor can still read, but nothing reaches the controller.', 'सेंसर अब भी पढ़ता है, पर कंट्रोलर तक कुछ नहीं पहुँचता।')); return out; }
      if (k === 'darker') light = Math.max(0, light - 20); else if (k === 'lighter') light = Math.min(100, light + 20); else limit = Math.max(10, Math.min(90, limit + (k === 'limit:up' ? 10 : -10)));
      const out = settle();
      say(out[0] === 'stuck' ? t2('With the network cut, the lamp stays as it was.', 'नेटवर्क कटा है, इसलिए बत्ती जैसी थी वैसी रही।') : t2(`Sensor reads ${light}. It is ${light < limit ? 'below' : 'not below'} the limit ${limit}, so the lamp should be ${light < limit ? 'on' : 'off'}.`, `सेंसर ${light} पढ़ता है। यह सीमा ${limit} से ${light < limit ? 'कम है' : 'कम नहीं है'}, इसलिए बत्ती ${light < limit ? 'चालू' : 'बंद'} होनी चाहिए।`));
      api.record(`light ${light}, limit ${limit}`); return k.startsWith('limit') ? ['limit', ...out] : out;
    }
    const draw = () => { root.innerHTML = render(); };
    const go = (ev) => {
      if (ev.type === 'keydown' && !(ev.key === 'Enter' || ev.key === ' ')) return;
      const b = ev.target.closest('[data-key]'); if (!b || dead || (ev.type === 'keydown' && b.tagName === 'BUTTON')) return;
      if (ev.type === 'keydown') ev.preventDefault();
      const k = b.getAttribute('data-key');
      if (!api.allowed(k)) { api.nudge(k); return; }
      const out = act(k) || []; draw(); out.forEach((e) => api.emit(e));
      const f = [...root.querySelectorAll('[data-key]')].find((x) => x.getAttribute('data-key') === k); if (f && f.focus) f.focus({ preventScroll: true });
    };
    root.addEventListener('click', go); root.addEventListener('keydown', go); draw();
    return { destroy() { dead = true; root.removeEventListener('click', go); root.removeEventListener('keydown', go); root.innerHTML = ''; } };
  }
  NCA_T.register({
    id: 'ip-smart', css, validate, keys, mount,
    demo: { start: 80, limit: 40 },
    meta: { id: 'ip-smart', colour: '#0F766E', tier: 'medium', name: t2('Smart street light', 'स्मार्ट सड़क बत्ती'), about: t2('Change daylight, the limit and the network, and watch a sensor-driven lamp decide.', 'रोशनी, सीमा और नेटवर्क बदलो और सेंसर वाली बत्ती का फ़ैसला देखो।'), subjects: 'informatics practices 11, computer science 11 (emerging trends)',
      config: '{ start: 0-100, limit: 10-90 }', targets: ['darker', 'lighter', 'limit:up', 'limit:down', 'net', 'again'], events: ['on', 'off', 'limit', 'offline', 'online', 'stuck'], notes: 'A model of sense, send, decide, act.' },
  });
})();
