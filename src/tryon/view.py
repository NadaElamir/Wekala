# quick software picture of a combination: python view.py out.png name name ...
import numpy as np,cv2,sys,warp as wp
from body import Body
import sim,pattern
@wp.kernel
def cast(m:wp.uint64,o:wp.array(dtype=wp.vec3),d:wp.vec3,f:wp.array(dtype=int),uv:wp.array(dtype=wp.vec2)):
    i=wp.tid();q=wp.mesh_query_ray(m,o[i],d,10.);f[i]=-1
    if q.result: f[i]=q.face;uv[i]=wp.vec2(q.u,q.v)
def pic(names,views=(0,180,90),H=760,crop=(0,1.75),W=.95,ds=None):
    b=Body();bv=b.pose(sim.ARM,sim.LEG,sim.ELB);tex=[cv2.imread('../tex/rp_nathan_animated_003_dif.jpg',cv2.IMREAD_REDUCED_COLOR_4)]
    P=[bv];T=[b.tri];U=[np.c_[b.uv.reshape(-1,2)[:,0],1-b.uv.reshape(-1,2)[:,1]].reshape(-1,3,2)];I=[np.zeros(len(b.tri),int)];o=len(bv)
    for n in names:
        m=sim.load(n) if isinstance(n,str) else n;P.append(m['x']);T.append(m['T']+o);o+=len(m['x']);U.append(m['tuv']);k=len(tex)
        for s in 'fb':
            im=pattern.img(m['im'][s]);a=(im[...,3]<250).astype('uint8');im=im[...,:3].copy();sm=cv2.resize(im,None,fx=.5,fy=.5);sa=cv2.resize(cv2.dilate(a,np.ones((5,5))),sm.shape[1::-1],interpolation=0);tex.append(cv2.resize(sm,im.shape[1::-1]) if 0 else im)
        I.append(k+m['side'])
    P=np.vstack(P).astype(np.float32);T=np.vstack(T);U=np.vstack(U);I=np.concatenate(I)
    fn=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]);N=np.zeros_like(P)
    for c in range(3):np.add.at(N,T[:,c],fn)
    N/=np.linalg.norm(N,axis=1)[:,None]+1e-12
    M=wp.Mesh(points=wp.array(P,dtype=wp.vec3,device='cuda:0'),indices=wp.array(T.ravel().astype(np.int32),dtype=int,device='cuda:0'))
    z=np.linspace(crop[1],crop[0],H);w=int(H*W/(crop[1]-crop[0]));x=np.linspace(-W/2,W/2,w);out=[]
    for a in views:
        a=np.radians(a);r=np.array([np.cos(a),np.sin(a),0]);d=np.array([-np.sin(a),np.cos(a),0]);xx,zz=np.meshgrid(x,z)
        O=(xx[...,None]*r-3*d+zz[...,None]*[0,0,1]).reshape(-1,3);f=wp.zeros(len(O),dtype=int,device='cuda:0');uv=wp.zeros(len(O),dtype=wp.vec2,device='cuda:0')
        wp.launch(cast,len(O),[M.id,wp.array(O,dtype=wp.vec3,device='cuda:0'),wp.vec3(*d),f,uv],device='cuda:0');f=f.numpy();uv=uv.numpy();ok=f>=0;ff=f[ok];B=np.c_[uv[ok],1-uv[ok].sum(1)]
        n=(N[T[ff]]*B[...,None]).sum(1);n/=np.linalg.norm(n,axis=1)[:,None];back=(n@d)>0;n[back]*=-1
        L=-d*.6+r*-.45+np.array([0,0,.75]);L/=np.linalg.norm(L);sh=.42+.75*np.clip(n@L,0,1)
        t=(U[ff]*B[...,None]).sum(1);c=np.zeros((ok.sum(),3))
        for k in np.unique(I[ff]):
            q=I[ff]==k;h_,w_=tex[k].shape[:2];c[q]=tex[k][np.clip((t[q,1]*h_).astype(int),0,h_-1),np.clip((t[q,0]*w_).astype(int),0,w_-1)]
        c=c+14*(c.mean(1,keepdims=True)<40);c*=(sh*np.where(back,.55,1))[:,None];im=np.full((len(O),3),225.);im[ok]=c;out.append(im.reshape(H,w,3))
    return np.clip(np.hstack(out),0,255).astype('uint8')
if __name__=='__main__': cv2.imwrite(sys.argv[1],pic(sys.argv[2:]))
