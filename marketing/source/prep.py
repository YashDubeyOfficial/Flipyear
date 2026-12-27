import os,sys
from PIL import Image,ImageOps,ImageDraw,ImageCms
import io
src,dst,sh=sys.argv[1:4];fs=sorted(f for f in os.listdir(src) if f.endswith('.jpg'));os.makedirs(dst,exist_ok=True)
srgb=ImageCms.createProfile('sRGB');W=11;C=170
sheets=[];big=0
for i,f in enumerate(fs):
    im=ImageOps.exif_transpose(Image.open(os.path.join(src,f)));p=im.info.get('icc_profile')
    if p:
        try: im=ImageCms.profileToProfile(im,ImageCms.ImageCmsProfile(io.BytesIO(p)),srgb,outputMode='RGB')
        except Exception: pass
    im=im.convert('RGB');big=max(big,max(im.size));im.thumbnail((1600,1600),Image.LANCZOS);im.save(os.path.join(dst,f),quality=90)
    k=i//55
    if len(sheets)<=k: sheets.append(Image.new('RGB',(W*C,5*(C+16)),'white'))
    j=i%55;t=ImageOps.contain(im,(C-4,C-4));x,y=j%W*C,j//W*(C+16);sheets[k].paste(t,(x,y));ImageDraw.Draw(sheets[k]).text((x+2,y+C),f[2:13],fill='black')
for k,s in enumerate(sheets):s.save(f'{sh}{k}.jpg',quality=85)
print(len(fs),big)
