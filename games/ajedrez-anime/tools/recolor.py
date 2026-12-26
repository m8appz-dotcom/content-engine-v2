"""Vistas negras que faltan: aprende blanco->negro de la lámina frontal/lateral que existe en ambos bandos y lo aplica a la vista blanca."""
import cv2,numpy as np,sys,time
from sklearn.ensemble import ExtraTreesRegressor
def ld(d):
    im=cv2.imread(f"up/{d}.png",-1); return cv2.resize(im,None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA)
def feats(im):
    a=(im[...,3]>140); L=cv2.cvtColor(cv2.bilateralFilter(im[...,:3],5,14,3).astype(np.float32)/255,cv2.COLOR_BGR2LAB); w=a.astype(np.float32); F=[L*np.float32([1,1.4,1.4])]
    for s in (3,8,20,45):
        b=cv2.GaussianBlur(w,(0,0),s)+1e-4; F.append(np.dstack([cv2.GaussianBlur(L[...,i]*w,(0,0),s)/b for i in range(3)]))
    for r in (4,9): F.append(cv2.dilate(cv2.erode(np.where(a,L[...,0],0).astype(np.float32),np.ones((r,r))),np.ones((r,r)))[...,None])
    # croma máxima cercana
    for ch in (1,2):
        F.append(cv2.dilate(L[...,ch],np.ones((25,25)))[...,None]); F.append(cv2.erode(L[...,ch],np.ones((25,25)))[...,None])
    return np.concatenate(F,2),a
def run(train,targets):
    X=[];Y=[]; rng=np.random.default_rng(1)
    for w,b in train:
        W,B=ld(w),ld(b); F,a=feats(W); a&=B[...,3]>200; Lb=cv2.cvtColor(cv2.bilateralFilter(B[...,:3],5,14,3).astype(np.float32)/255,cv2.COLOR_BGR2LAB); ys,xs=np.nonzero(a); p=rng.choice(len(ys),min(len(ys),130000),replace=False); X.append(F[ys[p],xs[p]]); Y.append(Lb[ys[p],xs[p]])
    X=np.vstack(X);Y=np.vstack(Y); m=ExtraTreesRegressor(28,min_samples_leaf=3,max_features=.5,n_jobs=4,random_state=0).fit(X,Y*np.float32([1,1.3,1.3]))
    for d,o in targets:
        im=ld(d); F,a=feats(im); a0=im[...,3]>20; P=m.predict(F[a0])/np.float32([1,1.3,1.3]); L=np.zeros(im.shape[:2]+(3,),np.float32); L[a0]=P
        bgr=(cv2.cvtColor(L,cv2.COLOR_LAB2BGR)*255).clip(0,255).astype(np.uint8); cv2.imwrite(f"up/{o}.png",np.dstack([bgr,im[...,3]]))
J={'N':([("e3363ab4","534e3d7f")],[("b587006f","bN34"),("df0f0054","bNside"),("4b4106eb","bNback")]),
'B':([("c09b9079","725eecd5")],[("6de60425","bBside"),("30596b8c","bBback")]),
'R':([("2be7e38f","47b0690d")],[("1deb6b21","bRback"),("c6a557f5","bRside2")]),
'P':([("a704ddc5","44aeb7af"),("83dc54c2","c5d2afa5")],[("4719c615","bPfront"),("8e9a0e1e","bP34")])}
for k in sys.argv[1:]: t=time.time(); run(*J[k]); print(k,time.time()-t,flush=True)
