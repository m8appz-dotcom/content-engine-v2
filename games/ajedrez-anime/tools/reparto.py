"""Capas alineadas (celdas.py) -> módulos JS de trazos por capa.
uso: reparto.py <celdas> <salida> [familia.pieza ...]
Cada pieza da dos archivos: <pieza>.js (base, cuerpo, colgante, ojos cerrados) y <pieza>-d.js (ataque y golpe)."""
import cv2,numpy as np,sys,os,json,time,glob
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); cv2.setNumThreads(1)
import trace2 as T
from scipy import ndimage as nd
from celdas import PIE,CX,ALTO,ANCHO
EL=T.EL; ENCIMA=('mechas.Q','mechas.R')                       # el cuerpo tapa la base (falda y placas)
O=dict(K=26,merge=6.4,minarea=34,tol=.8,itol=.6,amin=6)
hexa=lambda c:'#%02x%02x%02x'%tuple(int(round(z)) for z in T.bgr(c)[::-1])
def traza(im,mask,pal,o=O):
    """RGBA + máscara -> [nRellenos, trazos]"""
    ys,xs=np.nonzero(mask); y0,x0=max(0,ys.min()-14),max(0,xs.min()-14); s=(slice(y0,ys.max()+15),slice(x0,xs.max()+15)); im=np.ascontiguousarray(im[s][...,:3]); m=np.ascontiguousarray(mask[s]).astype(np.uint8)
    L3=T.lab(im); f,lo,hi=T.lines(L3[...,0],m); line=f>0; lb,C=T.segment(im,m,line,o['K'],merge=o['merge']); lb=T.clean(lb,C,m,line,o['minarea']); sh=[]
    def col(c):
        h=hexa(c)
        if h not in pal: pal.append(h)
        return pal.index(h)
    for k,ps in T.fills(lb,C,m,o['tol']): sh.append((col(C[k]),ps))
    n=len(sh)
    if line.sum()>60:
        I,ic=T.ink(f,lo,L3,m,o['itol'],amin=o['amin'])
        for k,ps in I: sh.append((col(ic[k]),ps))
    enc=[]
    for c,ps in sh:
        pp=[]
        for p in ps:
            q=np.round((p+.5+[x0,y0])*2).astype(int); pp.append(np.vstack([q[:1],np.diff(q,axis=0)]).ravel().tolist())
        enc.append([c]+pp)
    return n,enc
def cordon(R,yc,b):
    """colgantes que caen por delante de la base (yokai)"""
    im=R[...,:3].astype(int); on=R[...,3]>140; z=np.zeros(on.shape,bool); z[yc:PIE-6,CX-120:CX+120]=True; B,G,D=im[...,0],im[...,1],im[...,2]
    c=((B-D>34) if b=='w' else (G-D>13))&z&on; c=nd.binary_opening(c,iterations=1); n,k=nd.label(nd.binary_dilation(c,iterations=6)); 
    if not k: return None
    a=nd.sum(c,n,range(1,k+1)); c&=np.isin(n,[i+1 for i,v in enumerate(a) if v>60]); L=im.sum(2)/3
    if c.sum()<150: return None
    return (nd.binary_dilation(c,iterations=2)|(nd.binary_dilation(c,iterations=7)&(L<62)&(b=='w'))|(nd.binary_dilation(c,iterations=4)&(b=='b')))&z&on
def tapa(im,m):
    """rehace la base donde colgaba el cordón: interpola cada fila entre sus dos lados"""
    o=im.astype(np.float32).copy(); m=nd.binary_dilation(m,iterations=3)
    for y in np.nonzero(m.any(1))[0]:
        q,k=nd.label(m[y])
        for s, in nd.find_objects(q):
            a,b=s.start-2,s.stop+1; t=np.linspace(0,1,s.stop-s.start)[:,None]; o[y,s]=im[y,a-2:a+1].mean(0)*(1-t)+im[y,b:b+3].mean(0)*t
    return o.clip(0,255).astype(np.uint8)
def capas(f,k):
    z=np.load(f'{CEL}/{f}.{k}.npz'); yc=int(z['yc']); t=k[1]; P={p:z[p].copy() for p in 'rpag'}; vivas=f=='vivas'; enc=f+'.'+t in ENCIMA
    if f=='bestias' and k=='wR':                              # la cara del gorila blanco salió oscura al recibir el golpe
        g=P['g']; L=T.lab(np.ascontiguousarray(g[...,:3])); Y,X=np.mgrid[0:ALTO,0:ANCHO]; w=((X-CX)/78.)**2+((Y-540)/84.)**2<1; d=nd.gaussian_filter((w&(L[...,0]<46)).astype(np.float32),5)>.45; d&=w; q=L[...,0]; n=np.where(q>19,64+(q-19)*1.15,q); L[...,0]=np.where(d,np.minimum(n,95),q); L[...,1:]=np.where(d[...,None],L[...,1:]*.25,L[...,1:]); g[...,:3]=(cv2.cvtColor(L,cv2.COLOR_LAB2BGR)*255).clip(0,255)
    on={p:P[p][...,3]>140 for p in P}; Y=np.arange(ALTO)[:,None]; out={}
    r=P['r']; ext=[None]*ALTO
    for y in range(yc,ALTO):
        x=np.nonzero(on['r'][y])[0]
        if len(x): ext[y]=(x.min(),x.max())
    ring=[e for e in ext[yc+4:yc+18] if e]; ring=(min(e[0] for e in ring),max(e[1] for e in ring)) if ring else (CX,CX)
    def cuerpo(p):
        m=on[p]&(Y<yc); im=P[p].copy(); lado=np.zeros_like(m)
        if not vivas and not enc:
            for y in range(yc,min(ALTO,yc+90)):                # brazos o alas que bajan por fuera de la base
                e=ext[y] or ring; lado[y,:max(0,min(e[0],ring[0] if y<yc+16 else e[0])-4)]=True; lado[y,max(e[1],ring[1] if y<yc+16 else e[1])+5:]=True
            lado&=on[p]
            n,q=nd.label(m|lado); a=set(np.unique(n[m]))-{0}; lado&=np.isin(n,list(a)) 
            x=np.nonzero(on[p][yc-3])[0]
            lado=nd.binary_opening(lado,np.ones((9,5)))
            for j in range(-10,42):                            # la nuca sigue por detrás de la base
                im[yc+j,ring[0]+6:ring[1]-5]=im[yc-12,ring[0]+6:ring[1]-5]; m[yc+j,ring[0]+6:ring[1]-5]=on[p][yc-12,ring[0]+6:ring[1]-5]
        m|=lado; n,q=nd.label(m); a=nd.sum(m,n,range(1,q+1)); m&=np.isin(n,[i+1 for i,v in enumerate(a) if v>110]); return im,m
    bm=on['r']&(Y>=yc); bi=r.copy(); cr=cordon(r,yc,k[0]) if f=='yokai' and t!='N' else None
    if cr is not None: bi[...,:3]=tapa(r[...,:3],cr)
    if vivas or enc:
        q=yc+(12 if vivas else 5); w=nd.binary_opening(on['r'][q],np.ones(7))
        for j in range(q-yc,-36,-1):
            v=w if vivas or j>=0 else nd.binary_erosion(w,iterations=max(1,int(-j*.55))); bi[yc+j,v]=bi[q,v]; bm[yc+j]=v if vivas or j<0 else bm[yc+j]
    out['base']=(bi,bm); out['cuerpo']=cuerpo('r')
    if cr is not None: out['colgante']=(r,cr)
    A,B=[cv2.cvtColor(cv2.GaussianBlur(q[...,:3],(0,0),1.4).astype(np.float32)/255,cv2.COLOR_BGR2LAB) for q in (r,P['p'])]; d=np.linalg.norm(A-B,axis=2)*(r[...,3]>220)*(P['p'][...,3]>220); d[yc-30:]=0
    e=nd.binary_opening(d>(13 if f+t=='bestiasR' else 18),iterations=2); n,q=nd.label(nd.binary_dilation(e,iterations=5)); a=nd.sum(e,n,range(1,q+1)); g=[i+1 for i,v in enumerate(a) if v>max(40,max(a)*.12)]; e=nd.binary_dilation(e&np.isin(n,g),iterations=4); e=nd.binary_fill_holes(e)
    out['ojos']=(P['p'],e); n,q=nd.label(e); ojos=[]
    for i in range(1,q+1):
        y,x=np.nonzero(n==i)
        if len(x)>150: ojos.append([int(x.mean()),int(y.mean()),int(np.ptp(x)/2)])
    ojos=sorted(sorted(ojos,key=lambda v:-v[2])[:2])
    for p in 'ag':
        out['cuerpo.'+p]=cuerpo(p)
        if f=='yokai' and t!='N':
            c=cordon(P[p],yc,k[0])
            if c is not None: out['colgante.'+p]=(P[p],c)
    if out['colgante'][1].sum()<1 if 'colgante' in out else False: del out['colgante']
    return yc,ojos,out
def hace(fk):
    t0=time.time(); f,k=fk.split('.'); yc,ojos,C=capas(f,k); os.makedirs(f'{SAL}/{f}',exist_ok=True); tam=0
    for suf,sel in (('',[c for c in C if '.' not in c]),('-d',[c for c in C if '.' in c])):
        pal=[]; L=[]; x0=y0=9999; x1=y1=0
        for c in sel:
            im,m=C[c]; ys,xs=np.nonzero(m); x0,y0,x1,y1=min(x0,xs.min()),min(y0,ys.min()),max(x1,xs.max()),max(y1,ys.max()); n,e=traza(im,m,pal); L.append((c,n,e))
        J=lambda v:json.dumps(v,separators=(',',':')); s=f"// {f} · {k}{suf} · {sum(len(e) for _,_,e in L)} trazos. Unidad: medio píxel.\nTRAZO('{f}/{k}{suf}',{{caja:{J([int(v)*2 for v in (x0,y0,x1,y1)])},cuello:{yc},ojos:{J(ojos)},tintas:{J(pal)},capas:[\n"+''.join(f"['{c}',{n},[\n"+',\n'.join(J(v) for v in e)+"]],\n" for c,n,e in L)+"]});\n"
        open(f'{SAL}/{f}/{k}{suf}.js','w').write(s); tam+=len(s)
    print(fk,ojos,f'{tam//1024}KB {time.time()-t0:.1f}s',flush=True)
CEL,SAL=sys.argv[1:3] if len(sys.argv)>2 else ('','')
if __name__=='__main__':
    from multiprocessing import Pool
    N=sys.argv[3:] or sorted(os.path.basename(p)[:-4] for p in glob.glob(CEL+'/*.npz'))
    with Pool(4) as p:
        for _ in p.imap_unordered(hace,N,chunksize=1): pass
