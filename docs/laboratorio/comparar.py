# comparar.py <cópia> [sementes, ex. 1,2]: a cópia contra a 2.8 (base), aluno a aluno, mesmas sementes
import glob,json,os,sqlite3,sys
L='/Volumes/ADATA SC735/Codex-temp/2026-12-29/lab/'; new=sys.argv[1]; seeds=(sys.argv[2] if len(sys.argv)>2 else '1,2').split(',')
def one(r,n):
    f=f'{L}{r}/j/{n}.json'; db=f'{L}{r}/j/{n}/read90.sqlite'
    if not os.path.exists(f): return None
    db=glob.glob(f'{L}{r}/j/{n}/**/read90.sqlite',recursive=True)[0]
    s={x['day']:x for x in json.load(open(f))['lembra']}; c=sqlite3.connect('file:'+db+'?mode=ro',uri=True)
    o={}
    for d in('30','90','120'):
        o['escrita sem ajuda d'+d]=s[d]['writing']; o['cobertura d'+d]=s[d]['coverage']; o['reconhece d'+d]=len(s[d]['rec']); o['escreve d'+d]=len(s[d]['prod'])
    q="select sum(g.pass),count(*) from sessions s join presentations p on p.sessionId=s.id join attempts a on a.presentationId=p.id and a.attemptNo=1 join grades g on g.attemptId=a.id and g.current=1 where p.usage='assessment' and p.modality=? and s.ordinal>=?"
    for m,t in(('READ','leitura'),('WRITE','escrita')):
        for d in(14,45): x=c.execute(q,(m,d)).fetchone(); o[f'prova {t} d{d}+']=(x[0] or 0,x[1])
    o['maior dia (min)']=c.execute("select max(activeMs)/60000.0 from sessions where kind='day'").fetchone()[0]
    o['media do dia (min)']=c.execute("select avg(activeMs)/60000.0 from sessions where kind='day'").fetchone()[0]
    return o
names=[n for n in sorted(os.path.basename(f)[:-5] for f in glob.glob(f'{L}{new}/j/*-s*.json')) if n.rsplit('-s',1)[1] in seeds]
pairs=[(n,one('base',n),one(new,n)) for n in names]; miss=[n for n,a,b in pairs if not a or not b]; pairs=[p for p in pairs if p[1] and p[2]]
print(new,'contra 2.8:',len(pairs),'pares',('| sem par: '+', '.join(miss)) if miss else '')
if not pairs: sys.exit()
for k in pairs[0][1]:
    a=[p[1][k] for p in pairs]; b=[p[2][k] for p in pairs]
    if isinstance(a[0],tuple):
        pc=lambda v: 100*sum(x[0] for x in v)/max(1,sum(x[1] for x in v)); r=lambda t:t[0]/max(1,t[1]); A,B=pc(a),pc(b); up=sum(r(y)>r(x) for x,y in zip(a,b)); dn=sum(r(y)<r(x) for x,y in zip(a,b)); d=[100*(r(y)-r(x)) for x,y in zip(a,b)]
    else:
        f=max if 'maior' in k else lambda v:sum(v)/len(v); A,B=f(a),f(b); up=sum(y>x for x,y in zip(a,b)); dn=sum(y<x for x,y in zip(a,b)); d=[y-x for x,y in zip(a,b)]
    m=sum(d)/len(d); se=(sum((x-m)**2 for x in d)/max(1,len(d)-1)/len(d))**.5
    print(f'{k:26} {A:8.1f} -> {B:8.1f}  dif {B-A:+7.1f} (erro {se:.1f})  sobe {up} desce {dn}')
