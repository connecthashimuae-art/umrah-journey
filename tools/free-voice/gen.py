import sys,json,re,os,wave,numpy as np
S=sys.argv[1];sys.path.insert(0,S);sys.stdout.reconfigure(encoding='utf8')
import g2p
from piper_tts import PiperVoice,SynthesisConfig
v=PiperVoice.load(S+'/voice/clartts.onnx',include_alignments=True);T=json.load(open(sys.argv[2],encoding='utf8'));R=22050
os.makedirs(S+'/out',exist_ok=True);cfg=SynthesisConfig(length_scale=1.2);m=v.config.phoneme_id_map;tot=0
def one(words):
    ids=[m['^'][0],m['_'][0]];own=[-1,-1]
    for k,w in enumerate(words):
        for ch in (' ' if k else '')+w:
            for x in m[ch]: ids+= [x,m['_'][0]];own+=[(k-.5) if ch==' ' else k]*2
    ids+=[m['.'][0],m['_'][0],m['$'][0]];own+=[len(words)]*3
    a,n=v.phoneme_ids_to_audio(ids,cfg,include_alignments=True);assert len(n)==len(ids)
    e=np.concatenate([[0],np.cumsum(n)])/R;sp=[]
    for k in range(len(words)):
        ix=[j for j,o in enumerate(own) if o==k];sp.append([float(e[ix[0]]),float(e[ix[-1]+1])])
    return a,sp
for i in [x for x in T if re.match(sys.argv[3],x)]:
    t=g2p.tokens(i,T[i]);b=g2p.breaks(t);s=g2p.spell(t,b);au=[np.zeros(int(R*.05))];times=[None]*len(t);off=.05;ch=[]
    for k in range(len(t)):
        if s[k]: ch.append(k)
        if ch and (k in b or k==len(t)-1):
            a,sp=one([g2p.phon(s[x]) for x in ch]);a=a/max(1e-6,np.abs(a).max())*.8
            for x,(p,q) in zip(ch,sp): times[x]=[round(off+p,3),round(off+q,3)]
            au+=[a,np.zeros(int(R*.3))];off+=len(a)/R+int(R*.3)/R;ch=[]
    a=np.concatenate(au);tot+=len(a)/R
    with wave.open(f'{S}/out/{i}.wav','wb') as w: w.setnchannels(1);w.setsampwidth(2);w.setframerate(R);w.writeframes((a*32767).astype('<i2').tobytes())
    json.dump(times,open(f'{S}/out/{i}.json','w'))
    print(i,'words',sum(x is not None for x in times),'sec',round(len(a)/R,1))
print('minutes',round(tot/60,1))
