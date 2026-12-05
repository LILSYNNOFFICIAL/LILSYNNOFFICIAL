import numpy as np, trimesh, json, matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
d=np.load('data/L_weld.npz'); m=trimesh.Trimesh(d['V'],d['F'],process=False)
zs=np.round(np.arange(0.02,0.56,0.01),3); res={}
plotz=[0.06,0.12,0.2,0.3,0.38,0.44,0.48,0.52]
fig,ax=plt.subplots(2,4,figsize=(16,6)); ax=ax.ravel(); k=0
for z in zs:
    s=m.section(plane_origin=[0,0,z],plane_normal=[0,0,1])
    P=np.vstack([e for e in s.discrete])
    row={}
    for sd in (1,-1):
        X=P[:,0]*sd; Y=P[:,1]
        win=(X>0.15)&(X<0.235)
        fr=win&(Y<0.0); bk=win&(Y>0.04)
        if fr.sum()==0 or bk.sum()==0: continue
        i=np.where(fr)[0][np.argmax(Y[fr])]; j=np.where(bk)[0][np.argmin(Y[bk])]
        row[sd]=[float(P[i,0]),float(P[i,1]),float(P[j,0]),float(P[j,1])]
    res[float(z)]=row
    if any(abs(z-pz)<1e-6 for pz in plotz):
        a=ax[k]; k+=1
        for e in s.discrete: a.plot(e[:,0],e[:,1],'k-',lw=0.6)
        for sd,r in row.items(): a.plot([r[0],r[2]],[r[1],r[3]],'r.-')
        a.set_aspect('equal'); a.set_title(str(z)); a.set_xlim(-0.35,0.35); a.set_ylim(-0.2,0.2)
plt.tight_layout(); plt.savefig('_crease.png',dpi=70)
json.dump(res,open('data/L_crease_raw.json','w'))
for z,r in res.items():
    print(z, {k:[round(x,3) for x in v] for k,v in r.items()})
