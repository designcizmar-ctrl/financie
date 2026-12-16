(function(){
var C=window.__MF__,S=C.snap,R=C.repo,T=C.token,API='https://api.github.com/repos/'+R+'/contents/';
var applied={};(S._applied||[]).forEach(function(i){applied[i]=1});delete S._applied;
function cp(v){return v==null?v:JSON.parse(JSON.stringify(v))}
function lsG(k,d){try{var v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}}
function lsS(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
var dl={},cl={};
function emitDoc(c,id){(dl[c+'/'+id]||[]).forEach(function(f){try{f(docSnap(c,id))}catch(e){}});(cl[c]||[]).forEach(function(f){try{f(qs(c))}catch(e){}})}
function docSnap(c,id){var v=S[c]&&S[c][id];return {id:id,exists:v!=null,data:function(){return cp(v)},metadata:{fromCache:false}}}
function qs(c){var o=S[c]||{};return {docs:Object.keys(o).map(function(id){return docSnap(c,id)})}}
function apply(op){var a=op.path.split('/'),c=a[0],id=a[1];S[c]=S[c]||{};
 if(op.op==='set')S[c][id]=cp(op.data);
 else if(op.op==='update'){var d=S[c][id]?cp(S[c][id]):{};Object.keys(op.data).forEach(function(k){var ks=k.split('.'),o=d;for(var i=0;i<ks.length-1;i++){o[ks[i]]=o[ks[i]]&&typeof o[ks[i]]==='object'?o[ks[i]]:{};o=o[ks[i]]}o[ks[ks.length-1]]=cp(op.data[k])});S[c][id]=d}
 else if(op.op==='delete')delete S[c][id];
 emitDoc(c,id)}
function b64u(s){return btoa(unescape(encodeURIComponent(s)))}
function put(path,b64,msg){return fetch(API+path,{method:'PUT',headers:{Authorization:'Bearer '+T,Accept:'application/vnd.github+json'},body:JSON.stringify({message:msg,content:b64})}).then(function(r){if(!r.ok&&r.status!==422)throw new Error('GitHub '+r.status);return true})}
var pend=lsG('mf_pend',[]).filter(function(p){return !applied[p.id]});lsS('mf_pend',pend);
pend.forEach(function(p){apply(p)});
var busy=false;function flush(){if(busy)return;var todo=pend.filter(function(p){return !p.up});if(!todo.length){band();return}busy=true;var p=todo[0];
 put('outbox/'+p.id+'.json',b64u(JSON.stringify({id:p.id,ts:p.ts,op:p.op,path:p.path,data:p.data})),'iphone '+p.op+' '+p.path).then(function(){p.up=1;lsS('mf_pend',pend);busy=false;flush()}).catch(function(){busy=false;band(true);setTimeout(flush,30000)})}
function band(err){var b=document.getElementById('mfsync');if(!b)return;var n=pend.filter(function(p){return !p.up}).length;b.textContent=err?'Bez spojenia, zmeny sa odošlú neskôr ('+n+')':n?'Odosielam zmeny…':'';b.hidden=!b.textContent}
function write(op,path,data){var p={id:Date.now().toString(36)+Math.random().toString(36).slice(2,7),ts:new Date().toISOString(),op:op,path:path,data:data==null?null:cp(data)};pend.push(p);lsS('mf_pend',pend);apply(p);setTimeout(flush,0);return Promise.resolve()}
var db={doc:function(path){var a=path.split('/'),c=a[0],id=a[1];return {id:id,get:function(){return Promise.resolve(docSnap(c,id))},onSnapshot:function(f){(dl[path]=dl[path]||[]).push(f);setTimeout(function(){f(docSnap(c,id))},0);return function(){dl[path]=(dl[path]||[]).filter(function(x){return x!==f})}},
 set:function(d){return write('set',path,d)},update:function(d){return write('update',path,d)},delete:function(){return write('delete',path)}}},
 collection:function(c){return {get:function(){return Promise.resolve(qs(c))},onSnapshot:function(f){(cl[c]=cl[c]||[]).push(f);setTimeout(function(){f(qs(c))},0);return function(){cl[c]=(cl[c]||[]).filter(function(x){return x!==f})}},doc:function(id){return db.doc(c+'/'+id)}}}};
var files=C.files||{};
var assets={list:function(){return Promise.resolve({assets:Object.keys(files).map(function(id){return {id:id,url:files[id]}})})},
 upload:function(f){return new Promise(function(res,rej){var r=new FileReader();r.onload=function(){var b=String(r.result).split(',')[1],ext=((f.name||'').split('.').pop()||'jpg').toLowerCase().replace(/[^a-z0-9]/g,'').slice(0,5)||'jpg',id='m'+Date.now().toString(36)+'.'+ext;
  put('subory/'+id,b,'iphone subor').then(function(){var u=URL.createObjectURL(f);files[id]=u;res({id:id,url:u,contentType:f.type})}).catch(rej)};r.onerror=function(){rej(r.error)};r.readAsDataURL(f)})}};

var bc={};function blobFor(id){if(files[id])return Promise.resolve(files[id]);if(bc[id])return bc[id];bc[id]=fetch(API+'subory/'+id,{headers:{Authorization:'Bearer '+T,Accept:'application/vnd.github.raw'}}).then(function(r){if(!r.ok)throw 0;return r.blob()}).then(function(b){var u=URL.createObjectURL(b);files[id]=u;return u}).catch(function(){delete bc[id];return ''});return bc[id]}
function fix(el,attr){var v=el.getAttribute(attr)||'';var m=v.match(/\/_blob\/([A-Za-z0-9._-]+)/);if(!m||el.dataset.mfb)return;el.dataset.mfb=1;blobFor(m[1]).then(function(u){if(u)el.setAttribute(attr,u)})}
function scan(root){(root.querySelectorAll?root:document).querySelectorAll('img[src*="/_blob/"],a[href*="/_blob/"],iframe[src*="/_blob/"],embed[src*="/_blob/"],object[data*="/_blob/"]').forEach(function(el){fix(el,el.tagName==='A'?'href':el.tagName==='OBJECT'?'data':'src')})}
document.addEventListener('DOMContentLoaded',function(){scan(document);new MutationObserver(function(ms){ms.forEach(function(m){m.addedNodes.forEach(function(n){if(n.nodeType===1){scan(n);if(n.matches&&n.matches('img,a,iframe,embed,object'))scan(n.parentNode||document)}});if(m.type==='attributes')scan(m.target.parentNode||document)})}).observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['src','href']})});
window.claude={use:function(n){return Promise.resolve(n==='db'?db:n==='assets'?assets:null)}};
document.addEventListener('DOMContentLoaded',function(){var b=document.createElement('div');b.id='mfsync';b.hidden=true;document.body.appendChild(b);flush()});
window.addEventListener('online',flush);
})();
