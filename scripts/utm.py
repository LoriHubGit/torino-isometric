import math
def ll2utm(lat, lon, zone=32):
    a=6378137.0; f=1/298.257222101; k0=0.9996
    e2=f*(2-f); ep2=e2/(1-e2); lon0=math.radians((zone-1)*6-180+3)
    phi=math.radians(lat); lam=math.radians(lon)
    N=a/math.sqrt(1-e2*math.sin(phi)**2); T=math.tan(phi)**2; C=ep2*math.cos(phi)**2; A=math.cos(phi)*(lam-lon0)
    e4=e2*e2; e6=e4*e2
    M=a*((1-e2/4-3*e4/64-5*e6/256)*phi-(3*e2/8+3*e4/32+45*e6/1024)*math.sin(2*phi)+(15*e4/256+45*e6/1024)*math.sin(4*phi)-(35*e6/3072)*math.sin(6*phi))
    x=k0*N*(A+(1-T+C)*A**3/6+(5-18*T+T*T+72*C-58*ep2)*A**5/120)+500000
    y=k0*(M+N*math.tan(phi)*(A*A/2+(5-T+9*C+4*C*C)*A**4/24+(61-58*T+T*T+600*C-330*ep2)*A**6/720))
    return x,y
if __name__=='__main__':
    for n,(la,lo) in {'piazza_castello':(45.0712,7.6858),'mole':(45.0690,7.6932),'cappuccini':(45.0596,7.6996),'centro':(45.065,7.693)}.items():
        print(n, [round(v,1) for v in ll2utm(la,lo)])
