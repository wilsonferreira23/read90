import sqlite3,json,statistics as st,sys
# conta90.py [--pasta <pasta com uma subpasta por pessoa>] <pessoa>...
a=sys.argv[1:]
base='/Volumes/ADATA SC735/Codex-temp/2026-12-28/cerebro/dez'
if a[:1]==['--pasta']: base=a[1];a=a[2:]
for who in a:
    c=sqlite3.connect('file:'+base+'/'+who+'/read90.sqlite'+'?mode=ro',uri=True)
    for m in range(3):
        R=[];W=[];easy=n=mc=0;tl=t=wt=wf=0
        for ct,mod,d,ms in c.execute("SELECT p.content,p.modality,p.difficulty,p.activeMs FROM presentations p JOIN sessions s ON s.id=p.sessionId WHERE p.usage='practice' AND s.ordinal BETWEEN ? AND ?",(m*30+1,m*30+30)):
            it=json.loads(ct)['item'];p=it['public'];n+=1;easy+=(d or 0)<=2;mc+=bool(p.get('options'))
            if mod=='READ':
                w=len(((p.get('passageEn') or '')+' '+(p.get('stimulus') or '')).split());R.append(w);t+=ms;tl+=ms if w>=(80 if m else 40) else 0
            else: wt+=ms;wf+=ms if it['kind'] in ('compose','transfer') else 0;W.append(len((it['private'].get('examples') or [''])[0].split()))
        if n: print(who,'mes',m+1,'n',n,'dif<=2 %d%%'%(100*easy/n),'opcoes %d%%'%(100*mc/n),'| leitura mediana',st.median(R),'texto corrido: %d de %d, tempo %d%%'%(sum(x>=(80 if m else 40) for x in R),len(R),100*tl/max(t,1)),'| escrita livre, tempo %d%%, mediana'%(100*wf/max(wt,1)),st.median(W),'palavras, >=15: %d de %d'%(sum(x>=15 for x in W),len(W)),flush=True)
