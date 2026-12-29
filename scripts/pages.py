"""Static content is independent of the monitor. Never bake live states into the page."""
from html import escape
import json

ORIGIN = 'https://status.sectools.tw'
PAGES = {
    'overview': ('/', '服務總覽', 'SecTools 服務狀態｜網站連線、可用率與資安情資更新',
        '查詢 SecTools 各站是否正常、最近兩小時的連線紀錄與 7、30、90 天可用率。可貼上網址、比較關注的網站，或查詢資安新聞、IOC 和 CVE 的更新進度。'),
    'feeds': ('/feeds/', '情資更新', '資安情資更新狀態｜新聞、IOC 威脅指標與 CVE 漏洞情報 · SecTools',
        '查看 SecTools 資安新聞、IOC 威脅指標和 CVE 漏洞情報各來源的上次成功時間、同步頻率與過期門檻，分辨網站連線問題與資料延遲。'),
    'incidents': ('/incidents/', '事件紀錄', '網站異常與恢復紀錄｜近 90 天事件查詢與 CSV 下載 · SecTools',
        '按網站、情資管道與時間篩選 SecTools 監測到的服務異常、更新延遲與恢復事件，查詢影響期間，並匯出事件紀錄 CSV。'),
    'guide': ('/guide/', '監測指南', 'SecTools 網站打不開怎麼辦？連線排查、狀態判讀與監測清單',
        '從網址找到對應的 SecTools 服務，了解網站打不開時如何檢查連線、何時再試，以及如何解讀無法確認、可用率、情資過期和事件時間。')
}

FAQ = {
    'overview': [
        ('網站打不開，先查哪裡？','把網址貼進「網站監測」，打開對應站台，先看最近檢查時間，再看近兩小時的色條。若標示正常，試著從站台首頁進入，確認有問題的是整個網站或單一頁面。'),
        ('數字多久更新一次？','各站約每 5 分鐘檢查一次。這個頁面每分鐘讀取監測摘要。「重新整理」會讀取已有的結果，剛發生的狀況可能要等下一輪檢查才看得到。'),
        ('網站正常，為什麼情資還會延遲？','網站入口可以回應時，資料來源仍可能尚未同步。到<a href="/feeds/">情資更新</a>展開管道，可以分別查看每個來源上次成功的時間。')
    ],
    'feeds': [
        ('「上次成功」是文章發布時間嗎？','這是該來源最近一次成功同步的時間。若上游提供資料日期，會另外標示。來源沒有新文章，也能完成一次正常同步。'),
        ('三種情資多久更新一次？','<a href="https://news.sectools.tw/">資安新聞</a>每小時檢查，12 小時為過期門檻。<a href="https://intel.sectools.tw/">IOC 威脅指標</a>每 6 小時同步，門檻為 18 小時。<a href="https://cve.sectools.tw/">CVE 漏洞情報</a>每日同步，門檻為 72 小時，資料日期以 UTC 顯示。'),
        ('如何確認延遲持續了多久？','從管道摘要開啟來源狀態，再展開「查看歷次同步狀態」。若要追查同一段時間的網站連線問題，可以一起查<a href="/incidents/">事件紀錄</a>。')
    ],
    'incidents': [
        ('哪一次檢查會列為事件？','網站首次回應異常先列為確認中。連續兩輪未取得預期回應才會記錄事件，開始時間回溯至第一輪。情資來源出現擷取失敗或超過時效時，當次就會記錄延遲。'),
        ('這就是實際中斷的分鐘數嗎？','時間從首次觀測到異常，算到第一次觀測到恢復。兩次檢查之間可能已經恢復。若中途缺少樣本，無法推定整段期間都離線。'),
        ('為什麼可用率低於 100%，卻找不到事件？','首次失敗會計入有效檢查。若下一輪成功，不會建立網站中斷事件。每個服務最多保留 50 件近期事件，最多回顧近 90 天，實際可查期間也取決於何時開始監測。')
    ]
}


def metadata(key):
    path, name, title, description = PAGES[key]
    url = ORIGIN + path
    graph = [{
        '@type':'WebSite', '@id': ORIGIN+'/#website', 'name':'SecTools 服務狀態',
        'url': ORIGIN+'/', 'inLanguage':'zh-Hant-TW'
    },{
        '@type':'WebPage', '@id':url+'#page', 'name':title, 'url':url,
        'description':description,'inLanguage':'zh-Hant-TW','isPartOf':{'@id':ORIGIN+'/#website'},
        'image':ORIGIN+'/taipei.png'
    }]
    if path != '/':
        graph[1]['breadcrumb'] = {'@id':url+'#breadcrumb'}
        graph.append({'@type':'BreadcrumbList','@id':url+'#breadcrumb',
            'itemListElement':[{'@type':'ListItem','position':i+1,'name':label,'item':ORIGIN+href}
                              for i,(label,href) in enumerate([('服務總覽','/'),(name,path)])]})
    schema = json.dumps({'@context':'https://schema.org','@graph':graph}, ensure_ascii=False).replace('<', r'\u003c')
    return f'''<title>{escape(title)}</title>
<meta name="description" content="{escape(description)}">
<link rel="canonical" href="{url}">
<meta name="robots" content="index,follow,max-image-preview:large">
<meta property="og:site_name" content="SecTools 服務狀態">
<meta property="og:title" content="{escape(title)}">
<meta property="og:description" content="{escape(description)}">
<meta property="og:url" content="{url}">
<meta property="og:type" content="website">
<meta property="og:locale" content="zh_TW">
<meta property="og:image" content="{ORIGIN}/taipei.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="SecTools 服務狀態與台北河畔插畫">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{escape(title)}">
<meta name="twitter:description" content="{escape(description)}">
<meta name="twitter:image" content="{ORIGIN}/taipei.png">
<script type="application/ld+json">{schema}</script>'''


def faq(key):
    header = {'overview':'第一次查服務狀態？','feeds':'如何看懂情資時效？','incidents':'事件時間怎麼算？'}[key]
    entries = ''.join(f'<details><summary>{q}</summary><p>{a}</p></details>' for q,a in FAQ[key])
    return f'''<section class="explainer">
      <div><h2>{header}</h2><a href="/guide/">監測指南與網站清單 <span aria-hidden="true">→</span></a></div>
      <div>{entries}</div></section>'''


def guide(catalog):
    groups = []
    for i,group in enumerate(catalog['categories']):
        links = []
        for site in catalog['services']:
            if site['group'] != group:
                continue
            sid = site['id']
            host = ('' if sid=='root' else sid+'.')+'sectools.tw'
            links.append(f'<li><a href="/#site/{sid}">{escape(site["name"])}<small>{host}</small></a></li>')
        groups.append(f'''<details class="guideGroup card">
          <summary><svg class="scenery" aria-hidden="true"><use href="/districts.svg#district-{i}"/></svg>
          {escape(group)}<small>{len(links)} 站</small></summary><ul>{"".join(links)}</ul></details>''')
    return f'''<article class="guideText">
    <h2>網站打不開，從這三步開始</h2>
    <ol class="guideSteps">
      <li><h3>確認受影響的服務</h3><p>在<a href="/">服務總覽</a>貼上網址，或從<a href="#catalog">下方清單</a>選站。先對照網域。例如列車模擬器可以開啟，車輛卻沒有更新，就要另外看<a href="/#site/rail-api">列車即時資料介面</a>。</p></li>
      <li><h3>核對最後一次檢查</h3><p>打開網站明細，看近兩小時內有沒有連續異常。單站約 5 分鐘檢查一次。若上次檢查早於你遇到問題的時間，等下一輪後再確認。</p></li>
      <li><h3>縮小問題範圍</h3><p>若監測正常，試著從首頁重開該頁，或比較 Wi-Fi 和行動網路。若不同裝置都無法連線，可在<a href="/incidents/">事件紀錄</a>查找同一時段。若只有資料過舊，改查<a href="/feeds/">情資更新</a>。</p></li>
    </ol>
    <div class="guideColumns"><section>
      <h2>四種網站狀態</h2>
      <dl><dt class="up">正常</dt><dd>監測點最近取得預期回應。個別網路、登入流程或站內功能仍可能發生問題。</dd>
      <dt class="check">確認中</dt><dd>首次未取得預期回應，等待下一輪。若下一輪成功，就不會留下中斷事件。</dd>
      <dt class="down">回應異常</dt><dd>連續兩次檢查都失敗，記錄起點為第一次異常，恢復時間以第一次成功為準。</dd>
      <dt class="unknown">無法確認</dt><dd>尚未取得樣本、存取受限或超過 16 分鐘沒有新結果。灰色時段無法判斷服務是否正常。</dd></dl>
    </section><section>
      <h2>可用率怎麼讀？</h2>
      <p>可用率等於成功次數除以有效檢查次數。缺少觀測或無法確認的樣本都不列入分母。</p>
      <p class="worked">假設有 102 次檢查，其中 99 次成功、1 次失敗、2 次無法確認，可用率就是 99 ÷ 100 ＝ <b>99%</b>。</p>
      <p>全站數字合併所有網站的有效檢查次數。可選 7、30 或 90 天，按台灣時間分日。各站加入監測的日期不同，比較時請一起看有紀錄的天數。</p>
    </section></div>
    <h2 id="catalog">受監測網站與服務</h2>
    <p>共 {len(catalog['services'])} 個入口。展開分類後點選名稱，可查看該站的最近檢查與可用率。</p>
    <div class="directoryList">{''.join(groups)}</div>
    <section id="riverside" class="privacy">
    <h2>插畫裡的雨從哪裡來？</h2>
    <p>台北河畔的天空跟著<a href="https://data.gov.tw/dataset/9178">交通部中央氣象署的 10 分鐘綜觀氣象資料</a>變化。本站採用中正區臺北站的天氣現象。站上的天氣可能和你所在的街區不同。點「探索全景」可以查看實際觀測時間，資料發布會有時間差。</p>
    <p>在「跟隨台北」選單可以試看其他天氣。超過 35 分鐘未取得新觀測時，會顯示「觀測暫缺」，插畫只跟著時段變換。天氣不影響服務狀態或可用率。</p>
    <p>試著點一下台北 101，再找找河面上的驚喜。集滿四個彩蛋可以看限定極光夜，也可以下載當下的風景。極光與手選的天氣都是插畫特效。</p>
    </section>
    <section class="privacy" id="privacy"><h2>監測範圍與隱私</h2>
    <p>監測服務只查固定清單的公開入口、主站轉址和列車健康狀態。頁面每分鐘讀取摘要，手動更新不會要求伺服器另外測試網址。</p>
    <p>搜尋和比較都在瀏覽器內處理。關注清單、外觀、動畫偏好、彩蛋進度及最近的監測與天氣摘要存於本機，清除網站資料即可移除。CSV 和風景圖也在本機產生。</p>
    <p>瀏覽器會向氣象署的公開資料儲存空間（Amazon S3）讀取氣象觀測檔，對方會收到連線所需的 IP 位址。本站不要求裝置定位，也不將搜尋內容或關注清單傳給氣象服務。氣象資料依<a href="https://data.gov.tw/license">政府資料開放授權條款第 1 版</a>使用。</p></section></article>'''
