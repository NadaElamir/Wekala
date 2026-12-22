# turns the draped clothes into the files the website loads: python export.py [mesh] [tex] [combos]
import numpy as np,cv2,sys,os,json,base64,warp as wp
from scipy.ndimage import distance_transform_edt
from scipy.spatial import cKDTree
import sim,pattern
from body import Body
OUT='../../wekala-v2/img/tryon/';os.makedirs(OUT,exist_ok=True);D='cuda:0'
TOPS=['','g56','s17','g9','g8'];JK=['s27','s3'];Q=18000.
b64=lambda a:base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()
def put(n,o):
    s=json.dumps(o,separators=(',',':'));open(OUT+n+'.js','w').write(f'(window.TRYON=window.TRYON||{{}})["{n}"]={s};\n')
pos=lambda x:b64(np.round(x*Q).astype('<i2'))
def split(T,uv,grp):
    k=np.c_[T.ravel(),np.repeat(grp,3),np.round(uv.reshape(-1,2)*32768).astype(int)];u,inv=np.unique(k,axis=0,return_inverse=True);inv=inv.reshape(-1,3)
    return dict(rv=b64(u[:,0].astype('<u2')),uv=b64(u[:,2:].clip(0,65535).astype('<u2')),f=b64(inv[grp==0].astype('<u2')),b=b64(inv[grp==1].astype('<u2')))
def enc(im,q=84,ext='.webp'):
    return f'data:image/{ext[1:].replace("jpg","jpeg")};base64,'+base64.b64encode(cv2.imencode(ext,im,[cv2.IMWRITE_WEBP_QUALITY if ext=='.webp' else cv2.IMWRITE_JPEG_QUALITY,q])[1]).decode()
def bleed(im):
    a=cv2.erode((im[...,3]>235).astype('uint8'),np.ones((7,7)))>0;i=distance_transform_edt(~a,return_distances=False,return_indices=True);return im[...,:3][i[0],i[1]]
def undershirt(t,b,v):
    """second skin texture: his own tee painted as skin, so it never shows inside another top's neckline"""
    H,W=t.shape[:2];uv=np.c_[b.uv.reshape(-1,2)[:,0]*W,(1-b.uv.reshape(-1,2)[:,1])*H].reshape(-1,3,2);c=uv.mean(1).astype(int);z=b.v[b.tri].mean(1)
    hsv=cv2.cvtColor(cv2.GaussianBlur(t,(0,0),4),cv2.COLOR_BGR2HSV)[c[:,1].clip(0,H-1),c[:,0].clip(0,W-1)].astype(int)
    tee=(z[:,2]>.86)&(z[:,2]<1.52)&~((hsv[:,0]<22)&(hsv[:,1]>55))&(abs(z[:,0])<.36)
    neck=(z[:,2]>1.44)&(z[:,2]<1.52)&(hsv[:,0]<22)&(hsv[:,1]>70)&(abs(z[:,0])<.08);cn=c[neck];sk=np.array([86.,128.,196.])  # measured on his neck
    m=np.zeros((H,W),'uint8')
    for q in uv[tee]: cv2.fillConvexPoly(m,q.round().astype(int),255)
    m=cv2.dilate(m,np.ones((13,13)));a=cv2.GaussianBlur(m,(0,0),3)[...,None]/255.
    print('undershirt tris',tee.sum(),'skin',sk);return (t*(1-a)+sk*a).astype('uint8')
def tex():
    b=Body();t=cv2.resize(cv2.imread('../tex/rp_nathan_animated_003_dif.jpg'),(2048,2048),interpolation=3)
    put('body_tex',dict(own=enc(t,86,'.jpg'),bare=enc(undershirt(t,b,None),86,'.jpg')))
    for g in pattern.G:
        m=sim.load(g if g not in JK else g+'_0');o={}
        for s in 'fb':
            im=bleed(pattern.img(m['im'][s]));k=1500/max(im.shape);o[s]=enc(cv2.resize(im,None,fx=min(k,1),fy=min(k,1),interpolation=3))
        put(g+'_tex',o)
def mesh():
    b=Body();v=b.pose(sim.ARM,sim.LEG,sim.ELB);uv=b.uv.copy();uv[...,1]=1-uv[...,1]
    put('body',dict(p=pos(v),**split(b.tri,uv.clip(0,1),np.zeros(len(b.tri),int))))
    for g in pattern.G:
        m=sim.load(g if g not in JK else g+'_0');put(g,dict(p=pos(m['x']) if g not in JK else '',**split(m['T'],m['tuv'].clip(0,1),m['side'])))
        if g in('g9','g8'): put(g+'_in',dict(p=pos(sim.load(g+'_in')['x'])))
        if g in('g56','s17'):
            for j in JK:
                for o in(0,1):put(f'{g}_{j}_{o}',dict(p=pos(sim.load(f'{g}_{j}_{o}')['x'])))
    for j in JK:
        for o in(0,1):
            for t in('','g9','g8'):n=f'{j}_{o}'+('_'+t if t else '');put(n,dict(p=pos(sim.load(n)['x'])))
@wp.kernel
def ao(m:wp.uint64,p:wp.array(dtype=wp.vec3),n:wp.array(dtype=wp.vec3),k:int,out:wp.array(dtype=float),esc:wp.array(dtype=int)):
    i=wp.tid();r=wp.rand_init(7,i);s=float(0.);e=int(0)
    for j in range(k):
        d=wp.sample_unit_sphere_surface(r);c=wp.dot(d,n[i]);sg=1.
        if c<0.: sg=-1.
        q=wp.mesh_query_ray(m,p[i]+n[i]*sg*.0015+d*.0008,d,1.5)
        if q.result:
            if c>0.: s=s+wp.min(1.,q.t/.30)*2.*c
        else:
            e=e+1
            if c>0.: s=s+2.*c
    out[i]=2.*s/float(k);esc[i]=e
def nrm(P,T):
    fn=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]);N=np.zeros_like(P)
    for c in range(3):np.add.at(N,T[:,c],fn)
    return N/(np.linalg.norm(N,axis=1)[:,None]+1e-12)
def edgeverts(T):
    e=np.sort(np.vstack([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]),1);u,c=np.unique(e,axis=0,return_counts=True);return np.unique(u[c==1])
@wp.kernel
def near(m:wp.uint64,p:wp.array(dtype=wp.vec3),o:wp.array(dtype=wp.vec4)):
    i=wp.tid();q=wp.mesh_query_point_sign_normal(m,p[i],.05);o[i]=wp.vec4(9.,0.,0.,0.)
    if q.result: c=wp.mesh_eval_position(m,q.face,q.u,q.v);o[i]=wp.vec4(wp.length(c-p[i])*q.sign,c[0],c[1],c[2])
wm=lambda P,T:wp.Mesh(points=wp.array(P.astype(np.float32),dtype=wp.vec3,device=D),indices=wp.array(T.ravel().astype(np.int32),dtype=int,device=D))
inner=lambda t,j:t if not j else t+'_in' if t in('g9','g8') else t+'_'+j
def combos():
    b=Body();bv=b.pose(sim.ARM,sim.LEG,sim.ELB);jn=sim.load('s35');worst=[]
    for bt in(0,1):
        for t in TOPS:
            for j in ['']+[f'{q}_{o}' for q in JK for o in(0,1)]:
                L=[('body',bv,b.tri)]
                if bt:L.append(('bottom',jn['x'],jn['T']))
                if t:m=sim.load(inner(t,j));L.append(('top',m['x'],sim.bodypart(m) if j else m['T']))
                if j:m=sim.load(j+('_'+t if t in('g9','g8') else ''));L.append(('layer',m['x'],m['T']))
                P=np.vstack([l[1] for l in L]);o=np.cumsum([0]+[len(l[1]) for l in L]);T=np.vstack([l[2]+o[i] for i,l in enumerate(L)]);N=np.vstack([nrm(l[1],l[2]) for l in L])
                M=wm(P,T);n=len(P);A=wp.zeros(n,dtype=float,device=D);E=wp.zeros(n,dtype=int,device=D)
                wp.launch(ao,n,[M.id,wp.array(P,dtype=wp.vec3,device=D),wp.array(N,dtype=wp.vec3,device=D),160,A,E],device=D);A=A.numpy();E=E.numpy();r={}
                hid=(E==0)
                for i,l in enumerate(L[:-1]):
                    for u in L[i+1:]:
                        if (l[0],u[0])==('bottom','top') and False:continue
                        O=wp.zeros(len(l[1]),dtype=wp.vec4,device=D);wp.launch(near,len(l[1]),[wm(u[1],u[2]).id,wp.array(l[1],dtype=wp.vec3,device=D),O],device=D);O=O.numpy()
                        ed=cKDTree(u[1][edgeverts(u[2])]).query(O[:,1:])[0];h=(O[:,0]<.012)&(O[:,0]>-.03)&(abs(O[:,0])<9)&(ed>.02)
                        hid[o[i]:o[i+1]]|=h;pk=(O[:,0]>.001)&(O[:,0]<.02)&(ed<=.02)&(ed>.004);worst.append((int(pk.sum()),bt,t,j,l[0],u[0]))
                if j and t:
                    k=[l[0] for l in L].index('top');hid[o[k]:o[k+1]]|=sim.under(sim.load(inner(t,j)))
                sh=np.where(hid,0,np.clip(A**.8*255,1,255)).astype('uint8')
                for i,l in enumerate(L):r[l[0]]=b64(sh[o[i]:o[i+1]])
                put(f'c_{bt}_{t or 0}_{j or 0}',r)
    worst.sort(key=lambda a:-a[0]);print('visible outside outer layer near an edge, worst:',worst[:6])
if __name__=='__main__':
    for a in sys.argv[1:] or ['mesh','tex','combos']:globals()[a]();print(a,'done',flush=True)
