# Turns fully vowelled Arabic into sounds, one entry per written word.
import re
F,D,K,SH,SK,DG='\u064e','\u064f','\u0650','\u0651','\u0652','\u0670'
TN={'\u064b':F,'\u064c':D,'\u064d':K}
V=F+D+K+''.join(TN)+SK+DG
PUNCT=re.compile(r'[^\u0621-\u0652\u0670\u0671\u0653]')
def clean(w):
    w=PUNCT.sub('',w).replace('\u0640','').replace('\u0671','ا')
    w=re.sub('^ا'+F+'ل','ال',w); w=re.sub('الِا','الِ',w)
    w=re.sub('([%s])%s'%(V,SH),SH+r'\1',w)              # shadda first
    w=w.replace('يٰسٓ','يَاسِين').replace('طٰهٰ','طَاهَا')
    w=re.sub(F+'?'+DG+'[اى]?',F+'ا',w)
    w=re.sub('[اى]\u064b','\u064b',w); w=re.sub('\u064b[اى]','\u064b',w)
    w=re.sub('([%s%s])وا$'%(D,''),r'\1و',w) if w.endswith(D+'وا') else w
    return w
def wasl(w): return bool(re.match('ا(?![%s%s])'%(V,SH),w))
def inner(w):  # connecting alif after a joined prefix (wa-, fa-, bi-, ka-)
    m=re.match('^((?:[وفبك][%s])+)ا(.*)$'%(F+K),w)
    if not m: return w
    p,r=m.groups()
    if r.startswith('ل'+K) or r[:2] in('ل'+SH,'ت'+SH): return p+r
    if re.match('ل[^%s%s]'%(V,SH),r) and SH in r[1:3]: return p+r[1:]   # sun letter or Allah
    if re.match('.%s'%SK,r): return p+r
    return w
def start(w):  # spoken after a pause
    r=w[1:]
    if re.match('ل[^%s%s]'%(V,SH),r) and SH in r[1:3]: return 'أ'+F+r[1:]
    if r.startswith('ل'+SK) or r.startswith('ل'+K): return 'أ'+F+r
    if re.match('.%s.%s?%s'%(SK,SH,D),r): return 'أ'+D+r
    return 'إ'+K+r
def joined(w):
    r=w[1:]
    return r[1:] if re.match('ل[^%s%s]'%(V,SH),r) and SH in r[1:3] else r
def stop(w):   # spoken before a pause
    w=re.sub('ة[%s]?$'%V,'ه'+SK,w)
    w=re.sub('\u064b$',F+'ا',w)
    return re.sub('[%s]$'%(F+D+K+'\u064c\u064d'),'',w)
def spell(tokens,brk):
    """tokens: written words; brk: indexes after which the voice pauses. Returns spoken spellings (None for punctuation)."""
    o=[clean(t) or None for t in tokens]; ix=[i for i,x in enumerate(o) if x]
    for n,i in enumerate(ix):
        w=inner(o[i]); first=n==0 or any(b in brk for b in range(ix[n-1],i))
        if wasl(w):
            if first: w=start(w)
            else:
                w=joined(w); p=o[ix[n-1]]
                if re.search(F+'[اى]$',p) : p=p[:-1]
                elif re.search(K+'ي$',p) or re.search(D+'و$',p): p=p[:-1]
                elif p.endswith(SK): p=p[:-1]+K
                elif p[-1] in TN: p=p[:-1]+TN[p[-1]]+'ن'+K
                o[ix[n-1]]=p
        o[i]=w
    for n,i in enumerate(ix):
        if n==len(ix)-1 or any(b in brk for b in range(i,ix[n+1])): o[i]=stop(o[i])
    return o
def breaks(tokens):
    b=set()
    for i,t in enumerate(tokens):
        if re.search(r'[،,.:()«»]$',t): b.add(i)
        if i and re.match('^\\(?اللّٰهُمَّ',t): b.add(i-1)
        p=tokens[i-1] if i else ''
        if p.startswith('أَكْبَرُ') and t.startswith('اللّٰهُ'): b.add(i-1)
        if t=='لَا' and i and i+1<len(tokens) and tokens[i+1].startswith('إِلٰهَ') and p!='أَنْ': b.add(i-1)
    return b
C=dict(zip('بتثجحخدذرزسشصضطظعغفقكلمنه',['b','t','θ','dʒ','ħ','χ','d','ð','r','z','s','ʃ','s̪','dˤ','t̪','ð','ʕ','ɣ','f','q','k','l','m','n','h']))
for h in 'ءأإؤئ': C[h]='ʔ'
C['ة']='t'
def units(w):
    """[(consonant, doubled, vowel, long)]"""
    w=w.replace('آ','أ'+F+'ا'); o=[];i=0
    while i<len(w):
        c=w[i];i+=1
        dbl=i<len(w) and w[i]==SH; i+=dbl
        v='';L=False
        if i<len(w) and w[i] in V: v=w[i];i+=1
        nx=w[i] if i<len(w) else ''; nn=w[i+1] if i+1<len(w) else ''
        if v==F and nx and nx in 'اى': L=True;i+=1
        elif v==K and nx in('ي','ى') and nx and (not nn or nn not in V+SH or nn==SK) : L=True;i+=1+(nn==SK)
        elif v==D and nx=='و' and (not nn or nn not in V+SH or nn==SK): L=True;i+=1+(nn==SK)
        if c in 'اى': raise ValueError('loose alif in '+w)
        if c not in C and c not in 'وي': raise ValueError('letter '+repr(c)+' in '+w)
        o.append((c,dbl,v,L))
    return o
VW={F:'a',D:'u',K:'i',SK:'','':'','\u064b':'an','\u064c':'un','\u064d':'in'}
def phon(w):
    u=units(w); n=len(u)
    nuc=[k for k,x in enumerate(u) if VW[x[2]]]
    def heavy(a):   # syllable starting at nucleus a
        b=a+1
        return u[a][3] or len(VW[u[a][2]])>1 or (b<n and (u[b][1] or not VW[u[b][2]]))
    st=None
    if nuc:
        tail=n-1-nuc[-1]
        if len(nuc)==1 or tail>=2 or (tail==1 and (u[nuc[-1]][3] or u[-1][1])): st=nuc[-1]
        elif heavy(nuc[-2]) or len(nuc)==2: st=nuc[-2]
        else: st=nuc[-3]
    s='';last=''
    for k,(c,dbl,v,L) in enumerate(u):
        x=VW[v]
        if c in 'وي':
            g,vv=('w','u') if c=='و' else ('j','i')
            if dbl: t=(s and s[-1]==vv and 'ː') or vv+'ː'
            elif last in('a','i','u') : t='ː' if last==vv and x else vv
            else: t=g if x else vv
            if dbl and not s: t=g
        else:
            p=C[c]
            t=p if not dbl else (p+'ː' if c in 'بتجدصطقكءأإؤئ' else p+p)
            if dbl and not s: t=p+p if c not in 'بتجدصطقكءأإؤئ' else p+'ː'
        s+=t
        if x:
            if k==st: s+='ˈ'
            s+=x[0]+('.' if c in 'صضطظ' else '')+('ː' if L else '')+x[1:]
            last='' if L or len(x)>1 else x
        else: last=''
    return s

# The last lines of madinah-06 are printed without vowel marks. They are Quran 2:201, 3:8, 14:41 and 37:180-182.
VOWELS={'madinah-06':{119:'وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ، رَبَّنَا لَا تُزِغْ قُلُوبَنَا بَعْدَ إِذْ هَدَيْتَنَا وَهَبْ لَنَا مِنْ لَدُنْكَ رَحْمَةً إِنَّكَ أَنْتَ الْوَهَّابُ',141:'رَبِّ اغْفِرْ لِي وَلِوَالِدَيَّ وَلِلْمُؤْمِنِينَ يَوْمَ يَقُومُ الْحِسَابُ. سُبْحَانَ رَبِّكَ رَبِّ الْعِزَّةِ عَمَّا يَصِفُونَ',156:'وَسَلَامٌ عَلَى الْمُرْسَلِينَ وَالْحَمْدُ لِلّٰهِ رَبِّ الْعَالَمِينَ.'}}
def tokens(id,text):
    t=text.split()
    for at,words in VOWELS.get(id,{}).items():
        for k,w in enumerate(words.split()):
            bare=lambda x:re.sub('[^ء-ي]','',x)
            if bare(t[at+k])!=bare(w): raise ValueError((t[at+k],w))
            t[at+k]=w
    return t
