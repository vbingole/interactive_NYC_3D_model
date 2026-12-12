from PIL import Image,ImageDraw,ImageFont
S=3
a=Image.new('RGBA',(S*560,S*220),(0,0,0,0));d=ImageDraw.Draw(a)
def font(size,weight=1):return ImageFont.truetype('/System/Library/Fonts/HelveticaNeue.ttc',size*S,index=weight)
def letters(x,y,msg,size,track,ink,weight):
 f=font(size,weight);x*=S
 for c in msg:
  d.text((x,y*S),c,fill=ink,font=f,anchor='ls');x+=d.textlength(c,font=f)+track*S
 return x/S
white='#f6f6f4'
x=letters(2,108,'Spring St',78,-2,white,1)
u=(x+55)*S; v=79*S; r=S*34
d.ellipse((u-r,v-r,u+r,v+r),'#00985d')
ft=font(48);l,t,ri,b=d.textbbox((0,0),'6',font=ft)
d.text((u-(l+ri)/2,v-(t+b)/2),'6',font=ft,fill=white)
d.rectangle((6*S,9*S,u+r,13*S),white)
letters(6,172,'SOHO, MANHATTAN',21,4,'#c3cdd5',10)
a.resize((560,220),Image.Resampling.LANCZOS).save('type.png')
