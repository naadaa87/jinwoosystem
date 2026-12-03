# 파비콘·앱 아이콘·공유 이미지 만들기
from PIL import Image, ImageDraw, ImageFont
OUT='/home/claude/work/site/src/images/'
POINT=(23,71,200); INK=(17,28,58)
def mark(sz, pad=0.16, bg=(255,255,255)):
    im=Image.new('RGB',(sz,sz),bg); d=ImageDraw.Draw(im)
    a=int(sz*pad); b=sz-a; w=max(2,int(sz*0.085))
    d.rectangle([a,a,b,b],outline=POINT,width=w)
    x=a+int((b-a)*0.40); y=a+int((b-a)*0.60)
    d.rectangle([x-w//2,a,x+w//2,b],fill=POINT); d.rectangle([a,y-w//2,b,y+w//2],fill=POINT)
    d.rectangle([x+w,a+w+w//2,b-w-w//2,y-w],fill=(214,225,250))
    return im
for s,n in [(512,'icon-512.png'),(192,'icon-192.png'),(180,'apple-touch-icon.png'),(96,'favicon-96.png')]: mark(s).save(OUT+n)
mark(48,0.1).save('/home/claude/work/site/src/favicon.ico',sizes=[(16,16),(32,32),(48,48)])
open(OUT+'favicon.svg','w').write('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" fill="#fff"/><rect x="4" y="4" width="24" height="24" fill="none" stroke="#1747c8" stroke-width="3"/><path d="M14 4v24M4 19h24" stroke="#1747c8" stroke-width="3"/><rect x="17" y="7" width="8" height="9" fill="#d6e1fa"/></svg>')
# 공유 이미지 1200x630
base=Image.open(OUT+'og-base.jpg').convert('RGB')
og=Image.new('RGB',(1200,630),(255,255,255)); og.paste(base.crop((330,0,1200,630)),(520,0))
d=ImageDraw.Draw(og); d.rectangle([0,0,540,630],fill=(255,255,255)); d.rectangle([540,0,552,630],fill=(185,191,201))
F='/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'; R='/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc'
f=lambda p,s: ImageFont.truetype(p,s,index=1)  # KR
m=mark(84,0.08); og.paste(m,(56,64))
d.text((156,70),'진우시스템',font=f(F,46),fill=INK); d.text((158,128),'아름다운 창',font=f(R,20),fill=(106,114,128))
d.text((56,230),'커튼월·알루미늄 창호',font=f(F,44),fill=INK); d.text((56,292),'제작부터 시공까지',font=f(F,44),fill=POINT)
d.text((56,400),'금속구조물·창호공사 전문건설업',font=f(R,24),fill=(43,49,64))
d.text((56,440),'KS F 3117 · Inno-Biz · ISO 45001',font=f(R,24),fill=(43,49,64))
d.rectangle([56,520,480,522],fill=INK); d.text((56,540),'T. 062-945-7145',font=f(F,26),fill=INK)
og.save(OUT+'og.jpg',quality=86)
print('icons ok')
