import sys
from PIL import Image, ImageDraw
# sheet.py out.jpg h img1 img2 ... ; '|' starts new row
out=sys.argv[1]; h=int(sys.argv[2]); rows=[[]]
for a in sys.argv[3:]:
    if a=='|': rows.append([]); continue
    rows[-1].append(a)
R=[]
for r in rows:
    ims=[]
    for p in r:
        im=Image.open(p).convert('RGBA'); im=im.resize((int(im.width*h/im.height),h))
        bg=Image.new('RGBA',im.size,(110,110,115,255)); bg.alpha_composite(im); ims.append(bg.convert('RGB'))
    W=sum(i.width for i in ims); row=Image.new('RGB',(W,h)); x=0
    for i in ims: row.paste(i,(x,0)); x+=i.width
    R.append(row)
W=max(r.width for r in R); S=Image.new('RGB',(W,h*len(R)),(110,110,115))
for k,r in enumerate(R): S.paste(r,(0,k*h))
S.save(out,quality=88)
