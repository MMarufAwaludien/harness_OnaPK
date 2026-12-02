// self-check agentic layer: node test-agent.js
const fs = require('fs');
const html = fs.readFileSync(__dirname + '/www/index.html', 'utf8');
let n = 0;
const ok = (c, m) => { if (!c) { console.error('GAGAL: ' + m); process.exitCode = 1; } else n++; };
const eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), m + ' (dapat ' + JSON.stringify(a) + ', harus ' + JSON.stringify(b) + ')');
const cut = (a, b) => {
  const i = html.indexOf(a), j = html.indexOf(b, i);
  if (i < 0 || j < 0) throw new Error('penanda hilang: ' + a);
  return html.slice(i, j);
};
const code = cut('  const PROV={', '  const inApk=') + '\n'
  + cut('  /* ---------- agen', '  /* ---------- models') + '\n'
  + cut('  /* ---------- otak', '  async function send(){');

const store = {};
const localStorage = {
  getItem: k => (store[k] == null ? null : store[k]),
  setItem: (k, v) => { store[k] = String(v); },
  removeItem: k => { delete store[k]; }
};
const cfg = () => ({ provider: 'openai', baseUrl: 'https://x/v1/', apiKey: 'k', model: 'm' });
let sel = 'openai', sent = [], queue = [];
const http = async (url, method, headers, body) => {
  sent.push({ url, method, headers, body });
  if (!queue.length) throw new Error('panggilan tak terduga: ' + url);
  return queue.shift();
};
const skills = () => (store.onapk_skills ? JSON.parse(store.onapk_skills) : []);
const document = { createElement: () => ({ style: {}, appendChild() {}, classList: { add() {}, remove() {} } }) };
const $ = id => ({ value: sel, style: {}, classList: { add() {}, remove() {} }, appendChild() {}, textContent: '' });

const api = new Function('$', 'cfg', 'http', 'localStorage', 'skills', 'SK', 'saveCfg', 'saveProfiles', 'detectModels', 'prompt', 'confirm', 'document',
  code + '\n;return {runTool,runAgentLoop,calc,brain,saveBrain,TOOLS,provider,notes};'
)($, cfg, http, localStorage, skills, 'onapk_skills', () => {}, () => {}, () => {}, () => {}, () => true, document);

(async () => {
  // tools dasar
  eq(await api.runTool('calculate', { expr: '2+3*4' }), '14', 'calculate');
  let ditolak = false;
  try { await api.runTool('calculate', { expr: 'process.exit(1)' }); } catch (e) { ditolak = true; }
  ok(ditolak, 'calculate menolak kode non-matematika');

  await api.runTool('notes', { action: 'write', key: 'rencana', text: 'beli susu' });
  eq(await api.runTool('notes', { action: 'read', key: 'rencana' }), 'beli susu', 'notes write/read');
  ok((await api.runTool('notes', { action: 'search', query: 'susu' })).includes('rencana'), 'notes search');

  api.saveBrain({ fakta: [], profil: {} });
  ok((await api.runTool('remember', { fact: 'User suka kopi' })).includes('Diingat'), 'remember');
  eq(api.brain().fakta, ['User suka kopi'], 'remember masuk memori');

  await api.runTool('save_skill', { name: 'Deploy APK!', content: '# Deploy' });
  eq(JSON.parse(store.onapk_skills).map(s => s.name), ['deploy-apk'], 'save_skill slug + simpan');

  // loop OpenAI: tool_calls -> hasil tool -> teks final
  sel = 'openai'; sent = [];
  queue = [
    JSON.stringify({ choices: [{ message: { content: null, tool_calls: [{ id: 'c1', type: 'function', function: { name: 'notes', arguments: '{"action":"write","key":"x","text":"halo"}' } }] } }] }),
    JSON.stringify({ choices: [{ message: { content: 'sudah disimpan' } }] })
  ];
  let r = await api.runAgentLoop(null, [{ role: 'user', content: 'simpan' }]);
  eq(r.text, 'sudah disimpan', 'loop openai berakhir di teks final');
  eq(r.steps, ['notes'], 'tool dieksekusi');
  eq(sent.length, 2, 'dua panggilan API');
  eq(sent[0].url, 'https://x/v1/chat/completions', 'URL openai');
  ok(sent[1].body.tools.length >= 5, 'schema tools terkirim');
  eq(sent[1].body.messages[sent[1].body.messages.length - 1].role, 'tool', 'hasil tool dikirim balik');
  eq(JSON.parse(store.onapk_notes).x, 'halo', 'efek tool nyata di storage');

  // loop Anthropic: tool_use -> tool_result
  sel = 'anthropic'; sent = [];
  queue = [
    JSON.stringify({ content: [{ type: 'tool_use', id: 't1', name: 'calculate', input: { expr: '10/4' } }] }),
    JSON.stringify({ content: [{ type: 'text', text: 'hasilnya 2.5' }] })
  ];
  r = await api.runAgentLoop('SYS', [{ role: 'user', content: 'hitung' }]);
  eq(r.text, 'hasilnya 2.5', 'loop anthropic');
  eq(sent[0].url, 'https://x/v1/messages', 'URL anthropic');
  eq(sent[0].body.tools[0].input_schema.type, 'object', 'schema anthropic');
  eq(sent[1].body.messages[sent[1].body.messages.length - 1].content[0].type, 'tool_result', 'tool_result anthropic');

  // batas langkah
  sel = 'openai'; sent = []; queue = [];
  const tc = JSON.stringify({ choices: [{ message: { tool_calls: [{ id: 'z', type: 'function', function: { name: 'calculate', arguments: '{"expr":"1+1"}' } }] } }] });
  queue = [tc, tc];
  r = await api.runAgentLoop(null, [{ role: 'user', content: 'x' }], { maxSteps: 2 });
  ok(r.text.includes('Batas'), 'maxSteps menghentikan loop');

  // web_fetch
  queue = ['<html><body><h1>Cuan</h1><script>alert(1)</script><p>Naik 12%</p></body></html>'];
  eq(await api.runTool('web_fetch', { url: 'https://e.com/a' }), 'Cuan Naik 12%', 'web_fetch strip tag');
  let tolakUrl = false;
  try { await api.runTool('web_fetch', { url: 'file:///etc/passwd' }); } catch (e) { tolakUrl = true; }
  ok(tolakUrl, 'web_fetch hanya http(s)');

  console.log('LULUS ' + n + ' cek agen');
})();
