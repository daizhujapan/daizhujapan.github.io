"""手繪日本地圖資料：python3 scripts/build_map.py（需要 shapely）→ src/data/map.json
景點改了（spots.json、tokyo100.json、kanto.json、rest.json、more.json、articles.json）就重跑一次。地形：Natural Earth（公有領域）。"""
import json, math, os, re, sys, zlib
from collections import OrderedDict, defaultdict
from shapely.geometry import shape, Point, Polygon, MultiPolygon, box, LineString
from shapely.ops import unary_union, voronoi_diagram
from shapely import affinity
sys.path.insert(0, os.path.dirname(__file__)); from map_icons import I
D=os.path.join(os.path.dirname(__file__),'..'); J=lambda f:json.load(open(os.path.join(D,f)))
KX=math.cos(math.radians(37)); pr=lambda lng,lat:((lng-137)*KX*100,-(lat-37)*100)
geo=J('public/japan-prefectures.json')
short=lambda z:z if z=='北海道' else re.sub('[都府縣]$','',z)
PREF={}
for f in geo['features']:
    g=shape(f['geometry']); g=affinity.affine_transform(g.buffer(0),[KX*100,0,0,-100,-137*KX*100,3700]); PREF[short(f['properties']['zh'])]=g
# ── 大分區 ────────────────────────────────────────────
REG=[ # id 名稱 圖案 顏色 一句話
 ('hokkaido','北海道','snowman','#bda6ea','雪祭、薰衣草、流冰和溫泉'),
 ('tohoku','東北','apple','#f7a08f','賞楓、樹冰和四大祭典'),
 ('tokyo','東京','tower','#ff8266','淺草、上野、澀谷，第一次去就從這裡開始'),
 ('kanto','關東','onsen','#ffd65c','橫濱、鎌倉、箱根、日光，從東京當天來回'),
 ('chubu','中部・北陸','fuji','#a5d683','富士山、合掌村、立山和金澤'),
 ('kansai','關西','deer','#ffb866','京都、大阪、奈良、神戶'),
 ('chushikoku','中國・四國','torii','#7fd0bd','嚴島神社、出雲大社和烏龍麵'),
 ('kyushu','九州','ramen','#ff9fb6','拉麵、溫泉和火山'),
 ('okinawa','沖繩','shisa','#6cc9dc','海灘、首里城和離島'),
]
AREA={ # 大分區 → (id, 名稱, 圖案)
 'tohoku':[('aomori','青森','apple'),('akita','秋田','akita'),('iwate','岩手','soba'),('yamagata','山形','cherry'),('miyagi','宮城','pine'),('fukushima','福島','akabeko')],
 'kanto':[('kanagawa','神奈川','buddha'),('chiba','千葉','peanut'),('saitama','埼玉','potato'),('tochigi','栃木','strawberry'),('gunma','群馬','onsen'),('ibaraki','茨城','blueflower')],
 'chubu':[('yamanashi','山梨','grape'),('shizuoka','靜岡','fuji'),('aichi','愛知','ebi'),('gifu','岐阜','gassho'),('nagano','長野','monkey'),('niigata','新潟','onigiri'),('toyama','富山','snowwall'),('ishikawa','石川','softcream'),('fukui','福井','dino')],
 'kansai':[('kyoto','京都','fox'),('osaka','大阪','takoyaki'),('nara','奈良','deer'),('hyogo','兵庫','castle'),('shiga','滋賀','tanuki'),('wakayama','和歌山','plum'),('mie','三重','pearl')],
 'chushikoku':[('hiroshima','廣島','maple'),('okayama','岡山','peach'),('tottori','鳥取','pear'),('shimane','島根','ema'),('yamaguchi','山口','fugu'),('kagawa','香川','udon'),('ehime','愛媛','mikan'),('tokushima','德島','whirl'),('kochi','高知','fish')],
 'kyushu':[('fukuoka','福岡','ramen'),('saga','佐賀','balloon'),('nagasaki','長崎','castella'),('kumamoto','熊本','castleblack'),('oita','大分','onsen'),('miyazaki','宮崎','mango'),('kagoshima','鹿兒島','volcano')],
 'hokkaido':[('sapporo','札幌・小樽・登別','snowman'),('hakodate','函館','squid'),('asahikawa','旭川・富良野','penguin'),('doto','知床・釧路・帶廣','bear')],
 'okinawa':[('naha','那霸與南部','shisa'),('chubu','中部與西海岸','pineapple'),('yanbaru','北部','whaleshark'),('kerama','慶良間群島','turtle'),('miyako','宮古島','palm'),('yaeyama','石垣島與八重山','hibiscus')],
 'tokyo':[('asakusa','淺草・晴空塔','lantern'),('ueno','上野・谷根千','sakura'),('akihabara','秋葉原・神田','pad'),('ginza','東京車站・銀座','train'),('shinjuku','新宿・池袋','building'),('shibuya','澀谷・原宿','crepe'),('roppongi','六本木・麻布','tower'),('odaiba','台場・豐洲','sushi'),('west','東京西部','mountain')],
}
def big(g,n=None,a=0):
    ps=[p for p in (g.geoms if hasattr(g,'geoms') else [g]) if isinstance(p,Polygon) and p.area>a]; ps.sort(key=lambda p:-p.area); return MultiPolygon(ps[:n] if n else ps)
def near(pieces,x,y): return min(pieces,key=lambda k:pieces[k].distance(Point(x,y)))
def vor(land,seeds):
    """seeds: {區:[(x,y)]} → 依最近的種子把陸地切開"""
    pts=[(k,p) for k,v in seeds.items() for p in v]; mp=MultiPolygon if 0 else None
    from shapely.geometry import MultiPoint
    cells=voronoi_diagram(MultiPoint([p for _,p in pts]),envelope=land.buffer(400)); o=defaultdict(list)
    for c in cells.geoms:
        k=next(k for k,p in pts if c.contains(Point(p))); o[k].append(c)
    return {k:unary_union(v).intersection(land).buffer(0) for k,v in o.items()}
P={}  # 小分區外形（投影座標；東京、沖繩是示意座標）
for r in ('tohoku','kanto','chubu','kansai','chushikoku','kyushu'):
    for i,n,_ in AREA[r]: P[r,i]=PREF[n]
hs={'sapporo':[(141.35,43.06),(140.5,43.25),(140.85,42.65),(141.4,42.6),(141.95,43.0),(142.6,42.4),(143.2,42.0),(141.8,43.4)],
 'hakodate':[(140.7,41.85),(139.6,42.1),(140.25,42.15),(140.5,42.2)],
 'asahikawa':[(142.4,43.77),(142.45,43.4),(141.7,43.95),(141.8,45.2),(142.5,44.4),(142.95,43.66),(142.9,44.0)],
 'doto':[(143.2,42.9),(143.9,43.8),(143.4,44.1),(144.4,43.2),(145.2,43.4),(144.8,44.0),(143.3,43.35),(143.2,42.45)]}
for k,g in vor(PREF['北海道'],{k:[pr(*p) for p in v] for k,v in hs.items()}).items(): P['hokkaido',k]=g
# 東京：示意圖（各區相對位置照實際，大小放大到看得清楚）
land=Polygon([(6,150),(60,60),(220,22),(420,14),(600,20),(712,70),(716,250),(706,372),(640,402),(560,398),(520,470),(500,560),(420,606),(300,600),(190,560),(70,520),(12,380)])
ts={'west':[(90,170),(90,320),(96,470)],'shinjuku':[(286,110),(290,190)],'shibuya':[(276,330),(270,430),(290,530)],'roppongi':[(420,420),(410,520)],'ginza':[(505,330)],'akihabara':[(450,215)],'ueno':[(452,85)],'asakusa':[(620,110),(620,200)]}
for k,g in vor(land,ts).items(): P['tokyo',k]=g
P['tokyo','odaiba']=unary_union([Polygon([(560,430),(640,424),(706,408),(712,500),(690,560),(600,566),(548,520)])])
# 沖繩：本島放大，離島移到旁邊
ok=PREF['沖繩']; isl=[p for p in ok.geoms]
def ibox(x0,x1,y0,y1): return [p for p in isl if x0<=(p.centroid.x/KX/100+137)<=x1 and y0<=(-p.centroid.y/100+37)<=y1]
def put(gs,cx,cy,w):
    g=unary_union(gs); a,b,c,d=g.bounds; s=w/(c-a); M=[s,0,0,s,cx-s*(a+c)/2,cy-s*(b+d)/2]; return affinity.affine_transform(g,M),M
main=ibox(127.55,128.4,26.0,26.95); mg,mM=put(main,470,250,380)
def okp(M,lng,lat): x,y=pr(lng,lat); return (M[0]*x+M[4],M[3]*y+M[5])
for k,g in vor(mg,{'naha':[okp(mM,127.72,26.2),okp(mM,127.68,26.12)],'chubu':[okp(mM,127.8,26.37),okp(mM,127.86,26.46)],'yanbaru':[okp(mM,128.0,26.62),okp(mM,128.2,26.75),okp(mM,127.88,26.68)]}).items(): P['okinawa',k]=g
OKM={'main':mM}
blob=lambda *p:unary_union([affinity.rotate(affinity.scale(Point(x,y).buffer(1),rx,ry),t) for x,y,rx,ry,t in p])
P['okinawa','kerama']=blob((120,330,40,17,-60),(70,372,22,12,-30),(62,322,13,9,0))
P['okinawa','miyako']=blob((594,548,48,28,35),(556,510,17,11,0),(652,516,10,7,0))
P['okinawa','yaeyama']=blob((178,560,34,24,-35),(96,578,44,30,5),(140,592,8,7,0),(30,560,14,8,0))
REGG={r:unary_union([P[r,a[0]] for a in AREA[r]]) for r in AREA if r not in('tokyo','okinawa')}; REGG['tokyo']=PREF['東京']; REGG['okinawa']=ok
# ── 手抖 ────────────────────────────────────────────
def noise(x,y,s): return (math.sin(x*.061*s+1.3)+math.sin(y*.071*s+4.1)+math.sin((x+y)*.043*s+2.2)+math.sin((x-y)*.052*s+.7))/2.6, (math.sin(x*.057*s+3.9)+math.sin(y*.066*s+.4)+math.sin((x+y)*.049*s+5.2)+math.sin((x-y)*.045*s+2.9))/2.6
fm=lambda v:('%.1f'%v).rstrip('0').rstrip('.')
def path(g,step=15,amp=2.2,off=0):
    o=''
    for p in (g.geoms if hasattr(g,'geoms') else [g]):
        if p.is_empty: continue
        for ring in [p.exterior]+[r for r in p.interiors if Polygon(r).area>500]:
            n=max(6,int(ring.length/step)); pts=[]
            for i in range(n):
                q=ring.interpolate(i/n,normalized=True); a,b=noise(q.x+off,q.y+off,1.6); pts.append((q.x+a*amp,q.y+b*amp))
            o+=f'M{fm(pts[0][0])} {fm(pts[0][1])}'
            for i in range(n):
                a,b,c,e=pts[i-1],pts[i],pts[(i+1)%n],pts[(i+2)%n]
                o+='C'+' '.join(fm(v) for v in (b[0]+(c[0]-a[0])/6,b[1]+(c[1]-a[1])/6,c[0]-(e[0]-b[0])/6,c[1]-(e[1]-b[1])/6,c[0],c[1]))
            o+='Z'
    return o
def chubby(g,r=5,gap=1.6,amin=60):
    """圓角、留縫，像剪紙"""
    ps=[]
    for p in (g.geoms if hasattr(g,'geoms') else [g]):
        if not isinstance(p,Polygon) or p.area<amin: continue
        k=min(r,math.sqrt(p.area)/6); q=p.simplify(1.2).buffer(-k).buffer(2*k).buffer(-k-gap)
        ps.append(q if not q.is_empty else p)
    return big(unary_union(ps)) if ps else MultiPolygon([])
def fit(g,W,H,pad): a,b,c,d=g.bounds; s=min((W-2*pad)/(c-a),(H-2*pad)/(d-b)); w,h=(c-a)*s+2*pad,(d-b)*s+2*pad; return s,(pad-a*s+(W-w)/2),(pad-b*s),h
T=lambda g,m:affinity.affine_transform(g,[m[0],0,0,m[0],m[1],m[2]])
# 隔壁的縣：淺綠色、標縣名、點了過去。p＝可以放名字的位置 [x, y, 離邊界多遠]
P2={a[1]:(r,a[0]) for r in AREA for a in AREA[r] if r not in('tokyo','okinawa','hokkaido')}
def nburl(n,area): return {'東京':'tokyo/','北海道':'hokkaido/','沖繩':'okinawa/'}.get(n) or (f'{P2[n][0]}/{P2[n][1]}/' if area else f'{P2[n][0]}/#{P2[n][1]}')
def nbr(g,d,n,u,H,me=None):
    z=g.intersection(box(-820,-520,W+820,H+520)); o=[]
    if not z.is_empty:
        e=g.boundary; a,b,c,k=z.bounds; st=max(16,math.sqrt((c-a)*(k-b))/26); q=[]
        for i in range(int((c-a)/st)+1):
            for j in range(int((k-b)/st)+1):
                t=Point(a+(i+.5)*st,b+(j+.5)*st)
                if z.contains(t): q.append((e.distance(t),t.x,t.y))
        # 畫面裡和畫面外都要有位置可以放
        for w in sorted(q,reverse=True):
            if w[0]>9 and all(math.hypot(w[1]-v[0],w[2]-v[1])>95 for v in o) and len(o)<22: o.append([round(w[1]),round(w[2]),round(w[0])])
    return dict(d=d,n=n,u=u,p=o,**({'j':1} if me is None or g.distance(me)<14 else {}))
# ── 景點 ────────────────────────────────────────────
spots=J('src/data/spots.json'); t100=J('src/data/tokyo100.json')+J('src/data/kanto.json')+J('src/data/rest.json')+J('src/data/more.json'); # 東京 100 是 1–100，關東 201 起，其他地方 301 起，2026-12-25 補的 801 起
art={a['q']:a for a in J('src/data/articles.json') if a['q']}
for s in spots:
    if s['name']=='大沼公園': s['lat'],s['lng']=41.975,140.669   # 原資料落在苫小牧附近的同名地點
KEY=lambda n:re.sub(r'（.*?）|[・\s]','',n)
JPREF={'千葉県':'chiba','神奈川県':'kanagawa','山梨県':'yamanashi','静岡県':'shizuoka','栃木県':'tochigi','茨城県':'ibaraki','群馬県':'gunma','埼玉県':'saitama','長野県':'nagano'}
RA={a[0]:r for r in AREA for a in AREA[r] if r!='okinawa'}
pl=defaultdict(list); extra=defaultdict(list)
tid={n:i for i,n,_ in AREA['tokyo']}
for t in t100:
    if t.get('k'): k=tuple(t['k'])
    else:
        m=re.match(r'東京都|.{2,3}県',t['addr'])[0]
        k=('tokyo',tid[t['area']]) if m=='東京都' else (RA[JPREF[m]],JPREF[m])
    pl[k].append(dict(name=t['name'],ja=t['ja'],type=t['type'],lat=t['lat'],lng=t['lng'],t=t['id'],must=t['lv']=='必排',adult=t['adult'].replace('円','日圓') if t['adult']!='—' else '',d3=t.get('d3'),m=t.get('m'),i=t.get('i'),e=t.get('e'),q=[]))
km=lambda a,b:math.hypot((a['lat']-b['lat'])*111,(a['lng']-b['lng'])*90)
def locate(s):
    x,y=pr(s['lng'],s['lat'])
    n=min(PREF,key=lambda k:PREF[k].distance(Point(x,y)))
    if s['area'] in PREF and PREF[s['area']].distance(Point(x,y))<12: n=s['area']
    if n=='東京':
        if s['lat']<35.2: return ('tokyo','islands')
        b=min((p for i,_,_ in AREA['tokyo'] for p in pl['tokyo',i] if p.get('t')),key=lambda p:km(p,s))
        return next(('tokyo',i) for i,_,_ in AREA['tokyo'] if b in pl['tokyo',i])
    if n=='北海道': return ('hokkaido',near({k[1]:P[k] for k in P if k[0]=='hokkaido'},x,y))
    if n=='沖繩':
        if s['lng']<124.6: return ('okinawa','yaeyama')
        if s['lng']<126: return ('okinawa','miyako')
        if s['lng']<127.5: return ('okinawa','kerama')
        return ('okinawa','naha' if s['lat']<26.285 else 'chubu' if s['lat']<26.53 else 'yanbaru')
    return next((r,a[0]) for r in AREA for a in AREA[r] if a[1]==n)
merged=[]; alias=defaultdict(list)
def add(s,link=None):
    k=locate(s)
    if k[1]=='islands': k=('tokyo','west'); s=dict(s,far=1)
    e=next((p for p in pl[k] if KEY(p['name'])==KEY(s['name'])),None) or next((p for p in pl[k] if not 200<p.get('t',0)<300 and (km(p,s)<2.5 and (KEY(p['name']) in KEY(s['name']) or KEY(s['name']) in KEY(p['name'])))),None)
    if e:
        merged.append((e['name'],s['name']))
        if s.get('far'): e['far']=1
        if s['name']!=e['name']: alias[k,e['name']].append(s['name'])
    else: e=dict(name=s['name'],type=s['type'],lat=s['lat'],lng=s['lng'],q=[],far=s.get('far')); pl[k].append(e)
    if link: e['a']=link
    elif s['id'] in art: e['a']=(art[s['id']]['slug'],art[s['id']]['short'])
    if s.get('title'): e['q'].append((s['id'],s['title']))
PIC={ # 指定的
 '合羽橋道具街':'street','淺草橋藏前':'street','波上宮':'torii',
 '淺草寺':'lantern','雷門':'lantern','東京晴空塔':'tower','阿美橫町':'fish','上野恩賜公園':'sakura','秋葉原電器街':'pad','東京車站丸之內站舍':'train','兩國國技館':'onigiri','築地場外市場':'sushi','豐洲市場':'sushi','豐洲千客萬來':'sushi','月島文字燒街':'takoyaki','竹下通':'crepe','豪德寺':'cat','歌舞伎町':'building','澀谷十字路口':'building','新宿車站':'train','teamLabBorderless':'star','teamLabPlanetsTOKYO':'star','目黑川':'sakura','哈利波特影城東京':'star','三鷹之森吉卜力美術館':'museum','東京巨蛋城':'ferris','六本木Hills':'building','麻布台之丘':'building','六本木之丘展望台':'tower','SHIBUYASKY':'tower','東京都廳展望室':'building','深川':'street','日本橋':'bridge','谷根千':'cat','高尾山':'mountain','奧多摩':'lake','伊豆大島':'volcano','小笠原群島':'whaleshark','台場海濱公園':'ferris','羽田機場':'plane',
 '鎌倉大佛':'buddha','牛久大佛':'buddha','奈良公園':'deer','東大寺大佛殿':'buddha','伏見稻荷大社':'fox','祐德稻荷神社':'fox','天橋立':'pine','嵐山':'bridge','道頓堀':'takoyaki','新世界':'takoyaki','黑門市場':'fish','錦市場':'fish','甲子園':'star','貴志站':'cat','大久野島':'cat','地獄谷野猿公苑':'monkey','藏王狐狸村':'fox','旭山動物園':'penguin','上野動物園':'penguin','京都市動物園':'penguin','知床':'bear','釧路濕原':'bear','阿寒湖':'lake','札幌啤酒博物館':'mug','札幌時計台':'building','函館朝市':'squid','宗谷岬':'wave','富良野薰衣草':'blueflower','四季彩之丘':'blueflower','國營常陸海濱公園':'blueflower','足利花卉公園':'sakura','羊山公園':'sakura','富士芝櫻祭':'sakura','礪波鬱金香公園':'blueflower','偕樂園':'plum','熱海梅園':'plum','河口湖':'fuji','富士山':'fuji','富士山五合目':'fuji','新倉山淺間公園':'pagoda','忍野八海':'lake','三保松原':'pine','白川鄉':'gassho','五箇山':'gassho','大內宿':'gassho','美山合掌之里':'gassho','伊根舟屋':'fish','白米千枚田':'onigiri','近江町市場':'ebi','唐戶市場':'fugu','弘人市場':'fish','福井縣立恐龍博物館':'dino','信樂':'tanuki','鳥羽海女':'pearl','夫婦岩':'torii','島波海道':'bridge','鳴門漩渦':'whirl','阿波舞':'firework','金刀比羅宮':'udon','道後溫泉':'onsen','直島':'star','水木茂之路':'cat','境港':'fish','鳥取砂丘':'stone','秋芳洞':'stone','中洲屋台':'ramen','喜多方':'ramen','阿蘇':'volcano','櫻島':'volcano','雲仙地獄':'onsen','登別地獄谷':'onsen','大涌谷':'onsen','高千穗峽':'waterfall','繩文杉':'tree','種子島宇宙中心':'plane','長崎燈會':'lantern','軍艦島':'building','橫濱中華街':'lantern','橫濱杯麵博物館':'ramen','杯麵博物館大阪池田':'ramen','新橫濱拉麵博物館':'ramen','川越藏造老街':'potato','川越時之鐘':'potato','青森':'apple','睡魔祭':'lantern','秋田竿燈祭':'lantern','大曲':'firework','花卷':'soba','遠野':'gassho','奧入瀨溪流':'waterfall','藏王樹冰':'snowman','松島':'pine','氣仙沼':'fish','大間':'fish','小樽運河':'street','小樽音樂盒堂':'star','白色戀人公園':'softcream','函館山夜景':'mountain','稻佐山夜景':'mountain','金澤':'softcream','飛驒高山老街':'street','首里城':'castle','國際通':'shisa','美國村':'ferris','琉球村':'shisa','美麗海水族館':'whaleshark','海遊館':'whaleshark','慶良間群島':'turtle','渡嘉敷島':'turtle','牧志公設市場':'fish','石垣島':'hibiscus','竹富島':'shisa','西表島':'cat','讀谷':'pineapple','浦添':'street','那霸機場':'plane','神戶港塔':'tower','太陽之塔':'star','通天閣':'tower','原爆圓頂':'building','出雲大社':'ema','箱根':'onsen','柳川':'fish','有田':'street','備前燒':'street','常滑':'cat','鐵道博物館':'train','帶廣':'softcream','夕張':'mango','京都塔':'tower','富山市玻璃美術館':'museum','和倉溫泉':'onsen','大谷資料館':'stone','豪斯登堡':'ferris','谷中銀座商店街':'cat','箱根海賊船':'lake','大沼公園':'lake','美瑛青池':'lake','層雲峽':'waterfall','上高地':'mountain','甲府':'grape','造幣局櫻花通道':'sakura','日中線枝垂櫻並木':'sakura','吉野山':'sakura','哲學之道':'sakura','銀座中央通':'bag','岸和田地車祭':'firework','神戶光之饗宴':'star','長良川鵜飼':'fish','網走流冰':'snowman','雪之大谷':'snowwall','銀山溫泉':'onsen','伊香保石階街':'onsen','熊野古道':'tree','高野山':'temple','比叡山延曆寺':'temple','下灘車站':'train','今治':'castle','萩':'mikan','淡路島':'whirl','小豆島':'pear','日南海岸':'mango','指宿':'onsen','呼子':'squid','五島列島':'wave','白神山地':'tree','那須高原':'softcream','清里高原':'softcream','蒜山高原':'softcream','三崎':'fish','銚子':'fish','鴨川':'whaleshark','尾道':'cat','竹原':'street','澀谷萬聖節':'peach','讀賣樂園':'ferris','三麗鷗彩虹樂園':'star','下北澤':'crepe','養老溪谷':'maple','目黑川（中目黑）':'sakura','下關':'fugu','二條城':'castle','京都御所':'temple','大阪城公園':'sakura','住吉大社':'bridge','仁德天皇陵':'tree','天神橋筋商店街':'takoyaki','中崎町':'street','堀江':'bag','堺':'tree','夢洲':'star','中之島':'museum','宇佐神宮':'torii','關原古戰場':'castle','伊賀':'star','猊鼻溪':'lake','最上川遊船':'lake','四萬十川':'lake','仁淀川':'lake','信濃川':'lake'}
RULE=[('後樂園','tree'),('機場','plane'),('水族館|Aqua','fish'),('動物園','penguin'),('五重塔|多寶塔','pagoda'),('神社|大社|神宮|天滿宮|天神|神明|八幡宮|戎|東照宮|嚴島','torii'),('天守|城跡|城址|城$|武家|五稜郭','castle'),('溫泉|湯畑|之湯|湯$|Yunessun|地獄','onsen'),('祭|山笠|花火|七夕|大文字|煙火','firework'),('櫻|花博','sakura'),('楓|紅葉|香嵐|蔦沼|鳴子','maple'),('瀧|瀑|七瀑','waterfall'),('樂園|迪士尼|環球|摩天輪|花屋敷|日光江戶村|明治村','ferris'),('展望|塔$|塔|JP','tower'),('橋','bridge'),('鐵道|站|列車|小火車|新幹線|平交道|隧道|磁浮','train'),('outlet|Outlets|PARCO|購物|暢貨|Plaza|PARK|之丘|陽光城|晴空街道|蔦屋|表參道|商店街|心齋橋|Harukas|天文館','bag'),('博物館|美術館|MUSEUM|紀念館|會館|正倉院|資料','museum'),('院|寺|佛|善光|天$|堂$|藥師|御嶽','temple'),('市場|朝市','fish'),('雪|二世谷|白馬|苗場|湯澤','snowman'),('岬|海岸|海灘|濱|灣|浦|礁|東尋坊|之濱|糸島','wave'),('島$|島（|群島|半島','palm'),('湖|池|沼|川$|運河|疏水|水路','lake'),('岳|山$|山（|纜車|高原|尾根|五合目|天上山','mountain'),('溪|峽|流|步危','waterfall'),('公園|庭園|園$|並木|御苑|齋','tree'),('洞|岩|遺跡|銀山|金山|古道','stone'),('街|通$|宿|町|橫丁|小路|倉庫|館$|懷舊|地區|小布施|郡上|老街|製絲','street')]
def pic(n,t):
    k=KEY(n); k0=re.sub(r'\s','',n)
    if k0 in PIC: return PIC[k0]
    if k in PIC: return PIC[k]
    for a,b in PIC.items():
        if len(a)>2 and k.startswith(a): return b
    for a,b in RULE:
        if re.search(a,k) or (b in('torii',) and re.search(a,n)): return b
    return {'神社寺院':'torii','逛街美食':'bag','樂園水族館':'ferris','自然風景':'mountain','公園花園':'tree','博物館美術館':'museum','地標展望':'tower','溫泉':'onsen','歷史古蹟':'temple'}.get(t,'street')
ARTS=J('src/data/articles.json'); SKIP={'櫻島','日本橋','大山','萩','堺','伊賀','今治','大間','三崎','有田','中之島','新世界','深川','甲府','大曲','遠野','飫肥','人吉','出島','呼子','出石','赤穗','白濱','串本','信樂','佐原','鴨川','銚子','秩父','帶廣','增毛','夕張','積丹','花卷','內子','尾道','竹原','境港','柳川','唐津','天草','阿蘇'}
SYN={'東京巨蛋城':['東京巨蛋'],'日本環球影城':['環球影城','環球'],'東京迪士尼樂園':['迪士尼'],'東京迪士尼海洋':['迪士尼海洋'],'川越藏造老街':['川越'],'鎌倉大佛':['鎌倉大佛'],'大涌谷':['大涌谷'],'淺草寺':['淺草寺'],'成田機場':['成田機場','成田'],'羽田機場':['羽田機場','羽田'],'澀谷十字路口':['澀谷十字路口'],'京都鐵道博物館':['京都鐵道博物館'],'首里城':['首里城'],'渡嘉敷島':['渡嘉敷'],'美國村':['美國村'],'札幌雪祭':['札幌雪祭']}
D7,XM,FM,NH='q007-tokyo-day-trips','japan-christmas-2026','tokyo-first-meal-top5','narita-or-haneda'
MAN={'川越藏造老街時之鐘':[(D7,2)],'川越冰川神社':[(D7,2)],'川越時之鐘':[(D7,2)],'鎌倉大佛':[(D7,3)],'鶴岡八幡宮':[(D7,3)],'長谷寺（鎌倉）':[(D7,3)],'鎌倉高校前平交道':[(D7,3)],'新江之島水族館':[(D7,3)],'箱根神社':[(D7,4)],'箱根海賊船':[(D7,4)],'雕刻之森美術館':[(D7,4)],'箱根小涌園Yunessun':[(D7,4)],'日光東照宮':[(D7,6)],'華嚴瀑布':[(D7,6)],'日光紅葉':[(D7,6)],'東京晴空塔':[('tokyo-skytree',None),(FM,4)],'東京晴空街道':[('tokyo-skytree',7)],'墨田水族館':[('tokyo-skytree',11)],'六本木之丘展望台':[(XM,8)],'東京車站丸之內站舍':[(XM,8)],'澀谷十字路口忠犬八公像':[(XM,8)],'銀座中央通':[(XM,3),(FM,5)],'台場海濱公園':[('tokyo-2026-new-spots',3)],'上野恩賜公園':[(NH,3)],'新宿車站':[(FM,2)],'能登半島':[('noto-kagaya',4)]}
def np_36(v):
    o=''
    while v: v,r=divmod(v,36); o='0123456789abcdefghijklmnopqrstuvwxyz'[r]+o
    return o
def links(n):
    if n=='鐵道博物館（大宮）': return []
    mm=MAN.get(KEY(n)) or MAN.get(n)
    if mm: return [[a,next(x['short'] for x in ARTS if x['slug']==a)]+([i] if i else []) for a,i in mm]
    k=KEY(n); ks=SYN.get(k,[k]); o=[]
    if k in SKIP or len(k)<2: return o
    for a in ARTS:
        if a['slug']=='tokyo-skytree': continue # 只用 MAN 指定，不然鹿兒島的天文館、羽田機場會連錯
        best=None
        for i,x in enumerate(a['sections']):
            body=[p for p in x['p']]; sc=0
            for w in ks:
                if w in x['h']: sc=max(sc,3)
                if any(re.match('・?'+re.escape(w)+r'[^：]{0,8}：',p) for p in body): sc=max(sc,2.5)
                c=sum(p.count(w) for p in body)
                if c>=2: sc=max(sc,2)
                elif c==1 and len(w)>=3: sc=max(sc,1)
            if sc and (not best or sc>best[0]): best=(sc,i)
        if any(w in a['short'] or w in a['title'] for w in ks): best=(4,best[1] if best and best[0]>=2 else None)
        if best and best[0]>=2: o.append((best[0],a['slug'],a['short'],best[1]))
    o.sort(key=lambda z:-z[0]); return [[b,c]+([d+1] if d is not None else []) for _,b,c,d in o[:3]]
# 預估停留（分鐘）：先看指定，再看圖案類型
STAY={'東京迪士尼樂園':600,'東京迪士尼海洋':600,'日本環球影城':600,'富士急樂園':420,'豪斯登堡':420,'哈利波特影城東京':240,'讀賣樂園':300,'八景島海島樂園':300,'吉卜力樂園':300,'三麗鷗彩虹樂園':240,'高尾山':240,'淺草寺':90,'上野動物園':150,'東京國立博物館':120,'國營昭和紀念公園':150,'國營常陸海濱公園':150,'東京晴空塔':90,'海遊館':150,'美麗海水族館':150,'旭山動物園':150,'嵐山':180,'伏見稻荷大社':90,'清水寺':90,'奈良公園':120,'白川鄉':150,'上高地':240,'江之島':150,'箱根':240,'河口湖':120,'高野山':240,'直島':300,'宮古島':420,'石垣島':420,'竹富島':240,'西表島':420,'小笠原群島':600,'伊豆大島':420,'渡嘉敷島':360,'慶良間群島':360,'淺草花屋敷':120,'御殿場PremiumOutlets':180,'輕井澤王子購物廣場':180,'澀谷十字路口':30,'鎌倉高校前平交道':30,'雷門':20,'日光東照宮':120,'成田機場':60,'羽田機場':60}
SI={'plane':45,'bag':90,'museum':90,'ferris':180,'onsen':90,'castle':90,'temple':50,'torii':45,'pagoda':45,'fox':60,'buddha':45,'tower':60,'mountain':120,'fuji':90,'tree':60,'sakura':60,'street':75,'lake':50,'waterfall':45,'bridge':30,'wave':45,'palm':240,'fish':75,'whaleshark':120,'penguin':150,'train':45,'firework':120,'gassho':90,'star':90,'sushi':75,'ramen':75}
STAY.update({'鋸山日本寺':150,'橫濱紅磚倉庫':60,'三溪園':75,'河口湖天上山公園纜車':75,'箱根小涌園Yunessun':180,'新宿御苑':90,'秋葉原電器街':120,'下北澤':90,'成田山新勝寺':75,'台場海濱公園':75,'東京巨蛋城':120,'日光江戶村':180,'明治村':180,'出島':45,'瀨長島':90,'古宇利島':90,'美國村':120,'國際通':90,'小石川後樂園':60,'後樂園':75,'宇和島':120,'能登半島':240})
BEST=[('朝市|唐戶市場|近江町市場|黑門市場|錦市場|弘人市場|牧志公設市場',['am',480,660,'早上東西最新鮮']),('函館山夜景|稻佐山夜景|中洲屋台|道頓堀|國際通|通天閣|新世界|花見小路|銀山溫泉|伊香保',['night',0,0,'天黑後點燈最有氣氛']),('梅田藍天大廈|阿倍野 Harukas|神戶港塔|福岡塔|美國村|殘波岬|瀨長島|父母濱|下灘車站|角島大橋|天保山摩天輪|小樽運河|名古屋電視塔|明石海峽',['sunset',0,0,'傍晚看夕陽，天黑接著看燈']),('^伏見稻荷|^清水寺|^嵐山|金閣寺|^嚴島神社|^白川鄉|上高地|^河口湖|^富士山$|奈良公園|伊勢神宮|哲學之道|美瑛青池|由布院|高千穗|貴船',['am',480,630,'早上人少，光線也好']),('環球影城|豪斯登堡|吉卜力樂園|富士急',['open',0,0,'一開園就進去'])]
INTRO=J('src/data/intro.json')
def best(n,t):
    if t: return INTRO[str(t)].get('b')
    return next((b for a,b in BEST if re.search(a,n)),None)
def stay(n,i):
    k=KEY(n)
    return next((v for a,v in STAY.items() if k==a or (len(a)>2 and k.startswith(a))),SI.get(i,60))
REGN={'北海道':('hokkaido',),'東北':('tohoku',),'關西':('kansai',),'九州':('kyushu',),'北陸':('chubu',),'中部':('chubu',),'四國':('chushikoku',),'山陰山陽':('chushikoku',),'東京／大阪':('tokyo','kansai'),'山梨／靜岡':('chubu',),'東京':('tokyo',),'沖繩':('okinawa',)}
for s in spots:
    if s['level']=='spot': add(s)
    else:
        it=dict(name=s['name'],id=s['id'],title=s['title'],a=(art[s['id']]['slug'],art[s['id']]['short']) if s['id'] in art else None)
        if s['area'] in REGN: [extra[r,''].append(it) for r in REGN[s['area']]]
        else: r,a=next((r,a[0]) for r in AREA for a in AREA[r] if a[1]==s['area']); extra[r,a].append(it)
# 沖繩一日遊 6 條路線裡的站（座標取到約 100 公尺，只用在手繪示意圖）
OK=(art_ok:='okinawa-day-trip-routes',next(a['short'] for a in J('src/data/articles.json') if a['slug']=='okinawa-day-trip-routes'))
for n,la,ln in (('波上宮',26.2205,127.671),('牧志公設市場',26.2146,127.6885),('瀨長島',26.176,127.642),('知念岬',26.166,127.83),('玉泉洞',26.1405,127.7489),('ASHIBINAA 暢貨中心',26.1546,127.657),('PARCO CITY',26.2596,127.6965),('港川外人住宅',26.266,127.715),('真榮田岬',26.4443,127.7715),('琉球村',26.4289,127.7745),('殘波岬',26.4408,127.7138),('美麗海水族館',26.6943,127.878),('備瀨福木林道',26.7013,127.8796),('渡嘉敷島（阿波連海灘）',26.1725,127.345)):
    add(dict(id='',name=n,type='行程規劃',lat=la,lng=ln,area='沖繩'),OK)
for n in ('首里城','國際通','萬座毛','美國村','齋場御嶽','古宇利島'):
    for k in pl:
        for e in pl[k]:
            if k[0]=='okinawa' and KEY(e['name'])==n and not e.get('a'): e['a']=OK
# ── 輸出 ────────────────────────────────────────────
W=720; out={'regions':[],'icons':{}}
used=set()
# 全日本
allj=unary_union([box(*pr(128.4,45.7),*pr(146,30.2))]); 
jp={r:chubby(REGG[r].intersection(box(pr(128.4,0)[0],pr(0,45.7)[1],pr(146,0)[0],pr(0,30.1)[1])),7,2.2,55) for r in REGG if r!='okinawa'}
u=unary_union(list(jp.values())); m=fit(u,W,900,16); H0=m[3]
out['japan']={'w':W,'h':round(H0),'shapes':{r:path(T(g,m),11,2) for r,g in jp.items()}}
oi=affinity.scale(blob((95,60,17,44,38),(62,96,8,6,0),(30,128,12,7,20),(12,140,7,5,0)),1.15,1.15,origin=(0,0)); out['japan']['shapes']['okinawa']=path(affinity.translate(oi,14,0),11,1.6)
out['japan']['c']={r:[round(v) for v in (lambda c:(c.x,c.y))(T(big(g,1),m).representative_point())] for r,g in jp.items()}
for r,name,ic,col,say in REG:
    ids=[a[0] for a in AREA[r]]; NM={a[0]:a[1].split('・')[0] for a in AREA[r]}; used.add(ic)
    if r in('tokyo','okinawa'): G={i:P[r,i] for i in ids}; m=(1,0,0); H=626 if r=='tokyo' else 640
    else:
        G={i:P[r,i] for i in ids}
        core=unary_union([big(g,1) for g in G.values()]) if r=='kyushu' else unary_union([big(g,4,130) if i not in('kagoshima','niigata','nagasaki','shimane') else big(g,3,300) for i,g in G.items()]); m=fit(core,W,860,24); H=m[3]
    view=box(-1000,-600,W+1000,H+600)
    ctx=[] if r in('tokyo','okinawa') else [nbr(T(PREF[n],m),path(chubby(T(PREF[n],m).intersection(view),9,2.5,600),36,2.8),n,nburl(n,0),H,T(REGG[r],m)) for n in PREF if n not in [a[1] for a in AREA[r]] and not (r=='kanto' and n=='東京') and not (r=='hokkaido' and n=='北海道') and T(PREF[n],m).intersects(view) and T(PREF[n],m).intersection(view).area>300]
    if r=='tokyo': # 示意圖四周的縣，也是示意
        sea=Polygon([(530,470),(560,574),(700,574),(730,420),(790,430),(900,700),(820,1400),(420,1400),(440,625),(505,566)]); solid=unary_union([land,P['tokyo','odaiba']]).buffer(5)
        for n,q in (('山梨',[(6,150),(-900,40),(-900,760),(60,500)]),('埼玉',[(6,150),(-900,40),(-900,-600),(1620,-600),(1620,-160),(716,140),(400,60)]),('千葉',[(700,140),(1620,-160),(1620,1400),(700,1400),(690,420)]),('神奈川',[(60,500),(-900,760),(-900,1400),(700,1400),(520,480),(300,560)])):
            g=big(Polygon(q).buffer(0).difference(solid).difference(sea),1); ctx.append(nbr(g,path(chubby(g,9,2.5,600),36,2.8),n,nburl(n,0),H))
    R=dict(id=r,tokyo=(lambda g:dict(d=path(chubby(g,9,2.6,90),14,2.4),c=[round(v) for v in (lambda c:(c.x,c.y))(big(g,1).representative_point())]))(T(big(PREF['東京'],1),m)) if r=='kanto' else None,name=name,icon=ic,color=col,say=say,h=round(H),ctx=ctx,extra=extra[r,''],areas=[])
    for i,an,aic in AREA[r]:
        used.add(aic); g=T(G[i],m).intersection(view) if r not in('okinawa',) else G[i]
        sh=chubby(MultiPolygon([q for q in big(g).geoms if -10<q.centroid.y<H+5]),9,2.6,90); c=big(sh,1).geoms[0]; c=c.representative_point() if not c.contains(c.centroid) else c.centroid
        ps=pl[r,i]; ps.sort(key=lambda p:(not p.get('a'),not p.get('must'),not p.get('t'),-len(p['q'])))
        # 單區圖
        g0=G[i]
        if r=='tokyo' or r=='okinawa':
            mm=fit(big(g0),W,620,40); base=T(g0,mm); hh=mm[3]
            near_ps=[p for p in ps if not p.get('far')]
            if near_ps:
                xs=[pr(p['lng'],p['lat']) for p in near_ps]; x0,x1=min(x for x,_ in xs),max(x for x,_ in xs); y0,y1=min(y for _,y in xs),max(y for _,y in xs)
                bx=big(base,1).buffer(-55); bx=bx if not bx.is_empty else base; a,b,cc,d=bx.bounds; s=min((cc-a)/max(x1-x0,.5),(d-b)/max(y1-y0,.5))
                pts=[((a+cc)/2+(pr(p['lng'],p['lat'])[0]-(x0+x1)/2)*s,(b+d)/2+(pr(p['lng'],p['lat'])[1]-(y0+y1)/2)*s) for p in ps]
            else: pts=[]
            nb=[nbr(T(G[o],mm),path(chubby(T(G[o],mm).intersection(box(-2200,-700,W+2200,hh+900)),12,3,400),30,2.6),NM[o],f'{r}/{o}/',hh,base) for o in ids if o!=i and T(G[o],mm).intersects(box(-2200,-700,W+2200,hh+900))] if not(r=='okinawa' and i in('kerama','miyako','yaeyama')) else []
        else:
            g1=unary_union([q for q in big(g0).geoms if q.area>max(25,g0.area*.004) or any(q.buffer(3).contains(Point(pr(p['lng'],p['lat']))) for p in ps)]); 
            if i=='kagoshima': g1=g1.intersection(box(-9999,-9999,9999,pr(0,30.1)[1]))
            mm=fit(g1,W,780,44); base=T(g1,mm); hh=mm[3]; pts=[(lambda q:(q[0]*mm[0]+mm[1],q[1]*mm[0]+mm[2]))(pr(p['lng'],p['lat'])) for p in ps]
            vb=box(-2200,-700,W+2200,hh+900); nb=[nbr(T(PREF[n],mm),path(chubby(T(PREF[n],mm).intersection(vb),12,3,1500),44,3),n,nburl(n,1),hh,base) for n in PREF if n!=an and T(PREF[n],mm).intersects(vb)] if r!='hokkaido' else [nbr(T(P['hokkaido',o],mm),path(chubby(T(P['hokkaido',o],mm).intersection(vb),12,3,1500),44,3),NM[o],f'{r}/{o}/',hh,base) for o in ids if o!=i and T(P['hokkaido',o],mm).intersects(vb)]
        n=len(ps); pts=[(min(max(x,6),W-6),min(max(y,6),hh-6)) for x,y in pts]
        # 一開始要拉近看的範圍：景點最密的那一塊
        focus=None; mn=5 if r in('tokyo','okinawa') else 9
        if i=='west': hh+=120; far=[j for j in range(n) if ps[j].get('far')]; pts=[(W*(far.index(j)+1)/(len(far)+1),hh-70) if j in far else q for j,q in enumerate(pts)]
        if n>=mn:
            M=max(([q for q in range(n) if math.hypot(pts[q][0]-pts[j][0],pts[q][1]-pts[j][1])<100] for j in range(n)),key=len)
            if len(M)>=mn: xs=[pts[j][0] for j in M]; ys=[pts[j][1] for j in M]; focus=[round(v) for v in (min(xs),min(ys),max(xs),max(ys))]
        A=dict(id=i,name=an,icon=aic,d=path(sh,14,2.4),c=[round(c.x),round(c.y)],n=n,h=round(hh),map=path(chubby(base,13,1,60),19,3),near=nb,focus=focus,extra=extra[r,i],places=[])
        for p,(x,y) in zip(ps,pts):
            if r in('tokyo','okinawa'): u,v=(x-mm[1])/mm[0],(y-mm[2])/mm[0]
            if p.get('far'): u,v=70+110*[z for z in ps if z.get('far')].index(p),592
            if r not in('tokyo','okinawa'): q=pr(p['lng'],p['lat']); u,v=q[0]*m[0]+m[1],q[1]*m[0]+m[2]
            L=[list(z) for z in links(p['name'])]
            if p.get('a') and p['a'][0] not in [z[0] for z in L]: L.append(list(p['a']))
            sn=re.sub(r'（.*?）','',p['name']).replace('MIYASHITA PARK','').replace('藤子・F・不二雄','哆啦A夢').split('・')[0].strip(); used.add(p.get('i') or pic(p['name'],p['type']))
            ident=np_36(zlib.crc32((an+p['name']).encode())) if p['name']!='ES CON FIELD（火腿隊主場）' else '1dtyimw'; sn='火腿隊球場' if ident=='1dtyimw' else sn; A['places'].append({k:v for k,v in dict(id=ident,m=p.get('m') or stay(p['name'],pic(p['name'],p['type'])),lat=round(p['lat'],5),lng=round(p['lng'],5),name=p['name'],s=sn+'（離島）' if p.get('far') else sn,i=p.get('i') or pic(p['name'],p['type']),ja=p.get('ja'),x=round(x,1),y=round(y,1),u=round(u,1),v=round(v,1),t=p.get('t'),adult=p.get('adult'),d3=p.get('d3'),e=p.get('e'),a=L,q=[list(z) for z in p['q']]).items() if v not in(None,False,[],'')})
        R['areas'].append(A)
    R['n']=sum(a['n'] for a in R['areas']); out['regions'].append(R)
out['icons']={k:I[k] for k in I if k in used}
# 舊網址的 # 錨點：地名、題號 → 新頁面
jump={}
for R in out['regions']:
    jump.setdefault(R['name'],f"{R['id']}/")
    for A in R['areas']:
        jump.setdefault(A['name'],f"{R['id']}/{A['id']}/")
        for i,p in enumerate(A['places']):
            for key in [p['name']]+alias[(R['id'],A['id']),p['name']]+[q[0] for q in p.get('q',[])]: jump.setdefault(key,f"{R['id']}/{A['id']}/#p{i+1}")
        for e in A['extra']: jump.setdefault(e['name'],f"{R['id']}/{A['id']}/"); jump.setdefault(e['id'],f"{R['id']}/{A['id']}/")
    for e in R['extra']: jump.setdefault(e['name'],f"{R['id']}/"); jump.setdefault(e['id'],f"{R['id']}/")
idx=[[R['name'],'大分區',R['id']+'/'] for R in out['regions']]+[[A['name'],R['name'],f"{R['id']}/{A['id']}/"] for R in out['regions'] for A in R['areas']]+[[p['name'],f"{R['name']}・{A['name']}" if A['name'] not in R['name'] else R['name'],f"{R['id']}/{A['id']}/#p{i+1}"] for R in out['regions'] for A in R['areas'] for i,p in enumerate(A['places'])]
t1={t['id']:t for t in t100}
PH_=json.load(open(os.path.join(D,'src/data/photos.json')))
def yen(s,kid=False):
    """票價字串 → 一個數字（円）；0 免費，None 沒查到。kid 找小學生那一段"""
    if not s or re.match(r'還沒查到|待查|—|看|各|資料館另計|現在不能|河邊有收費',s): return None
    P=[x for x in re.split(r'[；，]',s) if x]; f=lambda x:(lambda m:int(m[1].replace(',','')) if m else None)(re.search(r'([\d,]+)(?:[–～][\d,]+)? ?(?:円|日圓)',x))
    if kid:
        for x in P:
            if re.search(r'小學|兒童|中小|國小|(?:^|[^\d])(?:[1-9]|1[0-2])(?: 歲以上|–1\d 歲| 歲到)|以下免費',x) and (f(x) is not None or '免費' in x): return 0 if '免費' in x else f(x)
    if '免費' in P[0]: return 0
    for x in P:
        if f(x) is not None: return f(x)
        if '免費' in x: return 0
def pack(R,A,i,p):
    o=dict(k=p['id'],n=p['name'] if '主場）' in p['name'] else p['s'],i=p['i'],a=p['lat'],o=p['lng'],m=p['m'],b=best(p['name'],p.get('t')),r=f"{R['name']}・{A['name']}" if A['name'] not in R['name'] else R['name'],u=f"{R['id']}/{A['id']}/#p{i+1}")
    if not o['b']: del o['b']
    if p.get('e'): o['e']=1
    if p.get('t') and t1[p['t']]['lv']=='必排': o['p']=1
    if p.get('t'):
        q=t1[p['t']]; a_=yen(q['adult']); c_=0 if a_==0 else yen(q['child'],True); o['c']=[a_,a_ if c_ is None else c_]+([1] if a_ is not None and re.search(r'[；，（]|起|–.*円',q['adult']) else [])
        if str(p['t']) in PH_: o['f']=1
    if p.get('t'): o['h']=t1[p['t']]['h'] if len(set(t1[p['t']]['h']))>1 else t1[p['t']]['h'][:1]; o['t']=p['t']
    return o
P_=[pack(R,A,i,p) for R in out['regions'] for A in R['areas'] for i,p in enumerate(A['places'])]; assert len({x['k'] for x in P_})==len(P_)
json.dump({'icons':{k:out['icons'][k] for k in sorted({x['i'] for x in P_})},'places':P_},open(os.path.join(D,'public/places.json'),'w'),ensure_ascii=False,separators=(',',':'))
json.dump({'jump':jump,'list':idx},open(os.path.join(D,'public/map-index.json'),'w'),ensure_ascii=False,separators=(',',':'))
json.dump(out,open(os.path.join(D,'src/data/map.json'),'w'),ensure_ascii=False,separators=(',',':'))
for R in out['regions']: print(R['name'],R['n'],'高',R['h'],[(a['name'],a['n'],a['h'],len(a['extra'])) for a in R['areas']],'區題',len(R['extra']))
print('有文章的景點',sum('a' in p for R in out['regions'] for A in R['areas'] for p in A['places']))
if '-v' in sys.argv:
    for R in out['regions']:
        for A in R['areas']:
            for p in A['places']:
                if 'a' in p: print(' ',p['name'],p['a'])
print('合併',len(merged),[m for m in merged if m[0]!=m[1]]); print(os.path.getsize(os.path.join(D,'src/data/map.json')),len(jump), [s['id'] for s in spots if s['id'] not in jump][:20])
