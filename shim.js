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
window.__mfBlob=blobFor;window.claude={use:function(n){return Promise.resolve(n==='db'?db:n==='assets'?assets:null)}};
document.addEventListener('DOMContentLoaded',function(){var b=document.createElement('div');b.id='mfsync';b.hidden=true;document.body.appendChild(b);flush()});
window.addEventListener('online',flush);

/* --- aktualizácie (kontrola každú minútu a pri návrate do appky) --- */
var shaApp=null,shaSnap=null,codeNew=false,dataNew=null;
function hex(b){return Array.prototype.map.call(new Uint8Array(b),function(x){return ('0'+x.toString(16)).slice(-2)}).join('')}
function blobSha(t){try{if(t==null||!window.crypto||!crypto.subtle)return Promise.resolve(null);var u=new TextEncoder().encode(t),h=new TextEncoder().encode('blob '+u.length+'\0'),a=new Uint8Array(h.length+u.length);a.set(h);a.set(u,h.length);return crypto.subtle.digest('SHA-1',a).then(hex)}catch(e){return Promise.resolve(null)}}
function rawLS(k){try{return localStorage.getItem(k)}catch(e){return null}}
var ready=Promise.all([blobSha(rawLS('mf_app')),blobSha(rawLS('mf_snap'))]).then(function(a){shaApp=a[0];shaSnap=a[1]});
function editing(){var a=document.activeElement;if(a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))return true;var d=document.querySelector('dialog[open]');return !!d}
function applyData(txt,sha){var o;try{o=JSON.parse(txt)}catch(e){return}var ap={};(o._applied||[]).forEach(function(i){ap[i]=1});delete o._applied;
 Object.keys(o).forEach(function(c){S[c]=o[c]});pend=pend.filter(function(p){return !ap[p.id]});lsS('mf_pend',pend);pend.forEach(function(p){apply(p)});
 try{localStorage.setItem('mf_snap',txt);localStorage.setItem('mf_kedy',new Date().toISOString())}catch(e){}shaSnap=sha;dataNew=null;
 Object.keys(dl).forEach(function(k){var a=k.split('/');(dl[k]||[]).forEach(function(f){try{f(docSnap(a[0],a[1]))}catch(e){}})});Object.keys(cl).forEach(function(c){(cl[c]||[]).forEach(function(f){try{f(qs(c))}catch(e){}})});upBar()}
function upBar(){var b=document.getElementById('mfupd');if(!b)return;b.hidden=!(codeNew||dataNew)}
var chk=false;function check(){if(chk||!navigator.onLine)return;chk=true;ready.then(function(){return fetch(API+'?ref=main&t='+Date.now(),{cache:'no-store',headers:{Authorization:'Bearer '+T,Accept:'application/vnd.github+json'}})}).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(L){var m={};L.forEach(function(f){m[f.name]=f.sha});
  if(shaApp&&m['app.html']&&m['app.html']!==shaApp)codeNew=true;
  if(shaSnap&&m['snap.json']&&m['snap.json']!==shaSnap&&(!dataNew||dataNew.sha!==m['snap.json'])){var sh=m['snap.json'];return fetch(API+'snap.json?t='+Date.now(),{cache:'no-store',headers:{Authorization:'Bearer '+T,Accept:'application/vnd.github.raw'}}).then(function(r){if(!r.ok)throw 0;return r.text()}).then(function(t){dataNew={sha:sh,txt:t}})}}).then(function(){if(dataNew&&!codeNew&&!editing())applyData(dataNew.txt,dataNew.sha);upBar()}).catch(function(){}).then(function(){chk=false})}
function doUpdate(){try{if(!document.body.classList.contains('lk'))sessionStorage.setItem('mfUnl',String(Date.now()+30000))}catch(e){}var a=document.activeElement;if(a&&a.blur)a.blur();var b=document.getElementById('mfupd');if(b)b.textContent='Aktualizujem…';
 setTimeout(function(){if(codeNew||!dataNew){location.reload()}else{applyData(dataNew.txt,dataNew.sha);if(b){b.innerHTML=BAR;b.hidden=true}}},400)}
window.__mfUpdate=function(){codeNew=true;doUpdate()};
var BAR='<span>Je k dispozícii aktualizácia</span><button type="button">Aktualizovať</button>';
document.addEventListener('DOMContentLoaded',function(){var b=document.createElement('div');b.id='mfupd';b.hidden=true;b.innerHTML=BAR;b.addEventListener('click',function(e){if(e.target.closest('button'))doUpdate()});document.body.appendChild(b);setTimeout(check,4000)});
setInterval(check,60000);
document.addEventListener('visibilitychange',function(){if(document.visibilityState==='visible')check()});
window.addEventListener('focus',check);
document.addEventListener('focusout',function(){setTimeout(function(){if(dataNew&&!codeNew&&!editing())applyData(dataNew.txt,dataNew.sha)},300)});
})();
