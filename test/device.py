"""Smoke test on a new Android 16 virtual device, using only accessibility labels and taps."""
import re, subprocess, time, xml.etree.ElementTree as ET
from pathlib import Path
def adb(*args):
    return subprocess.check_output(['adb',*map(str,args)],timeout=42)
def snap(name):
    Path('proof',name+'.png').write_bytes(adb('exec-out','screencap','-p'))
def screen(name,expect):
    time.sleep(2)
    texts={}
    for i in range(4):
        try:
            adb('shell','rm','-f','/sdcard/view.xml')
            adb('shell','uiautomator','dump','/sdcard/view.xml')
            data=adb('exec-out','cat','/sdcard/view.xml')
            xml=ET.fromstring(data)
        except (ET.ParseError, subprocess.SubprocessError):
            snap(name+'-waiting')
            time.sleep(2)
            continue
        texts={}
        for a in xml.iter('node'):
            for key in ['text','content-desc','resource-id']:
                s=a.get(key,'').strip()
                if s:
                    box=list(map(int,re.findall(r'\d+',a.get('bounds'))))
                    if len(box)==4 and box[2]>box[0] and box[3]>box[1]:
                        texts.setdefault(s,box)
        snap(name)
        Path('proof',name+'.xml').write_bytes(data)
        if all(any(k.lower() in v.lower() for v in texts) for k in expect):
            print('PASS',name,expect,flush=True)
            return texts
        time.sleep(1)
    print('Missing expected text',expect,list(texts)[:60])
    raise AssertionError(name)
def tap(screen,key):
    x,y,r,b=screen.get(key) or next(box for t,box in screen.items() if key.lower() in t.lower())
    adb('shell','input','tap',(x+r)//2,(y+b)//2)
def back():
    adb('shell','input','keyevent','4')
time.sleep(13)
s=screen('01-map',['Pasportlar','Navigator','Katalog','2D'])
s0=s
tap(s,'Manzara 4D')
# UIAutomator waits for idle and stalls on animated canvas scenes.
# Capture frames instead on the fixed 1080x1920, 420 dpi CI display.
def capture(label,delay=4):
    time.sleep(delay)
    snap(label)
    data=Path('proof', label+'.png').read_bytes()
    assert data.startswith(b'\x89PNG') and len(data)>60000, (label,len(data))
    print('Frame for visual review',label,len(data),flush=True)
    return data
capture('11-seasons',8)
adb('shell','input','tap',263,1559)
spring=capture('12-spring',6)
adb('shell','input','tap',642,1559)
autumn=capture('13-autumn',6)
tap(s,'Piyoda sayr')
walk=capture('14-walk',6)
adb('shell','input','tap',815,1559)
winter=capture('15-winter',5)
# Switch away from the canvas before requesting accessibility snapshots again.
tap(s,'Pasportlar')
s=screen('02-plants',['Quercus robur','Ginkgo biloba'])
tap(s,'Katalog')
s=screen('03-catalogue',['Gortenziya'])
back()
time.sleep(2)
tap(s0,'Xarita 2D')
s=screen('04-back',['Manzara','2D','Navigator'])
tap(s,'Navigator')
s=screen('05-route',['Mening joyim'])
tap(s,'Mening joyim')
s=screen('06-consent',['Davom etish','Bekor qilish'])
tap(s,'Davom etish')
s=screen('07-permission',['permission_deny_button'])
tap(s,'permission_deny_button')
s=screen('08-declined',['Mening joyim','Katalog'])
tap(s,'Maxfiylik siyosati')
s=screen('09-policy',['Maxfiylik siyosati','Ushbu siyosat','Android 1.0'])
back()
s=screen('10-return',['Navigator','Katalog','2D'])

assert len({spring,autumn,walk,winter})==4,'Check the captured frames for a stalled canvas'

