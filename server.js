// lottery-ai-proxy：六合彩数据接口的 CORS 代理
// 解决手机直连 api3.marksix6.net 被屏蔽的问题。
// 部署到 Render（免费），HTML 里把接口地址改成这个服务的地址即可。
// 香港：GET /api/hk（上游只给最新 1 期）；澳门：GET /api/mo?limit=100（历史列表）

const express = require('express');
const app = express();
const PORT = process.env.PORT || 3000;

app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

const HK_API = 'https://api3.marksix6.net/lottery_api.php?type=hk';
const MO_API = 'https://www.amlyc.com/api/lottery/history';

async function fetchJson(url) {
  const r = await fetch(url, {
    headers: { 'Accept': 'application/json', 'User-Agent': 'lottery-ai-proxy/1.0' }
  });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.json();
}

// 香港：返回最新 1 期（上游接口只给最新一期）
app.get('/api/hk', async (req, res) => {
  try {
    res.json(await fetchJson(HK_API));
  } catch (e) {
    res.status(502).json({ error: String((e && e.message) || e) });
  }
});

// 澳门：返回历史列表（?limit=100，默认 100，最多 200）
app.get('/api/mo', async (req, res) => {
  try {
    const limit = Math.min(200, parseInt(req.query.limit || '100', 10) || 100);
    const u = new URL(MO_API);
    u.searchParams.set('page', '1');
    u.searchParams.set('limit', String(limit));
    res.json(await fetchJson(u.toString()));
  } catch (e) {
    res.status(502).json({ error: String((e && e.message) || e) });
  }
});

app.get('/', (req, res) => res.send('lottery-ai-proxy ok'));

app.listen(PORT, () => console.log('listening on ' + PORT));
