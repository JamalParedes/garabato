// Saca solo la secuencia de acordes (sin letra) de cancioneros públicos. ";" separa renglones.
const fs=require('fs'),path=require('path'),M=require('../musica.js');const out=[];let mal=0;
const cad=(gs)=>{const o=[];let u=null,n=0;for(const g of gs){const r=[];for(const c of g){const a=M.acorde(String(c).replace(/\(([^)]*)\)/g,'$1').trim());if(!a){mal++;continue}const k=M.escribir(a);if(k!==u||!r.length&&g.length>1&&false){r.push(k);u=k;n++}}if(r.length)o.push(r.join(' '))}return [o.join(' ; '),n]};
const D='cc/LuisWaldman_fogon-cliente/public/canciones/';
for(const f of fs.readdirSync(D)){if(!f.endsWith('.json')||!f.includes('_'))continue;let d;try{d=JSON.parse(fs.readFileSync(D+f))}catch(e){continue}
 const P=d.acordes&&d.acordes.partes;if(!P||!P.length)continue;const ord=d.acordes.orden_partes||P.map((_,i)=>i),ac=ord.flatMap(i=>P[i]?P[i].acordes:[]),L=d.letras||[];
 const gs=[[]];ac.forEach((c,i)=>{gs[gs.length-1].push(c);const t=(L[i]||[]).join('');if(t.includes('/n'))gs.push([])});
 const [s,n]=cad(gs);const [b,t]=[f.slice(0,f.indexOf('_')),f.slice(f.indexOf('_')+1,-5)];if(n>=6)out.push(['f',b,t,'','',d.tempo||'',s].join('\t'))}
const J='cc/JuanjoML1_acordes/canciones/';
for(const a of fs.readdirSync(J)){const q=J+a;if(!fs.statSync(q).isDirectory())continue;for(const f of fs.readdirSync(q)){if(!f.endsWith('.html'))continue;const h=fs.readFileSync(q+'/'+f,'utf8');
 const m=/\{\s*"metadata_version"[\s\S]*?\n\}/.exec(h);let md={};try{md=JSON.parse(m[0])}catch(e){}
 const pre=[...h.matchAll(/<pre[^>]*>([\s\S]*?)<\/pre>/g)].map(x=>x[1]).join('\n').replace(/<[^>]+>/g,'').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&nbsp;/g,' ');
 const v=M.leerPegado(pre),[s,n]=cad(v.lineas.filter(l=>l.ac.length).map(l=>l.ac.map(c=>c.n)));const o=(md.origen||[])[0]||{};
 if(n>=6&&md.titulo)out.push(['j',o.autor||a,md.titulo,o['año']||'','','',s].join('\t'))}}
fs.writeFileSync('ds/extras.tsv',out.join('\n'));console.log(out.length,'acordes no leídos',mal);
