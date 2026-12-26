"""Convierte una lámina (RGBA ampliada 4x) en trazos: regiones de color -> curvas cúbicas propias."""
import cv2, numpy as np, sys, json, time, math
from numba import njit
from scipy import ndimage as ndi

# ---------- ajuste de curvas (Schneider, mínimos cuadrados) ----------
@njit(cache=True)
def _fit(P, i0, i1, t0x, t0y, t1x, t1y, out):
    # devuelve error máximo y el índice de división; escribe control en out
    n = i1 - i0 + 1
    p0x, p0y = P[i0]; p3x, p3y = P[i1]
    u = np.empty(n); u[0] = 0.0
    for k in range(1, n):
        u[k] = u[k-1] + math.hypot(P[i0+k,0]-P[i0+k-1,0], P[i0+k,1]-P[i0+k-1,1])
    L = u[n-1]
    if L == 0: L = 1e-6
    for k in range(n): u[k] /= L
    best = 1e18; bsp = (i0+i1)//2
    for it in range(4):
        c00=c01=c11=x0=x1=0.0
        for k in range(n):
            t=u[k]; b0=(1-t)**3; b1=3*t*(1-t)**2; b2=3*t*t*(1-t); b3=t**3
            ax=t0x*b1; ay=t0y*b1; bx=t1x*b2; by=t1y*b2
            c00+=ax*ax+ay*ay; c01+=ax*bx+ay*by; c11+=bx*bx+by*by
            dx=P[i0+k,0]-(p0x*(b0+b1)+p3x*(b2+b3)); dy=P[i0+k,1]-(p0y*(b0+b1)+p3y*(b2+b3))
            x0+=ax*dx+ay*dy; x1+=bx*dx+by*dy
        det=c00*c11-c01*c01
        if abs(det)>1e-9:
            a=(x0*c11-x1*c01)/det; b=(c00*x1-c01*x0)/det
        else: a=b=L/3
        seg=math.hypot(p3x-p0x,p3y-p0y)
        if a<1e-3*seg or b<1e-3*seg or a>3*L or b>3*L: a=b=seg/3
        q1x=p0x+t0x*a; q1y=p0y+t0y*a; q2x=p3x+t1x*b; q2y=p3y+t1y*b
        mx=0.0; sp=(i0+i1)//2
        for k in range(1,n-1):
            t=u[k]; s=1-t
            x=s*s*s*p0x+3*s*s*t*q1x+3*s*t*t*q2x+t*t*t*p3x; y=s*s*s*p0y+3*s*s*t*q1y+3*s*t*t*q2y+t*t*t*p3y
            ex=x-P[i0+k,0]; ey=y-P[i0+k,1]; e=ex*ex+ey*ey
            if e>mx: mx=e; sp=i0+k
            d1x=3*(s*s*(q1x-p0x)+2*s*t*(q2x-q1x)+t*t*(p3x-q2x)); d1y=3*(s*s*(q1y-p0y)+2*s*t*(q2y-q1y)+t*t*(p3y-q2y))
            d2x=6*(s*(q2x-2*q1x+p0x)+t*(p3x-2*q2x+q1x)); d2y=6*(s*(q2y-2*q1y+p0y)+t*(p3y-2*q2y+q1y))
            den=d1x*d1x+d1y*d1y+ex*d2x+ey*d2y
            if den!=0:
                nt=t-(ex*d1x+ey*d1y)/den
                if 0<nt<1: u[k]=nt
        if mx<best:
            best=mx; bsp=sp; out[0]=q1x; out[1]=q1y; out[2]=q2x; out[3]=q2y
        if mx<0.05: break
    return best, bsp

@njit(cache=True)
def _tan(P, i, lo, hi, d):
    w=3; x=0.0;y=0.0
    for k in range(1,w+1):
        j=i+d*k
        if j<lo: j=lo
        if j>hi: j=hi
        x+=P[j,0]-P[i,0]; y+=P[j,1]-P[i,1]
    h=math.hypot(x,y)
    if h==0: return 0.0,0.0
    return x/h,y/h

@njit(cache=True)
def fit_open(P, tol2):
    """P polilínea; devuelve segmentos cúbicos [m,6]"""
    res=np.empty((len(P)+4,6)); m=0
    st=[(0,len(P)-1)]; out=np.empty(4)
    while len(st):
        i0,i1=st.pop()
        n=i1-i0
        if n<=0: continue
        p3=P[i1]
        if n==1:
            p0=P[i0]
            res[m,0]=p0[0]+(p3[0]-p0[0])/3;res[m,1]=p0[1]+(p3[1]-p0[1])/3;res[m,2]=p0[0]+(p3[0]-p0[0])*2/3;res[m,3]=p0[1]+(p3[1]-p0[1])*2/3;res[m,4]=p3[0];res[m,5]=p3[1];m+=1
            continue
        ax,ay=_tan(P,i0,0,i1,1); bx,by=_tan(P,i1,i0,len(P)-1,-1)
        if i0>0:   # tangente continua en divisiones suaves
            cx,cy=_tan(P,i0,0,len(P)-1,-1); tx=ax-cx;ty=ay-cy;h=math.hypot(tx,ty)
            if h>0: ax=tx/h;ay=ty/h
        if i1<len(P)-1:
            cx,cy=_tan(P,i1,0,len(P)-1,1); tx=bx-cx;ty=by-cy;h=math.hypot(tx,ty)
            if h>0: bx=tx/h;by=ty/h
        e,sp=_fit(P,i0,i1,ax,ay,bx,by,out)
        if e<=tol2 or n<=2:
            res[m,0]=out[0];res[m,1]=out[1];res[m,2]=out[2];res[m,3]=out[3];res[m,4]=p3[0];res[m,5]=p3[1];m+=1
        else:
            if sp<=i0: sp=i0+1
            if sp>=i1: sp=i1-1
            st.append((sp,i1)); st.append((i0,sp))
    return res[:m]

def contour_to_cubics(c, tol=1.0, sm=1.6):
    """contorno cerrado Nx2 -> (inicio, segmentos)"""
    P=c.reshape(-1,2).astype(np.float64); n=len(P)
    if n<8: return P[0], None if n<3 else np.array([[*(P[i-1]*2/3+P[i]/3),*(P[i-1]/3+P[i]*2/3),*P[i]] for i in list(range(1,n))+[0]])
    # remuestrea uniforme
    Q=np.vstack([P,P[:1]]); d=np.hypot(*np.diff(Q,axis=0).T); s=np.r_[0,np.cumsum(d)]; L=s[-1]; m=max(8,int(L/1.5))
    t=np.linspace(0,L,m,endpoint=False); R=np.c_[np.interp(t,s,Q[:,0]),np.interp(t,s,Q[:,1])]
    g=ndi.gaussian_filter1d(R,sm,axis=0,mode='wrap')
    # esquinas: giro a escala k
    k=min(6,m//4); a=np.roll(g,k,0)-g; b=np.roll(g,-k,0)-g
    cos=(a*b).sum(1)/(np.linalg.norm(a,axis=1)*np.linalg.norm(b,axis=1)+1e-9)
    ang=np.degrees(np.arccos(np.clip(cos,-1,1)))   # 180 = recto
    cand=(ang<128)&(ang==ndi.minimum_filter1d(ang,2*k+1,mode='wrap')); idx=np.flatnonzero(cand)
    # en esquinas usa el punto poco suavizado
    g2=ndi.gaussian_filter1d(R,0.7,axis=0,mode='wrap')
    w=np.zeros(m); w[idx]=1; w=np.minimum(1,ndi.gaussian_filter1d(w,1.4,mode='wrap')*3.5)[:,None]; G=g*(1-w)+g2*w
    if len(idx)==0: idx=np.array([0])
    segs=[]; st=idx[0]; G=np.roll(G,-st,0); idx=np.r_[idx-st,m]; G=np.vstack([G,G[:1]])
    for i,j in zip(idx[:-1],idx[1:]): segs.append(fit_open(np.ascontiguousarray(G[i:j+1]),tol*tol))
    return G[0], np.vstack(segs)

# ---------- segmentación ----------
def lab(img): return cv2.cvtColor(img.astype(np.float32)/255,cv2.COLOR_BGR2LAB)

def segment(bgr, mask, K=30, seed=7, merge=5.0):
    f=cv2.bilateralFilter(bgr,7,22,5); L=lab(f)
    rng=np.random.default_rng(seed); ys,xs=np.nonzero(cv2.erode(mask,np.ones((3,3),np.uint8))); 
    # pondera: mitad uniforme, mitad en zonas planas de colores raros (saturados)
    S=L[ys,xs]; n=min(len(S),160000); pick=rng.choice(len(S),n,replace=False); A=S[pick]
    ch=np.hypot(S[:,1],S[:,2]); p=(ch+4)**1.2; p/=p.sum(); B=S[rng.choice(len(S),60000,p=p)]
    X=np.vstack([A,B]).astype(np.float32); cv2.setRNGSeed(seed)
    _,_,C=cv2.kmeans(X,K,None,(3,40,0.2),2,cv2.KMEANS_PP_CENTERS)
    # fusiona centros parecidos
    C=list(C)
    while True:
        D=np.linalg.norm(np.array(C)[:,None]-np.array(C)[None],axis=2)+np.eye(len(C))*99; i,j=np.unravel_index(D.argmin(),D.shape)
        if D[i,j]>merge: break
        C[i]=(C[i]+C[j])/2; C.pop(j)
    C=np.array(C,np.float32)
    H,W=mask.shape; lb=np.empty((H,W),np.uint8)
    for y in range(0,H,256):
        d=((L[y:y+256,:,None,:]-C[None,None])**2).sum(3); lb[y:y+256]=d.argmin(2)
    # suavizado blando de fronteras
    best=np.full((H,W),-1,np.float32); o=np.zeros((H,W),np.uint8)
    for k in range(len(C)):
        b=cv2.GaussianBlur((lb==k).astype(np.float32),(0,0),1.25); m=b>best; best[m]=b[m]; o[m]=k
    return o,C,L

def clean(lb,C,mask,minarea=70,thin=2.3):
    """quita motas y franjas de antialias"""
    H,W=mask.shape
    for rnd in range(3):
        kill=np.zeros((H,W),bool); cnt=0
        for k in range(len(C)):
            m=((lb==k)&(mask>0)).astype(np.uint8)
            n,cc,st,_=cv2.connectedComponentsWithStats(m,connectivity=4)
            if n<2: continue
            dt=cv2.distanceTransform(m,cv2.DIST_L2,3); mx=ndi.maximum(dt,cc,np.arange(n))
            for i in range(1,n):
                a=st[i,4]
                if a<minarea: bad=True
                elif mx[i]<thin+ (0.9 if rnd==0 else 0.3):
                    x,y,w,h=st[i,:4]; x0,y0=max(0,x-4),max(0,y-4); sl=(slice(y0,y+h+4),slice(x0,x+w+4))
                    me=cc[sl]==i; ring=(cv2.dilate(me.astype(np.uint8),np.ones((7,7),np.uint8))>0)&~me&(mask[sl]>0)
                    if ring.sum()==0: continue
                    lr=C[lb[sl][ring],0]; l=C[k,0]; hi=(lr>l+3).mean(); lo=(lr<l-3).mean()
                    bad=hi>.18 and lo>.18
                else: bad=False
                if bad: kill[cc==i]=True if a>5e5 else False; 
                if bad and a<=5e5:
                    x,y,w,h=st[i,:4]; s=(slice(y,y+h),slice(x,x+w)); kill[s]|=cc[s]==i; cnt+=1
        if cnt==0: break
        src=kill|(mask==0); idx=ndi.distance_transform_edt(src,return_distances=False,return_indices=True)
        lb=np.where(kill,lb[idx[0],idx[1]],lb)
    return lb

def comps(m,conn=8):
    n,cc,st,_=cv2.connectedComponentsWithStats(m.astype(np.uint8),connectivity=conn); return n,cc,st

def trace_layer(lb,C,mask,inkL,tol=1.0):
    """lista ordenada de trazos: (etiqueta, [contornos])"""
    H,W=mask.shape; on=mask>0; ink=np.zeros(len(C),bool); ink[C[:,0]<inkL]=True
    isink=ink[lb]&on; items=[]
    darkest=int(np.argmin(C[:,0]))
    def add(cc,st,i,label,kind):
        x,y,w,h=st[i,:4]; x0=max(0,x-1);y0=max(0,y-1); s=(slice(y0,y+h+1),slice(x0,x+w+1)); me=(cc[s]==i).astype(np.uint8)
        cs,hi=cv2.findContours(me,cv2.RETR_CCOMP,cv2.CHAIN_APPROX_NONE,offset=(x0,y0))
        out=[(c,cv2.contourArea(c)) for c,hh in zip(cs,hi[0]) if hh[3]<0]; holes=[c for c,hh in zip(cs,hi[0]) if hh[3]>=0]
        o=max(out,key=lambda t:t[1]); keep=[o[0]]
        for hc in holes:   # solo conserva huecos que dan al fondo transparente
            hm=np.zeros((h+2,w+2),np.uint8); cv2.drawContours(hm,[hc],-1,1,-1,offset=(-x0,-y0)); hm=hm[:me.shape[0],:me.shape[1]]
            tr=((hm>0)&~on[s]).sum()
            if tr>60:
                # contornos del fondo dentro del hueco
                q,_=cv2.findContours(((hm>0)&~on[s]).astype(np.uint8),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE,offset=(x0,y0))
                keep+= [z for z in q if cv2.contourArea(z)>40]
        items.append((o[1],kind,label,keep,(x0,y0,x+w+1,y+h+1)))
    n,cc,st=comps(on)
    for i in range(1,n):
        if st[i,4]>60: add(cc,st,i,darkest,0)
    n,cc,st=comps(on&~isink,4)
    for i in range(1,n):
        if st[i,4]<30: continue
        x,y,w,h=st[i,:4]; s=(slice(y,y+h),slice(x,x+w)); v=lb[s][cc[s]==i]; add(cc,st,i,int(np.bincount(v).argmax()),1)
    for k in range(len(C)):
        n,cc,st=comps((lb==k)&on,8 if ink[k] else 4)
        for i in range(1,n):
            if st[i,4]>=30: add(cc,st,i,k,2)
    items.sort(key=lambda t:(-t[0],t[1]))
    cv=np.full((H,W),255,np.uint8); out=[]
    for a,kind,label,keep,(x0,y0,x1,y1) in items:
        m=np.zeros((y1-y0,x1-x0),np.uint8); cv2.drawContours(m,keep,-1,1,-1,offset=(-x0,-y0)); s=(slice(y0,y1),slice(x0,x1)); m=m[:cv[s].shape[0],:cv[s].shape[1]]
        t=(m>0); same=cv[s][t]==label; want=(lb[s][t]==label)&(~same)
        if kind==2 and want.sum()<max(28,0.02*t.sum()): continue
        cv[s][t]=label; 
        paths=[]
        for c in keep:
            p0,sg=contour_to_cubics(c,tol)
            if sg is not None: paths.append((p0,sg))
        if paths: out.append((label,paths))
    err=((cv!=lb)&on).mean()/on.mean()
    return out,err

def quant_paths(items):
    r=[]
    for lab_,paths in items:
        q=[]
        for p0,sg in paths:
            a=np.vstack([p0[None],sg.reshape(-1,2)]); a=np.round(a).astype(int); q.append(a)
        r.append((lab_,q))
    return r

def render(items,C,W,H,scale=0.25,bg=(150,150,160)):
    """previsualización con cv2 (supersample)"""
    im=np.full((H,W,3),bg,np.uint8); rgb=(cv2.cvtColor(C[None].astype(np.float32),cv2.COLOR_LAB2BGR)[0]*255).clip(0,255)
    T=np.linspace(0,1,7)[1:]
    for lab_,paths in items:
        polys=[]
        for a in paths:
            p=a[0].astype(float); pts=[p]
            for i in range(1,len(a),3):
                q1,q2,q3=a[i],a[i+1],a[i+2]
                for t in T: pts.append((1-t)**3*p+3*t*(1-t)**2*q1+3*t*t*(1-t)*q2+t**3*q3)
                p=q3
            polys.append(np.round(np.array(pts)*8).astype(np.int32))
        cv2.fillPoly(im,polys,tuple(map(float,rgb[lab_])),cv2.LINE_AA,3)
    return cv2.resize(im,None,fx=scale,fy=scale,interpolation=cv2.INTER_AREA)

if __name__=="__main__":
    for d in sys.argv[1:]:
        t0=time.time(); im=cv2.imread(f"up/{d}.png",cv2.IMREAD_UNCHANGED); mask=((im[...,3]>140)*255).astype(np.uint8)
        x,y,w,h=cv2.boundingRect(mask); x-=8;y-=8;w+=16;h+=16; im=im[y:y+h,x:x+w]; mask=mask[y:y+h,x:x+w]
        lb,C,_=segment(im[...,:3],mask); lb=clean(lb,C,mask); its,err=trace_layer(lb,C,mask,24); q=quant_paths(its)
        npt=sum(len(a) for _,p in q for a in p); print(d,"K",len(C),"trazos",len(q),"pts",npt,"err %.4f"%err,"%.1fs"%(time.time()-t0),"L",np.round(np.sort(C[:,0])[:6]))
        o=render(q,C,w,h,0.25); ref=im[...,:3].astype(float); al=im[...,3:]/255.; ref=(ref*al+np.array([150,150,160])*(1-al)).astype(np.uint8); ref=cv2.resize(ref,(o.shape[1],o.shape[0]),interpolation=cv2.INTER_AREA)
        cv2.imwrite(f"out/tr_{d}.png",np.hstack([ref,o]))
