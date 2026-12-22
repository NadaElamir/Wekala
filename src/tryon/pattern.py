import numpy as np,cv2,sys
from scipy.spatial import Delaunay,cKDTree
import scipy.sparse as sp,scipy.sparse.linalg as sl
from matplotlib.path import Path
from garm import G
A=np.array
def img(f): return cv2.imread(f'../cutouts/{f}.png',-1)
def recut():
    im=cv2.imread('../photos/s33_1.img').astype(float);bg=np.median(im[:60].reshape(-1,3),0)
    m=(np.abs(cv2.GaussianBlur(im,(5,5),0)-bg).max(2)>14).astype('uint8');m=cv2.morphologyEx(m,3,np.ones((15,15)))
    c=max(cv2.findContours(m,0,1)[0],key=cv2.contourArea);m[:]=0;cv2.drawContours(m,[c],-1,1,-1);m=cv2.morphologyEx(m,2,np.ones((25,25)))
    p=img('s17_1');k=np.zeros(p.shape[:2],'uint8');cv2.fillPoly(k,[np.array([(560,0),(560,60),(600,150),(660,205),(724,222),(800,205),(860,150),(895,60),(895,0)])],1)
    H_,W_=k.shape;src=p[230:230+232].copy();q=p.copy();q[0:232][k[0:232]>0]=src[k[0:232]>0];q[...,3]=p[...,3];bl=cv2.GaussianBlur(k.astype(float),(0,0),6)[...,None];q=(p*(1-bl)+q*bl)*(1-0);q[k>0]=np.where(True,np.r_[0],0) if 0 else q[k>0];cv2.imwrite('../cutouts/s17_1b.png',np.dstack([q[...,:3],p[...,3]]).astype('uint8'))
    print('s33_1n area',m.mean(),cv2.boundingRect(c));cv2.imwrite('../cutouts/s33_1n.png',np.dstack([im,m*255]).astype('uint8'))
def contour(im,er=6):
    a=(im[...,3]>200).astype('uint8');a=cv2.copyMakeBorder(a,1,1,1,1,0);a=cv2.erode(a,np.ones((2*er+1,)*2,'uint8'))
    c=max(cv2.findContours(a,0,1)[0],key=cv2.contourArea)[:,0].astype(float)-1
    return c
def poly(p,n,closed=False):
    p=A(p,float);s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))];t=np.linspace(0,s[-1],n) if np.isscalar(n) else n*s[-1]
    return np.c_[np.interp(t,s,p[:,0]),np.interp(t,s,p[:,1])]
def arc(c,p,q):
    d0=np.linalg.norm(c-p,axis=1);d1=np.linalg.norm(c-q,axis=1);i,j=d0.argmin(),d1.argmin()
    if d0[i]>26 or d1[j]>26: return A([c[i] if d0[i]<=26 else p,c[j] if d1[j]<=26 else q],float)
    a=np.r_[c[i:j+1]] if i<=j else np.r_[c[i:],c[:j+1]]
    b=(np.r_[c[j:i+1]] if j<=i else np.r_[c[j:],c[:i+1]])[::-1]
    f=lambda x:np.linalg.norm(np.diff(x,axis=0),axis=1).sum()
    return a if f(a)<f(b) else b
def smooth(p,n=40):
    from scipy.interpolate import PchipInterpolator
    p=A(p);z=np.linspace(p[0,1],p[-1,1],n);o=np.argsort(p[:,1]);return np.c_[PchipInterpolator(p[o,1],p[o,0])(z),z]
def quad(p,n=30):   # Catmull-Rom
    p=A(p);q=np.vstack([2*p[0]-p[1],p,2*p[-1]-p[-2]]);o=[]
    for i in range(1,len(q)-2):
        for t in np.linspace(0,1,12,endpoint=False):
            a,b,c,d=q[i-1:i+3];o.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    return A(o+[p[-1]])
def segs(g):
    """half boundary (x>0) as named segments: shared outline, open edges"""
    if g['kind']=='jeans':
        s=smooth(g['side']);cr=(0,g['crotch']);hi=(g['hin'],-104.)
        return [('side',s),('hem',A([s[-1],hi])),('ins',A([hi,cr]))],A([(18.5,0),(10,-1.8),(0,-2.4)]),A([(18.5,0),(0,.8)])
    k=lambda n:A(g[n]);sd=A([g['A'],*g['side'],g['H']])
    if len(sd)>2: sd=smooth(sd[::-1])[::-1]
    sl=A([g['C2'],g['A']]);c1=A([g['S'],g['C1']])
    if g.get('wr'): # ribbed cuff: sleeve stays wide until 7 cm above the hand
        d=(k('C1')-k('S'));d/=np.linalg.norm(d);n=A([-d[1]*-1,-d[0]]);n=A([d[1],-d[0]]);w=k('C2')-7*d+4.5*n;sl=quad([g['C2'],k('C2')-4*d+1.5*n,w,g['A']])
    return [('TB',A([g['T'],g['B']])),('BS',A([g['B'],g['S']])),('sl',c1),('cuff',A([g['C1'],g['C2']])),('ul',sl),('side',sd),('hem',A([g['H'],(0,g['H'][1]-(.0))]))],quad([g['T'],*g['neck']]),A([g['T'],(0,g['T'][1]-g['dip'])])
OPEN={'hem','cuff'}
def build(id,h=1.0,scale=None):
    g=G[id];sg,nf,nb=segs(g);im={}
    # shared outline vertices, right half then mirrored
    V=[];tag=[];half=[]
    for nm,p in sg:
        n=max(2,int(round(np.linalg.norm(np.diff(p,axis=0),axis=1).sum()/h))+1);q=poly(p,n)
        half.append((nm,q,np.linspace(0,1,n)))
    panels=[]
    for side,nk in (('f',nf),('b',nb)):
        n=int(round(np.linalg.norm(np.diff(nk,axis=0),axis=1).sum()/h))+1
        H=[('neck',poly(nk,n)[::-1],np.linspace(1,0,n))]+half   # centre top -> T -> ... -> centre bottom
        spec=g[side] if g[side]!='front' else g['f'];P=spec[1]
        im[side]=spec[0] if g[side]!='front' else spec[0]+'b'
        I=img(im[side]);c=contour(I);pts=[];uv=[];key=[]
        mk=(lambda l:A(l,float))
        for sgn in (1,-1):
            # which image side: front view image right = +x ; back view image left = +x
            s=(1 if sgn>0 else 0) if side=='f' else (0 if sgn>0 else 1)
            if side=='b' and g[side]=='front': s=1 if sgn>0 else 0
            pt=lambda k:mk(P[k][s])
            for nm,q,t in H:
                if nm=='neck':
                    if side=='f' : nl=mk(spec[2]);nl=nl if s==0 else nl[::-1];m=len(nl)//2;nl=nl[:m+1]
                    elif g[side]=='front': nl=A([pt('T'),(( P['T'][0][0]+P['T'][1][0])/2,37+6)])
                    else: a=arc(c,mk(P['T'][0]),mk(P['T'][1]));a=poly(a,101);nl=a[:51] if s==0 else a[50:][::-1]
                    u=poly(nl,t)
                elif g['kind']=='jeans':
                    if nm=='side':u=poly(arc(c,pt('T'),pt('H')),t)
                    elif nm=='hem':u=poly(arc(c,pt('H'),mk(spec[3][-1])+[(6 if s else -6),0]),t)
                    else:
                        l=mk(spec[3])[::-1].copy();w=np.linspace(1,0,len(l));l[:,0]+=(5 if s else -5)*w;u=poly(l,t)
                else:
                    e={'TB':('T','B'),'BS':('B','S'),'sl':('S','C1'),'cuff':('C1','C2'),'ul':('C2','A'),'side':('A','H')}
                    if nm=='hem': a=poly(arc(c,mk(P['H'][0]),mk(P['H'][1])),101);u=poly(a[:51] if s==0 else a[50:][::-1],t)
                    elif nm=='ul' and 'J' in P:
                        a=np.vstack([arc(c,pt('C2'),pt('J')),pt('A')]);u=poly(a,t)
                    elif nm=='side' and 'J' in P:
                        a=np.vstack([pt('A'),arc(c,pt('J'),pt('H'))]);u=poly(a,t)
                    else:u=poly(arc(c,pt(e[nm][0]),pt(e[nm][1])),t)
                for a,b in zip(q,u): pts.append((a[0]*sgn,a[1]));uv.append(b);key.append((sgn,nm))
        # split jeans texture edge at the crotch: average
        pts=np.round(A(pts),5);uv=A(uv);uq,ix,inv=np.unique(pts,axis=0,return_index=True,return_inverse=True);inv=inv.ravel()
        uvb=np.zeros_like(uq);cnt=np.bincount(inv);
        for d in(0,1):uvb[:,d]=np.bincount(inv,uv[:,d])/cnt
        # outline polygon in order
        nn=len(pts)//2;loop=[*inv[:nn],*inv[nn:][::-1]];lp=[loop[0]]
        for x in loop[1:]:
            if x!=lp[-1]:lp.append(x)
        if lp[-1]==lp[0]:lp.pop()
        path=Path(uq[lp+[lp[0]]],closed=True)
        lo,hi=uq.min(0),uq.max(0);gx=np.arange(0,hi[0],h);rows=np.arange(lo[1],hi[1],h*.866)
        gp=np.vstack([np.c_[np.r_[-(gx+(h/2 if r%2 else h))[::-1],gx+(h/2 if r%2 else h)],np.full(2*len(gx),y)] for r,y in enumerate(rows)]+[np.c_[np.zeros(len(rows)),rows][1::2]*1.0])
        gp=np.unique(np.round(gp,5),axis=0)
        jk=g.get('jacket') and side=='f'
        if jk:
            ztop,zbot=nk[-1][1],g['H'][1];k=int((ztop-zbot)/(.9*h));cl=np.c_[np.zeros(k-1),np.linspace(zbot,ztop,k+1)[1:-1]];gp=np.vstack([gp[abs(gp[:,0])>.62*h],cl])
        gp=gp[path.contains_points(gp)];dense=[]
        for a,b in zip(lp,lp[1:]+[lp[0]]): dense+=[uq[a]*(1-t)+uq[b]*t for t in(0,.33,.66)]
        gp=gp[cKDTree(A(dense)).query(gp)[0]>.62*h]
        allp=np.vstack([uq,gp]);T=Delaunay(allp).simplices;ce=allp[T].mean(1)
        ar=np.cross(np.c_[allp[T[:,1]]-allp[T[:,0]],np.zeros(len(T))],np.c_[allp[T[:,2]]-allp[T[:,0]],np.zeros(len(T))])[:,2]
        ok=path.contains_points(ce)&(np.abs(ar)>.02);T=T[ok];ar=ar[ok];T[ar<0]=T[ar<0][:,::-1]
        # harmonic texture warp (displacement from best affine)
        N=len(allp);e=np.vstack([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]);M=sp.coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(N,N)).tocsr();M=((M+M.T)>0).astype(float)
        Lp=sp.diags(A(M.sum(1)).ravel())-M;nb_=len(uq);X=np.c_[allp,np.ones(N)];af=np.linalg.lstsq(X[:nb_],uvb,rcond=None)[0];d=uvb-X[:nb_]@af
        fx=np.arange(N)<nb_;Uf=np.zeros((N,2));Uf[:nb_]=uvb
        if jk: # keep the zip straight
            q=(abs(allp[:,0])<1e-4)&~fx;zt=A(spec[2][len(spec[2])//2]);zb=A(g['zip'],float);t=(allp[q,1]-zbot)/(ztop-zbot);Uf[q]=zb+(zt-zb)*t[:,None];fx|=q
            j=np.where((abs(allp[:,0])<1e-4)&(np.arange(N)<nb_))[0];Uf[j[allp[j,1].argmin()]]=zb
        U=X@af;D_=Uf-U;fr=~fx;U[fr]+=sl.spsolve(Lp[fr][:,fr].tocsc(),-Lp[fr][:,fx]@D_[fx]);U[fx]=Uf[fx]
        kt=[None]*len(uq)
        for a,b in zip(inv,key):
            if kt[a] is None or b[1] in('TB','BS','sl','ul','side','ins'):kt[a]=b[1]
        used=np.zeros(N,bool);used[T.ravel()]=1
        if (~used).any():print(id,side,'unused verts',(~used).sum())
        panels.append(dict(p=allp,T=T,U=U,k=kt+['']*(N-len(uq)),nk=set(inv[[i for i,b in enumerate(key) if b[1]=='neck']])))
    # weld shared outline
    f,b=panels;nf_=len(f['p']);tr=cKDTree(f['p']);mp=np.full(len(b['p']),-1);add=[]
    sh={'TB','BS','sl','ul','side','ins','cuff','hem'}
    for i,p in enumerate(b['p']):
        k=b['k'][i]
        if k in('TB','BS','sl','ul','side','ins'):
            dd,j=tr.query(p)
            if dd<1e-3:mp[i]=j;continue
        mp[i]=nf_+len(add);add.append(i)
    zp=np.zeros((0,2),int);P2=np.vstack([f['p'],b['p'][add]]);TT=np.vstack([f['T'],mp[b['T']][:,::-1]])
    side=np.r_[np.zeros(len(f['T'])),np.ones(len(b['T']))].astype(int)
    sy=np.r_[-np.ones(nf_),np.ones(len(add))];seam=np.zeros(len(P2),bool);seam[mp[mp<nf_]]=1;sy[seam]=0
    kk=f['k']+[b['k'][i] for i in add]
    if g.get('jacket'): # split the front along the zip
        z=np.where((abs(P2[:,0])<1e-4)&(sy<0))[0];o=len(P2);mpz={a:o+i for i,a in enumerate(z)};lf=(np.arange(len(TT))<len(f['T']))&(P2[TT].mean(1)[:,0]<0)
        for i in np.where(lf)[0]:
            for c in range(3):TT[i,c]=mpz.get(TT[i,c],TT[i,c])
        P2=np.vstack([P2,P2[z]]);sy=np.r_[sy,sy[z]];seam=np.r_[seam,seam[z]];kk=kk+[kk[i] for i in z];zp=np.c_[z,o+np.arange(len(z))]
    sz={s:img(im[s]).shape[:2] for s in im}
    TU=np.concatenate([f['U'][f['T']]/[sz['f'][1],sz['f'][0]],b['U'][b['T']][:,::-1]/[sz['b'][1],sz['b'][0]]])
    return dict(p=P2/100,T=TT,tuv=TU,side=side,sy=sy,seam=seam,k=np.array(kk,object),neckv=np.array(sorted({*f['nk'],*[mp[i] for i in b['nk']]})),im=im,id=id,zip=zp)
if __name__=='__main__':
    if 'recut' in sys.argv:recut();sys.exit()
    tiles=[]
    for id in G:
        m=build(id);print(id,len(m['p']),len(m['T']))
        for s in(0,1):
            I=img(m['im']['fb'[s]]);h,w=I.shape[:2];S=5;p=m['p']*100*S+[340,60];p[:,1]=60-m['p'][:,1]*100*S;o=np.full((580,680,3),(200,120,200),'uint8')
            if m['id'][0:]and True:
                for t,u in zip(m['T'][m['side']==s],m['tuv'][m['side']==s]):
                    q=p[t].copy();u=u*[w,h];x0,y0=np.floor(q.min(0)).astype(int);x1,y1=np.ceil(q.max(0)).astype(int)+1
                    M=np.linalg.solve(np.c_[q,np.ones(3)],u).T
                    xx,yy=np.meshgrid(np.arange(x0,x1),np.arange(y0,y1));B=np.linalg.solve(np.vstack([q.T,np.ones(3)]),np.vstack([xx.ravel(),yy.ravel(),np.ones(xx.size)]))
                    g_=(B>-1e-6).all(0);a=xx.ravel()[g_];b=yy.ravel()[g_];uv=M@np.vstack([a,b,np.ones(len(a))]);ok=(a>=0)&(a<680)&(b>=0)&(b<580)
                    c=np.clip(uv.round().astype(int),0,[[w-1],[h-1]]);cl=I[c[1],c[0]].astype(float);al=cl[:,3:]/255;o[b[ok],a[ok]]=(cl[:,:3]*al+(1-al)*[0,255,0])[ok]
            tiles.append(cv2.resize(o,None,fx=.6,fy=.6,interpolation=3))
    cv2.imwrite('../out/pat.png',np.vstack([np.hstack(tiles[i:i+4]) for i in range(0,16,4)]))
