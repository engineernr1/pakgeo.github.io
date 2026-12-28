"""Draws the twelve placeholder specimens.

    python tools/museum/placeholder_art.py output-folder overview.png

Needs numpy, scipy and pillow.
"""
import numpy as np, sys
from scipy.ndimage import gaussian_filter as G, zoom
from scipy.spatial import cKDTree
from PIL import Image
from concurrent.futures import ProcessPoolExecutor
OUT=sys.argv[1]; n=1000
Y,X=np.mgrid[-1.25:1.25:n*1j,-1.25:1.25:n*1j]; R=np.hypot(X,Y); T=np.arctan2(Y,X)
def noise(r,s,o=6):
    a=np.zeros((n,n))
    for i in range(o):
        k=int(s*2**i)+3; z=zoom(r.normal(size=(k,k)),n/k,order=3)[:n,:n]; a+=np.pad(z,((0,n-z.shape[0]),(0,n-z.shape[1])),'edge')/1.9**i
    return a/a.std()
def rock(r,sx=1,sy=.8,p=2.6,w=.05):
    d=((abs(X)/sx)**p+(abs(Y)/sy)**p)**(1/p)+w*noise(r,3,4); return np.maximum(d,0)
def cells(r,c):
    pts=r.uniform(-1.3,1.3,(c,2)); d,i=cKDTree(pts).query(np.c_[X.ravel(),Y.ravel()],k=2); return d[:,0].reshape(n,n),d[:,1].reshape(n,n),i[:,0].reshape(n,n)
C=lambda *a:np.array(a)/255.
def mk(k):
    r=np.random.default_rng(k*7+3); f=noise(r,4); fine=noise(r,60,3); spec=.12; bump=.02; nrm=None
    if k==1:
        d=rock(r,.95,.85,3,.05); a,b,i=cells(r,60); o=r.integers(0,3,60); t=.5; base=np.array([[-.75,-.3],[.7,-.35],[.05,.8]])
        v=base[o]+r.normal(0,.13,(60,2)); nrm=v[i]; h=np.sqrt(np.clip(1-d**2,0,1))*.45; tone=r.uniform(.75,1.15,60)[i][...,None]
        c=(C(236,150,128)*(1-.5*np.clip(f*.3+.4,0,1))[...,None]+C(255,222,205)*(.5*np.clip(f*.3+.4,0,1))[...,None])*tone; spec=.75; bump=.004
    elif k==2:
        d=rock(r,1.05,.95,3.2); h=np.sqrt(np.clip(1-d**4,0,1))*.22; x,y=X/.52,Y/.8; e=np.sqrt(x*x+y*y); b=np.clip(1-e**2.4,0,1)**.5
        ax=np.exp(-(x/.3)**4); ribs=np.abs(np.sin((y-.12*abs(x)**1.5)*19))**.7; th=(y>-.42)&(y<.78); head=y<=-.42
        t=b*(.16+.13*ax)*(1-.45*(1-ribs)*th)+head*b*.08*np.exp(-(x/.33)**4); h+=t; m=np.clip(b*4,0,1)[...,None]
        c=C(126,116,98)*(1-m)+C(74,56,42)*m; spec=.25
    elif k==3:
        y=Y+.15; d=np.hypot(X/(1+.12*np.cos(2*T)),y/.88)+.012*np.sin(T*2); ap=np.arctan2(X,y+.95); rr=np.hypot(X,y+.95)
        h=np.sqrt(np.clip(1-d**2,0,1))*.62-.12*np.exp(-(X/.16)**2)*np.clip(y+.4,0,1); h+=.022*np.sin(ap*52)*np.clip(rr*1.2-.2,0,1)+.012*np.sin(rr*42+f*.4)
        c=C(178,150,112)*np.ones((n,n,1))*(1+.1*np.sin(rr*21))[...,None]
    elif k==4:
        w=.36; tt=(np.log(np.maximum(R,.02)/1.02)/w-(-T))/(2*np.pi); fr=tt-np.floor(tt); d=np.where(R>0,R*np.exp(0),0); out=1.02*np.exp(w*((-T)%(2*np.pi)-2*np.pi)*.35)
        d=R/np.maximum(out,.3); tube=np.sin(np.pi*np.clip(fr,0,1))**.65; th=np.log(np.maximum(R,.02))/w*6
        h=tube*(.05+.38*R)+.03*tube*np.sin(T*26+R*3)*np.clip(R*2,0,1); c=(C(150,112,72)*(.75+.35*tube)[...,None]); spec=.4; f=f*.5
    elif k in(5,7,8):
        d=rock(r,1.02,.8,2.7,.06); h=np.sqrt(np.clip(1-d**2.6,0,1))*.5+.035*f
        if k==5: a,b,i=cells(r,5200); g=np.clip(1-(a/.0165)**2,0,1); h+=.012*np.sqrt(g); c=C(150,132,106)*(1-g[...,None])+C(214,198,168)*g[...,None]
        else:
            a,b,i=cells(r,1500 if k==7 else 900); pal=np.array([C(222,216,206),C(196,188,182),C(168,170,176),C(214,196,178),C(48,46,48)] if k==7 else [C(38,36,40),C(52,48,50),C(30,30,34),C(74,86,66)])
            c=pal[r.choice(len(pal),len(a.ravel())and a.size and 1500,p=[.34,.26,.16,.12,.12] if k==7 else [.4,.3,.2,.1])[i]]; h+=.006*r.normal(size=1500)[i]; spec=.3 if k==7 else .7
    elif k==6:
        d=rock(r,1.12,1.0,5,.04); h=np.clip(1-d**8,0,1)*.2+.012*f; a,b,i=cells(r,26); h-=.03*np.exp(-((b-a)/.014)**2)
        t=np.zeros((n,n))
        for an,l in((-28,.62),(0,.78),(28,.62)):
            q=np.radians(an); u=X*np.cos(q)+(Y-.45)*np.sin(q); v=-(-X*np.sin(q)+(Y-.45)*np.cos(q)); s=np.clip(v/l,0,1); t=np.maximum(t,np.exp(-(u/(.135*(1.05-.72*s**2)))**4)*(v>-.12)*np.clip((l+.18-v)/.1,0,1))
        t=G(np.maximum(t,np.exp(-((X/.2)**2+((Y-.42)/.18)**2)**2)),7); h-=.15*t; c=C(170,150,118)*(1-.38*t)[...,None]
    elif k==9:
        d=rock(r,1.03,.82,2.8,.05); h=np.sqrt(np.clip(1-d**2.6,0,1))*.45+.02*f; c=np.ones((n,n,3))*C(168,150,120)
        for _ in range(44):
            x,y=r.uniform(-.95,.95),r.uniform(-.75,.75); s=r.uniform(.07,.17); q=r.uniform(0,3.1); u=(X-x)*np.cos(q)+(Y-y)*np.sin(q); v=(-(X-x)*np.sin(q)+(Y-y)*np.cos(q))/r.uniform(.45,1); e=np.hypot(u,v)/s
            g=np.clip((1-e)*9,0,1); sp=.5+.5*np.sin(e*32+np.arctan2(v,u)); h+=g*(.03+.008*sp); c=c*(1-g[...,None])+g[...,None]*(C(226,212,184)*(.72+.28*sp)[...,None])
    elif k==10:
        d=((abs(X)/1.05)**3.4+(abs(Y)/.62)**3.4)**(1/3.4)+.02*noise(r,4,2); d=np.maximum(d,0); h=np.sqrt(np.clip(1-d**3,0,1))*.42; rd=np.sin(X*17+.9*np.sin(Y*5)); h+=.1*np.clip(rd+.35,0,1)**.6*np.clip((1-d)*7,0,1)
        g=np.clip(rd*2+.8,0,1)[...,None]; c=C(92,58,36)*(1-g)+C(214,186,140)*g; spec=.5
    elif k==11:
        d=rock(r,1.0,.84,2.5,.07); h=np.sqrt(np.clip(1-d**2.4,0,1))*.5+.03*f; c=np.ones((n,n,3))*C(226,220,212)*(1+.05*f)[...,None]; spec=.35
        for _ in range(15):
            x,y=r.uniform(-.7,.7),r.uniform(-.55,.55); s=r.uniform(.05,.15); q=r.uniform(0,1); u,v=X-x,Y-y; a=np.arctan2(v,u)+q; e=np.hypot(u,v)*np.cos((a%(np.pi/3))-np.pi/6)/s
            g=np.clip((1-e)*14,0,1); h+=.05*np.clip((1-e)*3,0,1); c=c*(1-g[...,None])+g[...,None]*C(190,18,54)*(1+.35*np.sign(np.sin(3*a)))[...,None]
    else:
        d=rock(r,1.12,.6,3.6,.05); h=np.sqrt(np.clip(1-d**2.6,0,1))*.46; gr=np.sin(Y*46+2.2*noise(r,2,3)+X*2); h+=.014*gr; g=(.5+.5*np.sin(Y*13+1.6*noise(r,2,3)))[...,None]; c=C(104,58,36)*(1-g)+C(206,150,96)*g; spec=.35
    a=np.clip((1-d)*70,0,1); h=G(h+bump*.25*fine*(a>0),1.1); gy,gx=np.gradient(h,2.5/n)
    if nrm is not None: gx,gy=gx*.5-nrm[...,0]*1.1,gy*.5-nrm[...,1]*1.1
    q=np.sqrt(gx**2+gy**2+1); N=(-gx/q,-gy/q,1/q); l=np.array([-.55,-.62,.56]); l/=np.linalg.norm(l); D=np.clip(sum(N[i]*l[i] for i in range(3)),0,1)
    hv=l+[0,0,1]; hv/=np.linalg.norm(hv); Sp=np.clip(sum(N[i]*hv[i] for i in range(3)),0,1)**38; rim=np.clip(N[0]*.8+N[1]*.4,0,1)**2
    I=np.clip(c*(1+.09*f+.05*fine)[...,None],0,1.3)*(.1+1.12*D)[...,None]+spec*Sp[...,None]+rim[...,None]*np.array([.05,.08,.1])
    bg=np.array([16,14,12])/255.+np.clip(1-R/1.5,0,1)[...,None]**2*np.array([.05,.042,.032]); sh=G(np.roll(a,(38,26),(0,1)),24)[...,None]; bg=bg*(1-.75*sh)
    im=Image.fromarray((np.clip(I*a[...,None]+bg*(1-a[...,None]),0,1)**.88*255).astype('uint8')); s=f'{OUT}/S{k:03d}'
    im.save(s+'-1.jpg',quality=92); im.crop((330,300,730,700)).resize((n,n),Image.LANCZOS).save(s+'-2.jpg',quality=90); return im.resize((330,330))
if __name__=='__main__':
    with ProcessPoolExecutor(6) as ex: ims=list(ex.map(mk,range(1,13)))
    sh=Image.new('RGB',(1320,990))
    for i,m in enumerate(ims): sh.paste(m,(i%4*330,i//4*330))
    sh.save(sys.argv[2])
