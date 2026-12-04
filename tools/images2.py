# 3차: 드라이브 공사 사진 추가분. 원본(raw) -> src/images/photo (webp)
import os, sys
from PIL import Image, ImageOps
RAW='/home/claude/work/raw/'; OUT=os.path.join(os.path.dirname(__file__),'..','src','images','photo')+'/'
def save(src, name, box=None, w=1400, q=78):
    im=Image.open(RAW+src); im=ImageOps.exif_transpose(im).convert('RGB')
    if box:
        W,H=im.size; im=im.crop((int(box[0]*W),int(box[1]*H),int(box[2]*W),int(box[3]*H)))
    if im.width>w: im=im.resize((w,int(im.height*w/im.width)),Image.LANCZOS)
    im.save(OUT+name+'.webp','WEBP',quality=q,method=6); print(name,im.size,os.path.getsize(OUT+name+'.webp')//1024,'KB')
L=[
 ('13-20-35_004.jpeg','site-glazing-interior',(0,0.1,1,0.8),1000),
 ('13-20-37_013.jpeg','site-blue-glass',(0,0.2,1,0.7),1200),
 ('13-21-12_002.jpeg','detail-thermal-profile',(0,0.26,1,0.6),1000),
 ('13-21-13_011.jpeg','site-storefront-row',None,1600),
 ('13-21-14_013.jpeg','site-glass-corner',(0,0.33,1,0.8),1000),
 ('13-21-33_007.jpeg','yard-steel-alu',(0.1,0.18,0.87,0.92),1400),
 ('13-21-37_024.jpeg','site-interior-row',(0,0.1,1,0.8),1000),
 ('13-21-56_020.jpeg','case-lapenthill-tower',(0.24,0.38,0.545,0.97),1100),
 ('13-21-57_027.jpeg','case-lapenthill-podium',(0.16,0.57,0.62,0.97),1500),
 ('13-22-15_020.jpeg','site-fins-glass',(0,0.2,1,0.85),1000),
 ('13-22-47_009.jpeg','site-curved-cw-lift',(0.3,0.15,1,0.78),1000),
 ('13-23-05_011.jpeg','fab-system-curved',(0,0.12,1,0.7),1000),
 ('13-23-06_015.jpeg','site-system-window-curved',None,1600),
 ('13-23-09_030.jpeg','site-curved-apartment',(0,0.03,1,0.93),900),
 ('13-23-27_018.jpeg','site-curved-install',(0,0.28,1,0.85),1000),
 ('13-23-42_007.jpeg','site-curved-court',None,1600),
 ('13-23-43_010.jpeg','site-glass-wall',None,1600),
 ('13-24-00_012.jpeg','site-apartment-install',None,1600),
 ('13-24-02_022.jpeg','site-highrise',(0,0.12,1,1),1100),
 ('13-24-03_030.jpeg','site-apartment-complex',(0,0.18,1,0.75),1000),
 ('13-24-18_004.jpeg','factory-profiles',(0,0.25,1,0.85),1200),
 ('13-24-21_014.jpeg','site-office-winter',(0.08,0,1,0.93),1600),
 ('13-24-22_017.jpeg','site-office-glass',(0,0,0.7,0.78),1400),
 ('13-24-35_007.jpeg','site-winter-install',None,1600),
 ('13-24-36_011.jpeg','site-lift-install',(0.35,0.12,1,0.7),900),
 ('13-24-38_024.jpeg','site-highrise-install',(0,0.22,1,0.85),900),
 ('13-24-39_030.jpeg','site-highrise-done',(0,0.14,1,0.75),900),
]
for s,n,b,w in L: save(s,n,b,w)
