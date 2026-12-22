import numpy as np
S=1.70/1.856
def Ry(a): c,s=np.cos(a),np.sin(a);return np.array([[c,0,s],[0,1,0],[-s,0,c]])
def Rx(a): c,s=np.cos(a),np.sin(a);return np.array([[1,0,0],[0,c,-s],[0,s,c]])
class Body:
    def __init__(b,f='../nathan.npz'):
        d=np.load(f,allow_pickle=True);z0=d['v'][:,2].min();b.v=(d['v']-[0,0,z0])*S;b.head=(d['head']-[0,0,z0])*S
        b.tri=d['tri'];b.uv=d['uv'];b.n=[str(x) for x in d['names']];b.par=d['par'];b.W=d['W']
    def pose(b,arm=0,leg=0,elbow=0):
        """arm: degrees below horizontal; leg: outward degrees; elbow: forward bend"""
        R={};r=np.radians
        for s,m in(('l',1),('r',-1)):
            sh=arm*.1;R['shoulder_'+s]=Ry(m*r(sh));R['upperarm_'+s]=Ry(m*r(arm-sh))
            R['lowerarm_'+s]=Ry(m*r(arm)).T@(Rx(r(elbow))@Ry(m*r(arm)))
            for p in('upperleg_','thigh_'):R[p+s]=Ry(-m*r(leg))
            R['foot_'+s]=Ry(m*r(leg))
        N=len(b.n);G=np.zeros((N,4,4));
        for i in range(N):
            M=np.eye(4);M[:3,:3]=R.get(b.n[i],np.eye(3));p=b.par[i];M[:3,3]=b.head[i]-(b.head[p] if p>=0 else 0);G[i]=(G[p] if p>=0 else np.eye(4))@M
        for i in range(N): G[i][:3,3]-=G[i][:3,:3]@b.head[i]
        T=np.einsum('vb,bij->vij',b.W,G);v=np.einsum('vij,vj->vi',T[:,:3,:3],b.v)+T[:,:3,3]
        v[:,2]-=v[:,2].min();return v
if __name__=='__main__':
    b=Body();print([n for n in b.n if n.endswith('_l') and 'finger' not in n][-14:])
    v=b.pose(70,4,12)
    from scipy.spatial import ConvexHull
    for z in(.86,.9,.94,.96,1.0,1.1,1.2,1.25,1.4,1.44):
        q=b.v[(abs(b.v[:,2]-z)<.012)&(abs(b.v[:,0])<.23)];h=ConvexHull(q[:,:2]);print(z,'circ',round(h.area*100,1),'x',q[:,0].min().round(3),q[:,0].max().round(3),'y',q[:,1].min().round(3),q[:,1].max().round(3))
    for x in(.06,.09,.12,.18):q=b.v[abs(b.v[:,0]-x)<.01];q=q[q[:,2]<1.5];print('top z at',x,q[:,2].max().round(3),q[q[:,2].argmax(),1].round(3))
    for k in('hand_l','foot_l','upperarm_l'):i=b.n.index(k);print(k,v[b.W[:,i]>.8].mean(0).round(3))
