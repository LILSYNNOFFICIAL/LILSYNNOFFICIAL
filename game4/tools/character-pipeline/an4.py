import numpy as np, scipy.sparse as sp, scipy.sparse.csgraph as cg
d=np.load('data/L_weld.npz'); V=d['V']; F=d['F']; nV=len(V); Z=V[:,2]; AX=np.abs(V[:,0])
A=Z<0.035; fa=F[A[F].all(1)]
G=sp.coo_matrix((np.ones(len(fa)*3),(fa[:,[0,1,2]].ravel(),fa[:,[1,2,0]].ravel())),shape=(nV,nV))
nc,cl=cg.connected_components(G,directed=False)
idx=np.where(A)[0]
for c in np.unique(cl[idx]):
    m=idx[cl[idx]==c]
    if len(m)>30: print(c,len(m),'x',V[m,0].min().round(3),V[m,0].max().round(3),'z',Z[m].min().round(3),Z[m].max().round(3))
