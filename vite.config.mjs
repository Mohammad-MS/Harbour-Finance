import {createHash} from 'node:crypto';
import {readFileSync,readdirSync} from 'node:fs';
const PUBLIC=['assets','icons'].flatMap(d=>readdirSync(new URL(`public/${d}/`,import.meta.url)).filter(f=>/\.(png|svg)$/.test(f)).map(f=>`${d}/${f}`)).concat('manifest.webmanifest');
const serviceWorker={name:'harbour-service-worker',apply:'build',enforce:'post',generateBundle(_,bundle){
 const hash=createHash('sha256'),built=Object.values(bundle).filter(f=>!f.fileName.endsWith('.map'));
 for(const f of built)hash.update(f.fileName).update(f.type==='chunk'?f.code:f.source);
 for(const f of PUBLIC)hash.update(readFileSync(new URL('public/'+f,import.meta.url)));
 const template=readFileSync(new URL('src/sw.js',import.meta.url),'utf8');hash.update(template);
 const files=['/',...built.map(f=>f.fileName).filter(f=>f!=='index.html').concat(PUBLIC).map(f=>'/'+f)];
 this.emitFile({type:'asset',fileName:'sw.js',source:template.replace('__FILES__',JSON.stringify(files)).replace('__VERSION__',JSON.stringify(hash.digest('hex').slice(0,12)))});
}};
export default {plugins:[serviceWorker]};
