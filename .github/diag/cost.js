// ВРЕМЕННЫЙ замер: какая часть объёмного кадра дорога на раннере. Удаляется после разбора.
const { chromium } = require('../../tools/pw');
(async()=>{ const b=await chromium.launch(); console.log(b.version(), require('os').cpus()[0].model, require('os').cpus().length);
 const run=async(name,mut,opt)=>{ const p=await (await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:3})).newPage(); p.on('console',m=>{ if(/g3:/.test(m.text())) console.log(m.text().slice(0,300)); });
  if(opt&&opt.noaa) await p.addInitScript(()=>{ const o=HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext=function(t,a){ return o.call(this,t,t==='webgl2'?Object.assign({},a,{antialias:false}):a); }; });
  await p.goto('file://'+(opt&&opt.file||require('path').resolve(__dirname,'../../index.html'))); await p.waitForTimeout(500);
  const r=await p.evaluate(async([mut,full])=>{ game='box'; mode='pvp'; newFight(); resetRing(); setR3D(false); phase='reveal'; revealDone=false; render(); paintRing(); ring.classList.add('full'); fitCanvas(); filmWatch=function(){}; await new Promise(r=>setTimeout(r,200));
   if(mut){ const a=G3_FS, f=G3_FLF; (new Function(mut))(); if(a===G3_FS&&f===G3_FLF&&!/G3_SHADOW|G3_MAP|g3Lite/.test(mut)) return 'ЗАМЕНА НЕ СРАБОТАЛА'; } G3=null; g3fail=false; setR3D(true); await new Promise(r=>setTimeout(r,500)); window.requestAnimationFrame=()=>0; await new Promise(r=>setTimeout(r,200));
   if(!G3) return 'нет G3'; const med=(f,n=7)=>{ f(); const t=[]; for(let i=0;i<n;i++){const a=performance.now(); f(); t.push(performance.now()-a);} t.sort((x,y)=>x-y); return +t[n>>1].toFixed(1); };
   const gl=G3.gl, px=new Uint8Array(4), g=()=>{ g3Draw(); gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px); }; const o={g3:med(g)};
   if(full){ const de=gl.drawElements.bind(gl), da=gl.drawArrays.bind(gl); gl.drawElements=()=>{}; o.пол=med(g); gl.drawElements=de; gl.drawArrays=()=>{}; o.без_пола=med(g); gl.drawArrays=da; gl.enable(gl.RASTERIZER_DISCARD); o.вершины=med(g); gl.disable(gl.RASTERIZER_DISCARD); o.кадр=med(()=>drawStage()); { const og=g3Draw; let tg=0; g3Draw=function(){ const a=performance.now(), r=og(); gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px); tg=performance.now()-a; return r; }; const L=[]; for(let i=0;i<7;i++){ const a=performance.now(); drawStage(); L.push([tg,performance.now()-a-tg]); } g3Draw=og; L.sort((x,y)=>x[1]-y[1]); o.в_кадре_g3=+L[3][0].toFixed(1); o.в_кадре_прочее=+L[3][1].toFixed(1); } o.кадр_жд=med(()=>{drawStage();cx.getImageData(0,0,1,1);}); setR3D(false); o.двумерный=med(()=>drawStage()); }
   return JSON.stringify(o); },[mut,!!(opt&&opt.full)]).catch(e=>'ошибка '+e.message.slice(0,200)); console.log(name.padEnd(34),r); await p.close(); };
 const F=s=>'G3_FS=G3_FS.'+s+';';
 await run('как есть',null,{full:true});
 await run('старая модель','',{full:true,file:process.argv[2]});
 await run('без сглаживания',null,{noaa:true});
 await run('без теней','G3_SHADOW=false;');
 await run('тень в раскраске не читается',F("replace('if(useSh > .5)','if(false)')"));
 await run('шум = константа',F("replace(/.x/,'$&')").replace(/^.*$/,"G3_FS=G3_FS.replace(/float n3\\(vec3 x\\)\\{.*?\\}/,'float n3(vec3 x){ return .5; }');"));
 await run('без ободков и степеней',F("replace(/pow\\(max\\(dot\\(N, ?[^;]*?\\),0\\.\\),1\\.4\\)/g,'.1')"));
 await run('без тонкарты',F("replace('pow(clamp(c, 0., 1.), vec3(1./2.2))','sqrt(clamp(c, 0., 1.))')"));
 await run('без производных',F("replace('normalize(cross(dFdx(vP), dFdy(vP)))','normalize(vN)')"));
 await run('раскраска = один цвет',"G3_FS=G3_FS.slice(0,G3_FS.indexOf('void main(){'))+'void main(){ o = vec4(pal[vM],1.); }';");
 await run('облегчённый','g3Lite=true;G3_SHADOW=G3_SHADOW;',{full:true});
 await b.close(); })();
