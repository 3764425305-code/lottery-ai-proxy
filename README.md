# lottery-ai-proxy

六合彩开奖数据的免绑卡自动更新方案（GitHub Actions，完全免费，不用 Render、不绑银行卡）。

## 它是干什么的
- 每 3 小时自动抓一次香港六合彩最新开奖（接口 api3.marksix6.net），追加保存到 `data/draws.json`。
- 历史数据不会丢：新开奖按期号去重追加，原来的 11 期一直保留。
- 六合彩页面点“立即联网同步”时，直接读这个 JSON 文件，不用再直连被屏蔽的接口。

## 文件
- `.github/workflows/update-data.yml`：定时任务（每 3 小时 + 可手动触发）。
- `scripts/fetch-data.js`：抓取并合并数据的脚本（Node 20，不用额外依赖）。
- `data/draws.json`：开奖数据（香港 11 期起步，自动追加；澳门暂空）。
- `server.js` / `package.json`：旧的 Render 代理（已不需要，留着备用）。

## 页面怎么用
六合彩页面里，地区选“香港”，接口地址填：

```
https://raw.githubusercontent.com/3764425305-code/lottery-ai-proxy/main/data/draws.json
```

点“立即联网同步”即可。

## 澳门为什么是空的
试过的澳门源 amlyc 返回的号码最大到 61，超出六合彩 1–49 的范围，不符合这个工具的数据规则（页面自己也会过滤掉），所以没接。等找到符合 1–49 的澳门源再加。
