"""台灣飛日本直飛班表 → public/flights.json
TDX 規定：沒有金鑰只能用瀏覽器開。用法二選一：
  1. 瀏覽器打開下面的網址另存成 JSON，再跑 python3 scripts/build_flights.py 檔案.json
  2. 申請免費會員金鑰，設定環境變數 TDX_ID、TDX_SECRET 後直接跑
資料來源：交通部 TDX 運輸資料流通服務「國際線定期航班」。只留實際執飛的班號，共掛班號拿掉。班表會變，重跑一次就更新。"""
import json, os, sys, urllib.request, urllib.parse, datetime as dt
U='https://tdx.transportdata.tw/api/basic/v2/Air/GeneralSchedule/International?%24format=JSON'
TW='TPE TSA KHH RMQ TNN HUN'.split()
JP='NRT HND KIX UKB ITM NGO KMQ CTS HKD AKJ SDJ AOJ HIJ OKJ TAK MYJ FUK KMJ NGS KOJ OKA MMY ISG KIJ TOY FSZ AXT HNA HSG OIT KMI KKJ SHI KCZ TKS YGJ TTJ OBO KUH MMB IBR GAJ FKS SHM UBJ'.split()
SHARE='EY KL NZ TG TK SQ QF AA AC LO BI MH'.split() # 只掛名、不自己飛這些航線
DAY='Monday Tuesday Wednesday Thursday Friday Saturday Sunday'.split()
def own(x):
    a,n=x['AirlineID'],x['FlightNumber'][2:]
    return a not in SHARE and not (a in('NH','JL') and len(n)==4 and n[0] in '56') and not (a=='CI' and len(n)==4 and n[0] in '89')
if len(sys.argv)>1: A=json.load(open(sys.argv[1]))
else:
    q=urllib.parse.urlencode(dict(grant_type='client_credentials',client_id=os.environ['TDX_ID'],client_secret=os.environ['TDX_SECRET'])).encode()
    k=json.load(urllib.request.urlopen('https://tdx.transportdata.tw/auth/realms/TDXConnect/protocol/openid-connect/token',q))['access_token']
    A=json.load(urllib.request.urlopen(urllib.request.Request(U,headers={'Authorization':'Bearer '+k}),timeout=90))
F=[x for x in A if own(x) and ((x['DepartureAirportID'] in TW and x['ArrivalAirportID'] in JP) or (x['DepartureAirportID'] in JP and x['ArrivalAirportID'] in TW))]
day=dt.date.fromisoformat; D0=day(max(x['UpdateTime'] for x in F)[:10]); N=(max(day(x['ScheduleEndDate']) for x in F)-D0).days+1; M={}
for x in F:
    k=' '.join([x['FlightNumber'],x['DepartureAirportID'],x['ArrivalAirportID'],x['DepartureTime'].replace(':',''),x['ArrivalTime'].replace(':','')]); m=M.setdefault(k,[0]*N); t=day(x['ScheduleStartDate'])
    while t<=day(x['ScheduleEndDate']):
        i=(t-D0).days
        if 0<=i<N and x[DAY[t.weekday()]]: m[i]=1
        t+=dt.timedelta(1)
hx=lambda m:''.join('%x'%int(''.join(map(str,(m+[0]*3)[i:i+4])),2) for i in range(0,N,4))
f=sorted(k+' '+hx(m) for k,m in M.items() if any(m)); assert len(f)>300,len(f)
json.dump(dict(d=str(D0),n=N,f=f),open(os.path.join(os.path.dirname(__file__),'..','public/flights.json'),'w'),separators=(',',':'))
print(D0,N,len(f),'班')
import hashlib; print(sorted({x.split()[0][:2] for x in f}))
