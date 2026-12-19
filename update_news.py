import json, re, sys, os
from pathlib import Path
from urllib.request import Request, urlopen
from xml.etree import ElementTree as ET
from datetime import datetime

sources = {
    'bugay': 'UC8BQI6iXlb9qsBj-O5z_RZg',
    'nikulin': 'UCAz8RtwSCEbc4D17YOfcWzw',
    'iron': 'UCR12vzOkLwW761AIufqdelg',
    'david': 'UCTjsU27iyIC9T93SJwW3COw',
    'body': 'UCWUi0SCvgAGNJyS3Jmfibow',
}
topic = re.compile(r'армрест|армспорт|армфайт|арматур[аыеу]|armwrest|armfight|армлифт|лалетин|цыпленков|леррат|ларрат|дадикян|сагинашвили|зиракашвили|матюшенко|schoolboy|сил[ао]ев|east vs west', re.I)
file = Path('news.json')
items = {x['id']:x for x in json.loads(file.read_text('utf8'))} if file.exists() else {}
success = 0
for key, channel in sources.items():
    try:
        if '--local' in sys.argv:
            raw = (Path(os.environ['TEMP'])/(channel+'.xml')).read_bytes()
        else:
            url = 'https://www.youtube.com/feeds/videos.xml?channel_id='+channel
            with urlopen(Request(url,headers={'User-Agent':'AtlantRSS/1.0'}),timeout=25) as response:
                raw = response.read(2000000)
        feed = ET.fromstring(raw)
        entries = feed.findall('{*}entry')
        if not entries or feed.findtext('{*}channelId') not in (channel,channel[2:]):
            raise ValueError('Unexpected feed')
        for entry in entries:
            title = entry.findtext('{*}title','').strip()
            video = entry.findtext('{*}videoId','')
            date = entry.findtext('{*}published','')[:10]
            if not re.fullmatch('[a-zA-Z0-9_-]{11}',video) or not title: continue
            if key == 'bugay':
                levan = re.search(r'леван|сагинашвили|levan|saginashvili', title, re.I)
                devon = re.search(r'девон|дэвон|devon', title, re.I)
                larratt = re.search(r'л[ае]р+ат|lar+at', title, re.I)
                other = re.search(r'оден|ауден|одэн|auden', title, re.I)
                if not (levan or devon or (larratt and not other)): continue
            elif key == 'david':
                if not re.search(r'душн\w*\s+(разбор|разговор)',title,re.I): continue
            elif key == 'nikulin':
                if not re.search(r'тренир|бодибилд|натурал|мышц|упражнен|гантел|присед|жим|хват|спин[аыу]|груд|плеч|дельт|бицепс|трицепс|подтяг|штанг|тяга|пресс|квадрицеп|питан|калори|массон|ног[иа]|силов', title, re.I): continue
            elif not topic.search(title): continue
            datetime.fromisoformat(date)
            items[video] = dict(id=video,title=title[:200],date=date,source=key)
        success += 1
    except Exception as error:
        print(f'::warning::{key}: {error}')
if not success: raise SystemExit('All feeds failed')
result = []
for key in sources:
    videos = sorted([x for x in items.values() if x['source']==key],key=lambda x:x['date'],reverse=True)[:30]
    print(key,len(videos))
    result.extend(videos)
result.sort(key=lambda x:x['date'], reverse=True)
file.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n','utf8')

