import numpy as np,warp as wp,sys,os,time,pickle
from scipy.spatial import cKDTree,ConvexHull
from body import Body
import pattern
wp.config.quiet=True;wp.init();D='cuda:0'
ARM=73;LEG=5;ELB=14;WAIST=.965
@wp.kernel
def integ(x:wp.array(dtype=wp.vec3),xo:wp.array(dtype=wp.vec3),v:wp.array(dtype=wp.vec3),w:wp.array(dtype=float),dt:float,damp:float,gr:float):
    i=wp.tid();xo[i]=x[i]
    if w[i]>0.: x[i]=x[i]+(v[i]*damp+wp.vec3(0.,0.,-9.8*gr)*dt)*dt
@wp.kernel
def pin(x:wp.array(dtype=wp.vec3),ix:wp.array(dtype=int),a:wp.array(dtype=wp.vec3),b:wp.array(dtype=wp.vec3),t:float):
    i=wp.tid();x[ix[i]]=wp.lerp(a[i],b[i],t)
@wp.kernel
def dist(x:wp.array(dtype=wp.vec3),w:wp.array(dtype=float),e:wp.array(dtype=wp.vec2i),r:wp.array(dtype=float),al:wp.array(dtype=float),o:int,oneway:int):
    k=wp.tid()+o;i=e[k][0];j=e[k][1];d=x[i]-x[j];l=wp.length(d);s=w[i]+w[j]
    if s==0. or l<1.e-7: return
    if oneway==1 and l>r[k]: return
    c=d/l*((l-r[k])/(s+al[k]));x[i]=x[i]-c*w[i];x[j]=x[j]+c*w[j]
@wp.kernel
def selfc(g:wp.uint64,x:wp.array(dtype=wp.vec3),p:wp.array(dtype=wp.vec3),sy:wp.array(dtype=float),ds:wp.array(dtype=float),w:wp.array(dtype=float),th:float,out:wp.array(dtype=wp.vec3)):
    i=wp.tid();xi=x[i];a=wp.vec3(0.,0.,0.);n=float(0.)
    for j in wp.hash_grid_query(g,xi,th):
        if j==i: continue
        d=xi-x[j];l=wp.length(d)
        if l<th and l>1.e-7:
            rd=wp.length(p[i]-p[j])
            if sy[i]*sy[j]<=0.: rd=wp.max(rd,ds[i]+ds[j])
            if rd>1.6*th: a=a+d/l*(th-l)*.5;n=n+1.
    if n>0.: out[i]=a/n*1.3*w[i]
    else: out[i]=wp.vec3(0.,0.,0.)
@wp.kernel
def addv(x:wp.array(dtype=wp.vec3),o:wp.array(dtype=wp.vec3)):
    i=wp.tid();x[i]=x[i]+o[i]
@wp.kernel
def lerpv(a:wp.array(dtype=wp.vec3),b:wp.array(dtype=wp.vec3),t:float,o:wp.array(dtype=wp.vec3)):
    i=wp.tid();o[i]=wp.lerp(a[i],b[i],t)
@wp.kernel
def coll(m:wp.uint64,x:wp.array(dtype=wp.vec3),xo:wp.array(dtype=wp.vec3),w:wp.array(dtype=float),vel:wp.array(dtype=wp.vec3),hard:wp.array(dtype=float),gap:wp.array(dtype=float),off0:float,mu:float,dt:float):
    i=wp.tid()
    if w[i]==0.: return
    off=off0
    if off0<0. and hard[i]>0.: off=0.
    if off0>0.: off=off+gap[i]
    p=x[i];q=wp.mesh_query_point_sign_normal(m,p,.12)
    if q.result:
        c=wp.mesh_eval_position(m,q.face,q.u,q.v);d=p-c;l=wp.length(d);n=wp.mesh_eval_face_normal(m,q.face)
        if l>1.e-5: n=d/l*q.sign
        pen=off-l*q.sign
        if pen>0.:
            p=p+n*wp.min(pen,.006)
            bv=wp.mesh_eval_velocity(m,q.face,q.u,q.v)*dt
            dx=p-xo[i]-bv;t=dx-n*wp.dot(dx,n);tl=wp.length(t)
            if tl>1.e-9: p=p-t*wp.min(1.,mu*pen/tl)
    if p[2]<.004:
        t=wp.vec3(p[0]-xo[i][0],p[1]-xo[i][1],0.);p=wp.vec3(p[0],p[1],.004)-t*.6
    x[i]=p
@wp.kernel
def inside(m:wp.uint64,x:wp.array(dtype=wp.vec3),o:wp.array(dtype=wp.vec3)):
    i=wp.tid();q=wp.mesh_query_point_sign_normal(m,x[i],.12);d=1.
    if q.result: d=q.sign*wp.length(x[i]-wp.mesh_eval_position(m,q.face,q.u,q.v))
    o[i]=wp.vec3(d,0.,0.)
@wp.kernel
def inside_of(m:wp.uint64,x:wp.array(dtype=wp.vec3),ef:wp.array(dtype=float),skip:wp.array(dtype=float)):
    i=wp.tid()
    if skip[i]>0.: return
    q=wp.mesh_query_point_sign_normal(m,x[i],.07)
    if q.result:
        a=wp.mesh_get_index(m,q.face*3);b=wp.mesh_get_index(m,q.face*3+1);c=wp.mesh_get_index(m,q.face*3+2)
        if ef[a]+ef[b]+ef[c]>.5: return
        p=wp.mesh_eval_position(m,q.face,q.u,q.v);d=p-x[i];l=wp.length(d);s=l*q.sign
        if s>-.005:
            n=wp.mesh_eval_face_normal(m,q.face);x[i]=x[i]-n*wp.min(s+.005,.0015)
@wp.kernel
def velo(x:wp.array(dtype=wp.vec3),xo:wp.array(dtype=wp.vec3),v:wp.array(dtype=wp.vec3),dt:float,vm:float):
    i=wp.tid();u=(x[i]-xo[i])/dt;l=wp.length(u)
    if l>vm: u=u*(vm/l)
    v[i]=u
def color(e,n):
    used=[0]*n;c=np.zeros(len(e),int)
    for k,(i,j) in enumerate(e.tolist()):
        m=~(used[i]|used[j]);b=m&-m;c[k]=b.bit_length()-1;used[i]|=b;used[j]|=b
    o=np.argsort(c,kind='stable');return o,np.r_[0,np.cumsum(np.bincount(c))]
MAT=dict(g56=dict(b=40,b2=0,mu=.35),s17=dict(b=60,b2=0,mu=.35),g9=dict(b=14,b2=150,mu=.35),g8=dict(b=14,b2=150,mu=.35),s27=dict(b=5,b2=40,mu=.25),s3=dict(b=6,b2=50,mu=.25),s35=dict(b=5,b2=60,mu=.3),s33=dict(b=5,b2=60,mu=.3))
def rest(m,shrink=1.):
    p=m['p'].copy()
    if shrink!=1.: # slimmer copy worn under a jacket: narrower across the chest, and across the sleeve
        g=pattern.G[m['id']];S=np.array(g['S'])/100;C=(np.array(g['C1'])+np.array(g['C2']))/200;A_=np.array(g['A'])/100
        x=abs(p[:,0]);sg=np.sign(p[:,0]);d=C-(S+A_)/2;d/=np.linalg.norm(d);q=np.c_[x,p[:,1]]-(S+A_)/2;t=q@d;ax=(S+A_)/2+t[:,None]*d
        body=np.c_[x*shrink,p[:,1]];slv=ax+(q-t[:,None]*d)*(shrink-.04)+np.array([(shrink-1)*A_[0],0]);k=np.clip(t/.06+.5,0,1)[:,None];r=body*(1-k)+slv*k
        p=np.c_[r[:,0]*sg,r[:,1]]
    return p
def run(id,static=None,traj=None,shrink=1.,open_=False,h=1.0,T=(1.2,1.6,1.6),sub=20,rec=False,verbose=True,gap=0.,outer=None):
    """static: (verts,tris) already worn below. traj: moving inner layer {frames,tris}"""
    t0=time.time();m=pattern.build(id,h);g=pattern.G[id];jeans=g['kind']=='jeans';mt=MAT[id];b=Body()
    p=rest(m,shrink);n=len(p);tr=m['T'];sy=m['sy'];sd=cKDTree(m['p'][m['seam']]).query(m['p'])[0]
    # start shape: puffed around the body
    x=np.zeros((n,3));th0=0
    if not jeans:cc=(np.array(g['C1'])+np.array(g['C2']))/200;th0=min(42,np.degrees(np.arctan2(1.397-1.452-cc[1],cc[0]-.18)))
    if jeans:
        z0=WAIST;x[:,0]=m['p'][:,0];x[:,2]=m['p'][:,1]+z0;cy=.0
    else:
        nw=g['T'][0]/100 if g['T'][1]<=0 else g['B'][0]/100
        z0=1.452;x[:,0]=m['p'][:,0];x[:,2]=m['p'][:,1]+z0;cy=.01
    x[:,1]=cy+sy*np.minimum(.155 if not jeans else .15,np.sqrt(sd*(.3 if jeans else .2))+.002)
    # waistband
    pins=None
    if jeans:
        nv=np.array([i for i in m['neckv']]);sl=b.v[abs(b.v[:,2]-WAIST)<.015];sl=sl[abs(sl[:,0])<.25];hu=sl[ConvexHull(sl[:,:2]).vertices][:,:2];ce=hu.mean(0);hu=hu+(hu-ce)/np.linalg.norm(hu-ce,axis=1)[:,None]*.007
        lp=np.vstack([hu,hu[:1]]);s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(lp,axis=0),axis=1))];C=s[-1]
        fr=np.interp(0,*[a for a in (lambda q:(q[:,0],q[:,1]))(np.array(sorted([(lp[i,0],s[i]) for i in range(len(lp)) if lp[i,1]<ce[1]])))])
        u=np.where(sy[nv]<0,m['p'][nv,0],0)/.74;bk=sy[nv]>0;u[bk]=(np.sign(m['p'][nv[bk],0]+1e-9)*(.37-abs(m['p'][nv[bk],0])))/.74
        sm=sy[nv]==0;u[sm]=np.sign(m['p'][nv[sm],0])*.25
        q=(fr+u*C)%C;tg=np.c_[np.interp(q,s,lp[:,0]),np.interp(q,s,lp[:,1]),WAIST+m['p'][nv,1]]
        f=1+(C/.74-1)*np.clip(1+p[:,1]/.14,0,1);p[:,0]*=f;
        pins=(wp.array(nv,dtype=int,device=D),wp.array(x[nv],dtype=wp.vec3,device=D),wp.array(tg,dtype=wp.vec3,device=D))
    # springs
    E={};
    for t in tr.tolist():
        for a,b_,c in((0,1,2),(1,2,0),(2,0,1)): E.setdefault((min(t[a],t[b_]),max(t[a],t[b_])),[]).append(t[c])
    e=np.array(list(E));r=np.linalg.norm(p[e[:,0]]-p[e[:,1]],axis=1)
    bd=[];br=[]
    P3=lambda i:p[i]
    for (i,j),o in E.items():
        if len(o)==2:
            if sy[o[0]]*sy[o[1]]<0: # across a seam: as if laid flat open
                ax=p[j]-p[i];L=np.linalg.norm(ax);hh=[abs(np.cross(np.r_[ax,0],np.r_[p[k]-p[i],0])[2])/L for k in o];s_=[(p[k]-p[i])@ax/L for k in o];br.append((np.hypot(s_[0]-s_[1],sum(hh)),6.))
            else: br.append((np.linalg.norm(p[o[0]]-p[o[1]]),1.))
            bd.append(o)
    bd=np.array(bd);br=np.array(br)
    if len(m['zip']) and not open_:e=np.vstack([e,m['zip']]);r=np.r_[r,np.full(len(m['zip']),1e-4)]
    al=np.full(len(e),.02);ba=mt['b']*br[:,1]
    dist2=[(e,r,al),(bd,br[:,0],ba)]
    cols=[]
    for ed,rr,aa in dist2:
        o,off=color(ed,n);cols.append((wp.array(ed[o].astype(np.int32),dtype=wp.vec2i,device=D),wp.array(rr[o],dtype=float,device=D),wp.array(aa[o],dtype=float,device=D),off))
    w=np.ones(n)
    if pins:w[m['neckv']]=0
    X=wp.array(x,dtype=wp.vec3,device=D);XO=wp.clone(X);V=wp.zeros_like(X);O=wp.zeros_like(X);W=wp.array(w,dtype=float,device=D)
    PP=wp.array(np.c_[m['p'],np.zeros(n)],dtype=wp.vec3,device=D);SY=wp.array(sy,dtype=float,device=D);GP=wp.array(gap*np.clip((.34-abs(m['p'][:,0]))/.06,0,1),dtype=float,device=D);HD=wp.array((abs(m['p'][:,0])>.4).astype(float)*(0 if jeans or 'wr' not in g and 'jacket' not in g else 1),dtype=float,device=D);DS=wp.array(sd,dtype=float,device=D);hg=wp.HashGrid(64,64,64,device=D)
    # collider key poses, 60 per second
    F=[int(t*60) for t in T];ease=lambda t:t*t*(3-2*t)
    def arm(fr):
        if fr<F[0]:return th0
        return th0+(ARM-th0)*ease(min(1,(fr-F[0])/F[1]))
    if traj:th0=42
    sv,st=static if static else (np.zeros((0,3)),np.zeros((0,3),int))
    leg=lambda fr:LEG
    def cv(fr):
        a=arm(fr);bv=b.pose(a,leg(fr),ELB*min(1,max(0,(a-42)/(ARM-42))));L=[bv,sv]
        if traj:
            k=np.clip((a-42)/(ARM-42)*(len(traj['f'])-1),0,len(traj['f'])-1) if fr<F[0]+F[1] else len(traj['f'])-1;i=int(k);j=min(i+1,len(traj['f'])-1);L.append(traj['f'][i]*(1-k+i)+traj['f'][j]*(k-i))
        return np.vstack(L).astype(np.float32)
    ct=[b.tri,st+len(b.v)]+([traj['t']+len(b.v)+len(sv)] if traj else [])
    cur=cv(0);M=wp.Mesh(points=wp.array(cur,dtype=wp.vec3,device=D),velocities=wp.zeros(len(cur),dtype=wp.vec3,device=D),indices=wp.array(np.vstack(ct).ravel().astype(np.int32),dtype=int,device=D))
    if outer:
        import export
        ef=np.zeros(len(outer[0]));ef[export.edgeverts(outer[1])]=1;EF=wp.array(ef,dtype=float,device=D);SK=wp.array(under(m).astype(float),dtype=float,device=D)
        OM=wp.Mesh(points=wp.array(outer[0],dtype=wp.vec3,device=D),indices=wp.array(outer[1].ravel().astype(np.int32),dtype=int,device=D))
    dt=1/60/sub;frames=[];th=.0075 if h>=1 else .0055
    A_=wp.array(cur,dtype=wp.vec3,device=D);tot=sum(F)
    for fr in range(tot):
        nx=cv(fr+1);mv=np.abs(nx-cur).max()>1e-7
        B_=wp.array(nx,dtype=wp.vec3,device=D);M.velocities.assign((nx-cur)*60)
        ramp=min(1,fr/(F[0]*.7));off=(-.02 if jeans else -.018)*(1-ramp)**1.5+.0035*ramp;calm=fr>F[0]+F[1]
        for s in range(sub):
            if mv: wp.launch(lerpv,len(cur),[A_,B_,(s+1)/sub,M.points],device=D);M.refit()
            wp.launch(integ,n,[X,XO,V,W,dt,.997 if not calm else .994,0. if ramp<1 and not jeans else 1.],device=D)
            if pins:wp.launch(pin,len(pins[0]),[X,*pins,ease(min(1,(fr+s/sub)/(F[0]*.7)))],device=D)
            for (ed,rr,aa,off_) in cols:
                for c in range(len(off_)-1): wp.launch(dist,int(off_[c+1]-off_[c]),[X,W,ed,rr,aa,int(off_[c]),0],device=D)
            if s%2==0:
                hg.build(X,th);wp.launch(selfc,n,[hg.id,X,PP,SY,DS,W,th,O],device=D);wp.launch(addv,n,[X,O],device=D)
            if outer and fr>F[0]+F[1]+20: wp.launch(inside_of,n,[OM.id,X,EF,SK],device=D)
            wp.launch(coll,n,[M.id,X,XO,W,V,HD,GP,off,mt['mu'],dt],device=D)
            wp.launch(velo,n,[X,XO,V,dt,2.5],device=D)
        A_=B_;cur=nx
        if rec and arm(fr+1)>=42 and fr<F[0]+F[1] and (fr%2==0 or arm(fr)<42):frames.append((arm(fr+1),X.numpy()))
    out=X.numpy()
    if not np.isfinite(out).all():print('NAN')
    ln=np.linalg.norm(out[e[:,0]]-out[e[:,1]],axis=1)/np.maximum(r,.002)
    print(id,'verts',n,'stretch p50/p99',np.percentile(ln,[50,99]).round(3),'z',out[:,2].min().round(3),out[:,2].max().round(3),'sec',round(time.time()-t0,1),flush=True)
    wp.launch(inside,n,[M.id,X,O],device=D);dep=O.numpy()[:,0];m['bad']=int((dep<-.004).sum());print('  inside body:',m['bad'],flush=True)
    m['x']=out;m['shrink']=shrink
    if rec:
        a=np.array([f[0] for f in frames]);ts=np.linspace(42,ARM,25);fs=[]
        for t in ts:
            i=np.clip(np.searchsorted(a,t),1,len(a)-1);k=np.clip((t-a[i-1])/max(a[i]-a[i-1],1e-6),0,1);fs.append(frames[i-1][1]*(1-k)+frames[i][1]*k)
        fs[-1]=out;m['traj']=dict(f=fs,t=tr)
    return m
def under(m):
    """parts of a top that a jacket fully hides (sleeves): left out so they cannot snag"""
    x=abs(m['p'][:,0]);y=m['p'][:,1]
    return x>.36 if m['id'] in('g9','g8') else (x>.19)&(y>pattern.G[m['id']]['A'][1]/100-.01)
def bodypart(m): return m['T'][~under(m)[m['T']].all(1)]
def save(m,n): pickle.dump(m,open(f'../out/{n}.pkl','wb'))
def load(n): return pickle.load(open(f'../out/{n}.pkl','rb'))
if __name__=='__main__':
    a=sys.argv[1]
    if a in('s35','s33'): save(run(a,T=(1.5,.5,2.0)),a)
    elif a=='all':
        j=load('s35');J=(j['x'],j['T']);inn={}
        for t in('g56','s17','g9','g8'):
            if 'jack' not in sys.argv: save(run(t,static=J),t)
            m=run(t,static=J,shrink=.86,rec=True);tj=m.pop('traj');save(m,t+'_in');inn[t]=tj
        for q in('s27','s3'):
            for o in(0,1):
                save(run(q,static=J,open_=o),f'{q}_{o}')
                for t in inn: save(run(q,static=J,traj=inn[t],open_=o),f'{q}_{o}_{t}')
    elif a=='jackets':   # a jacket alone or over a tee: leave a small gap, then fit the tee inside
        j=load('s35');J=(j['x'],j['T'])
        for q in sys.argv[2:]:
            for o in(0,1):
                if 'keep' not in os.environ:save(run(q,static=J,open_=o,gap=.012),f'{q}_{o}')
                k=load(f'{q}_{o}')
                for t in('g56','s17'): save(run(t,static=J,shrink=.86,outer=(k['x'],k['T'])),f'{t}_{q}_{o}')
    elif a=='sweat':   # long sleeves under a jacket: only the jacket sleeve is modelled below the shoulder
        j=load('s35');J=(j['x'],j['T'])
        for t in('g9','g8'):
            save(run(t,static=J),t)
            m=run(t,static=J,shrink=.86,rec=True);tj=m.pop('traj');save(m,t+'_in');tj['t']=bodypart(m)
            for q in('s27','s3'):
                for o in(0,1): save(run(q,static=J,traj=tj,open_=o),f'{q}_{o}_{t}')
    else:
        j=load('s35');save(run(a,static=(j['x'],j['T'])),a)
