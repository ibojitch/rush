import argparse
import json
import math
import struct
import zlib
from pathlib import Path

# Render the original SHOOT amber spiral as an upright, opaque gold ornament.
# Standard-library-only orthographic rasterizer; no projectile logic is imported.
def load_model(path):
    data = path.read_bytes()
    assert data[:4] == b'glTF'
    size = struct.unpack_from('<I', data, 12)[0]
    doc = json.loads(data[20:20+size])
    binary = data[28+size:]
    primitive = doc['meshes'][0]['primitives'][0]
    def vertices(attr):
        a = doc['accessors'][primitive['attributes'][attr]]
        v = doc['bufferViews'][a['bufferView']]
        step = v.get('byteStride', 12)
        offset = v.get('byteOffset', 0) + a.get('byteOffset', 0)
        assert a['componentType'] == 5126 and a['type'] == 'VEC3'
        return [struct.unpack_from('<3f', binary, offset+i*step) for i in range(a['count'])]
    assert primitive['mode'] == 4 and 'indices' not in primitive
    return vertices('POSITION'), vertices('COLOR_0')

def png(path, width, height, raw):
    def chunk(kind, data):
        return struct.pack('>I', len(data))+kind+data+struct.pack('>I', zlib.crc32(kind+data)&0xffffffff)
    data = b''.join(b'\0'+raw[y*width*4:(y+1)*width*4] for y in range(height))
    path.write_bytes(b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>2I5B',width,height,8,6,0,0,0))+chunk(b'IDAT',zlib.compress(data,9))+chunk(b'IEND',b''))

def render(points, colors, angle, side=160, supersample=2):
    n=side*supersample
    scale=n*.40
    ca,sa=math.cos(angle),math.sin(angle)
    pitch=.23
    cp,sp=math.cos(pitch),math.sin(pitch)
    # Broad base down, narrow tip up. Slightly squat the original geometry.
    def transform(p):
        x,y,z=p; x,y=x*ca-y*sa,x*sa+y*ca
        z=(z-.91)*.94
        return x, z*cp-y*sp, y*cp+z*sp
    verts=[transform(p) for p in points]
    screen=[(n*.5+x*scale,n*.5-y*scale,z) for x,y,z in verts]
    buf=bytearray(n*n*4)
    depth=[-float('inf')]*(n*n)
    for i in range(0,len(verts),3):
        a,b,c=verts[i:i+3]
        ab=[b[j]-a[j] for j in range(3)]; ac=[c[j]-a[j] for j in range(3)]
        normal=(ab[1]*ac[2]-ab[2]*ac[1],ab[2]*ac[0]-ab[0]*ac[2],ab[0]*ac[1]-ab[1]*ac[0])
        length=math.sqrt(sum(q*q for q in normal))
        if length<1e-8: continue
        nx,ny,nz=(q/length for q in normal)
        if nz<0: nx,ny,nz=-nx,-ny,-nz
        key=max(0,-.38*nx+.67*ny+.63*nz)
        rim=max(0,.78*nx+.18*ny+.38*nz)
        spec=max(0,-.23*nx+.38*ny+.90*nz)**16
        r,g,b0=[sum(colors[k][j] for k in range(i,i+3))/3 for j in range(3)]
        rgb=(min(255,int(110+115*key+55*spec+14*r)),min(255,int(45+151*key+64*spec+22*rim+12*g)),min(255,int(12+74*key+107*spec+26*rim+10*b0)))
        a,b,c=screen[i:i+3]; ax,ay,az=a; bx,by,bz=b; cx,cy,cz=c
        den=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy)
        if abs(den)<1e-8:continue
        for y in range(max(0,int(min(ay,by,cy))),min(n,int(max(ay,by,cy))+2)):
            for x in range(max(0,int(min(ax,bx,cx))),min(n,int(max(ax,bx,cx))+2)):
                u=((by-cy)*(x+.5-cx)+(cx-bx)*(y+.5-cy))/den
                v=((cy-ay)*(x+.5-cx)+(ax-cx)*(y+.5-cy))/den
                w=1-u-v
                if min(u,v,w)<-1e-6:continue
                z=u*az+v*bz+w*cz;j=y*n+x
                if z>depth[j]:
                    depth[j]=z;buf[4*j:4*j+4]=bytes((*rgb,255))
    out=bytearray(side*side*4)
    for y in range(side):
        for x in range(side):
            pixels=[buf[4*((y*supersample+dy)*n+x*supersample+dx):4*((y*supersample+dy)*n+x*supersample+dx)+4] for dy in range(supersample) for dx in range(supersample)]
            opaque=[p for p in pixels if p[3]]
            if opaque:
                out[(y*side+x)*4:(y*side+x)*4+4]=bytes([sum(p[k] for p in opaque)//len(opaque) for k in range(3)]+[255*len(opaque)//len(pixels)])
    return out

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('source',type=Path);p.add_argument('output',type=Path);args=p.parse_args()
    pts,col=load_model(args.source)
    side=160;frames=12
    atlas=bytearray(side*side*4*frames)
    for i in range(frames):
        frame=render(pts,col,2*math.pi*i/frames)
        for y in range(side):
            atlas[(y*side*frames+i*side)*4:(y*side*frames+(i+1)*side)*4]=frame[y*side*4:(y+1)*side*4]
    png(args.output,side*frames,side,atlas)
    print('Rendered upright gold crystal: 12 x 160px')
