# 페이지별 공유 이미지(1200x630) — 왼쪽 흰 바탕에 제목, 오른쪽 사진
from PIL import Image, ImageDraw, ImageFont
import os
B='/home/claude/jinwoosystem/src/images/'; RAW='/home/claude/work/raw/'
POINT=(23,71,200); INK=(17,28,58); MUTE=(106,114,128); ALU=(185,191,201)
F='/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'; R='/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc'
f=lambda p,s: ImageFont.truetype(p,s,index=1)
mark=Image.open(B+'icon-192.png').resize((56,56))
def og(name, photo, code, l1, l2, sub):
    src=Image.open(B+'photo/'+photo+'.webp').convert('RGB')
    W,H=640,630; r=max(W/src.width,H/src.height); im=src.resize((int(src.width*r)+1,int(src.height*r)+1))
    x=(im.width-W)//2; y=(im.height-H)//2; im=im.crop((x,y,x+W,y+H))
    c=Image.new('RGB',(1200,630),'white'); c.paste(im,(560,0)); d=ImageDraw.Draw(c)
    d.rectangle([548,0,560,630],fill=ALU)
    c.paste(mark,(56,56)); d.text((124,62),'진우시스템',font=f(F,32),fill=INK)
    if code:
        w=d.textlength(code,font=f(F,22))+28; d.rounded_rectangle([56,196,56+w,236],radius=20,outline=POINT,width=3); d.text((70,200),code,font=f(F,22),fill=POINT)
    d.text((56,260),l1,font=f(F,46),fill=INK); d.text((56,322),l2,font=f(F,46),fill=POINT)
    d.text((56,420),sub,font=f(R,23),fill=(43,49,64))
    d.rectangle([56,520,500,522],fill=INK); d.text((56,538),'T. 062-945-7145',font=f(F,24),fill=INK)
    c.save(B+'og/'+name+'.jpg',quality=84); print(name)
J=[('curtain-wall','site-curved-glass','CW','커튼월','제작·시공','스틱월 · 유닛월 · 커튼월룩'),
 ('aluminum-window','site-window-installed','AW','알루미늄 창호','제작·시공','KS F 3117 알루미늄 단열창'),
 ('system-window','fab-curved-frames','SW','시스템창호','가공·시공','곡면 프레임까지 공장 가조립'),
 ('metal-work','site-louver','MW','금속·외장','패널·루버 공사','AL 시트 · 외벽 루버 · 후레싱'),
 ('entrance','site-storefront','AD','방풍실·출입문','제작·시공','방풍실 · 유리도어 · 자동문 프레임'),
 ('business','site-facade','','커튼월·창호','사업분야','제작부터 시공까지 한 회사가'),
 ('factory','factory-interior','','함평 자체 공장','생산·품질관리','Elumatec · FOM 가공 설비'),
 ('projects','site-apartment','','시공실적','106건','발주처 50곳 · 2013–2027'),
 ('certifications','fab-packed','','인증·등록','현황','KS F 3117 · Inno-Biz · ISO 45001'),
 ('solutions','site-curtainwall-frames','','고객별 안내','건설사·설계·공공','거래처마다 필요한 내용을 한곳에'),
 ('solutions-contractors','site-curtainwall-frames','','건설사','구매·공무팀 안내','협력업체 등록 · 입찰 견적 · 공정 대응'),
 ('solutions-architects','site-curved-glass','','설계사무소·CM','기술 협의','공법 · 단면 · 유리 · 접합부 상세'),
 ('solutions-owners','site-twostory-cw','','시행사·건축주','건물 한 동부터','사옥 · 공장 · 근생 · 모델하우스'),
 ('solutions-public','site-interior-frames','','공공기관·학교','창호·커튼월','직접생산확인 · KS 인증 제품')]
J+=[('gallery','site-office-glass','','시공 사진','현장과 공장','커튼월 · 아파트 창호 · 상가 저층부')]
import sys
for j in J:
    if len(sys.argv)<2 or j[0] in sys.argv[1:]: og(*j)
