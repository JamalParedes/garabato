import csv,sys,pickle,re,collections,ast
csv.field_size_limit(10**9)
C={}
for r in csv.DictReader(open('c.csv',encoding='utf8')):
    s=r['spotify_song_id']
    if s: C.setdefault(s,(r['chords'],r['genres'],r['main_genre'],r['release_date'][:4],r['decade']))
print('acordes con id',len(C))
I={}
for r in csv.DictReader(open('m.csv',encoding='utf8')):
    if r['track_id'] in C: I[r['track_id']]=dict(t=r['track_name'],a=r['artists'].replace(';',', '),p=float(r['popularity'] or 0),bpm=float(r['tempo'] or 0),c=r['time_signature'],g=r['track_genre'],d=float(r['duration_ms'] or 0)/1000)
print('lista 1',len(I))
n=0
for r in csv.DictReader(open('e.csv',encoding='utf8')):
    n+=1;k=r['track_id']
    if k in C and r['name'] and r['track_artists']:
        p=float(r['popularity'] or 0)
        if k not in I or p>I[k]['p']: I[k]=dict(t=r['name'],a=r['track_artists'],p=p,bpm=float(r['tempo'] or 0),c=r['time_signature'],g=(I.get(k)or{}).get('g',''),d=float(r['duration_ms'] or 0)/1000,y=r['album_release_date'][:4],gs=r['genres'],reg=r['region'])
print('filas lista 2',n,'con nombre',len(I))
pickle.dump({k:(C[k],I[k]) for k in I},open('j.pkl','wb'))
pop=sorted(I.items(),key=lambda x:-x[1]['p'])
print([ (v['t'][:30],v['a'][:20],v['p']) for k,v in pop[:25]])
def f(a,t):
    return [(v['t'][:40],v['a'][:30],v['p'],C[k][0][:230]) for k,v in I.items() if a in v['a'].lower() and t in v['t'].lower()][:2]
for a,t in [('nirvana','come as you'),('oasis','wonderwall'),('soda','ligera'),('man','rayando'),('radiohead','creep'),('juan luis','bachata'),('enanitos','lamento'),('eagles','california'),('green day','boulevard'),('cerati','crimen'),('caifanes',''),('metallica','nothing'),('coldplay','yellow'),('toque profundo',''),('beatles','let it be'),('hombres g','')]: print(a,t,f(a,t))
