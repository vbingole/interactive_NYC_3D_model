from PIL import Image,ImageDraw,ImageFont,ImageFilter
import numpy as np,random as R,math,io,base64,json
R.seed(16);np.random.seed(8)
S=512; ids=[]
def noise(n):
 a=np.random.normal(0,1,(n,n)).astype('f')
 return np.array(Image.fromarray(a).resize((S,S),Image.Resampling.BICUBIC))[:,:,None]
def new(c):
 global img,d
 img=Image.new('RGB',(S,S),c);d=ImageDraw.Draw(img)
def save(detail=0):
 global img
 if detail:
  a=np.asarray(img).astype('f')
  a+=(noise(512)*.95+noise(140)*.52+noise(36)*.44+noise(9)*.6)*detail
  img=Image.fromarray(np.uint8(np.clip(a,0,255)))
 f=io.BytesIO();img.save(f,'JPEG',quality=91,subsampling=0)
 ids.append('data:image/jpeg;base64,'+base64.b64encode(f.getvalue()).decode())
def txt(t,b,c='white',font='Arial Bold'):
 x,y,w,h=b;ft=ImageFont.truetype('/System/Library/Fonts/Supplemental/'+font+'.ttf',110)
 l,u,r,v=ft.getbbox(t); im=Image.new('L',(r-l,v-u));ImageDraw.Draw(im).text((-l,-u),t,255,font=ft)
 img.paste(c,(x,y,x+w,y+h),im.resize((w,h),Image.Resampling.LANCZOS))
def grey(v):return (v,v,v)
box=lambda *args:d.rectangle(args[:4],args[4])
new('#939393');save(33) #0 asphalt
new('#b7b7b7')
for j in range(32):
 for i in range(-1,11):
  x=round(i*51.2)+(j%2)*25;y=j*16;v=R.randint(78,166)
  box(x,y,x+49,y+14,grey(63)); box(x+1,y+2,x+49,y+14,grey(v));d.line((x+1,y+14,x+49,y+14),grey(v+27))
save(15) #1
new('#484848')
for i in range(4):
 for j in range(4):
  x=i*128;y=j*128;box(x+1,y+1,x+127,y+127,grey(R.randint(139,176)))
for i in range(900):
 x=R.randrange(512);y=R.randrange(512);d.ellipse((x,y,x+1,y+1),grey(R.randrange(80,152)))
save(13) #2
new('#545454')
for j in range(20):
 for i in range(-1,11):
  x=round((i+j%2/2)*51.2);y=round(j*25.6)
  box(x+1,y+1,x+50,y+24,grey(R.randrange(190,227)))
  d.line((x+2,y+1,x+50,y+1),'#ffffff',2)
save(4) #3
new('#8b8b8b')
for i in range(180):
 x=R.randrange(512);y=R.randrange(512);d.line((x,y,x+R.randrange(-40,40),y+R.randrange(140)),grey(R.randrange(70,150)),R.randrange(1,6))
save(23) #4
# interiors
for i in range(8): # 5..12
 c=[(255,183,102),(255,214,154),(238,137,64),(170,212,239),(255,201,125),(108,157,189),(247,188,118),(255,222,171)][i]
 def m(k):return tuple(min(255,int(v*k)) for v in c)
 new(m(.45));box(0,82,511,511,m(.8));d.polygon([(0,0),(80,82),(80,480),(0,512)],m(.43))
 x=R.randrange(100,410)
 d.line((x,0,x,112),m(.26),4);d.ellipse((x-38,90,x+38,126),m(1.6))
 yy,xx=np.mgrid[:S,:S];a=np.asarray(img)+np.array(c)[None,None,:]*np.exp(-((xx-x)**2+(yy-135)**2)/30550)[:,:,None]*.74
 img=Image.fromarray(a.clip(0,255).astype('uint8'));d=ImageDraw.Draw(img)
 box(108,222,220,300,m(.24));box(115,230,213,291,m(.65))
 for j in range(10):
  u=R.randrange(490);box(u,R.randrange(365,481),u+R.randrange(20,180),511,m(R.uniform(.13,.49)))
 for x in range(0,512,11):
  if x < [60,150,0,40,210,60,40,0][i] or x>R.randrange(410,466):box(x,0,x+10,511,m(R.uniform(.2,.65)))
 for y in range(0,[115,220,55,332,10,410,170,480][i],14):
  box(0,y,512,y+10,m(.64+y/1600));box(0,y+11,512,y+13,m(.3))
 img=img.filter(ImageFilter.GaussianBlur(2));save(4)
for i,(color,title,ink,font) in enumerate([('#821416','SPRING ST  PIZZA','#fff7c7','Impact'),('#12242a','LUNA   COFFEE','#fff5d2','Georgia Bold'),('#f5c872','DELI  &  GROCERY','#a61a0b','Arial Black'),('#194537','PHARMACY','#efffff','Arial Bold'),('#080d12','Spring St','#fafafa','Arial Bold'),('#111820','Subway','#ffffff','Arial Bold'),('#125335','Lafayette St','white','Arial Bold'),('#185536','Spring St','white','Arial Bold'),('#13171d','6  UPTOWN','#ff9933','Arial Bold'),('#ffd596','TAXI','#101018','Arial Black'),('#0b1721','NYC   T','#0a1015','Arial Bold')]): #13..23
 new(color);box(0,13,512,21,ink);box(0,491,512,498,ink)
 txt(title,(24,112,464 if i!=5 else 345,278),ink,font)
 if i==5:
  d.ellipse((387,54,500,465),'#009c55');txt('6',(414,115,60,265))
 save(1)
new('#009c50');txt('6',(104,50,304,412));save() #24
for i in range(4): #25..28 detailed shops
 new(['#ffbe77','#ffd398','#ffebbb','#ccf1ec'][i])
 for y in range(35,500,58):
  for x in range(0,512,15):
   box(x,y+R.randrange(7,35),x+12,y+54,R.choice(['#904332','#d88b49','#82362d','#a8925e','#e4c99a','#566e70','#402e2f','#8b9228']))
   box(x+1,y+31,x+11,y+41,'#dac19c')
  box(0,y+50,511,y+56,'#563d30')
 box(0,0,512,76,'#664631')
 for x in (70,250,430):
  d.line((x,0,x,90),'#17181d',4);d.ellipse((x-24,69,x+24,112),'#fffce2')
  box(x-56,19,x+56,32,'#fffcea')
 if i in (0,1):
  box(0,145,511,320,'#251e1b');txt('PIZZA' if not i else 'ESPRESSO',(22,162,460,67),'#ffe596','Georgia Bold')
  for j in range(35):
   x=R.randrange(490);y=R.randrange(238,315);box(x,y,x+24,y+1,'#dfd1bc')
 box(0,412,511,511,'#463937')
 for x in range(0,512,61):box(x,423,x+55,496,'#9b6147')
 img=img.filter(ImageFilter.GaussianBlur(1.8));save(4)
for i in range(2): #29..30
 new('#fff5cc');box(0,0,511,58,'#83867e');box(0,13,511,30,'white');box(24,90,490,292,'#aebed1');box(40,106,474,280,'#223039');box(0,379,512,511,'#6596bf')
 for x in ([95,277,363] if not i else [205]):
  v=R.choice(['#413334','#645045','#1c2734']);d.ellipse((x,207,x+72,304),v);d.rounded_rectangle((x-47,300,x+118,541),55,v)
 for x in [72,423]:box(x,0,x+8,511,'#d0c4a9')
 img=img.filter(ImageFilter.GaussianBlur(3));save()
new('#f8ac2b');d.ellipse((75,75,437,437),'#18191c');txt('T',(142,131,229,254),'#ffbb2e','Arial Black');save()
for i in range(2):
 new(['#bc3122','#096389'][i]);d.ellipse((-134,188,657,927),['#ef8e39','#20a69b'][i]);txt(['JAZZ','MoMA'][i],(25,22,460,124),'#fff8dc','Arial Black');txt(['NYC','NEW YORK'][i],(37,451,255,31))
 for n in range(8):d.line((R.randrange(495),186,R.randrange(490),430),'#111a28',11)
 save()
# leaf sprays, red channel stores opacity
new('black')
for j in range(60):
 a=R.uniform(0,6.28);l=R.uniform(55,224)
 x=256+l*math.cos(a);y=256+l*math.sin(a)
 d.line((256,256,x,y),(255,87,65),3)
 for i in range(16):
  ax=x+R.gauss(0,25);ay=y+R.gauss(0,25);ang=a+R.uniform(-1.7,1.7);h=R.uniform(11,26);w=R.uniform(.22,.6)*h
  u=math.cos(ang);v=math.sin(ang)
  d.polygon([(ax+u*h,ay+v*h),(ax+v*w,ay-u*w),(ax-u*h,ay-v*h),(ax-v*w,ay+u*w)],(255,R.randint(80,250),0))
save()
new('#0758b6');txt('MTA',(40,119,432,287),'#ffffff','Arial Black');save()
new('#fffdf4')
for i in range(7):box(0,i*78,511,i*78+38,'#aa1726')
box(0,0,209,275,'#19386b')
for i in range(6):
 for j in range(5):box(i*34+13,j*54+20,i*34+21,j*54+33,'#ffffff')
save()
new('#231914');txt('OPEN',(35,85,443,348),'#ff532c','Arial Bold');save()
# Faded painted lettering on the old mill. Coverage channel lets the brick show through.
new('black')
txt('SOHO',(15,39,482,266),'white','Impact')
txt('TEXTILE CO.',(20,339,472,105),'white','Arial Narrow Bold')
box(18,318,492,325,'white');box(18,462,492,468,'white')
a=np.asarray(img).astype('f')
a*=np.clip(.71+noise(24)*.17+noise(128)*.18+noise(512)*.29,0,1)
img=Image.fromarray(a.astype('uint8'));save() #38
for i,word in enumerate(['PIZZA','DELI']): #39,40
 new(['#3f090a','#092923'][i]); edge=['#ff2b12','#17f49c'][i]
 d.rounded_rectangle((19,4,493,508),23,outline=edge,width=8)
 for j,l in enumerate(word):
  h=466//len(word)
  txt(l,(107,27+j*h,288,h-12),'#fff2ca','Arial Black')
 bloom=img.filter(ImageFilter.GaussianBlur(13))
 a=np.array(img).astype(float)+np.array(bloom)*[2.45,.23,.08] if not i else np.array(img).astype(float)+np.array(bloom)*[.08,1.8,1.25]
 img=Image.fromarray(a.clip(0,255).astype('uint8'));save()
new('#efe7c1')
for j in range(6):
 box(9+j*6,26+j*13,503-j*6,486-j*13,['#34575c','#cf9246','#182b37','#3e776c','#ede3ba','#1b3547'][j])
txt('SPRING ST',(57,162,399,191),'#fff4d4','Georgia Bold')
for x in range(0,512,5):d.line((x,0,x,511),'#545652',1)
for y in range(0,512,15):d.line((0,y,511,y),'#525c59',1)
save(9) #41
new('#0c1012');box(0,13,512,21,'white');txt('Exit',(16,71,104,228),'#ff4326');txt('Spring St',(142,81,271,205));txt('→',(423,75,72,201),'white','Arial');txt('Lafayette Street',(143,339,252,114))
save() #42
new('#111315');box(0,20,512,34,'white');d.ellipse((10,73,100,462),'#009952');txt('6',(35,125,39,277));txt('Uptown & The Bronx',(118,115,380,255));save() #43
new('#fbca39');box(0,24,512,199,'#ba241b');txt('HOT DOGS',(9,56,494,110),'#fffacf','Arial Black');txt('PRETZELS   •   SODA',(17,393,478,83),'#192345','Arial Black')
for j in range(3):
 x=12+j*166;d.rounded_rectangle((x,247,x+149,355),45,'#ed8b32');d.rounded_rectangle((x+5,270,x+144,330),29,'#af4521');d.line([(x+14+y*12,298+int(math.sin(y*2.3)*14)) for y in range(11)],'#ffeb61',9)
save() #44
new('#f1f3eb');box(0,0,512,239,'#bd2412');txt('NO STANDING',(18,40,476,75),'#fffdf3','Arial Black');txt('Anytime',(75,147,362,59));txt('COMMERCIAL',(25,282,462,56),'#175137');txt('VEHICLES ONLY',(23,356,467,57),'#175137');txt('8am – 6pm',(88,445,338,44),'#175137');save() #45
new('#111516');box(5,12,507,499,'#e5e5db');box(12,30,500,481,'#121515');d.polygon([(22,254),(128,58),(128,116),(486,116),(486,390),(128,390),(128,447)],'#fdfdf5');txt('ONE WAY',(133,150,330,204),'#0c0f13','Arial Black');save() #46
new('#181b1d');txt('NYC',(34,65,443,236),'#ffb226','Arial Black');txt('TAXI',(51,335,410,117),'#ffb226','Arial Bold');save() #47
new('#185588');txt('bike',(76,184,367,163),'white','Arial Bold');d.arc((122,74,383,315),194,345,'#fe4225',21);save() #48
for walk in [False,True]:
 new('#0c1117')
 if walk:
  d.ellipse((242,32,323,113),'white')
  for a in [[(141,264),(158,184),(250,141),(303,189),(367,243)],[(250,141),(222,262),(302,321),(342,449)],[(221,262),(186,372),(111,443)]]:d.line(a,'#fff3db',48,joint='curve')
 else:
  for j in range(4):d.rounded_rectangle((134+65*j,55+abs(j-1)*28,186+65*j,326),19,'#ff4916')
  d.rounded_rectangle((134,236,381,446),70,'#ff4916')
  d.line((77,214,169,382),'#ff4916',54)
 save() #49,50
new('#07263c');txt('THE DAILY',(18,39,477,110),'#ebede7','Georgia Bold');box(19,173,493,485,'#efe6d2');txt('NEW YORK',(32,189,449,73),'#282427','Impact')
for i in range(4):
 for j in range(13):box(35+i*113,283+j*15,136+i*113,286+j*15,'#4b4945')
save() #51
new('#1b1612');txt('CANAL ST',(18,88,474,161),'#ffb447','Arial Bold');txt('NEXT STOP',(122,303,274,105),'#ffc877','Arial Bold');save() #52
# mixed seating and strap hangers seen through the glass
for k in range(6):
 new('#e5d9b8')
 box(0,0,512,81,'#7c8481');box(0,24,512,41,'#fffce6');box(0,63,512,81,'#c6c9c5')
 for j in range(2):
  x=14+j*256;box(x,99,x+232,305,'#555a5f');box(x+9,111,x+223,294,'#243242')
  box(x+24,138,x+190,151,'#798781')
 box(0,363,512,511,'#5597b3')
 for j in range([3,1,0,2,3,2][k]):
  x=[73,268,428][j]+R.randrange(-36,22); y=R.randint(90,144) if (j+k)%3==0 else R.randint(215,305)
  col=R.choice(['#42505a','#282c37','#714436','#b58d63','#28394f'])
  d.rounded_rectangle((x-79,y+94,x+79,y+411),60,col)
  d.ellipse((x-43,y,x+40,y+109),R.choice(['#bc8d6d','#6e4636','#d8a485']))
  d.pieslice((x-49,y-9,x+44,y+92),130,376,'#292225')
  if j%2==0:d.ellipse((x-49,y+28,x+16,y+107),'#271f1e')
 for x in [21,378]:box(x,0,x+11,511,'#a0a59f');box(x+4,0,x+6,511,'#e4e6d1')
 img=img.filter(ImageFilter.GaussianBlur(3.2)); save(2)
print(len(ids))
# Late-night interiors: cafe pendants, slatted blinds, tables and silhouettes.
for n in range(5):
 new('#dba064')
 box(0,0,511,113,'#55362a')
 for j in range(13):
  x=40*j; box(x,2,x+2,510,'#855134')
 for j in range(18):
  y=j*6;box(0,y,511,y+2,'#302623')
 if n%2==0:
  box(75,140,420,284,'#54372b');box(85,147,410,276,'#dcba86')
  for j in range(11):
   x=R.randrange(90,365);y=R.randrange(153,249)
   d.ellipse((x,y,x+R.randrange(5,43),y+R.randrange(7,26)),R.choice(['#925741','#543936','#915330','#c07a45']))
 else:
  for j in range(3):
   y=175+45*j;box(0,y,510,y+6,'#231415')
   for x in range(15,490,38):
    box(x,y-R.randrange(15,37),x+27,y-2,R.choice(['#ac3925','#e8e2cb','#493524','#568475']))
 for x in range(65,512,180):
  y=R.randrange(94,162);d.line((x,0,x,y),'#271a1b',6)
  d.ellipse((x-34,y-5,x+34,y+24),'#ffe8b3');d.polygon([(x-15,y-34),(x+15,y-34),(x+48,y+6),(x-48,y+6)],'#271d19')
 box(0,303,512,511,'#593529')
 for x in range(0,500,96):box(x,317,x+88,465,'#7e4f38')
 for x in ([118,332] if n%2==0 else [295]):
  y=R.randrange(194,274);c=R.choice(['#2b2929','#372926','#452d26'])
  d.rounded_rectangle((x-67,y+66,x+62,545),51,c);d.ellipse((x-40,y,x+38,y+92),c)
 box(0,357,511,371,'#271b19')
 a=np.asarray(img)+np.array([142,104,51])[None,None,:]*np.exp(-((xx-229)**2+(yy-154)**2)/25864)[:,:,None]
 img=Image.fromarray(a.clip(0,255).astype('uint8')).filter(ImageFilter.GaussianBlur(3.4));save(3)
from pathlib import Path
out=Path(__file__).resolve().parent.parent/'build'/'assets.js'
out.parent.mkdir(exist_ok=True)
out.write_text('const sources='+json.dumps(ids)+';\n')
print(len(ids), 'textures written to', out)
