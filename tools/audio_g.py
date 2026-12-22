"""Prepara registrazioni Freesound per GTT. Conserva gli originali fuori dal gioco."""
import concurrent.futures, json, os, re, subprocess, sys, time
from pathlib import Path
import requests, bs4

cache=Path(os.environ['TMPDIR'])/'opencode'/'gtt-audio'
cache.mkdir(parents=True,exist_ok=True)
queries={
 'diesel':'diesel engine idle','bus':'bus engine idle','sport':'sports car engine loop','city':'car idle loop',
 'gear':'gear shift car','window':'car electric window','click':'car indicator','bump':'car suspension bump',
 'tire':'car tire road noise','wet':'car wet road pass','gravel':'car gravel drive','pave':'car cobblestones',
 'glass':'glass breaking','wreck':'car crash metal','blast':'explosion','rubble':'falling rubble concrete',
 'fire':'fire crackling','hose':'water spray hose','radio':'walkie talkie static','bell':'church bells italy',
 'square':'italy piazza crowd','bar':'italy cafe ambience','coffee':'espresso machine','cups':'cups clink',
 'market':'italian market','station':'italy train station','train':'train passing','air':'bus air brakes',
 'rain':'rain car interior','storm':'thunder roll','wind':'wind trees','wiper':'windshield wiper','stream':'stream flowing',
 'stone':'footstep concrete single','wood':'footstep wood single','dirt':'gravel footstep single','grass':'grass footstep single',
 'snow':'snow footstep single','puddle':'footstep puddle','breath':'male heavy breathing','hit':'punch body','fall':'body fall',
 'jump':'jump landing','ouch':'pain grunt male','brake':'car skid tires','bike':'bicycle pedaling','siren':'italian siren',
 'shout':'crowd gasp','door':'car door close','open':'car door open','horn':'car horn short','start':'car engine start',
}
def pool(fn,items):
    with concurrent.futures.ThreadPoolExecutor(4) as threads:
        list(threads.map(fn,items))
def request(url,**kwargs):
    r=requests.get(url,timeout=22,**kwargs);r.raise_for_status();return r
def search(k):
    file=cache/(k+'.json')
    if not file.exists():
        try:
            res=request('https://freesound.org/search/',params={'q':queries[k],'f':'license:"Creative Commons 0"'})
            html=bs4.BeautifulSoup(res.content,'html.parser')
            rows=[{a:x['data-'+a] for a in ('username','title','mp3','duration','sound-id')} for x in html.select('[data-mp3]')]
            file.write_text(json.dumps(rows))
        except Exception as e: print(k,e);return
    print(k,' '.join(f"{i}:{a['title'][:29]}({float(a['duration']):.1f})" for i,a in enumerate(json.loads(file.read_text())[:6])),flush=True)
if __name__=='__main__' and sys.argv[1]=='search':pool(search,queries)
oga='fantozzis-footsteps-grasssand-stone 42-snow-and-gravel-footsteps water-splash-and-sand-footsteps footsteps-0 glass-break fire-crackling 37-hitspunches grunts-male-death-and-pain female-hurt-grunts-groans racing-car-engine-sound-loops car-acceleration click-car-blinker car-blinker-sfx bicycle-sounds breathing-tired explosion-0 muffled-distant-explosion explosion-somewhere-far chunky-explosion dull-explosion explosion-8 rain-long-thunder rain-loopable metal-interactions 100-cc0-sfx-2 100-cc0-sfx car-sound-effects-pack-low-quality high-traffic-road-sounds super-foley-pack'.split()
def openart(k):
    url='https://opengameart.org/content/'+k
    try:
        s=bs4.BeautifulSoup(request(url).content,'html.parser')
        links=list(dict.fromkeys(x['href'] for x in s.select('a[href*="/sites/default/files/"]') if re.search(r'\.(zip|7z|wav|mp3|ogg|flac)$',x['href'],re.I)))
        if not s.select_one('a[href*="creativecommons.org/publicdomain/zero"]'):print('skip',k);return
        folder=cache/k;folder.mkdir(exist_ok=True)
        (folder/'meta.json').write_text(json.dumps([s.select_one('a[href^="/users/"]').text.strip(),links]))
        print(k,len(links),[l.split('/')[-1] for l in links[:3]],flush=True)
        for i,link in enumerate(links):
            file=folder/(str(i)+'.'+link.split('.')[-1].lower())
            if not file.exists():
                with requests.get(link,stream=True,timeout=45) as r:
                    r.raise_for_status()
                    if int(r.headers.get('Content-Length',0))>85000000:continue
                    file.write_bytes(r.content)
    except Exception as e: print(k,e)
if __name__=='__main__' and sys.argv[1]=='oga':pool(openart,sys.argv[2:] or oga)

catalog={
 'vehicles':{'ambulance-alt':40,'diesel-shift':11,'diesel-load':12,'bus-door':2,'sport-idle':8,'ignition':44,'horn-city':3,'horn-low':9,'diesel-stop':34,'train-near':14,'truck-horn':17,'electric-window':24},
 'ambience':{'piazza':26,'street-alt':28,'station':33,'rail-interior':18,'roadside':46},
 'bells':{'church':2,'church-alt':24,'cycle-bell':22},
 'nature':{'wind':2,'storm':11,'water-storm':43},
 'impact':{'rock-hit':22,'wood-hit':23,'metal-hit':28,'thunder-alt':12},
}
catalog['vehicles?page=3']={'siren-loop':'siren','window-real':'window','bus-air':'air brake'}
catalog['vehicles?page=4']={'siren-loop-alt':'siren','wiper':'wiper'}
catalog['ambience?page=3']={'hall-crowd':'restaurant','market-crowd':'market','coffee-real':'coffee'}
catalog['ambience?page=4']={'cafe-crowd':'cafe','station-alt':'station'}
catalog['nature?page=3']={'water-flow':'water flow','spray':'spray','wind-rain':'rain'}
def uncommon(category):
    base='https://uncommonear.com'
    page=bs4.BeautifulSoup(request(base+'/sound-effects/type/'+category).content,'html.parser')
    links=page.select('a[data-title-link]')
    for key,match in catalog[category].items():
        try:
            if isinstance(match,str):
                index=next((i for i,a in enumerate(links) if match in a.get_text(' ',strip=True).lower()),None)
                if index is None:continue
            else:index=match
            path=links[index]['href'];url=base+path
            details=bs4.BeautifulSoup(request(url).content,'html.parser')
            lic=details.select_one('a[href*="creativecommons.org/"]')['href']
            if not re.search(r'/zero/1\.0|/by/[34]\.0',lic):continue
            source=details.select_one('a[href*="freesound.org/s/"]')['href']
            title=details.title.get_text().split(' — ')[0]
            audio=details.select_one('audio')['src']
            (cache/(key+'.mp3')).write_bytes(request(audio).content)
            (cache/(key+'.credit')).write_text(json.dumps([title,source,lic,url]))
            print(key,title,flush=True)
        except Exception as e: print(key,e,flush=True)
if __name__=='__main__' and sys.argv[1]=='ue':pool(uncommon,catalog)

specific={
 'police':('tim.kahn',28426),'radio':('SEF7',701330),'hose':('designerschoice',811443),
 'wiper':('RutgerMuller',50905),'wiper-rain':('evsecrets',337152),
 'square':('emanuele.caro',385970),'hall':('bassimat',846892),'market':('nicotep',843240),
 'siena':('kevp888',735403),'montalcino':('unxpctd',816058),
 'fire-siren':('Breviceps',465700),'police-alt':('Breviceps',581381),
 'wash':('felix.blume',685239),'ambulanza':('extrafonia',123085),
 'police-beep':('Ciollombo',612777),
}
def specific_sound(key):
    author,number=specific[key]
    url=f'https://freesound.org/people/{author}/sounds/{number}/'
    try:
        try: r=request(url)
        except requests.HTTPError as e:
            if e.response.status_code not in (403,429):raise
            r=request(url.replace('//freesound','//www.freesound'))
        page=bs4.BeautifulSoup(r.content,'html.parser')
        lic=page.select_one('a[href*="creativecommons.org/publicdomain/zero"],a[href*="creativecommons.org/licenses/by/"]')
        if not lic: print(key,'license skipped');return
        mp3=page.select_one('#share-link')['data-static-file-url']
        title=page.title.text.removeprefix('Freesound - ').strip()
        (cache/(key+'.mp3')).write_bytes(request(mp3).content)
        (cache/(key+'.credit')).write_text(json.dumps([title,url,lic['href'],url]))
        print(key,title,flush=True)
    except Exception as e: print(key,e,flush=True)
if __name__=='__main__' and sys.argv[1]=='specific':pool(specific_sound,specific)

openverse={
 'police':('STE-040 italian police siren',28426),'hose':('water hose spray',None),
 'wiper':('car windshield wipers spray water squeaky',50905),'wiper-rain':('Windshield wipers with rain in gusts',337152),
 'square':('Pinerolo Piazza Cavour',385970),'hall':('Waiting for a Coffee in an Italian Bar',846892),
 'siena':('Piazza del Campo in Siena',735403),'market':('Trieste Mercato Coperto',843240),
 'fire-siren':('German fire engine',465700),'police-alt':('German Police Car',581381),
 'radio':('Walkie Talkie radio static',701330),'wash':('Carwash water jet close recording',685239),
 'coffee-real':('espresso coffee machine',None),'window-real':('car electric window',None),
 'station':('Italy train station ambience',None),'bus-air':('bus air brakes',None),
 'gear-real':('car gear shift',None),'braking':('car skidding tires',None),'grass-step':('grass footsteps single',None),
 'fire-alt':('fire crackling campfire',None),
}
def openverse_sound(key):
    q,number=openverse[key]
    try:
        rows=request('https://api.openverse.org/v1/audio/',params={'q':q,'source':'freesound','license':'cc0,by','page_size':10}).json()['results']
        row=next((x for x in rows if x['url'].startswith('https://cdn.freesound.org/previews/') and
                  (number is None or x['foreign_landing_url'].rstrip('/').endswith('/'+str(number)))),None)
        if not row:return
        url=row['foreign_landing_url']
        title=f"{row['title']} · {row['creator']}"
        (cache/(key+'.mp3')).write_bytes(request(row['url']).content)
        (cache/(key+'.credit')).write_text(json.dumps([title,url,row['license_url'],'https://api.openverse.org/v1/audio/'+row['id']+'/']))
        print(key,title,row['license_url'],flush=True)
    except Exception as e: print(key,e,flush=True)
if __name__=='__main__' and sys.argv[1]=='ov':pool(openverse_sound,openverse)

def build():
    out=Path('assets/sounds/registrazioni')
    out.mkdir(exist_ok=True)
    licenses={}
    clips={}
    manifest=Path('js/registrazioni.js')
    previous=set()
    if manifest.exists():
        old=json.loads(manifest.read_text().split(' = ',1)[1].rstrip(';\n'))
        previous={item for group in old.values() for item in group}
    zero='https://creativecommons.org/publicdomain/zero/1.0/'
    by='https://creativecommons.org/licenses/by/4.0/'
    def convert(kind,entries):
        used=[]
        for data,source,original,author,license_url,start,seconds,stereo in entries:
            name=f'{kind}-{len(used)+1}'
            cmd=['ffmpeg','-hide_banner','-loglevel','error','-y']
            cmd+=['-i','pipe:0'] if isinstance(data,bytes) else ['-i',str(data)]
            cmd+=['-ss',str(start),'-t',str(seconds),'-vn','-map_metadata','-1','-ac',str(2 if stereo else 1),'-ar','32000',
                  '-af','highpass=f=28,loudnorm=I=-22:TP=-2.5:LRA=10,aresample=32000,alimiter=limit=0.68:level=false:latency=1',
                  '-codec:a','libmp3lame','-q:a','5',str(out/(name+'.mp3'))]
            subprocess.run(cmd,input=data if isinstance(data,bytes) else None,check=True)
            used.append(name)
            licenses[name]=(author,source,original,license_url,start,seconds)
        if used:clips[kind]=used
    def art(k, pattern=None, count=1, length=3, stereo=False, start=0, indices=None, credit=None):
        folder=cache/k
        meta,urls=json.loads((folder/'meta.json').read_text())
        source='https://opengameart.org/content/'+k
        if pattern:
            package=next(iter(sorted(list(folder.glob('*.zip'))+list(folder.glob('*.7z')))))
            items=subprocess.check_output(['bsdtar','-tf',package],text=True).splitlines()
            names=[a for a in items if re.search(pattern,a,re.I)][:count]
            if not names:raise ValueError((k,pattern))
            for name in names:
                data=subprocess.check_output(['bsdtar','-xOf',package,name])
                yield data,source,name,credit or meta,zero,start,length,stereo
        else:
            for i in indices or [0]:
                f=next(a for a in folder.glob(f'{i}.*') if a.suffix in ('.wav','.mp3','.ogg','.flac'))
                yield f,source,urls[i].rsplit('/',1)[1],credit or meta,zero,start,length,stereo
    def recorded(*specs):
        for key,start,length,*stereo in specs:
            f=cache/(key+'.mp3')
            if not f.exists():continue
            info=cache/(key+'.credit')
            if info.exists():title,source,lic,_=json.loads(info.read_text())
            elif key=='ambulanza':
                title,source,lic='AMBULANZA.wav · extrafonia','https://freesound.org/people/extrafonia/sounds/123085/',by
            else:continue
            yield f,source,title,title,lic,start,length,bool(stereo)
    v2='100-cc0-sfx-2';v1='100-cc0-sfx';car='car-sound-effects-pack-low-quality'
    def mix(*parts):
        for part in parts:yield from part
    bank={
        'taxi-idle':art(car,r'/??Car_Engine_Loop(?:_2)?\.ogg$',2,5),
        'taxi-load':art('racing-car-engine-sound-loops',indices=[1,2],length=5),
        'city':art(car,r'Car_Engine_Loop_2\.ogg$',1,5),
        'sport':recorded(('sport-idle',0,5)),
        'diesel':recorded(('fs-diesel-0',8,7),('fs-diesel-1',8,7)),
        'bus':recorded(('fs-bus-2',4,7),('fs-bus-0',6,7)),
        'ignition':mix(recorded(('ignition',0,2.6)),art(car,r'Engine_Start_Up',length=3)),
        'engine-off':art(car,r'Turning_Off',length=3),
        'gear':mix(recorded(('gear-real',0,1.3)),art('metal-interactions',r'metal_interaction[12]\.wav',2,.65)),
        'blinker':art('car-blinker-sfx',indices=[0,1,2],length=1),
        'window':mix(recorded(('window-real',0,1.3)),art('metal-interactions',r'metal_swing1',length=.65)),
        'door-open':art(car,r'Car_Door_Open',length=1.6),
        'door-close':mix(art(car,r'Car_Door_Close',length=1.4),recorded(('electric-window',0,1.2))),
        'bonnet':art(car,r'Car_Hood_(Close|Open)',2,1.4),
        'trunk':art(car,r'Car_Trunk_Open',length=1.35),
        'horn':mix(recorded(('horn-city',0,1.15),('horn-low',0,1.2)),art(car,r'Car_Horn',length=1.1)),
        'tires':recorded(('fs-tire-0',6,8)),
        'gravel-road':recorded(('fs-tire-1',3,6),('fs-tire-2',2,5)),
        'wet-road':recorded(('fs-wet-1',12,9)),
        'splash':mix(recorded(('fs-wet-0',1.8,1.25)),art('water-splash-and-sand-footsteps',indices=[0,1],length=1)),
        'skid':recorded(('braking',0,1.4)),
        'bike':art('bicycle-sounds',r'bicycle_spokes-1\.wav',1,5),
        'bike-bell':recorded(('cycle-bell',0,1)),
        'siren-police':recorded(('police',7,3.8),('police-alt',1,3.2)),
        'siren-ambulance':recorded(('ambulanza',4.3,4.2)),
        'siren-fire':recorded(('fire-siren',0,3.5),('siren-loop-alt',0,3.7)),
        'radio':mix(recorded(('radio',.1,.92),('police-beep',0,1.1)),art('static',length=.7)),
        'blast':mix(art('explosion-0',length=3.5),art('explosion-8',length=3),art('chunky-explosion',length=3)),
        'blast-far':mix(art('muffled-distant-explosion',length=4),art('explosion-somewhere-far',length=4)),
        'glass':mix(art('glass-break',length=2.3),art(v2,r'glass_0[136]\.ogg',3,1.7)),
        'rubble':art(v2,r'stones_0[123]\.ogg',3,2),
        'wreck':mix(art(v2,r'metal_hit_0[12]\.ogg',2,1.5),recorded(('metal-hit',0,1.4))),
        'fire':mix(art('fire-crackling',indices=[0],length=10),recorded(('fire-alt',1,12))),
        'hose':mix(recorded(('hose',.5,7),('spray',0,7)),art(v2,r'loop_water_03',length=9)),
        'wash':recorded(('wash',15,11)),
        'church':recorded(('church',1,5),('church-alt',1,5),('montalcino',45,6)),
        'square':recorded(('square',4,20,True),('siena',14,22,True)),
        'hall':mix(recorded(('hall',5,18,True),('cafe-crowd',0,15,True),('hall-crowd',0,15,True)),art('crowd-shoutingspeaking-ambience',length=18,stereo=True)),
        'market':mix(recorded(('market',12,22,True)),art(v2,r'loop_ambient_0[34]',2,12,True)),
        'coffee':recorded(('hall',33,3),('coffee-real',0,3)),
        'street':mix(art('high-traffic-road-sounds',length=18,stereo=True),recorded(('street-alt',2,12,True))),
        'cups':art(v1,r'dishes_0[1-3]\.ogg',3,1.35),
        'rail':recorded(('train-near',2,12,True)),
        'station':recorded(('station',0,16,True),('station-alt',0,16,True),('train-near',13,10,True)),
        'bus-air':mix(recorded(('bus-air',0,1.5)),art(v2,r'air_0[12]\.ogg',2,.92)),
        'wind':recorded(('wind',1,14,True)),
        'rain':art('rain-loopable',r'^[12]\.mp3$',2,18,True),
        'rain-cabin':mix(recorded(('wiper-rain',8,12,True)),art('rain-loopable',r'^3\.mp3$',1,14,True)),
        'thunder':mix(recorded(('storm',0,5,True),('thunder-alt',0,5,True)),art(v2,r'thunder_01',length=4)),
        'wiper':recorded(('wiper',2.7,.58),('wiper',3.6,.6)),
        'stream':art(v2,r'loop_water_0[12]',2,10,True),
        'step-stone':art('fantozzis-footsteps-grasssand-stone',r'Stone[LR][12]\.flac',4,.72,credit='Fantozzi / qubodup'),
        'step-grass':mix(recorded(('grass-step',0,.82)),art('fantozzis-footsteps-grasssand-stone',r'Sand[LR][12]\.flac',3,.78,credit='Fantozzi / qubodup')),
        'step-gravel':art(v2,r'stones_0[12]',2,.42),
        'step-snow':art('42-snow-and-gravel-footsteps',r'gravel_0[1-4]\.flac',4,.95,credit='Corsica_S / qubodup'),
        'step-wet':art(v2,r'footstep_wet_0[123]',3,.8),
        'step-wood':art(v2,r'footstep_wood_0[1234]',4,.76),
        'breath':art('breathing-tired',length=1.2,start=.18),
        'hit':art('37-hitspunches',r'hit0[1-4]\.',4,.72,credit='Independent.nu / qubodup'),
        'guard':art(v2,r'hit_0[12]\.ogg',2,.5),
        'fall':art(v1,r'slam_0[12]\.ogg',2,1),
        'land':art(v2,r'footstep_0[12]\.ogg',2,.55),
        'ouch':art('grunts-male-death-and-pain',length=1.3,start=.4),
        'gasp':recorded(('fs-shout-0',0,2)),
    }
    for kind,entries in bank.items():convert(kind,entries)
    for stale in previous-licenses.keys():(out/(stale+'.mp3')).unlink(missing_ok=True)
    manifest.write_text('// Generato da tools/audio_g.py · vedi assets/sounds/registrazioni/CREDITI.md\n'
        +'globalThis.GTT_RECORDINGS = '+json.dumps(clips,ensure_ascii=False,indent=2)+';\n')
    text=['# Registrazioni aggiuntive per GTT','',
          'Fonti originali e licenze per ogni campione. Modifiche: estratto ove necessario,',
          'conversione MP3 a 32 kHz, riduzione dei canali per gli effetti posizionali,',
          'filtro passa-alto e normalizzazione. Nessun file musicale del gioco è incluso.','',
          '| File `.mp3` | Autore e fonte | Registrazione di partenza | Licenza | Estratto |',
          '|---|---|---|---|---|']
    for name,(author,source,original,lic,start,length) in licenses.items():
        label='CC0 1.0' if '/zero/' in lic else 'CC BY '+lic.rstrip('/').split('/')[-1]
        text.append(f'| `{name}` | [{author}]({source}) | {original.replace("|"," / ")} | [{label}]({lic}) | da {start} s, fino a {length} s |')
    (out/'CREDITI.md').write_text('\n'.join(text)+'\n')
    print(len(licenses),'campioni',sum((out/(x+'.mp3')).stat().st_size for x in licenses))

if __name__=='__main__' and sys.argv[1]=='build':build()
