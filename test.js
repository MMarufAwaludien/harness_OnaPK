// node test.js  — cek memori + adaptor provider di www/index.html
const fs = require('fs');
(async () => {
const html = fs.readFileSync('www/index.html', 'utf8');
const cut = (a, b) => {
  const i = html.indexOf(a), j = html.indexOf(b, i);
  if (i < 0 || j < 0) throw new Error('penanda tidak ketemu: ' + a);
  return html.slice(i, j);
};
const code = cut('  const PROV={', '  const inApk=') + '\n' + cut('  /* ---------- otak', '  async function send(){');

const store = {};
const ls = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => (store[k] = String(v)), removeItem: k => delete store[k] };
let sel = 'anthropic', sent = [];
const http = async (url, method, headers, body) => {
  sent.push({ url, method, headers, body });
  return globalThis.__content != null
    ? JSON.stringify({ choices: [{ message: { content: globalThis.__content } }] })
    : globalThis.__reply;
};
const cfg = () => ({ provider: sel, baseUrl: 'https://x/v1/', apiKey: 'k', model: 'm' });
const make = new Function('$', 'cfg', 'http', 'localStorage', 'skills', 'SK', 'saveCfg', 'saveProfiles', 'detectModels', 'prompt', 'confirm', 'document',
  code + '\nreturn {PROV,provider,headers,chatOnce,extractMemory,autoSkill,brainPrompt,brain,saveBrain,norm,anthropicParts};');

let skillStore = [];
const api = make(() => ({ value: sel }), cfg, http, ls, () => skillStore, 'SK', () => {}, () => {}, () => {}, () => null, () => true, { createElement: () => ({ style: {}, append() {}, appendChild() {}, addEventListener() {} }) });

let n = 0;
const eq = (got, want, msg) => { n++; if (JSON.stringify(got) !== JSON.stringify(want)) throw new Error(`#${n} ${msg}\n  got:  ${JSON.stringify(got)}\n  want: ${JSON.stringify(want)}`); };
const ok = (v, msg) => eq(!!v, true, msg);

// --- wiring statis: handler & id
const handlers = [...new Set([...html.matchAll(/onclick="([a-zA-Z_]\w*)\(/g)].map(m => m[1]))].filter(f => !/^(if|for|while|return|let|const|function)$/.test(f));
eq(handlers.filter(f => !new RegExp('function ' + f + '\\s*\\(').test(html)), [], 'semua handler onclick punya fungsinya');
const runtimeIds = new Set([...html.matchAll(/\.id\s*=\s*'(\w+)'/g)].map(m => m[1]));
const ids = [...new Set([...html.matchAll(/\$\('(\w+)'\)/g)].map(m => m[1]))];
eq(ids.filter(i => !html.includes('id="' + i + '"') && !runtimeIds.has(i)), [], 'semua $() punya elemen (statis atau dibuat runtime)');

// --- provider + header
eq(api.provider(), 'anthropic', 'select anthropic dipakai');
eq(api.headers({ apiKey: 'k' }), { 'Content-Type': 'application/json', 'x-api-key': 'k', 'anthropic-version': '2023-06-01' }, 'header anthropic');
sel = 'openrouter';
eq(api.provider(), 'openrouter', 'select openrouter dipakai');
eq(api.headers({ apiKey: 'k' }).Authorization, 'Bearer k', 'header bearer');
eq(api.headers({ apiKey: 'k' })['X-API-Key'], 'k', 'header x-api-key kompat');

// --- anthropic /messages
sel = 'anthropic'; sent = []; globalThis.__reply = '{"content":[{"type":"text","text":"halo "},{"type":"text","text":"dunia"}]}';
eq(await api.chatOnce('SYS', [{ role: 'user', content: 'hi' }]), 'halo dunia', 'gabung blok teks anthropic');
eq(sent[0].url, 'https://x/v1/messages', 'url anthropic (slash ganda dibuang)');
eq(sent[0].body.system, 'SYS', 'system terkirim terpisah');
ok(sent[0].body.max_tokens > 0, 'max_tokens wajib ada');
eq(sent[0].headers['anthropic-dangerous-direct-browser-access'], 'true', 'header browser anthropic');

// --- openai /chat/completions
sel = 'openai'; sent = []; globalThis.__reply = '{"choices":[{"message":{"content":"ok"}}]}';
eq(await api.chatOnce('SYS', [{ role: 'user', content: 'hi' }]), 'ok', 'baca choices[0].message.content');
eq(sent[0].url, 'https://x/v1/chat/completions', 'url openai-compatible');
eq(sent[0].body.messages[0], { role: 'system', content: 'SYS' }, 'system jadi pesan pertama');
eq('max_tokens' in sent[0].body, false, 'max_tokens tidak dipaksa di chat utama');
globalThis.__reply = '{"choices":[{"delta":{"content":"d"}}]}';
eq(await api.chatOnce(null, [{ role: 'user', content: 'hi' }]), 'd', 'fallback delta.content');
eq(sent[1].body.messages[0].role, 'user', 'tanpa system bila null');

// --- gambar -> format anthropic
const dataUrl = 'data:image/png;base64,AAA';
eq(api.anthropicParts([{ type: 'text', text: 'a' }, { type: 'image_url', image_url: { url: dataUrl } }]),
  [{ type: 'text', text: 'a' }, { type: 'image', source: { type: 'base64', media_type: 'image/png', data: 'AAA' } }], 'konversi gambar');

// --- memori: merge, dedupe, cap
api.saveBrain({ fakta: ['User suka kucing'], profil: { nama: 'Glenn' } });
globalThis.__content = JSON.stringify({ fakta: ['user suka kucing.', 'Proyek: APK chat bot'], profil: { bahasa: 'Indonesia' } });
await api.extractMemory({ messages: [{ role: 'user', content: 'x'.repeat(100) }, { role: 'assistant', content: 'y'.repeat(100) }] });
let b = api.brain();
eq(b.fakta, ['User suka kucing', 'Proyek: APK chat bot'], 'duplikat dibuang, fakta baru masuk');
eq(b.profil, { nama: 'Glenn', bahasa: 'Indonesia' }, 'profil digabung');
ok(api.brainPrompt().includes('Glenn'), 'profil masuk system prompt');

api.saveBrain({ fakta: Array.from({ length: 90 }, (_, i) => 'fakta nomor ' + i), profil: {} });
globalThis.__content = JSON.stringify({ fakta: ['fakta nomor 91'], profil: {} });
await api.extractMemory({ messages: [{ role: 'user', content: 'z'.repeat(100) }] });
b = api.brain();
eq(b.fakta.length, 60, 'fakta dibatasi 60');
eq(b.fakta[59], 'fakta nomor 91', 'fakta terbaru disimpan');

api.saveBrain({ fakta: [], profil: {} });
globalThis.__content = 'bukan json';
await api.extractMemory({ messages: [{ role: 'user', content: 'q'.repeat(100) }] });
eq(api.brain().fakta, [], 'balasan bukan JSON diabaikan, memori tidak rusak');

// --- skill otomatis
skillStore = [{ name: 'lama', source: 'manual', content: '# Lama', active: true }];
globalThis.__content = JSON.stringify({ buat: true, nama: 'Deploy APK!', isi: '# Deploy APK\n1. npx cap sync' });
eq(await api.autoSkill({ messages: [{ role: 'user', content: 'w'.repeat(200) }] }), true, 'skill dibuat');
const saved = JSON.parse(store.SK);
eq(saved.length, 2, 'skill lama tetap ada');
eq(saved[1].name, 'deploy-apk', 'nama dijadikan slug');
eq(saved[1].active, true, 'skill langsung aktif');
globalThis.__content = '{"buat":false}';
eq(await api.autoSkill({ messages: [{ role: 'user', content: 'w'.repeat(200) }] }), false, 'tidak reusable -> tidak disimpan');

console.log('LULUS ' + n + ' cek');
})();
