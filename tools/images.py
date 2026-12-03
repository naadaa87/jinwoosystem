# 사진 가공: 원본(raw, pdf) -> src/images (webp). 자리별로 잘라서 저장.
import sys, os
from PIL import Image, ImageOps
RAW='/home/claude/work/raw/'; PDF='/home/claude/work/pdf/'; OUT='/home/claude/work/site/src/images/'
def save(src, name, box=None, w=1400, q=78, rot=None):
    im=Image.open(src); im=ImageOps.exif_transpose(im).convert('RGB')
    if box:
        W,H=im.size; im=im.crop((int(box[0]*W),int(box[1]*H),int(box[2]*W),int(box[3]*H)))
    if im.width>w: im=im.resize((w,int(im.height*w/im.width)),Image.LANCZOS)
    im.save(OUT+name,'WEBP',quality=q,method=6); print(name,im.size,os.path.getsize(OUT+name)//1024,'KB')
P=lambda n:RAW+n
# 공장
save(PDF+'fac-007.png','photo/factory-exterior.webp',w=960,q=84)
save(PDF+'fac-003.png','photo/factory-interior.webp',w=1440,q=80)
save(P('13-22-12_008.jpeg'),'photo/fab-steel-mullion.webp',box=(0,0.05,1,0.72),w=1000)
save(P('13-24-19_008.jpeg'),'photo/fab-packed.webp',box=(0,0.12,1,0.8),w=1000)
save(P('13-23-08_022.jpeg'),'photo/fab-curved-assembly.webp',box=(0.05,0.2,0.95,1),w=1400)
save(P('13-23-04_010.jpeg'),'photo/fab-curved-frames.webp',box=(0,0.2,1,0.82),w=1000)
save(P('13-21-34_010.jpeg'),'photo/shipping.webp',box=(0,0.08,1,0.8),w=1400)
save(P('13-22-32_002.jpeg'),'photo/detail-corner.webp',box=(0,0.08,1,0.78),w=1000)
# 현장
save(P('13-19-47_014.jpeg'),'photo/site-curtainwall-frames.webp',w=1600)
save(P('13-19-45_007.jpeg'),'photo/site-lowrise-frames.webp',w=1600)
save(P('13-19-46_013.jpeg'),'photo/site-frames-tall.webp',box=(0,0.05,1,0.6),w=1200)
save(P('13-19-48_021.jpeg'),'photo/site-louver.webp',box=(0,0.18,1,0.72),w=1100)
save(P('13-20-03_004.jpeg'),'photo/site-window-installed.webp',box=(0.06,0.22,0.9,0.82),w=1100)
save(P('13-20-04_007.jpeg'),'photo/site-storefront.webp',box=(0.2,0,1,1),w=1400)
save(P('13-20-18_006.jpeg'),'photo/site-interior-frames.webp',w=1600)
save(P('13-21-11_001.jpeg'),'photo/site-install-work.webp',box=(0,0.02,1,0.62),w=1000)
save(P('13-21-12_005.jpeg'),'photo/site-twostory-cw.webp',box=(0,0.12,1,0.62),w=1000)
save(P('13-21-54_012.jpeg'),'photo/site-material.webp',w=1600)
save(P('13-22-46_005.jpeg'),'photo/site-curved-cw.webp',box=(0.1,0,0.95,0.8),w=1400)
save(P('13-23-42_006.jpeg'),'photo/site-curved-glass.webp',w=1600,q=82)
save(P('13-23-42_005.jpeg'),'photo/site-project-window.webp',box=(0.15,0.1,0.85,0.9),w=1200)
save(P('13-23-44_016.jpeg'),'photo/site-grille.webp',box=(0,0.25,1,0.7),w=1400)
save(P('13-24-22_016.jpeg'),'photo/site-facade.webp',w=1600,q=82)
save(P('13-24-35_006.jpeg'),'photo/site-winter-frames.webp',box=(0.05,0.1,1,0.9),w=1600)
save(P('13-20-02_001.jpeg'),'photo/site-apartment.webp',box=(0,0.1,1,0.85),w=1400)
# 인증서 (가독은 되되 고해상도는 아님)
for src,name in [('cert-003.png','innobiz'),('cert-005.png','mainbiz'),('cert-010.png','ks'),('cert-015.png','iso45001'),('cert-004.png','direct-production'),('reg-004.png','construction-license')]:
    save(PDF+src,'cert/%s.webp'%name,w=560,q=70)
# 공유 이미지(OG)
im=Image.open(P('13-24-22_016.jpeg')); im=ImageOps.exif_transpose(im).convert('RGB')
W,H=im.size; th=int(W*630/1200); im=im.crop((0,(H-th)//2,W,(H-th)//2+th)).resize((1200,630),Image.LANCZOS); im.save(OUT+'og-base.jpg',quality=85)
