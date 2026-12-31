// ==UserScript==
// @name         御镜 · 批量资产
// @namespace    local.yuking.assets
// @version      1.1.1
// @description  独立新建图片节点、批量填词、核价与分组提交
// @match        http://203.119.115.133/*
// @grant        none
// @noframes
// @run-at       document-idle
// ==/UserScript==
(()=>{
'use strict';
if(location.origin!=="http://203.119.115.133:18080")return;
const active=()=>/^#\/canvas(?:[/?]|$)/.test(location.hash);
let preset=[];
const host=document.createElement('div'),ui=host.attachShadow({mode:'open'});
host.style='position:fixed;left:14px;top:110px;z-index:2147483646';
ui.innerHTML='<style>:host{all:initial}section{width:min(352px,88vw);max-height:69vh;overflow:auto;background:#141a24;color:#eef3fc;border:1px solid #354459;box-shadow:0 14px 50px #0008;border-radius:16px;padding:14px;font:13px/1.6 "Microsoft Yahei",sans-serif}button,input,textarea,select{font:13px/1.5 "Microsoft Yahei";border-radius:8px;padding:7px 10px;background:#293447;border:0;color:#fff;margin:3px 1px}button{cursor:pointer}button:hover{filter:brightness(1.17)}button:disabled{opacity:.38;cursor:default}.main{background:#65e1c0;color:#092622;font-weight:bold}textarea,input{background:#0c111a;width:100%;box-sizing:border-box;border:1px solid #364254}small{color:#adbcd1}p{margin:6px 0;color:#85eed0;white-space:pre-wrap}article{border-top:1px solid #334155;padding:6px 0;overflow-wrap:anywhere}b{font-size:16px}#x{float:right}</style>'+
'<button id="open" class="main">✦ 批量资产</button><section hidden><button id="x">收起</button><b>批量资产</b>　<small>YUKING</small><br><small>打开目标项目后再填词。R 编号只建图片节点，不提交。此工具不写入角色库。</small><textarea rows="5" id="src" placeholder="名称 | 画面描述"></textarea><input id="style" placeholder="统一画风（可选）"><button id="demo">导入本地 JSON</button><button id="plan">预览清单</button><button id="fill" class="main">创建并填词</button><br><small>默认新建，可接续末尾空白或同词图片节点</small><br><select id="reuse"><option>全部新建</option><option>接续末尾节点</option></select> 同时运行 <select id="limit"><option>2</option><option>1</option><option>3</option><option>4</option></select><br><button id="check">核价</button><button id="run" class="main">批量生成</button><button id="stop">暂停</button><button id="reset">新批次</button><p id="msg">先填词，确认积分后才会提交生成。</p><div id="list"></div></section>';
const $=id=>ui.getElementById(id), panel=ui.querySelector('section');
for(const k of ['keydown','keyup','pointerdown','mousedown','click','paste','wheel'])host.addEventListener(k,e=>e.stopPropagation());
$('open').onclick=$('x').onclick=()=>{panel.hidden=!panel.hidden;$('open').hidden=!panel.hidden};
let batchUrl="",batchView=null,jobs=[],busy=false,stop=false,locked=false;
function mount(){
 if(locked&&(batchUrl!==location.href||batchView!==document.querySelector('#viewport'))){stop=true;if(!busy)draw('画布已变化，请返回原画布或选择新批次')}
 if(active()){if(!host.isConnected)document.body.append(host)}
 else {stop=true;host.remove()}
}
window.addEventListener("hashchange",()=>{stop=true;mount()});mount();setInterval(mount,800);
function ok(v,m){if(!v)throw Error(m);return v}
function guard(){ok(active()&&!stop&&(!locked||(batchUrl===location.href&&batchView===view())),'已暂停，已提交的任务仍会运行')}
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn,m){for(let i=0;i<35;i++){guard();let v=fn();if(v)return v;await wait(120)}throw Error(m)}
const all=(r,q)=>[...r.querySelectorAll(q)],txt=e=>e.textContent.trim(),flat=e=>txt(e).replace(/\s/g,''),visible=e=>e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden';
const exact=(r,s)=>all(r,'*').filter(e=>!e.children.length&&txt(e)===s&&visible(e));
const toggle='[title="展开 / 收起编辑台"],[aria-label="展开 / 收起编辑台"]';
const view=()=>ok(document.querySelector('#viewport'),'请打开画布');
function names(){return all(view(),'*').filter(e=>!e.children.length&&/^生成图片\d+$/.test(txt(e))&&visible(e)).map(txt)}
function root(name){
 let found=exact(view(),name);
 ok(found.length===1,'无法唯一定位 '+name+'，请保留默认节点名');
 let e=found[0];
 while(e&&e!==view()){
 if(e.querySelector(toggle)&&e.querySelector('[title="更多操作"],[aria-label="更多操作"]')&&(e.querySelector('textarea')||flat(e).includes('输入提示词生成')||e.querySelector('a[download]')||flat(e).includes('重新生成')||flat(e).includes('生成中')))break;
 e=e.parentElement
 }
 ok(e&&e!==view()&&e.querySelectorAll(toggle).length===1,'请展开 '+name+' 的编辑台，再重试');return e
}
const field=r=>r.querySelector('textarea[placeholder*="描述你想要的画面"],textarea[placeholder*="提示词"],textarea[placeholder*="画面描述"]');
async function editor(j){
 guard();let r=root(j.node);
 if(!field(r)||!visible(field(r))){r.querySelector(toggle).click();await wait(220)}
 return until(()=>{let f=field(root(j.node));return f&&visible(f)&&f},'请展开编辑台并检查画面描述框')
}
async function create(j){
 const old=names(), count=view().querySelectorAll(toggle).length;
 guard();
 const add=all(document,'button').filter(e=>visible(e)&&([e.title,e.getAttribute('aria-label'),flat(e)].includes('添加节点')));
 ok(add.length===1,'未找到添加节点按钮');
 add[0].click();
 const menu=await until(()=>{
 const choices=all(document,'body *').filter(e=>[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()==='生成图片')&&visible(e)&&!e.closest('textarea,input'));
 return choices.length===1&&choices[0]
 },'请关闭其他菜单后重试');
 guard();menu.click();
 j.node=await until(()=>{const added=names().filter(n=>!old.includes(n));return added.length===1&&view().querySelectorAll(toggle).length===count+1&&added[0]},'请核对新增节点，避免重复创建');
 await wait(260)
}
function parse(src,style){
 let rows=src.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
 ok(rows.length&&rows.length<=200,'每批请输入 1–200 行');
 let seen=new Set();
 return rows.map((s,i)=>{
 const parts=s.split(/[|｜\t]/),label=parts.length>1?parts.shift().trim():'资产 '+(i+1),body=parts.join('，').trim();
 ok(label&&body,'第 '+(i+1)+' 行缺少名称或描述');
 const prompt=[style.trim(),body].filter(Boolean).join('，');
 ok(!seen.has(prompt),'第 '+(i+1)+' 行提示词重复，请区分不同版本');seen.add(prompt);
 const only=/^R\d+/i.test(label)||preset.some(a=>a.code.startsWith('R')&&(label===a.name||label===a.name.split('·')[0]||body===a.prompt));
 return {label,prompt,only,state:'待填词'}
 })
}
function draw(msg){
 $('msg').textContent=msg;$('list').replaceChildren();
 for(let j of jobs){let el=document.createElement('article');el.textContent=[j.only?'仅建节点':'可生图',j.label,j.node,j.state,j.info].filter(Boolean).join(' · ');el.title=j.prompt;
 if(!j.node){let sub=document.createElement('small');sub.textContent=j.prompt;el.append(document.createElement('br'),sub)}
 $('list').append(el)}
 for(const id of ['src','style','reuse','demo','plan'])$(id).disabled=busy||locked;
 for(const id of ['fill','check','run','limit','reset'])$(id).disabled=busy;
 $('stop').disabled=!busy
}
async function fill(){
 guard();const canvas=view();if(!locked){batchUrl=location.href;batchView=canvas;}
 if(!locked){
 jobs=parse($('src').value,$('style').value);
 if($('reuse').selectedIndex){
 const last=names();
 for(let n=Math.min(last.length,jobs.length);n>=1;n--){
 if(last.slice(-n).every((name,i)=>{try{return field(root(name))?.value===jobs[i].prompt}catch{return false}})){
 last.slice(-n).forEach((name,i)=>jobs[i].node=name);break
 }
 }
 }
 }
 locked=true;
 for(let [i,j] of jobs.entries()){
 guard();if(j.state!=='待填词')continue;
 draw('正在填词 '+(i+1)+' / '+jobs.length);
 if(!j.node){
 if(!i&&$('reuse').selectedIndex&&names().length)j.node=ok(names().at(-1),'缺少空白图片节点');
 else {ok(!j.creating,'上次创建结果不明确，先核对画布再开新批次');j.creating=true;await create(j);j.creating=false}
 }
 const f=await editor(j);
 if(f.value===j.prompt){j.state=j.only?'仅建节点':'已填词';continue}
 ok(!f.value.trim()&&!root(j.node).querySelector('a[download]')&&!/重新生成|生成中/.test(flat(root(j.node))),'只允许填入空白节点');
 guard();Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(f,j.prompt);for(const ev of ['input','change'])f.dispatchEvent(new Event(ev,{bubbles:true}));
 await wait(360);ok(field(root(j.node))?.value===j.prompt,'请核对填词结果');j.state=j.only?'仅建节点':'已填词'
 }
 if(jobs.some(j=>!j.only&&j.state==='已填词'))await review(false);else draw('填词结束，没有待生图项目')
}

function quote(j){guard();ok(!j.only,'人物只建节点');
 const r=root(j.node),buttons=all(r,'button').filter(visible);
 ok(field(r)?.value===j.prompt,'提示词有改动，请核对 '+j.node);
 const b=buttons.filter(e=>flat(e)==='生成');
 ok(b.length===1&&!b[0].disabled&&b[0].getAttribute('aria-disabled')!=='true','未找到可用的首次生成按钮 '+j.node);
 const size=buttons.find(e=>/1张$/.test(flat(e))&&flat(e).includes(':'));
 const price=all(r,'[title]').map(e=>e.title.match(/([\d.]+)\s*积分\s*\/\s*张\s*×\s*1\s*张/)).find(Boolean);
 ok(size&&price&&Number(price[1])>0,'请检查单张模式及计费 '+j.node);
 const model=buttons[buttons.indexOf(size)-1];
 return {button:b[0],cost:Number(price[1]),info:[model&&txt(model),txt(size),price[1]+' 积分'].join(' · ')}
}
async function review(send){
 guard();const pending=jobs.filter(j=>!j.only&&j.state==='已填词');
 ok(pending.length,'暂无待提交任务，请先创建并填词');
 let sum=0;
 for(const j of pending){await editor(j);let q=quote(j);j.info=q.info;sum+=q.cost}
 const summary=jobs.filter(j=>j.only).length+' 项仅建节点，生成 '+pending.length+' 张，预计 '+sum+' 积分';
 draw(summary+'。请在画布调整参数后重新核价。');
 if(!send)return;
 guard();
 const limit=Number($('limit').value);
 if(!confirm('御镜将提交 '+summary+'，最多同时运行 '+limit+' 项。按平台实际计费，暂停不能撤回已提交任务。确认生成？'))return;
 guard();const running=new Map(jobs.filter(j=>j.state==='已提交').map(j=>[j,Date.now()]));
 while(pending.length||running.size){
 guard();
 for(const [j,start] of running){
 let r=root(j.node);
 if(/失败|余额不足|异常|错误/.test(flat(r))){j.state='需核查';throw Error('节点报错，已暂停')}
 if(r.querySelector('a[download],a[title="下载到本地"]')||all(r,'button').some(e=>flat(e)==='重新生成'&&!e.disabled&&visible(e))){j.state='已返回';running.delete(j)}
 else ok(Date.now()-start<600000,'等待超时，请核查画布，不会自动重发')
 }
 if(pending.length&&running.size<limit){
 const j=pending.shift();await editor(j);let q=quote(j);
 ok(q.info===j.info,'价格或参数变化，请重新核价');guard();
 j.state='已提交';running.set(j,Date.now());q.button.click();
 }
 draw('已提交 '+running.size+' 项等待结果，剩余 '+pending.length+' 项');await wait(1300)
 }
 draw('本轮结束，请在画布查看结果')
}
function action(fn){return async e=>{
 if(!e.isTrusted||busy||!active())return;
 if(locked&&e.target.id==='plan')return;
 busy=true;stop=false;draw('正在检查画布…');
 try{await fn()}catch(err){draw(err.message)}finally{busy=false;draw($('msg').textContent)}
}}
$('demo').onclick=()=>{
 const file=document.createElement('input');
 file.type='file';file.accept='.json,application/json';
 file.onchange=async()=>{
 try{
 if(!file.files.length)return;
 const data=JSON.parse((await file.files[0].text()).replace(/^\uFEFF/,''));
 const rows=[...data.create_only,...data.batch_generate];
 const seen=new Set();
 for(const [i,a] of rows.entries()){
 ok(a&&typeof a.code==='string'&&/^[RSP]\d+$/i.test(a.code)&&!seen.has(a.code.toUpperCase()),'请检查编号及重复项');
 seen.add(a.code.toUpperCase());
 ok(/^R/i.test(a.code)===(i<data.create_only.length),'仅 R 编号可放入 create_only，S 和 P 必须放入 batch_generate');
 for(const v of [a.name,a.prompt])ok(typeof v==='string'&&v.trim()&&!/[|｜\t\r\n]/.test(v),'名称和提示词须为单行且不含分隔符');
 }
 const source=rows.map(a=>a.code+' '+a.name+' | '+a.prompt).join('\n');
 parse(source,'');
 if(busy||locked)return;
 preset=rows;$('src').value=source;$('style').value='';jobs=[];
 draw('已加载 '+rows.length+' 项，其中 '+data.create_only.length+' 项仅建节点。请预览核对。');
 }catch(e){draw('导入失败，原清单未变。'+e.message)}
 };
 file.click();
};
$('plan').onclick=action(()=>{jobs=parse($('src').value,$('style').value);draw(jobs.length+' 项，尚未创建')});
$('fill').onclick=action(fill);$('check').onclick=action(()=>review(false));
$('run').onclick=action(()=>review(true));$('stop').onclick=()=>stop=true;
$('reset').onclick=action(()=>{if(!locked||confirm('清空本面板的队列？画布节点保留。')){locked=false;jobs=[];$('src').value='';draw('新批次')}})
draw('先填词，确认积分后才会提交生成。')
})();


