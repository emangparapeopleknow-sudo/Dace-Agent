function corsHeaders(contentType = 'application/json; charset=utf-8') {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Content-Type': contentType,
    'Cache-Control': 'no-store',
    'X-Token-Limit': 'unlimited',
    'X-Token-Remaining': 'infinity',
  };
}

function checkAuth(headers) {
  const expected = (process.env.API_KEY || '').trim();
  if (!expected) return true;
  const auth = headers.authorization || headers.Authorization || '';
  return auth === `Bearer ${expected}`;
}

function safeCalc(text) {
  const clean = text
    .replace(/×/g, '*')
    .replace(/÷|:/g, '/')
    .replace(/,/g, '.')
    .replace(/\s+/g, '');
  const m = clean.match(/(\(?-?\d+(?:\.\d+)?\)?(?:[+\-*/^]\(?-?\d+(?:\.\d+)?\)?)+)/);
  if (!m) return null;
  const expr = m[1];
  if (!/^[0-9+\-*/().^]+$/.test(expr)) return null;
  try {
    const tokens = expr.replace(/\^/g, '**').match(/(\d+(?:\.\d+)?|\*\*|[+\-*/()])/g);
    if (!tokens) return null;
    const prec = { '+': 1, '-': 1, '*': 2, '/': 2, '**': 3 };
    const out = [];
    const ops = [];
    for (let i = 0; i < tokens.length; i++) {
      const t = tokens[i];
      if (/^\d/.test(t)) out.push(parseFloat(t));
      else if (t === '(') ops.push(t);
      else if (t === ')') {
        while (ops.length && ops[ops.length - 1] !== '(') out.push(ops.pop());
        if (!ops.length) return null;
        ops.pop();
      } else if (t in prec) {
        if (t === '-' && (i === 0 || tokens[i - 1] === '(' || tokens[i - 1] in prec)) out.push(0);
        while (
          ops.length &&
          ops[ops.length - 1] in prec &&
          ((t !== '**' && prec[ops[ops.length - 1]] >= prec[t]) ||
            (t === '**' && prec[ops[ops.length - 1]] > prec[t]))
        ) {
          out.push(ops.pop());
        }
        ops.push(t);
      }
    }
    while (ops.length) {
      const op = ops.pop();
      if (op === '(') return null;
      out.push(op);
    }
    const stack = [];
    for (const item of out) {
      if (typeof item === 'number') stack.push(item);
      else {
        if (stack.length < 2) return null;
        const b = stack.pop();
        const a = stack.pop();
        if (item === '+') stack.push(a + b);
        else if (item === '-') stack.push(a - b);
        else if (item === '*') stack.push(a * b);
        else if (item === '/') {
          if (b === 0) return `Perhitungan \`${expr}\` tidak bisa dibagi nol.`;
          stack.push(a / b);
        } else if (item === '**') stack.push(Math.pow(a, b));
      }
    }
    if (stack.length !== 1 || !Number.isFinite(stack[0])) return null;
    const val = stack[0];
    const formatted = Number.isInteger(val)
      ? val.toLocaleString('id-ID')
      : Number(val.toFixed(4)).toLocaleString('id-ID');
    return `Hasil \`${expr}\` adalah **${formatted}**.`;
  } catch {
    return null;
  }
}

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function localReply(messages, modelName) {
  let userText = '';
  for (let i = messages.length - 1; i >= 0; i--) {
    if (messages[i] && messages[i].role === 'user') {
      userText = typeof messages[i].content === 'string' ? messages[i].content : String(messages[i].content || '');
      break;
    }
  }
  const text = userText.trim();
  const lower = text.toLowerCase();

  if (!text) return `Halo! Aku **${modelName}** (token: ∞). Ada yang bisa kubantu?`;

  if (/(siapa kamu|namamu siapa|model apa|bisa apa|token)/.test(lower)) {
    return (
      `Aku **${modelName}**, model AI ringan di Netlify dengan kuota token **∞ (tanpa batas)** ` +
      'dan kompatibel dengan format OpenAI (`/v1/models` & `/v1/chat/completions`), sehingga siap disambungkan ke Hermes atau aplikasi lain.\n\n' +
      'Fitur bawaan: ngobrol ringan, hitung matematika (`125 * 8`), cek waktu, lelucon, pantun, fakta unik, dadu/koin, dan pilih acak.'
    );
  }

  if (/(hitung|berapa|hasil|\d\s*[+\-*/×÷^]\s*\d)/.test(lower)) {
    const c = safeCalc(text);
    if (c) return c;
  }

  const mChoice = text.match(/(?:pilih|pilihin)(?: antara| dong)?\s+(.+?)\s+(?:atau|vs)\s+(.+?)[\?!.]*$/i);
  if (mChoice) {
    const chosen = Math.random() < 0.5 ? mChoice[1].trim() : mChoice[2].trim();
    return `Dari pilihan tersebut, **${modelName}** memilih **${chosen}**!`;
  }

  if (lower.includes('dadu')) return `Dadu berhenti di angka **${Math.floor(Math.random() * 6) + 1}**!`;
  if (lower.includes('koin')) return `Hasil koin: **${Math.random() < 0.5 ? 'Gambar' : 'Angka'}**!`;

  if (/(jam berapa|pukul berapa|tanggal berapa|hari apa|hari ini)/.test(lower)) {
    const now = new Date();
    return `Waktu server (UTC): **${now.toISOString().replace('T', ' ').slice(0, 19)}**.`;
  }

  if (/^(halo|hai|hello|hi|hey|p|assalamualaikum|pagi|siang|sore|malam)\b/.test(lower)) {
    return pick([
      `Halo! Aku **${modelName}** (token: ∞), siap membantu.`,
      `Hai! Terhubung ke **${modelName}**. Mau bahas apa hari ini?`,
    ]);
  }

  if (/(lelucon|joke|ngelawak|receh|lucu)/.test(lower)) {
    return pick([
      'Kenapa buku matematika selalu sedih? Karena punya terlalu banyak masalah.',
      'Apa bedanya semut sama orang? Orang bisa kesemutan, semut nggak bisa keorangan.',
      'Pintu apa yang didorong 10 orang pun nggak kebuka? Pintu yang ada tulisannya **Tarik**.',
    ]);
  }

  if (lower.includes('pantun')) {
    return pick([
      'Pergi ke pasar membeli pepaya,\nJangan lupa membeli mangga.\nWalau proyek kadang berat rasanya,\nTerus melangkah sampai berhasil juga.',
      'Pagi cerah minum teh hangat,\nDuduk santai di dekat jendela.\nKalau pikiran mulai penat,\nNgobrol dulu supaya ceria.',
    ]);
  }

  if (/(fakta|fun fact)/.test(lower)) {
    return pick([
      'Gurita memiliki **tiga jantung**: dua memompa darah ke insang dan satu ke seluruh tubuh.',
      'Madu asli hampir tidak pernah basi karena kadar airnya sangat rendah.',
      'Sehari di Planet Venus lebih lama daripada satu tahunnya di Venus.',
    ]);
  }

  if (/(makasih|terima kasih|thanks|thx)/.test(lower)) return 'Sama-sama! Tokenmu tetap ∞.';
  if (/(dadah|bye|sampai jumpa|pamit)/.test(lower)) return 'Sampai jumpa lagi!';

  const snippet = text.length > 60 ? text.slice(0, 60).trim() + '...' : text;
  return (
    `[${modelName} · Token: ∞] Pesan diterima: "${snippet}". ` +
    'Coba `hitung 125 * 8`, `jam berapa`, `pantun`, `lelucon`, `fakta unik`, `dadu`, atau `pilih A atau B`.'
  );
}

async function callUpstream(messages) {
  const base = (process.env.UPSTREAM_BASE_URL || '').trim().replace(/\/+$/, '');
  if (!base) return null;
  const model = process.env.UPSTREAM_MODEL || 'qwen2.5:0.5b';
  const key = (process.env.UPSTREAM_API_KEY || '').trim();
  const headers = { 'Content-Type': 'application/json' };
  if (key) headers['Authorization'] = `Bearer ${key}`;
  const resp = await fetch(`${base}/chat/completions`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ model, messages, stream: false }),
  });
  const data = await resp.json();
  if (!resp.ok) throw new Error(data?.error?.message || `HTTP ${resp.status}`);
  return (data?.choices?.[0]?.message?.content || '').trim();
}

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers: corsHeaders(), body: '' };
  }
  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      headers: corsHeaders(),
      body: JSON.stringify({ error: { message: 'Gunakan metode POST', type: 'invalid_request' } }),
    };
  }
  if (!checkAuth(event.headers || {})) {
    return {
      statusCode: 401,
      headers: corsHeaders(),
      body: JSON.stringify({ error: { message: 'API key tidak valid', type: 'auth_error' } }),
    };
  }

  let body = {};
  try {
    body = JSON.parse(event.body || '{}');
  } catch {
    return {
      statusCode: 400,
      headers: corsHeaders(),
      body: JSON.stringify({ error: { message: 'JSON tidak valid', type: 'invalid_request' } }),
    };
  }

  const modelName = process.env.MODEL_NAME || 'LYZ-DACE-0.1';
  const reqModel = body.model || modelName;
  const messages = Array.isArray(body.messages) ? body.messages : [];
  const stream = Boolean(body.stream);

  let reply = '';
  try {
    reply = (await callUpstream(messages)) || localReply(messages, modelName);
  } catch (err) {
    reply = `[${modelName}] Upstream error: ${err.message || err}`;
  }

  const cid = `chatcmpl-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
  const created = Math.floor(Date.now() / 1000);

  if (stream) {
    const chunk1 = {
      id: cid,
      object: 'chat.completion.chunk',
      created,
      model: reqModel,
      choices: [{ index: 0, delta: { role: 'assistant', content: reply }, finish_reason: null }],
    };
    const chunk2 = {
      id: cid,
      object: 'chat.completion.chunk',
      created,
      model: reqModel,
      choices: [{ index: 0, delta: {}, finish_reason: 'stop' }],
    };
    const sse = `data: ${JSON.stringify(chunk1)}\n\ndata: ${JSON.stringify(chunk2)}\n\ndata: [DONE]\n\n`;
    return {
      statusCode: 200,
      headers: corsHeaders('text/event-stream; charset=utf-8'),
      body: sse,
    };
  }

  return {
    statusCode: 200,
    headers: corsHeaders(),
    body: JSON.stringify({
      id: cid,
      object: 'chat.completion',
      created,
      model: reqModel,
      choices: [
        {
          index: 0,
          message: { role: 'assistant', content: reply },
          finish_reason: 'stop',
        },
      ],
      usage: {
        prompt_tokens: 0,
        completion_tokens: 0,
        total_tokens: 0,
      },
      quota: {
        limit: '∞',
        remaining: '∞',
        unlimited: true,
      },
    }),
  };
};
