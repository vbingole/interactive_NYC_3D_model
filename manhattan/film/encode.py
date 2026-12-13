"""Create title graphics, composite, mix and export the GitHub edition."""
from pathlib import Path
import subprocess as sp
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFont

os.chdir(Path(__file__).resolve().parent)
if not all(Path(f'build/frames/{n:04d}.jpg').is_file() for n in range(720)):
    raise SystemExit('Complete the 720-frame render before encoding.')
target=Path('../../media/Manhattan-City-in-Motion')
target.parent.mkdir(exist_ok=True)
ivory='#fffdf4'
gold='#ffd58c'

def card(i,label):
    w,h=[(1180,520),(1920,1080),(1040,310)][0 if i==0 else 1 if i==630 else 2]
    y,x=np.ogrid[0:h,0:w]
    if i==630:
        alpha=80+110*(y/h)**2+np.zeros_like(x)
    else:
        alpha=215*np.minimum(1,(y/h)**1.6*1.38)*np.clip(1.8-1.85*x/w,0,1)**1.3
    bg=Image.new('RGBA',(w,h),(2,8,17))
    bg.putalpha(Image.fromarray(alpha.astype('uint8')))
    art=Image.new('RGBA',(2*w,2*h))
    draw=ImageDraw.Draw(art)
    def type_line(txt,x,y,size,gap=0,color=ivory,serif=False,center=False):
        font=ImageFont.truetype('Baskerville.ttc' if serif else 'HelveticaNeue.ttc',size*2,index=0 if serif else 10)
        chars=list(txt) if gap else [txt]
        widths=[font.getlength(c)+2*gap for c in chars]
        off=2*x-(sum(widths)-2*gap)/2 if center else 2*x
        for c,d in zip(chars,widths):
            draw.text((round(off),y*2),c,font=font,fill=color,anchor='ls')
            off+=d
    if i==0:
        type_line('Manhattan',98,367,160,serif=True)
        draw.rectangle((220,850,360,855),fill=gold)
        type_line('CITY IN MOTION',206,436,28,9,gold)
    elif i==630:
        type_line('Manhattan',960,531,164,serif=True,center=True)
        type_line('AN INTERACTIVE 3D CITY',960,610,28,8,gold,center=True)
        type_line('Map data © OpenStreetMap contributors  ·  openstreetmap.org/copyright      /      Transit data from MTA',960,1010,23,center=True)
    else:
        if i==390:
            draw.ellipse((204,327,344,467),fill='#00933c')
            type_line('6',137,215,47,center=True)
        else:
            draw.rectangle((208,394,318,400),fill=gold)
        type_line(label.upper(),198 if i==390 else 184,211,34,5)
    bg.alpha_composite(art.resize((w,h),Image.Resampling.LANCZOS))
    bg.save(f'build/title{i}.png')

titles=[(0,90,'Manhattan'),(90,150,'Statue of Liberty'),(150,210,'Brooklyn Bridge'),
        (210,270,'Washington Square Arch'),(270,360,'Spring St  /  SoHo'),
        (390,450,'Spring St  /  Uptown'),(510,570,'Central Park'),
        (570,630,'Empire State Building'),(630,720,'Manhattan')]
cmd=['ffmpeg','-hide_banner','-loglevel','error','-stats','-y','-framerate','24','-i','build/frames/%04d.jpg','-i','build/score.wav']
filters=['[0:v]scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p,eq=gamma=1.035:saturation=1.09[base0]']
for j,(a,b,label) in enumerate(titles):
    card(a,label)
    intro=15 if a in (0,630) else 6
    length=b-a
    cmd+=['-loop','1','-framerate','24','-t',str(length/24),'-i',f'build/title{a}.png']
    fadeout=f',fade=t=out:s={length-9}:n=8:alpha=1' if a!=630 else ''
    filters.append(f'[{j+2}:v]format=rgba,fade=t=in:s=1:n={intro}:alpha=1{fadeout},setpts=PTS-STARTPTS+{a}[t{j}]')
    filters.append(f"[base{j}][t{j}]overlay=x=0:y='H-h+16*pow(max(0,1-(t-{a/24})/{intro/24}),2)':eof_action=pass:repeatlast=0[base{j+1}]")
filters.append(f'[base{len(titles)}]fade=in:s=0:n=10,fade=out:s=702:n=17[film]')
cmd+=['-filter_complex',';'.join(filters),'-map','[film]','-map','1:a','-af','volume=-1.1dB',
      '-c:v','libx264','-crf','16','-preset','fast','-threads','6','-maxrate','15M','-bufsize','24M',
      '-pix_fmt','yuv420p','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709',
      '-c:a','aac','-b:a','192k','-ar','48000','-movflags','+faststart','-t','30',
      '-metadata','title=Manhattan · City in Motion',str(target.with_suffix('.mp4'))]
sp.run(cmd,check=True)
sp.run(['ffmpeg','-y','-loglevel','error','-ss','1.75','-i',str(target.with_suffix('.mp4')),
        '-frames:v','1','-q:v','2',str(target.with_suffix('.jpg'))],check=True)
