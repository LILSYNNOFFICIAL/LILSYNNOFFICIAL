import numpy as np, json, sys
sys.path.insert(0,'scripts'); from Lcommon import deform
J={'Hips':(0,0.0,-0.06),'Spine':(0,0.01,0.04),'Spine1':(0,0.01,0.17),'Spine2':(0,0.015,0.31),'Neck':(0,0.03,0.53),'Head':(0,0.02,0.62),'HeadTop_End':(0,0.0,0.88)}
for s,nm in ((1,'Left'),(-1,'Right')):
    J[nm+'UpLeg']=(0.09*s,0.0,-0.08); J[nm+'Leg']=(0.148*s,-0.005,-0.44)
    J[nm+'Foot']=((0.175 if s>0 else -0.19),0.04,-0.80)
    J[nm+'ToeBase']=((0.205 if s>0 else -0.235),-0.08,-0.872); J[nm+'Toe_End']=((0.215 if s>0 else -0.26),-0.16,-0.88)
    J[nm+'Shoulder']=(0.045*s,0.02,0.49)
    arm=np.array([[0.205*s,0.035,0.47],[0.24*s,0.04,0.21],[0.255*s,0.02,-0.03],[0.245*s,0.0,-0.14]])
    p=deform(arm,np.ones(4))
    for k,n in enumerate(['Arm','ForeArm','Hand','HandEnd']): J[nm+n]=tuple(np.round(p[k],4))
json.dump({k:[float(x) for x in v] for k,v in J.items()},open('data/L_joints.json','w'),indent=0)
print(J['LeftArm'],J['LeftForeArm'],J['LeftHand'],J['LeftHandEnd'])
