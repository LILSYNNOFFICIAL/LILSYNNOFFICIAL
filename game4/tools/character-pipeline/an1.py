import numpy as np
for n in ['L','G']:
    d=np.load(f'data/{n}_hi.npz'); v=d['v']; f=d['f']
    print(n, v.shape, f.shape, v.min(0), v.max(0))
    # weld
    q=np.round(v/1e-5).astype(np.int64)
    u,inv=np.unique(q,axis=0,return_inverse=True)
    inv=inv.ravel()
    F=inv[f]; V=np.zeros((len(u),3)); V[inv]=v
    np.savez(f'data/{n}_weld.npz',V=V,F=F)
    print('welded',len(V))
