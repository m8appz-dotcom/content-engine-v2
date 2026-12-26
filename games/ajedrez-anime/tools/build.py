"""Construye los módulos JS de personajes. uso: build.py [vista ...]"""
import cv2,numpy as np,sys,os,json,time
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); cv2.setNumThreads(1)
import trace2 as T
from scipy import ndimage as ndi
V={ # vista: (id, detalle)
'wP.front':'4719c615','wP.q':'8e9a0e1e','wP.side':'a704ddc5','wP.back':'83dc54c2','wN.front':'e3363ab4','wN.q':'b587006f','wN.side':'df0f0054','wN.back':'4b4106eb',
'wB.front':'c09b9079','wB.q':'75db5643','wB.side':'6de60425','wB.back':'30596b8c','wR.front':'2be7e38f','wR.q':'a3a239af','wR.side':'c6a557f5','wR.back':'1deb6b21',
'wQ.front':'54526504','wQ.q':'fa94614b','wQ.side':'6007ddaa','wQ.back':'11c27bf7','wK.front':'1d29df5b','wK.q':'987dfc09','wK.side':'3fbe7476','wK.back':'920f694a',
'bP.side':'44aeb7af','bP.back':'c5d2afa5','bN.front':'534e3d7f','bB.front':'725eecd5','bB.q':'a5df01a8','bR.front':'47b0690d','bR.q':'fb3bd8fb','bR.alt':'af10b39f',
'bQ.front':'d9739007','bQ.q':'a4068148','bQ.side':'8beed243','bQ.back':'751b369c','bK.front':'ee39c134','bK.q':'9ff5b3d6','bK.side':'5e5b7511','bK.back':'31b90c61',
'bR.back':'bRback','bR.side':'bRside2','bB.side':'bBside','bB.back':'bBback','bN.q':'bN34','bN.side':'bNside','bN.back':'bNback','bP.front':'bPfront','bP.q':'bP34'}
WHITE={'bRback':'1deb6b21','bRside2':'c6a557f5','bBside':'6de60425','bBback':'30596b8c','bN34':'b587006f','bNside':'df0f0054','bNback':'4b4106eb','bPfront':'4719c615','bP34':'8e9a0e1e'}
T.LOD['mid']=dict(K=26,merge=6.5,minarea=64,tol=1.6,itol=1.2,amin=22)
P=lambda *a:[a]
RIG={
'P':[('legF',P((450,735),(480,735),(478,860),(470,930),(440,1060),(508,1115),(500,1122),(430,1110),(405,1060),(432,945),(440,850))),
     ('legN',P((335,735),(450,735),(442,850),(430,942),(410,960),(399,1065),(475,1165),(325,1170),(325,1060),(330,900),(315,850))),
     ('weapon',P((560,85),(630,85),(632,262),(599,330),(575,600),(541,1100),(550,1168),(503,1168),(507,1095),(559,330),(555,262))),
     ('arm',P((352,452),(440,445),(455,495),(535,498),(548,476),(602,476),(604,547),(520,552),(455,560),(430,552),(395,545),(360,500)))],
'N':[('legHF',P((235,862),(315,850),(300,920),(265,980),(265,1090),(315,1145),(255,1148),(240,1080),(210,980),(205,950),(232,905))),
     ('legFF',P((565,892),(630,860),(618,930),(602,1000),(602,1110),(634,1170),(568,1168),(566,1080),(556,950))),
     ('legHN',P((128,820),(170,800),(235,862),(202,930),(178,1000),(168,1110),(190,1172),(122,1172),(116,1100),(114,960))),
     ('legFN',P((493,862),(562,862),(562,950),(550,1010),(547,1120),(570,1198),(498,1198),(496,1110),(490,1000))),
     ('weapon',P((555,45),(577,215),(554,250),(554,395),(570,445),(525,457),(526,478),(510,545),(468,940),(466,985),(447,1034),(433,1000),(436,960),(485,545),(494,470),(494,452),(455,440),(490,395),(516,250),(503,215),(525,100))),
     ('hand',P((383,490),(395,476),(470,466),(500,462),(534,465),(536,490),(505,515),(470,515),(395,524),(383,512)))],
'B':[('legF',P((452,850),(480,842),(485,900),(467,930),(452,1055),(528,1115),(520,1127),(428,1122),(410,1080),(432,935),(452,885))),
     ('legN',P((385,870),(395,850),(440,836),(452,885),(432,935),(417,1080),(482,1165),(343,1172),(343,1090),(355,930),(370,900))),
     ('coat',P((440,690),(405,850),(350,1000),(332,1088),(205,1008),(158,945),(240,830),(330,730),(400,730))),
     ('arm',P((505,490),(560,482),(582,500),(577,560),(565,650),(562,800),(540,812),(515,790),(512,700),(505,600))),
     ('weapon',P((548,180),(575,100),(620,78),(675,100),(702,190),(652,300),(632,330),(584,1050),(590,1120),(545,1125),(550,1050),(596,330),(592,290),(545,200))),
     ('hand',P((567,468),(630,463),(630,526),(570,527)))],
'R':[('legF',P((440,900),(470,850),(512,812),(527,870),(507,935),(477,1080),(575,1160),(565,1177),(416,1162),(416,1110),(423,1080),(410,950))),
     ('legN',P((365,880),(378,840),(432,810),(448,870),(407,945),(387,1120),(464,1200),(460,1234),(308,1217),(306,1150),(323,1120),(333,930))),
     ('coat',P((415,690),(440,700),(395,850),(345,950),(327,1082),(180,992),(163,950),(280,670))),
     ('weapon',P((528,475),(560,466),(590,463),(727,468),(729,545),(697,1050),(625,1174),(543,1045),(548,550),(528,540))),
     ('arm',P((505,392),(540,383),(600,422),(662,428),(687,470),(677,502),(638,497),(620,467),(590,466),(545,466),(505,440)))],
'wQ':[('legF',P((442,920),(455,885),(492,860),(504,900),(482,955),(470,1085),(543,1155),(535,1172),(416,1152),(418,1090),(423,960))),
     ('legN',P((370,920),(385,880),(430,863),(442,910),(417,970),(402,1110),(458,1195),(450,1217),(338,1197),(338,1130),(350,940))),
     ('coat',P((420,770),(455,690),(420,830),(360,930),(325,1010),(304,1114),(215,1042),(163,975),(230,830),(320,740))),
     ('arm',P((505,495),(555,488),(570,470),(580,530),(570,640),(610,760),(612,852),(575,842),(540,790),(530,660),(520,560))),
     ('weapon',P((632,30),(657,100),(657,205),(647,230),(684,255),(682,300),(657,335),(634,345),(627,470),(602,700),(580,1120),(556,1172),(541,1120),(558,1040),(578,700),(593,450),(590,345),(570,330),(551,290),(553,245),(593,228),(583,200),(603,100))),
     ('hand',P((560,468),(628,463),(630,527),(565,530)))],
'bQ':[('legF',P((455,935),(478,890),(474,920),(457,1060),(508,1125),(500,1140),(448,1137),(423,1100),(433,1060))),
     ('legN',P((395,900),(408,870),(465,838),(480,890),(457,935),(432,1090),(490,1160),(480,1179),(353,1167),(355,1110),(363,930))),
     ('coat',P((420,760),(435,720),(410,830),(360,930),(345,1000),(332,1080),(245,1012),(173,950),(230,850),(340,745))),
     ('arm',P((495,490),(545,480),(560,490),(568,515),(548,560),(542,700),(547,780),(530,842),(500,812),(492,700),(495,600))),
     ('weapon',P((628,35),(647,100),(652,200),(637,230),(674,255),(670,300),(647,330),(627,335),(614,470),(592,700),(562,1110),(545,1147),(528,1110),(546,1020),(568,700),(583,450),(588,335),(568,325),(546,290),(548,245),(593,230),(580,200),(600,100))),
     ('hand',P((556,460),(620,453),(620,514),(562,520)))],
'wK':[('legF',P((430,900),(448,870),(480,830),(490,870),(470,922),(454,1045),(530,1108),(520,1122),(398,1110),(398,1060),(403,940))),
     ('legN',P((365,890),(385,860),(430,830),(444,880),(412,938),(400,1085),(472,1150),(465,1169),(333,1152),(333,1100),(343,930))),
     ('coat',P((425,735),(455,700),(420,800),(370,900),(335,980),(317,1087),(215,1012),(166,945),(250,830),(330,745))),
     ('arm',P((485,455),(500,478),(532,488),(537,550),(532,600),(512,592),(505,550),(490,530))),
     ('weapon',P((545,395),(562,386),(582,410),(577,500),(574,560),(600,578),(650,592),(600,612),(594,640),(587,1090),(560,1154),(538,1090),(528,640),(520,612),(474,592),(520,573),(543,555),(546,500))),
     ('hand',P((528,503),(587,498),(592,552),(533,557)))],
'bK':[('legF',P((432,895),(450,865),(485,828),(495,870),(477,922),(462,1050),(541,1110),(530,1124),(406,1112),(408,1060),(410,930))),
     ('legN',P((345,890),(368,865),(415,833),(432,880),(402,935),(387,1085),(447,1155),(440,1172),(321,1152),(323,1100),(328,920))),
     ('coat',P((370,735),(395,700),(370,800),(330,900),(300,990),(285,1094),(195,1012),(138,940),(215,820),(300,735))),
     ('weapon',P((552,395),(565,386),(584,405),(580,450),(580,555),(600,578),(649,590),(600,612),(597,640),(592,1090),(566,1155),(546,1090),(536,630),(525,610),(483,592),(530,576),(550,555),(550,450))),
     ('hand',P((447,478),(520,470),(530,448),(590,448),(594,500),(592,552),(533,552),(525,517),(455,530)))]}
def rig(name): return RIG.get(name[:2]) or RIG[name[1]]
EL=T.EL
SHAFT={'P':((567,468),(590,468),(584,554),(558,554)),'N':((503,453),(522,453),(512,527),(494,527)),'B':((592,458),(615,458),(609,534),(586,534)),'wQ':((593,458),(613,458),(608,534),(588,534)),'bQ':((585,448),(606,448),(600,522),(579,522)),'wK':((552,496),(571,496),(571,562),(552,562)),'bK':((557,443),(576,443),(576,560),(557,560))}
def layers(v,polys,shaft=None):
    mask,line,lb,f=v['mask']>0,v['line'],v['lb'],v['f']; H,W=mask.shape; own=np.zeros((H,W),np.uint8); nl=mask&~line
    ps=[]
    for nm,pp in polys:
        m=np.zeros((H,W),np.uint8); cv2.fillPoly(m,[np.int32(p)*T.S for p in pp],1); ps.append(m>0)
    names=['body']+[p[0] for p in polys]
    for k in np.unique(lb[nl]):
        n,cc,st,_=cv2.connectedComponentsWithStats(((lb==k)&nl).astype(np.uint8),connectivity=4); tot=st[:,4].astype(float); tot[0]=1e12
        fr=np.array([np.bincount(cc[m],minlength=n)/tot for m in ps]); best=fr.argmax(0); bf=fr.max(0)
        t=np.where(bf>.5,best+1,0).astype(np.uint8); t[0]=0; nz=cc>0; own[nz]=t[cc[nz]]
        for i,m in enumerate(ps,1):       # regiones grandes: solo la parte dentro del polígono
            big=(fr[i-1]>.004)&(bf<=.5); big[0]=False
            if big.any(): own[m&big[cc]]=i
    sq=None
    if shaft is not None and 'weapon' in names:
        wi=names.index('weapon'); sq=np.zeros((H,W),np.uint8); cv2.fillPoly(sq,[np.int32(shaft)*T.S],1); sq=sq>0; C=v['C']; ch=np.hypot(C[:,1],C[:,2]); y0=shaft[0][1]*T.S-90; y1=shaft[2][1]*T.S+(40 if polys[0][0]!='legHF' else 56)
        yy=np.arange(H)[:,None]; bad=(own==wi)&(ch[lb]>17)&~((C[:,0][lb]>62)&(C[:,2][lb]<0))&((yy<y0)|(yy>y1)); own[bad]=0
        up=[k for k,q in enumerate(names) if k>wi]; own[(own==wi)&sq]=up[0]
    # islas del cuerpo -> capa vecina más cercana
    b0=((own==0)&nl)|(line&(cv2.dilate(((own==0)&nl).astype(np.uint8),EL(5))>0)); q,ccc,st,_=cv2.connectedComponentsWithStats(b0.astype(np.uint8),connectivity=8); small=st[:,4]<st[1:,4].max()*.12; small[0]=False
    lost=small[ccc]&(own==0)&nl
    if lost.any(): ii=ndi.distance_transform_edt(own==0,return_distances=False,return_indices=True); own[lost]=own[ii[0],ii[1]][lost]
    legs=[i for i,q in enumerate(names) if q.startswith('leg')]; out={}
    def close(m,k,p=90): return cv2.morphologyEx(cv2.copyMakeBorder(m.astype(np.uint8),p,p,p,p,cv2.BORDER_CONSTANT),cv2.MORPH_CLOSE,k)[p:-p,p:-p]>0
    for i,nm in enumerate(names):
        r=(own==i)&nl; near=cv2.dilate(r.astype(np.uint8),EL(6))>0; m=r|(line&near)
        # fuera las tintas sueltas: cada isla debe tener relleno propio
        q,ccc,_,_=cv2.connectedComponentsWithStats(m.astype(np.uint8),connectivity=8); own_px=np.bincount(ccc[r],minlength=q); keep=own_px>(260 if i else 420); keep[0]=False; m&=keep[ccc]; r&=m
        if r.sum()<200: continue
        # recorta puntas de tinta: abre la máscara un poco alrededor del relleno propio
        m&=cv2.dilate(cv2.morphologyEx(cv2.dilate(r.astype(np.uint8),EL(3)),cv2.MORPH_CLOSE,EL(4)),EL(4))>0
        hid=np.zeros_like(m); extra=None
        if nm=='body':
            hid=close(m,EL(46))&~m&mask; grow=cv2.dilate(m.astype(np.uint8),EL(24))>0; hid|=grow&np.isin(own,legs)&~m
        elif nm.startswith('leg'):
            top=[k for k,q in enumerate(names) if q=='coat' or (q.startswith('leg') and k>i)]; hid=(cv2.dilate(m.astype(np.uint8),EL(30))>0)&~m&np.isin(own,top)&nl
        elif nm=='weapon' and shaft is not None:
            h=np.zeros((H,W),np.uint8); cv2.fillPoly(h,[np.int32(shaft)*T.S],1); hid=(h>0)&~m; extra=np.zeros((H,W),np.uint8)
            a,b_,c,d=[tuple(int(z)*T.S for z in q) for q in shaft]; cv2.line(extra,a,d,1,4); cv2.line(extra,b_,c,1,4)
        elif nm in('coat','arm'):
            hid=(cv2.dilate(m.astype(np.uint8),EL(12))>0)&~m&(own>i)&nl
        src=r
        if nm=='weapon' and shaft is not None: C=v['C']; src=r&~((C[:,1][lb]>5)&(C[:,2][lb]>8)&(C[:,0][lb]>45))
        idx=ndi.distance_transform_edt(~src,return_distances=False,return_indices=True); l2=np.where(src,lb,lb[idx[0],idx[1]])
        fm=(m|hid).astype(np.uint8); f2=np.where(m&line,f,np.where(m,np.minimum(f,-.5),-3.)).astype(np.float32)
        if extra is not None: e=cv2.GaussianBlur(extra.astype(np.float32),(0,0),.8)*8-4; f2=np.where(hid,np.maximum(f2,e),f2); fm|=(extra>0)&(hid|m)
        out[nm]=(fm,l2,f2)
    return [(k,)+out[k] for k in names if k in out]
def flatten_from_white(d,o):
    """color plano por región usando la segmentación de la lámina blanca"""
    im,a,mask=T.load(WHITE[d]); L3=T.lab(im); f,lo,hi=T.lines(L3[...,0],mask); line=f>0
    lb,C=T.segment(im,mask,line,o['K']+6,merge=o['merge']); lb=T.clean(lb,C,mask,line,o['minarea'])
    b=cv2.imread(f"up/{d}.png",-1)[...,:3]; Lb=T.lab(b); R=Lb.copy()
    for k in range(len(C)):
        if k==0:
            j={'N':'534e3d7f','B':'725eecd5','R':'47b0690d','P':'44aeb7af'}[[x for x in V if V[x]==d][0][1]]; bi,ba,bm=T.load(j); X=T.lab(cv2.bilateralFilter(bi,7,18,4))[cv2.erode(bm,EL(2))>0]; cv2.setRNGSeed(3); rr=np.random.default_rng(0); _,_,PAL=cv2.kmeans(X[rr.choice(len(X),60000)]*np.float32([1,1.6,1.6]),22,None,(3,30,.3),1,cv2.KMEANS_PP_CENTERS)
        n,cc,st,_=cv2.connectedComponentsWithStats(((lb==k)&(mask>0)&~line).astype(np.uint8),connectivity=4)
        for i in range(1,n):
            x,y,w,h,ar=st[i]; s=(slice(y,y+h),slice(x,x+w)); m=cc[s]==i
            if ar<90000:
                md=np.median(Lb[s][m],0)*np.float32([1,1.6,1.6]); R[s][m]=PAL[((PAL-md)**2).sum(1).argmin()]/np.float32([1,1.6,1.6])
    return (cv2.cvtColor(R,cv2.COLOR_LAB2BGR)*255).clip(0,255).astype(np.uint8),a,mask
def make(name):
    t=time.time(); d=V[name]; vw=name[3:]; lod='hi' if vw in('side','q') else 'mid'; o=T.LOD[lod]
    if d in WHITE: im,a,mask=flatten_from_white(d,o)
    else: im,a,mask=T.load(d)
    L3=T.lab(im); f,lo,hi=T.lines(L3[...,0],mask); line=f>0
    lb,C=T.segment(im,mask,line,o['K'],merge=o['merge']); lb=T.clean(lb,C,mask,line,o['minarea'])
    v=dict(mask=mask,line=line,lb=lb,f=f,C=C)
    Ls=layers(v,rig(name),SHAFT.get(name[:2]) or SHAFT.get(name[1])) if vw=='side' else [('body',mask,lb,f)]
    pal=[];out=[]; res=[]
    def col(c):
        h='#%02x%02x%02x'%tuple(int(round(z)) for z in T.bgr(c)[::-1]); 
        if h not in pal: pal.append(h)
        return pal.index(h)
    npt=0; nsh=0
    for nm,m,l2,f2 in Ls:
        sh=[]
        for k,ps in T.fills(l2,C,m,o['tol']): sh.append((col(C[k]),ps))
        I,ic=T.ink(f2,lo,L3,m,o['itol'],amin=o['amin'])
        ni=len(sh)
        for k,ps in I: sh+= [(col(ic[k]),ps)]
        enc=[]
        for c,ps in sh:
            pp=[]
            for p in ps:
                q=np.round(p+.5).astype(int); dlt=np.vstack([q[:1],np.diff(q,axis=0)]); pp.append(dlt.ravel().tolist()); npt+=len(q)
            enc.append([c]+pp); nsh+=1
        out.append((nm,ni,enc))
    ys,xs=np.nonzero(mask); box=[int(xs.min()),int(ys.min()),int(xs.max()),int(ys.max())]
    os.makedirs("js",exist_ok=True); piece={'P':'Peón','N':'Caballo','B':'Alfil','R':'Torre','Q':'Reina','K':'Rey'}[name[1]]; side='blanco' if name[0]=='w' else 'negro'; vn={'front':'frente','q':'tres cuartos','side':'perfil','back':'espalda','alt':'perfil con escudo atrás'}[vw]
    s=f"// {piece} {side} · {vn} · {nsh} trazos, {npt} puntos. Unidad: medio píxel de la lámina.\nTRAZO('{name}',{{caja:{json.dumps(box,separators=(',',':'))},tintas:{json.dumps(pal,separators=(',',':'))},capas:[\n"
    for nm,ni,enc in out: s+=f"['{nm}',{ni},[\n"+",\n".join(json.dumps(e,separators=(',',':')) for e in enc)+"]],\n"
    s+="]});\n"; fn=f"js/{name.replace('.','-')}.js"; open(fn,'w').write(s)
    print(f"{name} capas {[n for n,_,_ in out]} trazos {nsh} pts {npt} {len(s)//1024}KB {time.time()-t:.1f}s",flush=True)
if __name__=="__main__":
    from multiprocessing import Pool
    names=sys.argv[1:] or list(V)
    with Pool(4) as p:
        for _ in p.imap_unordered(make,names,chunksize=1): pass
