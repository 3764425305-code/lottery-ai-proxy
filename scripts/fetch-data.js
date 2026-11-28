// 抓取香港六合彩最新开奖，合并进 data/draws.json（保留历史，不覆盖）。
// 只用 Node 内置 fetch，不需要额外依赖。澳门源（amlyc）号码超出 1-49，
// 不符合六合彩规则，暂不接入。
const fs = require('fs');
const path = require('path');

const DATA_FILE = path.join(__dirname, '..', 'data', 'draws.json');
const HK_API = 'https://api3.marksix6.net/lottery_api.php?type=hk';

// 种子：11 期香港真实数据（2026-10-27 至 2026-11-28，来源 marksixinfo 抄录香港赛马会）。
// 只有 data/draws.json 不存在时才用；文件存在时以文件为准，绝不覆盖已有期数。
const SEED_HK = [
  { id: '26/125', date: '2026-11-28', nums: [17, 18, 22, 23, 35, 40, 13], region: 'HK' },
  { id: '26/124', date: '2026-11-24', nums: [1, 20, 26, 28, 35, 41, 36], region: 'HK' },
  { id: '26/123', date: '2026-11-19', nums: [12, 18, 32, 45, 47, 49, 41], region: 'HK' },
  { id: '26/122', date: '2026-11-17', nums: [4, 7, 18, 30, 42, 45, 36], region: 'HK' },
  { id: '26/121', date: '2026-11-15', nums: [2, 8, 11, 35, 43, 47, 48], region: 'HK' },
  { id: '26/120', date: '2026-11-12', nums: [20, 24, 33, 37, 42, 46, 13], region: 'HK' },
  { id: '26/119', date: '2026-11-10', nums: [3, 11, 13, 15, 17, 24, 19], region: 'HK' },
  { id: '26/118', date: '2026-11-07', nums: [11, 14, 17, 21, 22, 29, 40], region: 'HK' },
  { id: '26/117', date: '2026-11-05', nums: [11, 20, 28, 29, 42, 47, 46], region: 'HK' },
  { id: '26/116', date: '2026-10-31', nums: [10, 11, 19, 27, 37, 43, 8], region: 'HK' },
  { id: '26/115', date: '2026-10-27', nums: [2, 4, 18, 21, 24, 47, 31], region: 'HK' },
];

function toId(expect) {
  // "2026125" -> "26/125"
  const s = String(expect);
  return s.slice(2, 4) + '/' + s.slice(4);
}

function normDraw(expect, dateStr, codeStr, region) {
  const nums = String(codeStr).split(',').map(x => parseInt(x, 10)).filter(n => Number.isFinite(n));
  if (nums.length < 7) return null;
  const special = nums[6];
  const regular = nums.slice(0, 6).sort((a, b) => a - b);
  const all = [...regular, special];
  if (!all.every(n => n >= 1 && n <= 49)) return null;
  if (new Set(all).size !== all.length) return null;
  const date = String(dateStr || '').slice(0, 10);
  return { id: toId(expect), date, nums: all, region };
}

async function main() {
  let data = { updated_at: '', hk: [], mo: [] };
  try {
    data = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    if (!Array.isArray(data.hk)) data.hk = [];
    if (!Array.isArray(data.mo)) data.mo = [];
  } catch (e) {
    data = { updated_at: '', hk: SEED_HK.slice(), mo: [] };
    console.log('data file missing, starting from seed (11 HK draws)');
  }

  // 香港：marksix6 只给最新 1 期
  try {
    const r = await fetch(HK_API, { headers: { Accept: 'application/json', 'User-Agent': 'lottery-ai-proxy/1.0' } });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const j = await r.json();
    const d = normDraw(j.expect, j.openTime, j.openCode, 'HK');
    if (d) {
      if (!data.hk.some(x => x.id === d.id)) {
        data.hk.unshift(d);
        console.log('HK new:', d.id, d.date, d.nums.join(','));
      } else {
        console.log('HK already have:', d.id);
      }
    } else {
      console.log('HK draw invalid, skipped');
    }
  } catch (e) {
    console.log('HK fetch failed:', e.message);
  }

  // 按日期倒序（最新在前），各保留最多 200 期
  const byDateDesc = (a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0);
  data.hk.sort(byDateDesc);
  data.mo.sort(byDateDesc);
  data.hk = data.hk.slice(0, 200);
  data.mo = data.mo.slice(0, 200);
  data.updated_at = new Date().toISOString();

  fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2) + '\n');
  console.log('wrote', DATA_FILE, 'hk:', data.hk.length, 'mo:', data.mo.length);
}

main();
