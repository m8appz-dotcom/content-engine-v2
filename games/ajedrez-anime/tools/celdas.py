"""Láminas de un reparto (6x2, fondo verde) -> capas RGBA alineadas por pieza.
uso: celdas.py <carpeta de láminas> <salida> familia=prefijo ...   (prefijo + r|p|a|g + .png: reposo, parpadeo, ataque, golpe)"""
import cv2,numpy as np,sys,os
from scipy import ndimage as nd
cv2.setNumThreads(1)
TIPOS='KQBNRP'; ANCHO,ALTO,CX,PIE=1040,900,520,850      # marco común en px de trabajo (lámina 4K a la mitad)
CORTE={'*':155,'P':132,'mechas.R':112,'mechas.Q':88,'vivas.*':0,'banda.P':110,'bestias.P':132}   # altura del cuello sobre el suelo de la base
def corte(f,t):
    for k in (f+'.'+t,f+'.*',t,'*'):
        if k in CORTE: return CORTE[k]
def lamina(ruta):
    im=cv2.imread(ruta); im=cv2.resize(im,None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA); H,W=im.shape[:2]
    a=im.astype(np.float32); y,x=np.mgrid[0:H:8,0:W:8]; s=a[::8,::8]; v=(np.abs(s-np.float32([138,212,127])).sum(2)<60)
    fondo=np.zeros_like(a); A=np.c_[np.ones(v.sum()),x[v],y[v]]; Y,X=np.mgrid[0:H,0:W]      # el verde varía un poco: ajusta un plano
    for c in range(3):
        k,*_=np.linalg.lstsq(A,s[...,c][v],rcond=None); fondo[...,c]=k[0]+k[1]*X+k[2]*Y
    d=np.abs(a-fondo).sum(2); al=np.clip((d-34)/60,0,1); solido=d>66
    lab,n=nd.label(nd.binary_closing(solido,iterations=2))
    for i,b in enumerate(nd.find_objects(lab),1):                                              # dos piezas que se rozan: se separan por su núcleo
        if b[1].stop-b[1].start<W*.24: continue
        m=lab[b]==i
        for er in range(2,16):
            q,k=nd.label(nd.binary_erosion(m,iterations=er)); t=nd.sum(q>0,q,range(1,k+1)); g=[j+1 for j,z in enumerate(t) if z>9000]
            if len(g)>1:
                z=np.where(np.isin(q,g),q,0); ix=nd.distance_transform_edt(z==0,return_distances=False,return_indices=True); z=z[ix[0],ix[1]]
                for j in g[1:]: n+=1; lab[b][m&(z==j)]=n
                break
    ar=nd.sum(solido,lab,range(1,n+1)); cm=nd.center_of_mass(solido,lab,range(1,n+1)); R={}
    e=(a[...,1]>np.maximum(a[...,0],a[...,2])+14)&(al<1); a[...,1]=np.where(e,np.maximum(a[...,0],a[...,2]),a[...,1])   # quita el reflejo verde del borde
    for i,(s_,c) in enumerate(zip(ar,cm)):
        if s_<90: continue
        f=int(c[0]/H*2); q=int(np.argmin([abs(c[1]/W*1288-v) for v in (127,333,540,757,966,1171)])); R.setdefault((f,q),[]).append((s_,i+1))
    out={}
    for (f,q),L in R.items():
        g=max(L)[0]; m=np.isin(lab,[i for s_,i in L]); out['wb'[f]+TIPOS[q]]=(m,g)
    return a,al,out,lab
def hoja(ruta):
    """pieza -> (rgb, alfa) recortadas de su celda, con el origen de la celda"""
    a,al,P,lab=lamina(ruta); H,W=al.shape; Z={}
    for k,(m,_) in P.items():
        ys,xs=np.nonzero(m); y0,y1,x0,x1=max(0,ys.min()-6),ys.max()+7,max(0,xs.min()-6),xs.max()+7
        Z[k]=(a[y0:y1,x0:x1].copy(),(al*nd.binary_dilation(m,iterations=2))[y0:y1,x0:x1].copy(),x0,y0)
    return Z
def marco(z,ox,oy):
    """coloca un recorte en el marco común; (ox,oy) es el centro del suelo de la base en la lámina"""
    im,al,x0,y0=z; O=np.zeros((ALTO,ANCHO,4),np.float32); dx,dy=int(round(CX-ox+x0)),int(round(PIE-oy+y0)); h,w=al.shape
    sy,sx=max(0,-dy),max(0,-dx); ey,ex=min(h,ALTO-dy),min(w,ANCHO-dx); O[dy+sy:dy+ey,dx+sx:dx+ex,:3]=im[sy:ey,sx:ex]; O[dy+sy:dy+ey,dx+sx:dx+ex,3]=al[sy:ey,sx:ex]*255
    return O
gris=lambda O:(O[...,:3].mean(2)*(O[...,3]/255)+120*(1-O[...,3]/255)).astype(np.float32)
def familia(f,pre,sal):
    H={p:hoja(pre+p+'.png') for p in 'rpag'}; info={}
    for k in sorted(H['r'],reverse=True):
        t=k[1]; im,al,x0,y0=H['r'][k]; m=al>.5; ys,xs=np.nonzero(m); suelo=ys.max()
        if f=='vivas':                                                                         # con pies: el suelo de la base es el borde inferior del plato
            an=m.sum(1); fin=[y for y in range(len(an)) if an[y]>.62*an[-160:].max()]; suelo=max(fin)
        fila=np.nonzero(m[suelo-14])[0]; ox=x0+(fila.min()+fila.max())/2; oy=y0+suelo; R=marco(H['r'][k],ox,oy); G=gris(R)
        ven=(slice(PIE-85,PIE-4),slice(int(CX-150),int(CX+150))); P={'r':R}
        for p in 'pag':
            if k not in H[p]: print('falta',f,k,p); continue
            Q=marco(H[p][k],ox,oy); g=gris(Q); z=g[ven[0].start-14:ven[0].stop+14,ven[1].start-14:ven[1].stop+14]; r=cv2.matchTemplate(z,G[ven],cv2.TM_SQDIFF); _,_,(mx,my),_=cv2.minMaxLoc(r); P[p]=marco(H[p][k],ox+mx-14,oy+my-14)
        c=corte(f,t)
        if f+'.'+t in('mechas.Q','mechas.R'): yc=PIE-c
        elif c:
            z=G[PIE-c-14:PIE-c+16,CX-60:CX+60].mean(1); z2=cv2.blur(z.reshape(-1,1),(1,3)).ravel(); yc=PIE-c-14+int(np.argmin(z2))
            b=G[yc,:]; yc-=4
        else: yc=PIE
        if k[0]=='b' and c: yc=int(np.load(f'{sal}/{f}.w{t}.npz')['yc'])
        info[k]=yc; os.makedirs(sal,exist_ok=True); np.savez_compressed(f'{sal}/{f}.{k}.npz',yc=yc,**{p:v.astype(np.uint8) for p,v in P.items()})
    print(f,info,flush=True)
if __name__=='__main__':
    from multiprocessing import Pool
    pre,sal=sys.argv[1:3]
    with Pool(4) as p: p.starmap(familia,[(a.split('=')[0],pre+'/'+a.split('=')[1],sal) for a in sys.argv[3:]])
