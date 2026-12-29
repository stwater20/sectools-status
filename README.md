# SecTools Status

[服務總覽](https://status.sectools.tw/) · [情資更新](https://status.sectools.tw/feeds/) · [事件紀錄](https://status.sectools.tw/incidents/) · [監測指南](https://status.sectools.tw/guide/)

監測 SecTools 公開網站入口與新聞、IOC、CVE 的資料更新狀態。支援網域搜尋、裝置上的關注清單、各站連結、深色模式與 7、30、90 天統計。原創天際線由 scripts/landscape.py 生成。介面參考 [OpenAI Status](https://status.openai.com/) 的概覽和 [GitHub Status](https://www.githubstatus.com/) 的可用率歷史，另列出來源時效與觀測缺口。

## 查詢與分享

- 貼上網址時只比對監測清單的網域。關注網站後，可比較各站的可用率、失敗次數及有紀錄的天數。
- 事件清單預設顯示近 7 天，可篩選 24 小時、7 天、30 天或 90 天。圖上選取時段只顯示該時段新增的事件。CSV 會包含所有符合條件的紀錄。情資事件以整個管道為單位。
- 建置會產生四個有獨立網址、標題、摘要、導覽與結構化資料的頁面。監測指南和常見問題直接寫入 HTML。只有取得監測結果後才會顯示即時狀態。`#feeds` 與 `#incidents` 舊連結會前往對應頁面。

## 台北河畔

按「探索全景」可以切換晨光、夕照、星夜。在天空點一下會升起一束煙火，也可以用「放煙火」按鈕看一組連發煙火。手機全景可以左右滑動。101 塔頂燈號跟隨整體服務狀態，文字與圖示仍以首頁摘要為準。

插畫由 `scripts/landscape.py` 和 `scripts/transit.py` 在建置時產生，直接嵌入 HTML。背景用 CSS 驅動，煙火只在觸發期間繪製。離開畫面會暫停，系統開啟「減少動態效果」時預設靜止。自動模式以台北時間 06 時、16 時、19 時切換晨光、夕照與星夜。插畫時段與介面深淺色分開設定。可下載 2300 × 1000 的 PNG，產圖只用到這個瀏覽器。插畫不另外查詢監測服務。

選「跟隨台北」會讀取[交通部中央氣象署 10 分鐘綜觀氣象資料](https://data.gov.tw/dataset/9178)（O-A0003-001，[政府資料開放授權條款第 1 版](https://data.gov.tw/license)）。只用中正區臺北站 466920 的天氣現象、氣溫及觀測時間。瀏覽器直接連到氣象署的 S3 公開檔，不取得位置、不用金鑰。前景約每 10 分鐘讀一次，失敗後約 3 分鐘再試。快取只留本站使用的單站摘要。超過 35 分鐘未取得新觀測就退回時段插畫。判斷降雨只看當時的 Weather，忽略整天累計的 Now.Precipitation。氣象資料不參與站台監測。手動天氣預覽不跨頁保存。

台北 101、摩天輪、大橋和河面各有一段可重播的彩蛋動畫。全景列提供相同的鍵盤操作。收集進度只存於本機，集滿四個可以切換限定極光夜。PNG 會保留目前的景色、天氣及彩蛋，不包含提示標記。SVG 的雲雨、彩蛋和極光分別由 scripts/atmosphere.py、scripts/magic.py 和 scripts/aurora.py 生成。

## 資料如何產生

- GitHub Pages 提供靜態頁。由 Cloudflare Workers 每分鐘檢查固定清單的五分之一，單站預定每五分鐘檢查一次。只發出公開 HTTPS 請求，拒絕跟隨轉址。首頁檢查採 HEAD，www 比對主站轉址，列車服務採專用的 GET 健康端點。
- 查詢 API 只讀取 D1 的五批摘要。訪客無法提供目標或觸發檢查。一般讀取最多快取 45 秒，瀏覽器前景每分鐘刷新。超過 16 分鐘未觀測會改為未知。瀏覽器可保留最近一次摘要，離線備援的初始觀測另附時間戳記。
- 首次失敗進入確認中。連續兩次失敗才記為異常，間隔超過 750 秒重新確認。恢復時記錄第一次成功時間。網站存活僅反映監測點入口回應。存取被限制及沒有樣本的時段不計入可用率。
- 台北時間每日統計保留 90 天，每項服務保留至多 50 件近期事件及最近兩小時內至多 24 次檢查。可用率為有效樣本的成功比例，無資料不補值。D1 寫入不含 IP、回應本文或訪客查詢內容。
- 情資狀態來自新聞站和漏洞站的 data/health.json，以及 IOC 的 data/meta.json。判讀資料同步日與來源個別成功狀態。過期門檻分別為新聞 12 小時、IOC 18 小時及漏洞 72 小時。來源明細可展開歷次同步狀態，依每次檢查時整組來源是否正常計算。上游發布日可能早於本站檢查日。日誌分析完全在本機執行，列為網站、不列入外部情資管道。

## 維護方式

使用 Node.js 24 與 Python 3。調整 catalog.tsv 之後執行下列命令。每列的三個欄位依序為站台 ID、固定分批編號（0 至 4）及顯示名稱，以 Tab 分隔。新增站台時選用最少站台的一批。重新排序與移除站台不影響其他站台的歷史。變更某站的批次編號前，先遷移該站歷史資料。網站不會擅自收錄未知 DNS 記錄。

```sh
node scripts/catalog.mjs
node --check web/app.js
node --check web/city.js
node --check web/weather.js
node --check web/incident.js
node --test tests/*.test.mjs
python3 scripts/build.py
python3 -m http.server 18455 --bind 127.0.0.1 --directory _site
```

正式部署分開處理。GitHub Actions 測試並發布 web 目錄的建置產物。監測程式由 Cloudflare 儀表板部署 monitor/worker.mjs，略去僅供測試的具名匯出列，保留 default 匯出。綁定專用 D1 至 HEALTH，排程為每分鐘。不要把憑證放在專案。預覽來源不在正式 API 的 CORS 清單內，本機預覽可使用帶時間的初始觀測。更新備援檔可在可信任環境手動執行 node scripts/observe.mjs。

若 GitHub Pages、Cloudflare 或監測網路同時異常，頁面可能無法取得最新資料。
