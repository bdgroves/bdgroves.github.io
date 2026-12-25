import bake as BK,json,data2,cv2,sys
BK.D=data2.D2;BK.M.clear();BK.M.update(data2.META)
src=open('bake.py').read()
for n in (sys.argv[1:] or list(BK.M)):BK.bake(n);print(n,end=' ')
