from pathlib import Path
import json,subprocess,sys
p=Path(sys.argv[1])
verify=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-show_format','-of','json',str(p)]))
v,a=verify['streams']
print([(k,v[k]) for k in ('width','height','codec_name','pix_fmt','duration','nb_frames','avg_frame_rate')])
print([(k,a[k]) for k in ('sample_rate','codec_name','duration','channels')])
print(p.name,round(p.stat().st_size/1e6,2),'MB')
assert v['codec_name']=='h264' and a['codec_name']=='aac' and v['nb_frames']=='684'
assert abs(float(a['duration'])-28.5)<.06 and abs(float(v['duration'])-28.5)<.001
assert 0 < p.read_bytes().find(b'moov') < p.read_bytes().find(b'mdat')
subprocess.run(['ffmpeg','-nostdin','-v','error','-xerror','-i',str(p),'-f','null','-'],check=True)
