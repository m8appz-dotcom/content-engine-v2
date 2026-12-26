"""Lámina RGBA (ampliada 4x) -> trazos vectoriales propios: rellenos por color + tinta de línea encima."""
import cv2, numpy as np, sys, json, time, os
from scipy import ndimage as ndi
from skimage import measure
sys.path.insert(0,os.path.dirname(__file__))
from trazador import contour_to_cubics, lab, _fit
from numba import njit
@njit(cache=True)
def gmax(v,cc,n):
    r=np.full(n,-1e9)
    for y in range(cc.shape[0]):
        for x in range(cc.shape[1]):
            i=cc[y,x]
            if i>0 and v[y,x]>r[i]: r[i]=v[y,x]
    return r
LT=.38
S=2                      # px de trabajo por px original
EL=lambda r: cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*r+1,2*r+1))

def load(d):
    im=cv2.imread(f"up/{d}.png",cv2.IMREAD_UNCHANGED); im=cv2.resize(im,None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA)
    a=im[...,3]; mask=(a>140).astype(np.uint8)
    n,cc,st,_=cv2.connectedComponentsWithStats(mask); 
    for i in range(1,n):
        if st[i,4]<120: mask[cc==i]=0
    return im[...,:3],a,mask

def lines(L,mask,inv=False):
    """campo f>0 donde hay línea oscura delgada; clase de tinta por oscuridad del núcleo"""
    l=np.where(mask>0,L,100.).astype(np.float32); l=cv2.GaussianBlur(l,(0,0),.6)
    hi=cv2.morphologyEx(l,cv2.MORPH_CLOSE,EL(7)); hi=np.maximum(cv2.GaussianBlur(hi,(0,0),1.5),l)
    out=mask==0; edge=cv2.dilate((out).astype(np.uint8),EL(8))>0
    # cerca del borde exterior el blanco del fondo no cuenta: usa el mayor valor interior cercano
    ins=np.where(mask>0,L,0.).astype(np.float32); hin=cv2.dilate(ins,EL(8)); hi=np.where(edge,np.minimum(hi,np.maximum(hin,30)),hi)
    lo=cv2.erode(l,EL(3)); con=hi-lo
    thr=lo+con*LT; f=(thr-l)
    need=np.where(hi<40,7.,13.)
    f=np.where(con>need,f,-np.abs(con)*.3-1).astype(np.float32)
    f=np.where(mask>0,f,-3)
    m=(f>0).astype(np.uint8); n,cc,st,_=cv2.connectedComponentsWithStats(m,connectivity=8)
    pk=gmax(hi-l,cc,n); 
    bad=(st[:,4]<16)|(pk<np.where(True,14,14)*0.7); bad[0]=False
    f[bad[cc]]=-2
    return f,lo,hi

def segment(bgr,mask,line,K=30,seed=7,merge=5.2):
    AB=np.float32([1,1.7,1.7]); f=cv2.bilateralFilter(bgr,7,18,4); L=lab(f)*AB; ok=(mask>0)&~(cv2.dilate(line.astype(np.uint8),EL(1))>0)
    rng=np.random.default_rng(seed); X=L[ok]; ch=np.hypot(X[:,1],X[:,2]); p=(ch+5)**1.1; p/=p.sum()
    A=X[rng.choice(len(X),min(len(X),90000),replace=False)]; B=X[rng.choice(len(X),50000,p=p)]
    cv2.setRNGSeed(seed); _,_,C=cv2.kmeans(np.vstack([A,B]).astype(np.float32),K,None,(3,30,.3),1,cv2.KMEANS_PP_CENTERS)
    C=list(C)
    while True:
        D=np.linalg.norm(np.array(C)[:,None]-np.array(C)[None],axis=2)+np.eye(len(C))*99; i,j=np.unravel_index(D.argmin(),D.shape)
        if D[i,j]>merge: break
        C[i]=(C[i]+C[j])/2; C.pop(j)
    C=np.array(C,np.float32); H,W=mask.shape; lb=np.empty((H,W),np.uint8)
    for y in range(0,H,128): lb[y:y+128]=((L[y:y+128,:,None,:]-C[None,None])**2).sum(3).argmin(2)
    idx=ndi.distance_transform_edt(~ok,return_distances=False,return_indices=True); lb=lb[idx[0],idx[1]]
    C=C/AB; best=np.full((H,W),-1,np.float32); o=np.zeros((H,W),np.uint8)
    for k in range(len(C)):
        b=cv2.GaussianBlur((lb==k).astype(np.float32),(0,0),1.1); m=b>best; best[m]=b[m]; o[m]=k
    return o,C

def clean(lb,C,mask,line,minarea=26,thin=1.6):
    H,W=mask.shape
    for rnd in range(3):
        kill=np.zeros((H,W),bool); cnt=0
        for k in range(len(C)):
            m=((lb==k)&(mask>0)).astype(np.uint8); n,cc,st,_=cv2.connectedComponentsWithStats(m,connectivity=4)
            if n<2: continue
            dt=cv2.distanceTransform(m,cv2.DIST_L2,3); mx=gmax(dt,cc,n)
            for i in range(1,n):
                x,y,w,h,a=st[i]; bad=a<minarea
                if not bad and mx[i]<thin+(.7 if rnd==0 else .2) and a<60000:
                    y0,x0=max(0,y-3),max(0,x-3); sl=(slice(y0,y+h+3),slice(x0,x+w+3)); me=cc[sl]==i
                    ring=(cv2.dilate(me.astype(np.uint8),np.ones((5,5),np.uint8))>0)&~me&(mask[sl]>0)
                    lr=C[lb[sl][ring],0]; l=C[k,0]
                    if len(lr): bad=(lr>l+2.5).mean()>.15 and (lr<l-2.5).mean()>.15
                if bad:
                    s=(slice(y,y+h),slice(x,x+w)); kill[s]|=cc[s]==i; cnt+=1
        if not cnt: break
        idx=ndi.distance_transform_edt(kill|(mask==0),return_distances=False,return_indices=True); lb=np.where(kill,lb[idx[0],idx[1]],lb)
    return lb

def fills(lb,C,mask,tol):
    H,W=mask.shape; on=mask>0; tr=(~on); its=[]
    ordm=np.zeros((H,W),np.int32); reg=[]
    for k in range(len(C)):
        n,cc,st,_=cv2.connectedComponentsWithStats(((lb==k)&on).astype(np.uint8),connectivity=4)
        for i in range(1,n):
            x,y,w,h,a=st[i]
            if a<12: continue
            x0,y0=max(0,x-3),max(0,y-3); s=(slice(y0,min(H,y+h+3)),slice(x0,min(W,x+w+3))); me=(cc[s]==i).astype(np.uint8)
            cs,_=cv2.findContours(me,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); reg.append((max(cv2.contourArea(c) for c in cs)+a*1e-3,k,s,me))
    reg.sort(key=lambda r:-r[0])
    for o,(a,k,s,me) in enumerate(reg,1): ordm[s][me>0]=o
    cv=np.full((H,W),255,np.uint8); out=[]
    for o,(a,k,s,me) in enumerate(reg,1):
        g=(cv2.dilate(me,EL(2))>0)&(ordm[s]>o); m=((me>0)|g).astype(np.uint8)
        cs,_=cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); c=max(cs,key=cv2.contourArea)
        f=np.zeros_like(m); cv2.drawContours(f,[c],-1,1,-1); f=(f>0); hole=f&tr[s]; keep=[c]
        if hole.sum()>12:
            q,_=cv2.findContours(hole.astype(np.uint8),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); q=[z for z in q if cv2.contourArea(z)>10]; keep+=q
            f&=~hole
        t=cv[s]; new=(me>0)&(t!=k)
        if new.sum()<max(10,.02*(me>0).sum()): continue
        t[f]=k; ps=[]
        for z in keep:
            p0,sg=contour_to_cubics(z+np.array([[s[1].start,s[0].start]]),tol,1.9)
            if sg is not None: ps.append(np.vstack([p0[None],sg.reshape(-1,2)]))
        if ps: out.append((k,ps))
    return out

def ink(f,lo,L3,mask,tol,K=9,merge=6.5,amin=9):
    """contornos subpíxel de la línea; cada tramo toma el color de su núcleo"""
    m=f>0; l=cv2.GaussianBlur(L3[...,0],(0,0),.6); core=m&(l<=lo+2.5)
    idx=ndi.distance_transform_edt(~core,return_distances=False,return_indices=True); cc=cv2.blur(L3,(3,3))[idx[0],idx[1]]
    w=cv2.GaussianBlur(core.astype(np.float32),(0,0),9)+1e-6; sm=np.dstack([cv2.GaussianBlur(cc[...,i]*core,(0,0),9)/w for i in range(3)]); cc=np.where(m[...,None],sm*.75+cc*.25,cc).astype(np.float32)
    X=cc[core].astype(np.float32); rng=np.random.default_rng(3); X=X[rng.choice(len(X),min(len(X),40000),replace=False)]
    cv2.setRNGSeed(5); _,_,C=cv2.kmeans(X,20,None,(3,40,.3),2,cv2.KMEANS_PP_CENTERS); C=list(C)
    while len(C)>1:
        D=np.linalg.norm(np.array(C)[:,None]-np.array(C)[None],axis=2)+np.eye(len(C))*999; i,j=np.unravel_index(D.argmin(),D.shape)
        if D[i,j]>merge and len(C)<=K: break
        C[i]=C[i]*.7+C[j]*.3 if C[i][0]<C[j][0] else C[j]*.7+C[i]*.3; C.pop(j)
    C=np.array(sorted(C,key=lambda c:-c[0]),np.float32); q=np.zeros(m.shape,np.uint8); q[m]=((cc[m][:,None]-C[None])**2).sum(2).argmin(1)
    b=[cv2.GaussianBlur(((q==k)&m).astype(np.float32),(0,0),7) for k in range(len(C))]; q=np.argmax(b,0); out=[]
    for k in range(len(C)):
        me=(q==k)&m
        if me.sum()<20: continue
        near=cv2.dilate(me.astype(np.uint8),EL(2))>0
        g=np.where(me|(~m),f,np.where(near,np.maximum(f,.1),-1.)).astype(np.float32); g=np.pad(np.clip(g,-6,6),1,constant_values=-3); ps=[]
        for c in measure.find_contours(g,0.):
            c=c[:,::-1]-1
            if len(c)<8 or abs(np.sum(c[:-1,0]*c[1:,1]-c[1:,0]*c[:-1,1]))/2<amin: continue
            p0,sg=contour_to_cubics(c[:-1],tol,1.1)
            if sg is not None: ps.append(np.vstack([p0[None],sg.reshape(-1,2)]))
        if ps: out.append((k,ps))
    return out,C

LOD={'hi':dict(K=30,merge=6.,minarea=44,tol=1.3,itol=.95,amin=14),'lo':dict(K=24,merge=7.,minarea=110,tol=2.0,itol=1.5,amin=34)}
def trace_view(d,lod='hi'):
    o=LOD[lod]; im,a,mask=load(d); L3=lab(im); f,lo,hi=lines(L3[...,0],mask); line=f>0
    lb,C=segment(im,mask,line,o['K'],merge=o['merge']); lb=clean(lb,C,mask,line,o['minarea']); F=fills(lb,C,mask,o['tol']); I,ic=ink(f,lo,L3,mask,o['itol'],amin=o['amin'])
    return dict(im=im,a=a,mask=mask,line=line,lb=lb,C=C,fills=F,ink=I,inkC=ic)

def bgr(c): return tuple(float(v) for v in (cv2.cvtColor(np.float32([[c]]),cv2.COLOR_LAB2BGR)[0,0]*255).clip(0,255))
T=np.linspace(0,1,6)[1:]
def poly(a):
    p=a[0].astype(float); pts=[p]
    for i in range(1,len(a),3):
        q1,q2,q3=a[i],a[i+1],a[i+2]
        for t in T: pts.append((1-t)**3*p+3*t*(1-t)**2*q1+3*t*t*(1-t)*q2+t**3*q3)
        p=q3
    return np.array(pts)
def render(v,scale=1,bg=(150,150,160)):
    H,W=v['mask'].shape; u=2; im=np.full((H*u,W*u,3),bg,np.uint8)
    for src,cols in ((v['fills'],v['C']),(v['ink'],v['inkC'])):
        for k,ps in src: cv2.fillPoly(im,[np.round(((poly(a)+.5)*u-.5)*8).astype(np.int32) for a in ps],bgr(cols[k]),cv2.LINE_AA,3)
    return cv2.resize(im,None,fx=scale/u,fy=scale/u,interpolation=cv2.INTER_AREA)
def refimg(v):
    al=v['a'][...,None]/255.; return (v['im']*al+np.array([150,150,160])*(1-al)).astype(np.uint8)
if __name__=="__main__":
    import pickle; os.makedirs("vec",exist_ok=True)
    for d in sys.argv[1:]:
        t=time.time(); d,lod=(d+':hi').split(':')[:2]; v=trace_view(d,lod); nf=sum(len(a) for _,p in v['fills'] for a in p); ni=sum(len(a) for _,p in v['ink'] for a in p)
        r=render(v); e=np.abs(r.astype(int)-refimg(v)).mean(2)[v['mask']>0].mean()
        print(d,"K",len(v['C']),"rellenos",len(v['fills']),"pts",nf,"tinta",sum(len(p) for _,p in v['ink']),"pts",ni,"dif %.2f"%e,"%.1fs"%(time.time()-t),flush=True)
        cv2.imwrite(f"out/t2_{d}.png",np.hstack([refimg(v),r])); pickle.dump({k:v[k] for k in('fills','ink','inkC','C','mask','lb','line')},open(f"vec/{d}.pkl","wb"))
