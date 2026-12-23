// TEMPORAIRE (PR 45) : quel objet dessine un voile sur le ciel ? Mêmes conditions que contexte.js (stock:short, niveau 3) ; compare aussi les données envoyées à la carte graphique avec celles du jeu
const L=require('./lib.js'),V=process.env.V||'rien';(async()=>{const br=await L.browser();let bad=0,tot=0;const N=+process.env.N||8;
for(let q=0;q<N;q++){const {ctx,page}=await L.open(br,'menu=0&fixedres=1&seed=1',{storage:{'ovalia.save.v3':JSON.stringify({v:3,opt:{quality:3,qv:4,weather:0},meta:{tuto:1}})},viewport:{width:640,height:360},timeout:120000,init:"(()=>{window.__b=new Map();for(const K of [window.WebGL2RenderingContext]){const P=K.prototype,bb=P.bindBuffer,bd=P.bufferData,bs=P.bufferSubData;let cur=null;P.bindBuffer=function(t,b){if(t===34962)cur=b;return bb.apply(this,arguments)};P.bufferData=function(t,a){if(t===34962&&a&&a.buffer)window.__b.set(a,cur);return bd.apply(this,arguments)};}})()"});
await page.evaluate(V=>{const G=NASDES.Game;let M=null,P=null;G.scene.traverse(o=>{if(o.isPoints&&o.geometry.attributes.aux)P=o;if(o.isInstancedMesh&&o.instanceMatrix.count===410)M=o});if(!M||!P)console.log('introuvable');
const m=P.material;if(V==='tout'){P.geometry.setDrawRange(0,Infinity);P.geometry.setDrawRange=()=>{}}
if(V==='sanstex'){m.fragmentShader=m.fragmentShader.replace(/vec2 t = texture2D\(.*\)\.rg;/,'vec2 t = vec2(0.6 + 0.0 * p.x, 0.5);');console.log(/texture2D/.test(m.fragmentShader)?'ECHEC sanstex':'sanstex')}
if(V==='sansaux'){m.vertexShader=m.vertexShader.replace('attribute vec2 aux;','').replace('void main(){','void main(){ vec2 aux = vec2(size, 0.0);')}
if(V==='ordre')P.renderOrder=5;if(V==='avant')P.renderOrder=-5;},V);await page.evaluate(()=>{const G=NASDES.Game;G.raceDiscId='stock';G.trackOverride='short';G.startRace(7)});await L.sim(page,6,{drawEvery:20});
const r=await page.evaluate(async()=>{const G=NASDES.Game,cv=G.renderer.domElement,gl=G.renderer.getContext();G.paused=true;
const grab=(u)=>{G.render();const c=document.createElement('canvas');c.width=cv.width;c.height=cv.height;const x=c.getContext('2d');x.drawImage(cv,0,0);return{d:x.getImageData(0,0,c.width,c.height).data,u:u?c.toDataURL('image/jpeg',.7):0}};
const diff=(a,b)=>{let s=0,n=0;for(let i=0;i<a.d.length;i+=16){s+=Math.abs(a.d[i]-b.d[i])+Math.abs(a.d[i+1]-b.d[i+1])+Math.abs(a.d[i+2]-b.d[i+2]);n+=3}return s/n};
const sky=(a,b)=>{let s=0,n=0;for(let y=4;y<72;y+=2)for(let x=2;x<430;x+=2){const i=(y*cv.width+x)*4;s+=Math.abs(a.d[i]-b.d[i]);n++}return s/n};
const A=grab(1),A2=grab(),obs=[];G.scene.traverse(o=>{if((o.isMesh||o.isPoints||o.isLine||o.isSprite)&&o.visible)obs.push(o)});
const path=o=>{const p=[];for(let k=o;k;k=k.parent)p.push((k.name||k.type)+(k.parent?'#'+k.parent.children.indexOf(k):''));return p.join('<')};
const bm=G.blobs.instanceMatrix.array,bf=window.__b.get(bm);let gd=null;if(bf){const o=new Float32Array(bm.length);gl.bindBuffer(gl.ARRAY_BUFFER,bf);gl.getBufferSubData(gl.ARRAY_BUFFER,0,o);let w=0;for(let i=0;i<o.length;i++)if(o[i]!==bm[i])w++;gd=[w,o.length]}
const tests=[];for(const o of obs){const m=[].concat(o.material);if(!m.some(x=>x.transparent))continue;o.visible=false;const C=grab();o.visible=true;const e=sky(A,C);if(e>1.5){const g=o.geometry,I={p:path(o),e:+e.toFixed(1),d:+diff(A,C).toFixed(1),t:o.type,inst:o.isInstancedMesh?o.count:0,mt:m[0].type,col:m[0].color&&m[0].color.getHexString(),op:m[0].opacity,ro:o.renderOrder,dr:[g.drawRange.start,g.drawRange.count],a:{}};
for(const k in g.attributes){const t=g.attributes[k];let mn=1e9,mx=-1e9,nf=0;for(const v of t.array){if(!isFinite(v))nf++;if(v<mn)mn=v;if(v>mx)mx=v}I.a[k]=[t.array.length,+mn.toFixed(2),+mx.toFixed(2),nf]}
if(o.isInstancedMesh){let mx=0,nf=0;for(const v of o.instanceMatrix.array){if(!isFinite(v))nf++;mx=Math.max(mx,Math.abs(v))}I.im=[mx,nf]}tests.push(I)}}
const ext=gl.getExtension('WEBGL_lose_context'),W=e=>new Promise(ok=>{cv.addEventListener(e,()=>ok(1),{once:true});setTimeout(()=>ok(0),4000)});
let w=W('webglcontextlost');ext.loseContext();await w;await new Promise(o=>setTimeout(o,100));w=W('webglcontextrestored');ext.restoreContext();await w;await new Promise(o=>setTimeout(o,200));G.paused=true;const B=grab(1);
return{ab:diff(A,B),sk:sky(A,B),aa:diff(A,A2),n:obs.length,gd,tests,ua:A.u,ub:B.u,t:G.race.t}});
tot++;const f=r.ab>1.5;if(f)bad++;console.log((f?'DEFAUT ':'ok ')+JSON.stringify({ab:+r.ab.toFixed(2),sk:+r.sk.toFixed(2),aa:r.aa,n:r.n,gd:r.gd,t:r.t,tests:r.tests}));if(f&&bad<2)console.log('IMAGE A '+r.ua+'\nIMAGE B '+r.ub);await ctx.close()}
console.log('BILAN',bad,'images fautives sur',tot);await br.close();L.close()})()
