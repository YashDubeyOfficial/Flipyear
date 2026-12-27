import os,sys
from PIL import Image
s,d,n=sys.argv[1],sys.argv[2],int(sys.argv[3]);os.makedirs(d,exist_ok=True)
for f in os.listdir(s):
    im=Image.open(os.path.join(s,f));r=n/min(im.size)
    im.resize((round(im.width*r),round(im.height*r)),Image.LANCZOS).save(os.path.join(d,f),quality=88)
