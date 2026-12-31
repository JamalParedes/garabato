import subprocess,io,pickle,csv,sys,pyarrow as pa,pyarrow.parquet as pq,pyarrow.compute as pc
from concurrent.futures import ProcessPoolExecutor
csv.field_size_limit(10**9)
U='https://huggingface.co/datasets/GildasLeDrogoff/spotify-huge-track-analysis-dataset/resolve/main/spotify-huge-audio-features.parquet'
COL=['track_id','artist_name','track_name','track_popularity','album_release_date','duration_ms','tempo','energy','key','mode']
META=pq.read_metadata(io.BytesIO(open('g.meta','rb').read()))
IDS=pa.array(sorted({r['spotify_song_id'] for r in csv.DictReader(open('c.csv',encoding='utf8'))}-{''}))
class F(io.RawIOBase):
    def __init__(s,size): s.p=0;s.n=size;s.b=[]
    def seekable(s):return True
    def readable(s):return True
    def tell(s):return s.p
    def seek(s,o,w=0): s.p=o if w==0 else s.p+o if w==1 else s.n+o;return s.p
    def read(s,k=-1):
        for o,d in s.b:
            if o<=s.p and s.p+k<=o+len(d): r=d[s.p-o:s.p-o+k];s.p+=k;return r
        raise IOError((s.p,k))
def rg(g):
    R=META.row_group(g);f=F(1<<40)
    for j in range(META.num_columns):
        c=R.column(j)
        if c.path_in_schema in COL:
            o=c.dictionary_page_offset if c.has_dictionary_page else c.data_page_offset;n=c.total_compressed_size
            
            for _ in range(8):
                d=subprocess.run(['curl','-sL','--retry','4','-r',f'{o}-{o+n-1}',U],capture_output=True).stdout
                if len(d)==n: break
            assert len(d)==n;f.b.append((o,d))
    t=pq.ParquetFile(pa.PythonFile(f,mode='r'),metadata=META,pre_buffer=False).read_row_group(g,columns=COL)
    t=t.filter(pc.is_in(pc.cast(t['track_id'],pa.string()),IDS))
    return t.to_pylist()
if __name__=='__main__':
    o={}
    with ProcessPoolExecutor(4) as e:
        for rows in e.map(rg,range(META.num_row_groups)):
            for r in rows:
                s=lambda v:v.decode() if isinstance(v,bytes) else v
                k=s(r['track_id']);x=o.setdefault(k,[s(r['track_name']),[],r['track_popularity'],r['duration_ms']/1000 if r['duration_ms'] else 0,str(s(r['album_release_date']))[:4],r['tempo'],r['energy'],r['key'],r['mode']]);a=s(r['artist_name'])
                if a not in x[1]:x[1].append(a)
    pickle.dump(o,open('g.pkl','wb'));print(len(o),len(IDS))
    f=lambda a,t:[(v[0][:40],v[1][:2],v[2],k) for k,v in o.items() if t in (v[0] or '').lower() and any(a in x.lower() for x in v[1])][:3]
    for a,t in [('nirvana','come as you'),('nirvana','smells'),('soda','ligera'),('man','rayando'),('radiohead','creep'),('juan luis','bachata'),('enanitos','lamento'),('cerati','crimen'),('metallica','nothing else'),('coldplay','yellow'),('hombres g','devu'),('caifanes','luna'),('ed sheeran','perfect'),('lafourcade','hasta'),('toque','')]: print(a,t,f(a,t))
