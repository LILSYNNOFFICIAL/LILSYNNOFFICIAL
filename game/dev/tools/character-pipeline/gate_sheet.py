import sys
from PIL import Image, ImageDraw
a,b,out,la,lb=sys.argv[1:6]
A=Image.open(a).convert('RGBA'); B=Image.open(b).convert('RGBA').resize(A.size)
W,H=A.size; S=Image.new('RGBA',(W*2,H+40),(110,110,115,255))
for i,(im,l) in enumerate(((A,la),(B,lb))):
    bg=Image.new('RGBA',im.size,(110,110,115,255)); bg.alpha_composite(im); S.paste(bg,(i*W,40))
    ImageDraw.Draw(S).text((i*W+12,12),l,fill=(255,255,255,255))
S.convert('RGB').save(out)
