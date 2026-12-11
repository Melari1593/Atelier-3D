# Cierra los bordes abiertos de cada cuerpo con un abanico desde el centro de cada borde.
import sys, glob, numpy as np, trimesh
from collections import defaultdict
def cap(p):
    p.merge_vertices(merge_tex=True, merge_norm=True)
    if p.is_watertight: return p
    e = np.sort(p.edges, axis=1)
    u, c = np.unique(e, axis=0, return_counts=True)
    b = u[c == 1]
    adj = defaultdict(list)
    for a, d in b: adj[a].append(d); adj[d].append(a)
    seen=set(); V=list(p.vertices); F=list(p.faces)
    for s in list(adj):
        if s in seen: continue
        loop=[s]; seen.add(s); prev=None; cur=s
        while True:
            nx=[n for n in adj[cur] if n!=prev and n not in seen]
            if not nx: break
            prev,cur=cur,nx[0]; loop.append(cur); seen.add(cur)
        cidx=len(V); V.append(p.vertices[loop].mean(axis=0))
        for i in range(len(loop)): F.append([loop[i], loop[(i+1)%len(loop)], cidx])
    q=trimesh.Trimesh(np.array(V), np.array(F), process=True)
    trimesh.repair.fix_normals(q)
    return q
for f in sys.argv[1:]:
    m=trimesh.load(f, force='mesh')
    ps=[cap(p) for p in m.split(only_watertight=False)]
    r=trimesh.util.concatenate(ps); r.export(f)
    print(f, len(ps), sum(p.is_watertight for p in ps))
