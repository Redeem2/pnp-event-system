const CONFIG={apiKey:'AIzaSyAw3y7nlL4RA6YU49YDBOumNaQUrbKdZNE',authDomain:'pnp-itms-judging-system.firebaseapp.com',databaseURL:'https://pnp-itms-judging-system-default-rtdb.asia-southeast1.firebasedatabase.app',projectId:'pnp-itms-judging-system'},ROOT='events/current_event',LETTERS='ABCDEFGHIJ'.split(''),COUNTS=[3,5,7,9];
const q=new URLSearchParams(location.search),S={db:null,api:null,data:{main_title:'Event System',active_judge_count:3,tables:{}},status:'connecting',page:q.get('page')||'dashboard',key:q.get('table')||'',judge:+q.get('judge')||0,team:'',draft:{},session:{claimed:false,claiming:false,message:''}};
const $=s=>document.querySelector(s),esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),label=k=>`Table ${k.replace('table_','')}`,eventTitle=()=>isDeprecatedLegacyEvent(S.data.main_title)?'Event System':esc(S.data.main_title||'Event System'),count=()=>COUNTS.includes(+S.data.active_judge_count)?+S.data.active_judge_count:3,table=()=>S.data.tables?.[S.key],tableList=()=>Object.entries(S.data.tables||{}).filter(([k,item])=>/^table_[A-J]$/.test(k)&&!isDeprecatedLegacyEvent(item?.title)).sort(([a],[b])=>a.localeCompare(b));
const teams=t=>Array.isArray(t?.teams)?t.teams.map((name,i)=>({id:`team_${i+1}`,name,order:i+1})):Object.entries(t?.teams||{}).map(([id,x],i)=>({id,name:typeof x==='object'?x.name:x,order:+(typeof x==='object'?x.order:0)||i+1})).sort((a,b)=>a.order-b.order);
const criteria=t=>Object.entries(t?.criteria||{}).map(([id,x],i)=>({id,name:typeof x==='object'?x.name:id,max:+(typeof x==='object'?x.max:x)||0,order:+(typeof x==='object'?x.order:0)||i+1})).sort((a,b)=>a.order-b.order),criteriaTotal=t=>criteria(t).reduce((sum,c)=>sum+c.max,0),criteriaOver=t=>criteriaTotal(t)>100,sessionList=t=>Array.from({length:Math.max(1,Math.min(9,Number(t?.judge_count||count())||count()))},(_,i)=>{const judge=i+1,raw=t?.judge_sessions?.[`judge_${judge}`]||t?.session_locks?.[`judge_${judge}`];return{judge,locked:!!(raw?.locked||raw?.id),timestamp:raw?.timestamp||raw?.at||0}}),lockedSessions=t=>sessionList(t).filter(x=>x.locked);
function notice(text){const n=$('#toast');n.textContent=text;n.classList.add('show');clearTimeout(window.noteTimer);window.noteTimer=setTimeout(()=>n.classList.remove('show'),3000)}function nav(page='dashboard',key=''){const u=new URL(location.href);u.search='';if(page!=='dashboard')u.searchParams.set('page',page);if(key)u.searchParams.set('table',key);location.assign(u)}function judgeUrl(key,judge){const u=new URL(location.origin+location.pathname);u.searchParams.set('table',key);u.searchParams.set('judge',judge);return u.href}function monitorUrl(key){const u=new URL(location.origin+location.pathname);u.searchParams.set('mode','stage');u.searchParams.set('table',key);return u.href}const stageUrl=monitorUrl;function leaderboardUrl(key){const u=new URL(location.origin+location.pathname);u.searchParams.set('mode','leaderboard');u.searchParams.set('table',key);return u.href}function btn(text,action,kind='secondary',extra=''){return `<button class="${kind}" data-a="${action}" ${extra}>${text}</button>`}async function put(path,value){if(!S.db)throw Error('Firebase is not connected');return S.api.set(S.api.ref(S.db,`${ROOT}/${path}`),value)}async function patch(values){if(!S.db)throw Error('Firebase is not connected');return S.api.update(S.api.ref(S.db,ROOT),values)}
async function setJudgeActivity(status,teamId=''){if(!S.db||!S.key||!S.judge)return;return put(`tables/${S.key}/judge_activity/judge_${S.judge}`,{status,team_id:teamId,updatedAt:Date.now()})}
function pageHeader(eyebrow,detail,action=''){return `<header class="top"><div><p class="eyebrow">${eyebrow}</p><h1>${eventTitle()}</h1>${detail?`<p>${detail}</p>`:''}</div>${action}</header>`}
function dashboard(){const locked=tableList().reduce((sum,[,t])=>sum+Object.values(t.scores||{}).flatMap(v=>Object.values(v||{})).filter(x=>x?.locked).length,0),active=tableList().reduce((sum,[,t])=>sum+lockedSessions(t).length,0);return `<section class="page">${pageHeader('EVENT ADMINISTRATION','Global event settings and operational controls.',`<span class="status ${S.status==='connected'?'ok':S.status==='connecting'?'wait':'bad'}">${S.status==='connected'?'● Firebase connected':S.status==='connecting'?'● Connecting Firebase':'● Firebase unavailable'}</span>`)}<section class="metrics"><article class="metric"><b>${tableList().length}</b><span>Active tables</span></article><article class="metric"><b>${count()}</b><span>Active judges</span></article><article class="metric"><b>${locked}</b><span>Locked scorecards</span></article><article class="metric"><b>${active}</b><span>Active QR sessions</span></article></section><section class="cards"><article class="panel"><p class="eyebrow">GLOBAL SETTINGS</p><h2>Event configuration</h2><label class="field">Main event title<input data-f="title" value="${eventTitle()}" placeholder="Enter event title"></label><label class="field">Active judges<select data-f="count">${COUNTS.map(n=>`<option value="${n}" ${n===count()?'selected':''}>${n} judges</option>`).join('')}</select></label></article><button class="card" data-a="order"><h2>Manage Team Order</h2><p>Set the exact scoring sequence for every independent table.</p><b>Open team order →</b></button><button class="card" data-a="tables"><h2>Tables Management</h2><p>Create tables, configure teams and criteria, then issue judge QR access.</p><b>Manage tables →</b></button><button class="card" data-a="stage-first"><h2>Open Live Leaderboard</h2><p>Open a selected table’s live stage display.</p><b>Open display ↗</b></button></section><section class="panel session-summary"><p class="eyebrow">QR SESSION ACTIVITY</p><h2>Judge session status</h2>${tableList().length?`<div class="session-grid">${tableList().map(([key,t])=>`<div><b>${label(key)} · ${esc(t.title)}</b>${sessionList(t).map(s=>`<span class="session-badge ${s.locked?'active':'available'}">Judge ${s.judge}: ${s.locked?'Locked / Active':'Available'}</span>`).join('')}</div>`).join('')}</div>`:'<p>No table sessions yet.</p>'}</section></section>`}
function tablesPage(){const body=tableList().length?`<section class="table-grid">${tableList().map(([key,t])=>`<article class="card"><p class="eyebrow">${label(key)}</p><h2>${esc(t.title)}</h2><p>${teams(t).length} teams · ${criteria(t).length} criteria · ${criteriaTotal(t)}/100 points</p><footer>${btn('Inspect table',`table:${key}`)}${btn('Live stage',`stage:${key}`,'primary')}</footer></article>`).join('')}</section>`:'<section class="empty">No scoring tables have been created.</section>';return `<section class="page">${pageHeader('TABLES MANAGEMENT','Each table keeps its own title, teams, criteria, QR terminals, and submitted scores.',btn('+ Add New Table','add','primary'))}${body}</section>`}
function matrix(t){const judges=Array.from({length:count()},(_,i)=>i+1),members=teams(t);if(!members.length)return '<p class="empty">Add teams before scoring.</p>';return `<table class="score"><thead><tr><th>Team</th>${judges.map(j=>`<th>Judge ${j}</th>`).join('')}<th>Average</th></tr></thead><tbody>${members.map(member=>{const scores=judges.map(j=>t.scores?.[`judge_${j}`]?.[member.id]),saved=scores.filter(x=>x?.saved||x?.locked),average=saved.length?saved.reduce((sum,x)=>sum+(+x.total||0),0)/saved.length:0;return `<tr><td>${esc(member.name)}</td>${scores.map(x=>`<td>${x?.saved||x?.locked?(+x.total).toFixed(2):'—'}</td>`).join('')}<td><b>${average.toFixed(2)}</b></td></tr>`}).join('')}</tbody></table>`}
function links(){return sessionList(table()).map(session=>{const link=judgeUrl(S.key,session.judge),detail=session.locked&&session.timestamp?`Active since ${new Date(session.timestamp).toLocaleString()}`:'Ready for scanning',chip=session.locked?'background:#dcfce7;color:#166534;border:1px solid #86efac;animation:pulse 1.6s infinite':'background:#fff7ed;color:#9a5a00;border:1px solid #fdba74';return `<article class="link session-card ${session.locked?'session-active':'session-ready'}"><header><b>Judge ${session.judge}</b><small class="session-badge" style="${chip};display:inline-flex;align-items:center;padding:5px 8px;border-radius:999px;font-weight:900">${session.locked?'● SESSION ACTIVE / LOCKED':'● READY FOR SCAN'}</small></header><div class="qr" id="qr${session.judge}"></div><code>${esc(link)}</code><p class="session-detail">${esc(detail)}</p><footer>${btn('Copy link',`copy:${session.judge}`)}${session.locked?btn('Reset Table Sessions','reset','danger'):''}<a class="primary" href="${esc(link)}" target="_blank" rel="noopener">Open ↗</a></footer></article>`}).join('')}
function editor(t){const ts=teams(t),cs=criteria(t),total=criteriaTotal(t),warning=criteriaOver(t)?`<p class="criteria-warning" role="alert">Criteria total is ${total}/100. Reduce the criteria before judges can lock scores.</p>`:`<p class="criteria-status">Criteria total: <b>${total}/100</b></p>`;return `<section class="page">${pageHeader(label(S.key),esc(t.title),btn('← Tables','tables'))}<section class="editor"><article class="panel"><p class="eyebrow">TABLE CONFIGURATION</p><h2>Title and criteria</h2><label class="field">Table title<input data-t="title" value="${esc(t.title)}" placeholder="Enter table title"></label>${warning}<div class="rows">${cs.map(c=>`<div class="row"><input data-c="${c.id}" value="${esc(c.name)}" aria-label="Criterion name"><input data-m="${c.id}" type="number" min="0" max="100" value="${c.max}" aria-label="Maximum criterion points"><button data-a="delc:${c.id}" aria-label="Remove criterion">×</button></div>`).join('')}</div>${btn('+ Add criterion','addc')}</article><article class="panel"><p class="eyebrow">TABLE TEAMS</p><h2>Independent team list</h2><div class="rows">${ts.map((x,index)=>`<div class="row"><input data-n="${x.id}" value="${esc(x.name)}" aria-label="Team name"><span>Position ${index+1} of ${ts.length}</span><button data-a="delt:${x.id}" aria-label="Remove team">×</button></div>`).join('')}</div>${btn('+ Add team','addt')}</article></section><section class="panel score-summary"><header class="top"><div><p class="eyebrow">LIVE SCORE SUMMARY</p><h2>${eventTitle()}</h2><p>${esc(t.title)}</p></div>${btn(`Reveal Results for ${esc(t.title)}`,`stage:${S.key}`,'primary')}</header>${matrix(t)}</section><section class="panel qr-section"><header class="top"><div><p class="eyebrow">JUDGE ACCESS</p><h2>Judge QR codes</h2><p>Each link uses a one-device Firebase session lock.</p></div>${btn('Reset Judge Sessions','reset','danger')}</header><div class="judge-links">${links()}</div></section></section>`}
function orderPage(){const cards=tableList().map(([key,t])=>{const ts=teams(t),positions=ts.map((_,i)=>i+1);return `<article class="panel order-card"><p class="eyebrow">${label(key)}</p><h2>${esc(t.title)}</h2><div class="rows">${ts.length?ts.map((x,index)=>`<div class="row"><span>${esc(x.name)}</span><label>Position <select data-position="${key}:${x.id}">${positions.map(position=>`<option value="${position}" ${position===index+1?'selected':''}>${position}</option>`).join('')}</select></label></div>`).join(''):'<p class="empty">No teams in this table.</p>'}</div></article>`}).join('')||'<section class="empty">Create a table before arranging its team order.</section>';return `<section class="page">${pageHeader('TEAM ORDER MANAGEMENT','Choose a position for each team. Every table is synchronized separately in real time.')}<section class="order-grid">${cards}</section></section>`}
function terminal(){const t=table();if(!t)return `<section class="page terminal"><div class="empty">This judge terminal table is unavailable.</div></section>`;const ts=teams(t),member=ts.find(x=>x.id===S.team)||ts[0],index=ts.findIndex(x=>x.id===member?.id),cs=criteria(t),saved=t.scores?.[`judge_${S.judge}`]?.[member?.id],draft=S.draft[member?.id]||saved?.values||{};if(member)S.team=member.id;const blocked=criteriaOver(t),finalTeam=index===ts.length-1,action=finalTeam?'Final Submit & Lock':'Save Score & Next Team',access=S.session.claimed&&!blocked;return `<section class="page terminal mobile-terminal" style="max-width:760px">${pageHeader('PRIVATE JUDGE TERMINAL',esc(t.title))}<div class="lock ${S.session.claimed?'ok':S.session.claiming?'wait':'bad'}">${esc(S.session.message||'Checking exclusive QR session…')}</div>${blocked?`<p class="criteria-warning" role="alert">Scoring is unavailable because this table’s criteria exceed 100 points.</p>`:''}<article class="panel" style="margin-top:16px;padding:0;overflow:hidden"><header style="padding:22px;background:#001f54;color:#fff;text-align:center"><small style="color:#ffd264;font-weight:900;letter-spacing:.12em">TEAM ${index+1} OF ${ts.length}</small><h2 style="margin:6px 0 0;color:#fff;font-size:34px">${esc(member?.name)}</h2></header><div style="padding:18px 22px">${cs.map(c=>`<label class="criterion" style="grid-template-columns:1fr 118px;padding:17px 0"><span><b style="font-size:18px">${esc(c.name)}</b><small style="display:block;margin-top:3px">Maximum ${c.max} points</small></span><input data-s="${c.id}" type="text" inputmode="numeric" pattern="[0-9]*" value="${esc(draft[c.id]??'')}" style="font-size:24px;font-weight:900;text-align:center" aria-label="${esc(c.name)} score, maximum ${c.max}"></label>`).join('')}${cs.length?`<footer class="terminal-action" style="margin-top:20px">${btn(action,'save-score','primary',access?'style="width:100%;min-height:58px;font-size:18px"':'disabled')}</footer>`:'<p>Add criteria in Table Management first.</p>'}</div></article></section>`}
function stage(){const t=table();if(!t)return '<section class="stage"><div class="empty">Table unavailable.</div></section>';const progress=Array.from({length:count()},(_,i)=>{const judge=i+1,activity=t.judge_activity?.[`judge_${judge}`]||{},status=activity.status||'Waiting for Init',team=teams(t).find(x=>x.id===activity.team_id);return{judge,status,team}}),active=progress.find(x=>x.status==='Scoring / In-Progress')?.team||progress.find(x=>x.team)?.team,hero=active?.name||'WAITING FOR NEXT TEAM';return `<section class="stage live-stage" style="min-height:100vh;background:radial-gradient(circle at center,#164f9b,#001f54 62%,#001638);padding:42px;color:#fff"><div style="max-width:1450px;margin:auto"><p style="margin:0;color:#ffd264;font:700 17px Oswald,Arial,sans-serif;letter-spacing:.16em">LIVE STAGE · REAL-TIME JUDGING</p><h1 style="margin:5px 0 0;font:700 44px Oswald,Arial,sans-serif">${eventTitle()}</h1><p style="color:#dbeafe;font-size:20px">${esc(t.title)}</p><div style="display:grid;grid-template-columns:minmax(0,1.55fr) minmax(310px,.75fr);gap:24px;margin-top:30px"><article style="min-height:390px;display:grid;place-items:center;text-align:center;border:2px solid #fbbf24;border-radius:28px;background:linear-gradient(145deg,#0b2c60,#001f54);box-shadow:0 0 65px #fbbf2440;padding:40px"><p style="margin:0;color:#ffd264;font:700 18px Oswald,Arial,sans-serif;letter-spacing:.18em">NOW EVALUATING</p><h2 style="margin:18px 0 0;font:700 clamp(42px,7vw,92px)/1 Oswald,Arial,sans-serif;letter-spacing:.03em">${esc(hero)}</h2><span style="margin-top:24px;padding:10px 18px;border-radius:999px;background:#dcfce7;color:#166534;font-weight:900">● LIVE UPDATES ACTIVE</span></article><section style="display:grid;gap:12px;align-content:start">${progress.map(x=>{const scoring=x.status==='Scoring / In-Progress',locked=x.status==='Locked / Submitted',color=locked?'#166534':scoring?'#92400e':'#9a5a00',bg=locked?'#dcfce7':scoring?'#fef3c7':'#fff7ed',label=locked?'SUBMITTED / LOCKED':scoring?'SCORING':'READY';return `<article style="display:flex;align-items:center;gap:14px;padding:15px;border:1px solid #fbbf24;border-radius:14px;background:#fff;color:#001f54"><b style="display:grid;place-items:center;width:50px;height:50px;border-radius:12px;background:${bg};color:${color};font:700 23px Oswald,Arial,sans-serif">J${x.judge}</b><span style="display:grid;gap:2px"><strong>Judge ${x.judge}</strong><small style="font-weight:900;color:${color}">${label}</small></span></article>`}).join('')}</section></div></div></section>`}function leaderboard(){const t=table();if(!t)return '<section class="stage"><div class="empty">Table unavailable.</div></section>';const rows=teams(t).map(member=>{const saved=Object.values(t.scores||{}).map(v=>v?.[member.id]).filter(v=>v?.saved||v?.locked);return{member,average:saved.length?saved.reduce((sum,x)=>sum+(+x.total||0),0)/saved.length:0}}).sort((a,b)=>b.average-a.average);return `<section class="stage leaderboard-screen"><div><p class="eyebrow">LIVE LEADERBOARD · OFFICIAL STANDINGS</p><h1>${eventTitle()}</h1><p>${esc(t.title)}</p><section class="rank">${rows.map((row,index)=>`<article><small>${['CHAMPION','1ST RUNNER-UP','2ND RUNNER-UP','3RD RUNNER-UP'][index]||`RANK ${index+1}`}</small><h2>${esc(row.member.name)}</h2><b>${row.average.toFixed(2)}%</b></article>`).join('')}</section></div></section>`}
function render(){const root=$('#app'),stageMode=q.get('mode')==='stage',leaderboardMode=q.get('mode')==='leaderboard',terminalMode=!!(S.judge&&S.key),monitorMode=stageMode||leaderboardMode,side=$('.sidebar'),shell=$('.app-shell');if(side)side.style.display=monitorMode?'none':'';if(shell)shell.style.gridTemplateColumns=monitorMode?'1fr':'';root.innerHTML=stageMode?stage():leaderboardMode?leaderboard():terminalMode?terminal():S.page==='tables'?(table()?editor(table()):tablesPage()):S.page==='order'?orderPage():dashboard();const status=$('#sideStatus'),headerTitle=$('#headerEventTitle'),addCriterion=$('[data-a="addc"]');if(status)status.textContent=S.status==='connected'?'Firebase connected':S.status==='connecting'?'Connecting Firebase':'Firebase unavailable';if(headerTitle)headerTitle.textContent=S.data.main_title??'';if(addCriterion&&table()&&criteriaTotal(table())>=100){addCriterion.disabled=true;addCriterion.textContent='100-point limit reached'}if(S.page==='tables'&&table())Array.from({length:count()},(_,i)=>i+1).forEach(j=>{const node=$(`#qr${j}`);if(node&&window.QRCode)new QRCode(node,{text:judgeUrl(S.key,j),width:116,height:116,colorDark:'#001f54',colorLight:'#ffffff'})})}
function tableModal(){const key=LETTERS.map(x=>`table_${x}`).find(x=>!S.data.tables?.[x]);if(!key)return notice('Maximum of 10 tables reached.');document.body.insertAdjacentHTML('beforeend',`<div class="modal-bg" id="tableModal"><section class="modal"><p class="eyebrow">${label(key)}</p><h2>Create scoring table</h2><label class="field">Table title<input id="newTableTitle" value="" placeholder="Enter table title" autocomplete="off"></label><footer>${btn('Cancel','close-table-modal')}${btn(`Create ${label(key)}`,`create-table:${key}`,'primary')}</footer></section></div>`);setTimeout(()=>$('#newTableTitle')?.focus(),0)}
function itemModal(type){const isCriterion=type==='criterion',t=table();if(isCriterion&&criteriaTotal(t)>=100)return notice('The 100-point criteria limit has been reached.');document.body.insertAdjacentHTML('beforeend',`<div class="modal-bg" id="itemModal"><section class="modal"><p class="eyebrow">${isCriterion?'CRITERIA BOARD':'TEAM BOARD'}</p><h2>Add ${isCriterion?'criterion':'team'}</h2><label class="field">${isCriterion?'Criterion name':'Team name'}<input id="itemName" autocomplete="off"></label>${isCriterion?`<label class="field">Points remaining: ${100-criteriaTotal(t)}<input id="itemMax" type="number" min="0" max="${100-criteriaTotal(t)}" value="0"></label>`:''}<footer>${btn('Cancel','close-item-modal')}${btn(`Add ${isCriterion?'criterion':'team'}`,`create-item:${type}`,'primary')}</footer></section></div>`);setTimeout(()=>$('#itemName')?.focus(),0)}
async function setPosition(key,id,position){const list=teams(S.data.tables[key]),from=list.findIndex(x=>x.id===id),to=Math.max(0,Math.min(list.length-1,+position-1));if(from<0||from===to)return;const [member]=list.splice(from,1);list.splice(to,0,member);const values={};list.forEach((x,index)=>values[`tables/${key}/teams/${x.id}/order`]=index+1);await patch(values)}
async function claim(){if(!S.judge||!S.db||S.session.claimed||S.session.claiming||S.session.kicked)return;S.session.claiming=true;S.session.message='Securing this exclusive QR session…';render();const storageKey=`pnp_terminal_${S.key}_${S.judge}`,device=localStorage.getItem(storageKey)||crypto.randomUUID(),ref=S.api.ref(S.db,`${ROOT}/tables/${S.key}/judge_sessions/judge_${S.judge}`);localStorage.setItem(storageKey,device);try{const result=await S.api.runTransaction(ref,value=>!value||value.device_id===device?{locked:true,device_id:device,timestamp:Date.now()}:undefined);S.session.claimed=result.committed;S.session.message=result.committed?'✓ This Judge terminal is secured.':'This Judge QR is already active on another device.';if(result.committed){await setJudgeActivity('Waiting for Init');S.api.onValue(ref,snapshot=>{const live=snapshot.val();if(S.session.claimed&&(!live||live.device_id!==device)){S.session.claimed=false;S.session.kicked=true;S.session.message='This judge session was reset by the administrator. Please scan the QR code again.';render()}})}}catch(error){S.session.message='Session lock failed. Check Firebase Rules.'}finally{S.session.claiming=false;render()}}
async function click(e){const node=e.target.closest('[data-a]');if(!node)return;const action=node.dataset.a;if(action==='home')return nav();if(action==='tables')return nav('tables');if(action==='order')return nav('order');if(action==='stage-first'){const key=tableList()[0]?.[0];return key?open(stageUrl(key),'PNPStage','width=1440,height=900'):notice('Create a table first.')}if(action==='add')return tableModal();if(action==='close-table-modal')return $('#tableModal')?.remove();if(action.startsWith('create-table:')){const key=action.slice(13),title=$('#newTableTitle')?.value??'';await put(`tables/${key}`,{id:key,display_label:label(key),title,teams:{},criteria:{},scores:{},session_locks:{}});return nav('tables',key)}if(action==='addt'){const name=prompt('Team name:');if(name!==null)await put(`tables/${S.key}/teams/team_${Date.now()}`,{name,order:teams(table()).length+1});return}if(action==='addc'){const name=prompt('Criterion name:');if(name===null)return;const max=+prompt('Maximum points (0–100):','0');if(max>=0&&max<=100)await put(`tables/${S.key}/criteria/criterion_${Date.now()}`,{name,max,order:criteria(table()).length+1});return}if(action==='reset'){if(confirm('Reset all Judge QR sessions?'))await put(`tables/${S.key}/session_locks`,null);return}if(action.startsWith('stage:'))return open(stageUrl(action.slice(6)),'PNPStage','width=1440,height=900');if(action==='lock'){const t=table(),member=teams(t).find(x=>x.id===S.team),cs=criteria(t),values=S.draft[member?.id]||{};if(!S.session.claimed)return notice('QR terminal is not secured.');if(criteriaOver(t))return notice('Criteria exceed 100 points. Locking is blocked.');if(cs.some(c=>values[c.id]===''||values[c.id]===undefined||+values[c.id]<0||+values[c.id]>c.max))return notice('Complete every criterion within its maximum.');const total=cs.reduce((sum,c)=>sum+(+values[c.id]||0),0);await put(`tables/${S.key}/scores/judge_${S.judge}/${member.id}`,{values,total,locked:true,updatedAt:Date.now()});return notice('Score locked and synchronized.')}if(action.startsWith('table:'))return nav('tables',action.slice(6));if(action.startsWith('team:')){S.team=action.slice(5);return render()}if(action.startsWith('copy:')){await navigator.clipboard?.writeText(judgeUrl(S.key,+action.slice(5)));return notice('Judge link copied.')}if(action.startsWith('delt:'))return put(`tables/${S.key}/teams/${action.slice(5)}`,null);if(action.startsWith('delc:'))return put(`tables/${S.key}/criteria/${action.slice(5)}`,null);if(action.startsWith('up:')){const[,key,id]=action.split(':');return move(key,id,'up')}if(action.startsWith('down:')){const[,key,id]=action.split(':');return move(key,id,'down')}}
async function change(e){const x=e.target;if(x.dataset.f==='title')return put('main_title',x.value);if(x.dataset.f==='count')return put('active_judge_count',+x.value);if(x.dataset.t==='title')return put(`tables/${S.key}/title`,x.value);if(x.dataset.n)return put(`tables/${S.key}/teams/${x.dataset.n}/name`,x.value);if(x.dataset.c)return put(`tables/${S.key}/criteria/${x.dataset.c}/name`,x.value);if(x.dataset.m){const proposed=Math.max(0,Math.min(100,+x.value||0)),others=criteria(table()).filter(c=>c.id!==x.dataset.m).reduce((sum,c)=>sum+c.max,0);if(others+proposed>100){notice('Criteria cannot exceed 100 points in total.');x.value=Math.max(0,100-others);return}return put(`tables/${S.key}/criteria/${x.dataset.m}/max`,proposed)}}function input(e){const x=e.target;if(!x.dataset.s)return;const criterion=criteria(table()).find(c=>c.id===x.dataset.s),digits=x.value.replace(/\D/g,''),value=Math.max(0,Math.min(criterion?.max??0,parseInt(digits||'0',10)));x.value=digits===''?'':String(value);S.draft[S.team]={...(S.draft[S.team]||{}),[x.dataset.s]:value}}
async function modalClick(e){const node=e.target.closest('[data-a]'),action=node?.dataset.a;if(!action)return;if(action==='addt'||action==='addc'){e.preventDefault();e.stopImmediatePropagation();return itemModal(action==='addt'?'team':'criterion')}if(action==='close-item-modal'){e.preventDefault();e.stopImmediatePropagation();return $('#itemModal')?.remove()}if(action.startsWith('create-item:')){e.preventDefault();e.stopImmediatePropagation();const type=action.slice(12),name=$('#itemName')?.value??'';if(!name.trim())return notice('Enter a name first.');if(type==='team')await put(`tables/${S.key}/teams/team_${Date.now()}`,{name,order:teams(table()).length+1});else{const max=+($('#itemMax')?.value||0);if(max<0||max+criteriaTotal(table())>100)return notice('Criteria cannot exceed 100 points.');await put(`tables/${S.key}/criteria/criterion_${Date.now()}`,{name,max,order:criteria(table()).length+1})}return $('#itemModal')?.remove()}if(action==='reset'){e.preventDefault();e.stopImmediatePropagation();if(confirm('Reset all Judge QR sessions?')){await put(`tables/${S.key}/judge_sessions`,null);await put(`tables/${S.key}/session_locks`,null)}}}
async function positionChange(e){const token=e.target.dataset.position;if(!token)return;const[key,id]=token.split(':');await setPosition(key,id,e.target.value)}async function scoreFlowClick(e){const action=e.target.closest('[data-a]')?.dataset.a;if(action!=='save-score')return;e.preventDefault();e.stopImmediatePropagation();const t=table(),members=teams(t),member=members.find(x=>x.id===S.team),index=members.findIndex(x=>x.id===member?.id),cs=criteria(t),values=S.draft[member?.id]||{};if(!S.session.claimed)return notice('QR terminal is not secured.');if(criteriaOver(t))return notice('Criteria exceed 100 points. Saving is blocked.');if(cs.some(c=>values[c.id]===''||values[c.id]===undefined||+values[c.id]<0||+values[c.id]>c.max))return notice('Complete every criterion within its maximum.');const finalTeam=index===members.length-1,total=cs.reduce((sum,c)=>sum+(+values[c.id]||0),0);await put(`tables/${S.key}/scores/judge_${S.judge}/${member.id}`,{values,total,saved:true,locked:finalTeam,updatedAt:Date.now()});if(finalTeam){await setJudgeActivity('Locked / Submitted',member.id);notice('Final score submitted and locked.');return render()}S.team=members[index+1].id;await setJudgeActivity('Waiting for Init',S.team);notice('Score saved. Continue with the next team.');render()}async function connect(){try{const[a,d]=await Promise.all([import('https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js'),import('https://www.gstatic.com/firebasejs/10.12.5/firebase-database.js')]),app=a.getApps().length?a.getApp():a.initializeApp(CONFIG);S.db=d.getDatabase(app);S.api=d;d.onValue(d.ref(S.db,ROOT),async snapshot=>{S.data=snapshot.val()||{main_title:'Event System',active_judge_count:3,tables:{}};S.status='connected';await purgeDeprecatedLegacyRecords();render();claim()},error=>{S.status='error';notice(error.code==='PERMISSION_DENIED'?'Firebase Rules are blocking access.':'Firebase data could not load.');render()})}catch(error){S.status='error';notice('Firebase could not start.');render()}}document.addEventListener('click',modalClick,true);document.addEventListener('click',scoreFlowClick,true);document.addEventListener('click',click);document.addEventListener('change',positionChange);document.addEventListener('change',change);document.addEventListener('input',input);render();connect();
// Live Stage override: presentation hero first, responsive judge grid second.
function stage(){const t=table();if(!t)return '<section class="stage"><div class="empty">Table unavailable.</div></section>';const progress=Array.from({length:count()},(_,i)=>{const judge=i+1,activity=t.judge_activity?.[`judge_${judge}`]||{},status=activity.status||'Waiting for Init',team=teams(t).find(x=>x.id===activity.team_id);return{judge,status,team}}),active=progress.find(x=>x.status==='Scoring / In-Progress')?.team||progress.find(x=>x.team)?.team,hero=active?.name||'WAITING FOR NEXT TEAM',locked=progress.filter(x=>x.status==='Locked / Submitted').length;return `<section class="stage live-stage" style="min-height:100vh;background:radial-gradient(circle at center,#164f9b,#001f54 62%,#001638);padding:clamp(20px,3vw,42px);color:#fff"><div style="max-width:1450px;margin:auto"><p style="margin:0;color:#ffd264;font:700 17px Oswald,Arial,sans-serif;letter-spacing:.16em">LIVE STAGE · REAL-TIME JUDGING</p><h1 style="margin:5px 0 0;font:700 44px Oswald,Arial,sans-serif">${eventTitle()}</h1><article style="margin-top:28px;padding:clamp(28px,4vw,50px);text-align:center;border:2px solid #fbbf24;border-radius:28px;background:linear-gradient(145deg,#0b2c60,#001f54);box-shadow:0 0 65px #fbbf2440"><p style="margin:0;color:#ffd264;font:700 18px Oswald,Arial,sans-serif;letter-spacing:.18em">NOW EVALUATING · ${esc(t.title)}</p><h2 style="margin:18px 0;font:700 clamp(42px,7vw,92px)/1 Oswald,Arial,sans-serif;letter-spacing:.03em">${esc(hero)}</h2><div style="display:flex;justify-content:center;flex-wrap:wrap;gap:12px"><span style="padding:10px 18px;border-radius:999px;background:#dcfce7;color:#166534;font-weight:900">● LIVE UPDATES ACTIVE</span><span style="padding:10px 18px;border-radius:999px;background:#fff7ed;color:#9a5a00;font-weight:900">${locked} / ${count()} JUDGES LOCKED</span></div></article><h2 style="margin:34px 0 16px;text-align:center;color:#ffd264;font:700 24px Oswald,Arial,sans-serif;letter-spacing:.16em">JUDGE PROGRESS</h2><section style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:16px">${progress.map(x=>{const scoring=x.status==='Scoring / In-Progress',isLocked=x.status==='Locked / Submitted',color=isLocked?'#166534':scoring?'#92400e':'#9a5a00',bg=isLocked?'#dcfce7':scoring?'#fef3c7':'#fff7ed',label=isLocked?'SUBMITTED / LOCKED':scoring?'SCORING':'READY';return `<article style="min-height:132px;display:grid;place-items:center;text-align:center;gap:7px;padding:18px;border:1px solid #fbbf24;border-radius:18px;background:#fff;color:#001f54"><b style="display:grid;place-items:center;width:54px;height:54px;border-radius:14px;background:${bg};color:${color};font:700 24px Oswald,Arial,sans-serif">J${x.judge}</b><strong style="font-size:18px">Judge ${x.judge}</strong><small style="font-weight:900;color:${color}">${label}</small></article>`}).join('')}</section></div></section>`}
// Final Live Stage layout: all Firebase-backed judge progress states are visible.
function stage(){const t=table();if(!t)return '<section class="stage"><div class="empty">Table unavailable.</div></section>';const state=status=>status==='Locked / Submitted'?'locked':status==='Initially Saved'?'saved':status==='Scoring / In-Progress'?'scoring':'waiting';const progress=Array.from({length:count()},(_,i)=>{const judge=i+1,activity=t.judge_activity?.[`judge_${judge}`]||{},team=teams(t).find(x=>x.id===activity.team_id);return{judge,status:activity.status||'Waiting for Init',team}}),active=progress.find(x=>state(x.status)==='scoring')?.team||progress.find(x=>x.team)?.team,hero=active?.name||'WAITING FOR NEXT TEAM',totals=progress.reduce((all,item)=>(all[state(item.status)]++,all),{locked:0,saved:0,scoring:0,waiting:0}),summary=[['locked','LOCKED','#dcfce7','#166534'],['saved','INITIALLY SAVED','#e0f2fe','#075985'],['scoring','SCORING','#fef3c7','#92400e'],['waiting','WAITING','#fff7ed','#9a5a00']];return `<section class="stage live-stage" style="min-height:100vh;background:radial-gradient(circle at center,#164f9b,#001f54 62%,#001638);padding:clamp(20px,3vw,42px);color:#fff"><div style="max-width:1450px;margin:auto"><article style="padding:clamp(28px,4vw,50px);text-align:center;border:2px solid #fbbf24;border-radius:28px;background:linear-gradient(145deg,#0b2c60,#001f54);box-shadow:0 0 65px #fbbf2440"><p style="margin:0;color:#ffd264;font:700 18px Oswald,Arial,sans-serif;letter-spacing:.18em">NOW EVALUATING · ${esc(t.title)}</p><h1 style="margin:18px 0 26px;font:700 clamp(42px,7vw,92px)/1 Oswald,Arial,sans-serif;letter-spacing:.03em">${esc(hero)}</h1><div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px">${summary.map(([key,label,bg,color])=>`<div style="padding:15px 8px;border:1px solid #fbbf24;border-radius:16px;background:${bg};color:${color}"><b style="display:block;font:700 clamp(28px,3vw,45px)/1 Oswald,Arial,sans-serif">${totals[key]}</b><small style="display:block;margin-top:7px;font-weight:900;letter-spacing:.06em">${label}</small></div>`).join('')}</div></article><h2 style="margin:34px 0 16px;text-align:center;color:#ffd264;font:700 24px Oswald,Arial,sans-serif;letter-spacing:.16em">JUDGE PROGRESS</h2><section style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:16px">${progress.map(x=>{const key=state(x.status),meta={locked:['#dcfce7','#166534','SUBMITTED / LOCKED'],saved:['#e0f2fe','#075985','INITIALLY SAVED'],scoring:['#fef3c7','#92400e','SCORING'],waiting:['#fff7ed','#9a5a00','READY']}[key];return `<article style="min-height:132px;display:grid;place-items:center;text-align:center;gap:7px;padding:18px;border:1px solid #fbbf24;border-radius:18px;background:#fff;color:#001f54"><b style="display:grid;place-items:center;width:54px;height:54px;border-radius:14px;background:${meta[0]};color:${meta[1]};font:700 24px Oswald,Arial,sans-serif">J${x.judge}</b><strong style="font-size:18px">Judge ${x.judge}</strong><small style="font-weight:900;color:${meta[1]}">${meta[2]}</small></article>`}).join('')}</section></div></section>`}
function judgeScoreFocus(e){if(!e.target?.dataset?.s||!S.judge||!S.session.claimed)return;const current=table()?.judge_activity?.[`judge_${S.judge}`];if(current?.status!=='Scoring / In-Progress')setJudgeActivity('Scoring / In-Progress',S.team)}
document.addEventListener('focusin',judgeScoreFocus,true);
// Final judge terminal: scores become immutable after the final Firebase lock.
function terminal(){const t=table();if(!t)return '<section class="page terminal"><div class="empty">This judge terminal table is unavailable.</div></section>';const ts=teams(t),member=ts.find(x=>x.id===S.team)||ts[0],index=ts.findIndex(x=>x.id===member?.id),cs=criteria(t),allScores=t.scores?.[`judge_${S.judge}`]||{},locked=Object.values(allScores).some(score=>score?.locked),saved=allScores?.[member?.id],draft=S.draft[member?.id]||saved?.values||{};if(member)S.team=member.id;const blocked=criteriaOver(t),finalTeam=index===ts.length-1,action=locked?'SCORES LOCKED':finalTeam?'FINAL SUBMIT & LOCK':'SAVE SCORE & NEXT TEAM',access=S.session.claimed&&!blocked&&!locked,disabled=locked?'disabled aria-disabled="true" style="width:100%;min-height:58px;font-size:18px;background:#1e293b;color:#64748b;cursor:not-allowed;border-color:#334155"':access?'style="width:100%;min-height:58px;font-size:18px"':'disabled';return `<section class="page terminal mobile-terminal" style="max-width:760px">${pageHeader('PRIVATE JUDGE TERMINAL',esc(t.title))}<div class="lock ${S.session.claimed?'ok':S.session.claiming?'wait':'bad'}">${esc(S.session.message||'Checking exclusive QR session…')}</div>${blocked?`<p class="criteria-warning" role="alert">Scoring is unavailable because this table’s criteria exceed 100 points.</p>`:''}<article class="panel" style="margin-top:16px;padding:0;overflow:hidden"><header style="padding:22px;background:#001f54;color:#fff;text-align:center"><small style="color:#ffd264;font-weight:900;letter-spacing:.12em">TEAM ${index+1} OF ${ts.length}</small><h2 style="margin:6px 0 0;color:#fff;font-size:34px">${esc(member?.name)}</h2></header><div style="padding:18px 22px">${cs.map(c=>`<label class="criterion" style="grid-template-columns:1fr 118px;padding:17px 14px;margin-bottom:10px;border-radius:12px;background:#0b2c60;color:#fff"><span><b style="font-size:18px;font-weight:900;color:#fff">${esc(c.name)}</b><small style="display:block;margin-top:3px;color:#dbeafe">Maximum ${c.max} points</small></span><input data-s="${c.id}" type="text" inputmode="numeric" pattern="[0-9]*" value="${esc(draft[c.id]??'')}" ${locked?'disabled readonly aria-disabled="true"':''} style="font-size:24px;font-weight:900;text-align:center" aria-label="${esc(c.name)} score, maximum ${c.max}"></label>`).join('')}${cs.length?`<footer class="terminal-action" style="margin-top:20px">${btn(action,'save-score','primary',disabled)}</footer>${locked?'<p style="margin:12px 0 0;text-align:center;color:#475569;font-weight:800">Your final scorecard has been locked.</p>':''}`:'<p>Add criteria in Table Management first.</p>'}</div></article></section>`}
// Final monitor: no navigation header and four status states only, never score values.
function stage(){const t=table();if(!t)return '<section class="stage"><div class="empty">Table unavailable.</div></section>';const state=status=>status==='Locked / Submitted'?'locked':status==='Initially Saved'?'saved':status==='Scoring / In-Progress'?'scoring':'waiting';const progress=Array.from({length:count()},(_,i)=>{const judge=i+1,activity=t.judge_activity?.[`judge_${judge}`]||{},team=teams(t).find(x=>x.id===activity.team_id);return{judge,status:activity.status||'Waiting for Init',team}}),active=progress.find(x=>state(x.status)==='scoring')?.team||progress.find(x=>x.team)?.team,hero=active?.name||'WAITING FOR NEXT TEAM',totals=progress.reduce((all,item)=>(all[state(item.status)]++,all),{locked:0,saved:0,scoring:0,waiting:0}),summary=[['locked','LOCKED','#dcfce7','#166534'],['saved','INITIALLY SAVED','#e0f2fe','#075985'],['scoring','SCORING','#fef3c7','#92400e'],['waiting','WAITING','#334155','#fff']];return `<section class="stage live-stage" style="min-height:100vh;background:radial-gradient(circle at center,#164f9b,#001f54 62%,#001638);padding:clamp(20px,3vw,42px);color:#fff"><div style="max-width:1450px;margin:auto"><article style="padding:clamp(28px,4vw,50px);text-align:center;border:2px solid #fbbf24;border-radius:28px;background:linear-gradient(145deg,#0b2c60,#001f54);box-shadow:0 0 65px #fbbf2440"><p style="margin:0;color:#ffd264;font:700 18px Oswald,Arial,sans-serif;letter-spacing:.18em">NOW EVALUATING · ${esc(t.title)}</p><h1 style="margin:18px 0 26px;font:700 clamp(42px,7vw,92px)/1 Oswald,Arial,sans-serif;letter-spacing:.03em">${esc(hero)}</h1><div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px">${summary.map(([key,label,bg,color])=>`<div style="padding:15px 8px;border:1px solid #fbbf24;border-radius:16px;background:${bg};color:${color}"><b style="display:block;font:700 clamp(28px,3vw,45px)/1 Oswald,Arial,sans-serif">${totals[key]}</b><small style="display:block;margin-top:7px;font-weight:900;letter-spacing:.06em">${label}</small></div>`).join('')}</div></article><h2 style="margin:34px 0 16px;text-align:center;color:#ffd264;font:700 24px Oswald,Arial,sans-serif;letter-spacing:.16em">JUDGE EVALUATION PROGRESS</h2><section style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:16px">${progress.map(x=>{const key=state(x.status),meta={locked:['#dcfce7','#166534','SUBMITTED / LOCKED'],saved:['#e0f2fe','#075985','INITIALLY SAVED'],scoring:['#fef3c7','#92400e','SCORING'],waiting:['#334155','#fff','WAITING FOR NEXT TEAM']}[key];return `<article style="min-height:132px;display:grid;place-items:center;text-align:center;gap:7px;padding:18px;border:1px solid #fbbf24;border-radius:18px;background:#fff;color:#001f54"><b style="display:grid;place-items:center;width:54px;height:54px;border-radius:14px;background:${meta[0]};color:${meta[1]};font:700 24px Oswald,Arial,sans-serif">J${x.judge}</b><strong style="font-size:18px">Judge ${x.judge}</strong><small style="padding:7px 11px;border-radius:999px;background:${meta[0]};font-weight:900;color:${meta[1]}">${meta[2]}</small></article>`}).join('')}</section></div></section>`}
// Administrative deletion, isolated judge wipes, and ceremony controls.
function tablesPage(){const body=tableList().length?`<section class="table-grid">${tableList().map(([key,t])=>`<article class="card"><p class="eyebrow">${label(key)}</p><h2>${esc(t.title)}</h2><p>${teams(t).length} teams · ${criteria(t).length} criteria · ${criteriaTotal(t)}/100 points</p><footer>${btn('Inspect table',`table:${key}`)}${btn('Live stage',`stage:${key}`,'primary')}${btn('Delete Table',`delete-table:${key}`,'danger')}</footer></article>`).join('')}</section>`:'<section class="empty">No scoring tables have been created.</section>';return `<section class="page">${pageHeader('TABLES MANAGEMENT','Each table keeps its own title, teams, criteria, QR terminals, and submitted scores.',btn('+ Add New Table','add','primary'))}${body}</section>`}
function links(){return sessionList(table()).map(session=>{const link=judgeUrl(S.key,session.judge),detail=session.locked&&session.timestamp?`Active since ${new Date(session.timestamp).toLocaleString()}`:'Ready for scanning',chip=session.locked?'background:#dcfce7;color:#166534;border:1px solid #86efac;animation:pulse 1.6s infinite':'background:#fff7ed;color:#9a5a00;border:1px solid #fdba74';return `<article class="link session-card ${session.locked?'session-active':'session-ready'}"><header><b>Judge ${session.judge}</b><small class="session-badge" style="${chip};display:inline-flex;align-items:center;padding:5px 8px;border-radius:999px;font-weight:900">${session.locked?'● SESSION ACTIVE / LOCKED':'● READY FOR SCAN'}</small></header><div class="qr" id="qr${session.judge}"></div><code>${esc(link)}</code><p class="session-detail">${esc(detail)}</p><footer>${btn('Copy link',`copy:${session.judge}`)}${btn('Delete Session / Wipe Scores',`wipe-judge:${session.judge}`,'danger')}<a class="primary" href="${esc(link)}" target="_blank" rel="noopener">Open ↗</a></footer></article>`}).join('')}
function editor(t){const ts=teams(t),cs=criteria(t),total=criteriaTotal(t),warning=criteriaOver(t)?`<p class="criteria-warning" role="alert">Criteria total is ${total}/100. Reduce the criteria before judges can lock scores.</p>`:`<p class="criteria-status">Criteria total: <b>${total}/100</b></p>`;return `<section class="page">${pageHeader(label(S.key),esc(t.title),`${btn('← Tables','tables')}${btn('Delete Table',`delete-table:${S.key}`,'danger')}`)}<section class="editor"><article class="panel"><p class="eyebrow">TABLE CONFIGURATION</p><h2>Title and criteria</h2><label class="field">Table title<input data-t="title" value="${esc(t.title)}" placeholder="Enter table title"></label>${warning}<div class="rows">${cs.map(c=>`<div class="row"><input data-c="${c.id}" value="${esc(c.name)}" aria-label="Criterion name"><input data-m="${c.id}" type="number" min="0" max="100" value="${c.max}" aria-label="Maximum criterion points"><button data-a="delc:${c.id}" aria-label="Remove criterion">×</button></div>`).join('')}</div>${btn('+ Add criterion','addc')}</article><article class="panel"><p class="eyebrow">TABLE TEAMS</p><h2>Independent team list</h2><div class="rows">${ts.map((x,index)=>`<div class="row"><input data-n="${x.id}" value="${esc(x.name)}" aria-label="Team name"><span>Position ${index+1} of ${ts.length}</span><button data-a="delt:${x.id}" aria-label="Remove team">×</button></div>`).join('')}</div>${btn('+ Add team','addt')}</article></section><section class="panel score-summary"><header class="top"><div><p class="eyebrow">LIVE SCORE SUMMARY</p><h2>${eventTitle()}</h2><p>${esc(t.title)}</p></div>${btn(`Reveal Results for ${esc(t.title)}`,`stage:${S.key}`,'primary')}</header>${matrix(t)}</section><section class="panel qr-section"><header class="top"><div><p class="eyebrow">JUDGE ACCESS</p><h2>Judge QR codes</h2><p>Use a card below to reset one judge session and wipe only that judge’s scores.</p></div>${btn('Reset All Judge Sessions','reset','danger')}</header><div class="judge-links">${links()}</div></section></section>`}
function leaderboard(){const t=table();if(!t)return '<section class="stage"><div class="empty">Table unavailable.</div></section>';const rows=teams(t).map(member=>{const saved=Object.values(t.scores||{}).map(v=>v?.[member.id]).filter(v=>v?.saved||v?.locked);return{member,average:saved.length?saved.reduce((sum,x)=>sum+(+x.total||0),0)/saved.length:0}}).sort((a,b)=>b.average-a.average),order=rows.map((_,index)=>index).reverse(),ceremony=S.ceremony?.key===S.key?S.ceremony:null,current=ceremony?rows[order[Math.min(ceremony.step,order.length-1)]]:null,rank=current?order[Math.min(ceremony.step,order.length-1)]+1:0,medal=rank===1?'🏆':rank===2?'🥈':rank===3?'🥉':'🏅',name=rank===1?'CHAMPION':rank===2?'1ST RUNNER-UP':rank===3?'2ND RUNNER-UP':rank===4?'3RD RUNNER-UP':`RANK ${rank}`;return `<section class="stage leaderboard-screen" style="min-height:100vh;padding:clamp(24px,5vw,60px);background:radial-gradient(circle at top,#164f9b,#001f54 65%,#001638);color:#fff"><div style="max-width:1300px;margin:auto;text-align:center"><p class="eyebrow" style="color:#ffd264">LIVE LEADERBOARD · OFFICIAL STANDINGS</p><h1 style="font-size:clamp(34px,5vw,68px);margin:8px 0">${eventTitle()}</h1><p style="color:#fff;font-size:20px">${esc(t.title)}</p><div style="margin:24px 0">${btn(ceremony?'Reveal in progress…':'Trigger Reveal Ceremony','trigger-ceremony','primary',ceremony?'disabled':'')}</div>${current?`<article class="rank-pop" style="margin:30px auto;padding:42px;max-width:680px;border:2px solid #fbbf24;border-radius:28px;background:linear-gradient(145deg,#0b2c60,#001f54);box-shadow:0 0 55px #fbbf2470"><div style="font-size:62px">${medal}</div><p style="color:#ffd264;font-weight:900;letter-spacing:.15em">${name}</p><h2 style="font-size:clamp(34px,6vw,64px);margin:12px 0">${esc(current.member.name)}</h2><b style="font-size:42px">${current.average.toFixed(2)}%</b></article>`:''}<section class="rank">${rows.map((row,index)=>`<article><small>${['CHAMPION','1ST RUNNER-UP','2ND RUNNER-UP','3RD RUNNER-UP'][index]||`RANK ${index+1}`}</small><h2>${esc(row.member.name)}</h2><b>${row.average.toFixed(2)}%</b></article>`).join('')}</section></div></section>`}
async function adminActions(e){const node=e.target.closest('[data-a]'),action=node?.dataset.a;if(!action)return;if(action.startsWith('delete-table:')){e.preventDefault();e.stopImmediatePropagation();const key=action.slice(13);if(!confirm(`Delete ${label(key)} and all of its teams, criteria, scores, and judge sessions?`))return;if(!confirm('This cannot be undone. Delete this table permanently?'))return;await put(`tables/${key}`,null);if(S.key===key)nav('tables');return}if(action.startsWith('wipe-judge:')){e.preventDefault();e.stopImmediatePropagation();const judge=+action.slice(12);if(!confirm(`Delete Judge ${judge}'s session and wipe all of their submitted scores for this table?`))return;await patch({[`tables/${S.key}/judge_sessions/judge_${judge}`]:null,[`tables/${S.key}/session_locks/judge_${judge}`]:null,[`tables/${S.key}/scores/judge_${judge}`]:null,[`tables/${S.key}/judge_activity/judge_${judge}`]:null});notice(`Judge ${judge} session and scores were deleted.`);return}if(action==='trigger-ceremony'){e.preventDefault();e.stopImmediatePropagation();if(S.ceremony?.timer)return;const length=teams(table()).length;if(!length)return notice('Add teams before starting the ceremony.');S.ceremony={key:S.key,step:0,timer:null};render();S.ceremony.timer=setInterval(()=>{if(!S.ceremony||S.ceremony.key!==S.key)return clearInterval(window.rankRevealTimer);S.ceremony.step++;if(S.ceremony.step>=length){clearInterval(S.ceremony.timer);S.ceremony.timer=null}render()},2600);return}}
document.addEventListener('click',adminActions,true);
// Custom PNP dialog system: no native browser confirmations for destructive actions.
function customConfirm({title='Confirm action',message,confirmText='Confirm',onConfirm}){const existing=document.querySelector('#customConfirmModal');if(existing)existing.remove();const modal=document.createElement('div');modal.id='customConfirmModal';modal.className='pnp-confirm-backdrop';modal.innerHTML=`<section class="pnp-confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="confirmTitle"><p class="eyebrow">ADMINISTRATIVE CONFIRMATION</p><h2 id="confirmTitle">${esc(title)}</h2><p>${esc(message)}</p><footer><button type="button" class="secondary" data-confirm-cancel>Cancel</button><button type="button" class="danger" data-confirm-ok>${esc(confirmText)}</button></footer></section>`;const close=()=>modal.remove();modal.addEventListener('click',async event=>{if(event.target===modal||event.target.closest('[data-confirm-cancel]'))return close();if(event.target.closest('[data-confirm-ok]')){const button=event.target.closest('[data-confirm-ok]');button.disabled=true;button.textContent='Processing…';try{await onConfirm?.();close()}catch(error){button.disabled=false;button.textContent=confirmText;notice(error?.message||'The action could not be completed.')}}});document.body.append(modal);modal.querySelector('[data-confirm-cancel]')?.focus()}
function tablesPage(){const body=tableList().length?`<section class="table-grid">${tableList().map(([key,t])=>`<article class="card"><p class="eyebrow">${label(key)}</p><h2>${esc(t.title)}</h2><p>${teams(t).length} teams · ${criteria(t).length} criteria · ${criteriaTotal(t)}/100 points</p><footer>${btn('Inspect table',`table:${key}`)}${btn('Live stage',`stage:${key}`,'primary')}${btn('Delete Table',`confirm-delete-table:${key}`,'danger')}</footer></article>`).join('')}</section>`:'<section class="empty">No scoring tables have been created.</section>';return `<section class="page">${pageHeader('TABLES MANAGEMENT','Each table keeps its own title, teams, criteria, QR terminals, and submitted scores.',btn('+ Add New Table','add','primary'))}${body}</section>`}
function links(){return sessionList(table()).map(session=>{const link=judgeUrl(S.key,session.judge),detail=session.locked&&session.timestamp?`Active since ${new Date(session.timestamp).toLocaleString()}`:'Ready for scanning',chip=session.locked?'background:#dcfce7;color:#166534;border:1px solid #86efac;animation:pulse 1.6s infinite':'background:#fff7ed;color:#9a5a00;border:1px solid #fdba74';return `<article class="link session-card ${session.locked?'session-active':'session-ready'}"><header><b>Judge ${session.judge}</b><small class="session-badge" style="${chip};display:inline-flex;align-items:center;padding:5px 8px;border-radius:999px;font-weight:900">${session.locked?'● SESSION ACTIVE / LOCKED':'● READY FOR SCAN'}</small></header><div class="qr" id="qr${session.judge}"></div><code>${esc(link)}</code><p class="session-detail">${esc(detail)}</p><footer>${btn('Copy link',`copy:${session.judge}`)}${btn('Delete Session / Wipe Scores',`confirm-wipe-judge:${session.judge}`,'danger')}<a class="primary" href="${esc(link)}" target="_blank" rel="noopener">Open ↗</a></footer></article>`}).join('')}
function editor(t){const ts=teams(t),cs=criteria(t),total=criteriaTotal(t),warning=criteriaOver(t)?`<p class="criteria-warning" role="alert">Criteria total is ${total}/100. Reduce the criteria before judges can lock scores.</p>`:`<p class="criteria-status">Criteria total: <b>${total}/100</b></p>`;return `<section class="page">${pageHeader(label(S.key),esc(t.title),`${btn('← Tables','tables')}${btn('Delete Table',`confirm-delete-table:${S.key}`,'danger')}`)}<section class="editor"><article class="panel"><p class="eyebrow">TABLE CONFIGURATION</p><h2>Title and criteria</h2><label class="field">Table title<input data-t="title" value="${esc(t.title)}" placeholder="Enter table title"></label>${warning}<div class="rows">${cs.map(c=>`<div class="row"><input data-c="${c.id}" value="${esc(c.name)}" aria-label="Criterion name"><input data-m="${c.id}" type="number" min="0" max="100" value="${c.max}" aria-label="Maximum criterion points"><button data-a="confirm-delc:${c.id}" aria-label="Remove criterion">×</button></div>`).join('')}</div>${btn('+ Add criterion','addc')}</article><article class="panel"><p class="eyebrow">TABLE TEAMS</p><h2>Independent team list</h2><div class="rows">${ts.map((x,index)=>`<div class="row"><input data-n="${x.id}" value="${esc(x.name)}" aria-label="Team name"><span>Position ${index+1} of ${ts.length}</span><button data-a="confirm-delt:${x.id}" aria-label="Remove team">×</button></div>`).join('')}</div>${btn('+ Add team','addt')}</article></section><section class="panel score-summary"><header class="top"><div><p class="eyebrow">LIVE SCORE SUMMARY</p><h2>${eventTitle()}</h2><p>${esc(t.title)}</p></div><div style="display:flex;gap:10px;flex-wrap:wrap">${btn(`Reveal Results for ${esc(t.title)}`,`stage:${S.key}`,'primary')}${btn('Delete Scores','confirm-wipe-table-scores','danger')}</div></header>${matrix(t)}</section><section class="panel qr-section"><header class="top"><div><p class="eyebrow">JUDGE ACCESS</p><h2>Judge QR codes</h2><p>Use a card below to reset one judge session and wipe only that judge’s scores.</p></div>${btn('Reset All Judge Sessions','confirm-reset-sessions','danger')}</header><div class="judge-links">${links()}</div></section></section>`}
async function customDialogActions(e){const action=e.target.closest('[data-a]')?.dataset.a;if(!action)return;if(action.startsWith('confirm-delete-table:')){e.preventDefault();e.stopImmediatePropagation();const key=action.slice(21);return customConfirm({title:'Delete table?',message:`Delete ${label(key)} and all teams, criteria, scores, and judge sessions? This cannot be undone.`,confirmText:'Delete Table',onConfirm:async()=>{await put(`tables/${key}`,null);if(S.key===key)nav('tables')}})}if(action==='confirm-wipe-table-scores'){e.preventDefault();e.stopImmediatePropagation();return customConfirm({title:'Delete all table scores?',message:'All submitted scores and judge progress for this table will be removed. Judge QR sessions will remain active.',confirmText:'Delete Scores',onConfirm:async()=>{await patch({[`tables/${S.key}/scores`]:null,[`tables/${S.key}/judge_activity`]:null});notice('All table scores were deleted.')}})}if(action.startsWith('confirm-wipe-judge:')){e.preventDefault();e.stopImmediatePropagation();const judge=+action.slice(19);return customConfirm({title:`Reset Judge ${judge}?`,message:`Delete Judge ${judge}'s session and all of their submitted scores for this table?`,confirmText:'Wipe Judge Data',onConfirm:async()=>{await patch({[`tables/${S.key}/judge_sessions/judge_${judge}`]:null,[`tables/${S.key}/session_locks/judge_${judge}`]:null,[`tables/${S.key}/scores/judge_${judge}`]:null,[`tables/${S.key}/judge_activity/judge_${judge}`]:null});notice(`Judge ${judge} session and scores were deleted.`)}})}if(action==='confirm-reset-sessions'){e.preventDefault();e.stopImmediatePropagation();return customConfirm({title:'Reset all judge sessions?',message:'Every active judge device will be disconnected. Scores will remain unchanged.',confirmText:'Reset Sessions',onConfirm:async()=>{await patch({[`tables/${S.key}/judge_sessions`]:null,[`tables/${S.key}/session_locks`]:null});notice('Judge sessions were reset.')}})}if(action.startsWith('confirm-delt:')){e.preventDefault();e.stopImmediatePropagation();const id=action.slice(13);return customConfirm({title:'Remove team?',message:'This removes the team from this table configuration.',confirmText:'Remove Team',onConfirm:()=>put(`tables/${S.key}/teams/${id}`,null)})}if(action.startsWith('confirm-delc:')){e.preventDefault();e.stopImmediatePropagation();const id=action.slice(13);return customConfirm({title:'Remove criterion?',message:'This removes the criterion from this table configuration.',confirmText:'Remove Criterion',onConfirm:()=>put(`tables/${S.key}/criteria/${id}`,null)})}}
document.addEventListener('click',customDialogActions,true);
// QR links explicitly enter the isolated private judge terminal.
function judgeUrl(key,judge){const u=new URL(location.origin+location.pathname);u.searchParams.set('view','judge');u.searchParams.set('table',key);u.searchParams.set('judge',judge);return u.href}
function render(){const root=$('#app'),stageMode=q.get('mode')==='stage',leaderboardMode=q.get('mode')==='leaderboard',terminalMode=(q.get('view')==='judge'||!!S.judge)&&!!S.key,monitorMode=stageMode||leaderboardMode,side=$('.sidebar'),shell=$('.app-shell'),globalHeader=$('.header');document.body.classList.toggle('judge-private',terminalMode);if(side)side.style.display=(monitorMode||terminalMode)?'none':'';if(globalHeader)globalHeader.style.display=terminalMode?'none':'';if(shell)shell.style.gridTemplateColumns=(monitorMode||terminalMode)?'1fr':'';root.innerHTML=stageMode?stage():leaderboardMode?leaderboard():terminalMode?terminal():S.page==='tables'?(table()?editor(table()):tablesPage()):S.page==='order'?orderPage():dashboard();const status=$('#sideStatus'),headerTitle=$('#headerEventTitle'),addCriterion=$('[data-a="addc"]');if(status)status.textContent=S.status==='connected'?'Firebase connected':S.status==='connecting'?'Connecting Firebase':'Firebase unavailable';if(headerTitle)headerTitle.textContent=S.data.main_title??'';if(addCriterion&&table()&&criteriaTotal(table())>=100){addCriterion.disabled=true;addCriterion.textContent='100-point limit reached'}if(S.page==='tables'&&table())Array.from({length:count()},(_,i)=>i+1).forEach(j=>{const node=$(`#qr${j}`);if(node&&window.QRCode)new QRCode(node,{text:judgeUrl(S.key,j),width:116,height:116,colorDark:'#001f54',colorLight:'#ffffff'})});if(terminalMode&&!S.session.claimed){root.insertAdjacentHTML('beforeend',`<div class="terminal-session-overlay" role="alert"><section><p class="eyebrow">PRIVATE JUDGE TERMINAL</p><h2>${S.session.claiming?'SECURING SESSION':'SESSION ACCESS REQUIRED'}</h2><p>${esc(S.session.message||'Validating this exclusive QR session…')}</p><span>Only the first device that scans this QR link may score.</span></section></div>`)}}
async function podiumActions(e){const action=e.target.closest('[data-a]')?.dataset.a;if(!action)return;if(action.startsWith('podium:')){e.preventDefault();e.stopImmediatePropagation();const key=action.slice(7);return open(leaderboardUrl(key),'PNPPodium','width=1440,height=900')}}
document.addEventListener('click',podiumActions,true);
// Inject the ceremony launcher beside the Table Inspection result controls after each render.
const inspectionControlObserver=new MutationObserver(()=>{if(S.page!=='tables'||!S.key||q.get('mode')||q.get('view'))return;const controls=document.querySelector('.score-summary .top > div:last-child');if(controls&&!controls.querySelector('[data-a^="podium:"]'))controls.insertAdjacentHTML('beforeend',btn('Trigger Podium Ceremony',`podium:${S.key}`,'secondary'))});inspectionControlObserver.observe(document.body,{childList:true,subtree:true});
// Senior-friendly interaction refinements after each render.
function notice(text){const n=$('#toast');if(S.judge&&/^Score saved/i.test(text))S.session.lastSaved='✓ Initial score saved. You may now score the next team.';if(S.judge&&/^Final score submitted/i.test(text))S.session.lastSaved='✓ Final score submitted and locked.';n.textContent=text;n.classList.add('show');clearTimeout(window.noteTimer);window.noteTimer=setTimeout(()=>n.classList.remove('show'),3000)}
const uxRefinementObserver=new MutationObserver(()=>{const terminal=document.querySelector('.mobile-terminal');if(terminal&&S.session.lastSaved&&!terminal.querySelector('.judge-save-message')){const lock=terminal.querySelector('.lock');if(lock)lock.insertAdjacentHTML('afterend',`<p class="judge-save-message">${esc(S.session.lastSaved)}</p>`)}if(S.page==='tables'&&S.key&&!q.get('mode')&&!q.get('view')){const page=document.querySelector('#app .page'),deleteTable=page?.querySelector('[data-a^="confirm-delete-table:"]'),resetSessions=page?.querySelector('[data-a="confirm-reset-sessions"]');if(page&&!page.querySelector('.danger-zone')&&(deleteTable||resetSessions)){const zone=document.createElement('section');zone.className='panel danger-zone';zone.innerHTML='<p class="eyebrow">DANGER ZONE</p><h2>Administrative reset controls</h2><p>These actions change live data or disconnect scoring devices.</p><div class="danger-zone-actions"></div>';page.append(zone);const actions=zone.querySelector('.danger-zone-actions');if(deleteTable)actions.append(deleteTable);if(resetSessions)actions.append(resetSessions)}}const ceremony=document.querySelector('.rank-pop');if(ceremony&&!ceremony.querySelector('[data-a="ceremony-next"]'))ceremony.insertAdjacentHTML('beforeend',`<button class="secondary ceremony-next" data-a="ceremony-next">Reveal Next Rank →</button>`)});uxRefinementObserver.observe(document.body,{childList:true,subtree:true});
async function hostCeremonyActions(e){const action=e.target.closest('[data-a]')?.dataset.a;if(action!=='ceremony-next')return;e.preventDefault();e.stopImmediatePropagation();if(!S.ceremony)return;if(S.ceremony.timer){clearInterval(S.ceremony.timer);S.ceremony.timer=null}const length=teams(table()).length;if(S.ceremony.step<length-1)S.ceremony.step++;render()}
document.addEventListener('click',hostCeremonyActions,true);
const ceremonyCompletionObserver=new MutationObserver(()=>{const next=document.querySelector('[data-a="ceremony-next"]');if(next&&S.ceremony?.step>=teams(table()).length-1){next.textContent='Champion Revealed';next.disabled=true;next.setAttribute('aria-disabled','true')}});ceremonyCompletionObserver.observe(document.body,{childList:true,subtree:true});
// Privacy-aware score output: draft saves are visible as status only, never as points.
function matrix(t){const judges=Array.from({length:count()},(_,i)=>i+1),members=teams(t),released=!!t.results_revealed;if(!members.length)return '<p class="empty">Add teams before scoring.</p>';return `<div class="score-table-scroll" tabindex="0" aria-label="Scrollable live score summary"><table class="score"><thead><tr><th>Team</th>${judges.map(j=>`<th>Judge ${j}</th>`).join('')}<th>Average</th></tr></thead><tbody>${members.map(member=>{const scores=judges.map(j=>t.scores?.[`judge_${j}`]?.[member.id]),visible=scores.filter(x=>released?(x?.saved||x?.locked):x?.locked),average=visible.length?visible.reduce((sum,x)=>sum+(+x.total||0),0)/visible.length:0;return `<tr><td>${esc(member.name)}</td>${scores.map(x=>`<td>${released&&(x?.saved||x?.locked)?(+x.total).toFixed(2):x?.locked?(+x.total).toFixed(2):x?.saved?'<span class="initialized-badge">INITIALIZED</span>':'—'}</td>`).join('')}<td><b>${visible.length?average.toFixed(2):'—'}</b></td></tr>`}).join('')}</tbody></table></div>`}
function terminal(){const t=table();if(!t)return '<section class="page terminal"><div class="empty">This judge terminal table is unavailable.</div></section>';const ts=teams(t),member=ts.find(x=>x.id===S.team)||ts[0],index=ts.findIndex(x=>x.id===member?.id),cs=criteria(t),allScores=t.scores?.[`judge_${S.judge}`]||{},locked=Object.values(allScores).some(score=>score?.locked),saved=allScores?.[member?.id],draft=S.draft[member?.id]||saved?.values||{};if(member)S.team=member.id;const blocked=criteriaOver(t),finalTeam=index===ts.length-1,action=locked?'SCORES LOCKED':finalTeam?'SUBMIT & LOCK ALL SCORES':'SAVE SCORE & NEXT TEAM',access=S.session.claimed&&!blocked&&!locked,disabled=locked?'disabled aria-disabled="true" style="width:100%;min-height:58px;font-size:18px;background:#1e293b;color:#64748b;cursor:not-allowed;border-color:#334155"':access?'style="width:100%;min-height:58px;font-size:18px"':'disabled',teamGrid=ts.map((x,i)=>{const score=allScores[x.id],hasDraft=!!score?.saved||Object.keys(S.draft[x.id]||{}).length>0,status=score?.locked?'completed':hasDraft?'draft':'new';return `<button type="button" class="judge-team-card ${status} ${x.id===member?.id?'selected':''}" data-a="team:${x.id}" ${locked?'disabled':''}><small>TEAM ${i+1}</small><b>${esc(x.name)}</b><span>${status==='completed'?'✓ COMPLETED':status==='draft'?'● DRAFT SAVED':'○ NOT STARTED'}</span></button>`}).join('');return `<section class="page terminal mobile-terminal" style="max-width:760px">${pageHeader('PRIVATE JUDGE TERMINAL',esc(t.title))}<div class="lock ${S.session.claimed?'ok':S.session.claiming?'wait':'bad'}">${esc(S.session.message||'Checking exclusive QR session…')}</div>${blocked?`<p class="criteria-warning" role="alert">Scoring is unavailable because this table’s criteria exceed 100 points.</p>`:''}<nav class="judge-team-grid" aria-label="Select a team to score or review">${teamGrid}</nav><article class="panel" style="margin-top:16px;padding:0;overflow:hidden"><header style="padding:22px;background:#001f54;color:#fff;text-align:center"><small style="color:#ffd264;font-weight:900;letter-spacing:.12em">TEAM ${index+1} OF ${ts.length}</small><h2 style="margin:6px 0 0;color:#fff;font-size:34px">${esc(member?.name)}</h2></header><div style="padding:18px 22px">${cs.map(c=>`<label class="criterion" style="grid-template-columns:1fr 118px;padding:17px 14px;margin-bottom:10px;border-radius:12px;background:#0b2c60;color:#fff"><span><b style="font-size:18px;font-weight:900;color:#fff">${esc(c.name)}</b><small style="display:block;margin-top:3px;color:#dbeafe">Maximum ${c.max} points</small></span><input data-s="${c.id}" type="text" inputmode="numeric" pattern="[0-9]*" value="${esc(draft[c.id]??'')}" ${locked?'disabled readonly aria-disabled="true"':''} style="font-size:24px;font-weight:900;text-align:center" aria-label="${esc(c.name)} score, maximum ${c.max}"></label>`).join('')}${cs.length?`<footer class="terminal-action" style="margin-top:20px">${btn(action,'save-score','primary',disabled)}</footer>${locked?'<p style="margin:12px 0 0;text-align:center;color:#475569;font-weight:800">All submitted scores are locked.</p>':''}`:'<p>Add criteria in Table Management first.</p>'}</div></article></section>`}
function leaderboard(){const t=table();if(!t)return '<section class="stage"><div class="empty">Table unavailable.</div></section>';const released=!!t.results_revealed,rows=teams(t).map(member=>{const visible=Object.values(t.scores||{}).map(v=>v?.[member.id]).filter(v=>released?(v?.saved||v?.locked):v?.locked);return{member,average:visible.length?visible.reduce((sum,x)=>sum+(+x.total||0),0)/visible.length:0,ready:visible.length>0}}).sort((a,b)=>b.average-a.average),order=rows.map((_,index)=>index).reverse(),ceremony=S.ceremony?.key===S.key?S.ceremony:null,current=ceremony?rows[order[Math.min(ceremony.step,order.length-1)]]:null,rank=current?order[Math.min(ceremony.step,order.length-1)]+1:0,medal=rank===1?'🏆':rank===2?'🥈':rank===3?'🥉':'🏅',name=rank===1?'CHAMPION':rank===2?'1ST RUNNER-UP':rank===3?'2ND RUNNER-UP':rank===4?'3RD RUNNER-UP':`RANK ${rank}`;return `<section class="stage leaderboard-screen" style="min-height:100vh;padding:clamp(24px,5vw,60px);background:radial-gradient(circle at top,#164f9b,#001f54 65%,#001638);color:#fff"><div style="max-width:1300px;margin:auto;text-align:center"><p class="eyebrow" style="color:#ffd264">LIVE LEADERBOARD · OFFICIAL STANDINGS</p><h1 style="font-size:clamp(34px,5vw,68px);margin:8px 0">${eventTitle()}</h1><p style="color:#fff;font-size:20px">${esc(t.title)}</p><div style="margin:24px 0">${btn(ceremony?'Reveal in progress…':'Trigger Reveal Ceremony','trigger-ceremony','primary',ceremony?'disabled':'')}</div>${current?`<article class="rank-pop" style="margin:30px auto;padding:42px;max-width:680px;border:2px solid #fbbf24;border-radius:28px;background:linear-gradient(145deg,#0b2c60,#001f54);box-shadow:0 0 55px #fbbf2470"><div style="font-size:62px">${medal}</div><p style="color:#ffd264;font-weight:900;letter-spacing:.15em">${name}</p><h2 style="font-size:clamp(34px,6vw,64px);margin:12px 0">${esc(current.member.name)}</h2><b style="font-size:42px">${current.ready?current.average.toFixed(2)+'%':'SCORES PENDING'}</b></article>`:''}<section class="rank">${rows.map((row,index)=>`<article><small>${['CHAMPION','1ST RUNNER-UP','2ND RUNNER-UP','3RD RUNNER-UP'][index]||`RANK ${index+1}`}</small><h2>${esc(row.member.name)}</h2><b>${row.ready?row.average.toFixed(2)+'%':'SCORES PENDING'}</b></article>`).join('')}</section></div></section>`}
// Final lock marks every saved score for this judge as immutable in Firebase.
async function put(path,value){if(!S.db)throw Error('Firebase is not connected');await S.api.set(S.api.ref(S.db,`${ROOT}/${path}`),value);const match=path.match(/^tables\/([^/]+)\/scores\/(judge_\d+)\/([^/]+)$/);if(match&&value?.locked){const[,key,judge]=match,previous=S.data.tables?.[key]?.scores?.[judge]||{},updates={};Object.entries(previous).forEach(([teamId,score])=>{if(score?.saved||score?.locked)updates[`tables/${key}/scores/${judge}/${teamId}/locked`]=true});if(Object.keys(updates).length)await S.api.update(S.api.ref(S.db,ROOT),updates)}}
const privacyControlObserver=new MutationObserver(()=>{if(S.page!=='tables'||!S.key||q.get('mode')||q.get('view'))return;const summary=document.querySelector('.score-summary');if(!summary)return;const reveal=[...summary.querySelectorAll('[data-a]')].find(node=>node.dataset.a===`stage:${S.key}`);if(reveal){reveal.dataset.a=`reveal-scores:${S.key}`;reveal.textContent='Reveal Results & Scores'}const wipe=summary.querySelector('[data-a="confirm-wipe-table-scores"]');if(wipe)wipe.dataset.a='confirm-wipe-table-scores-v2'});privacyControlObserver.observe(document.body,{childList:true,subtree:true});
async function privacyActions(e){const action=e.target.closest('[data-a]')?.dataset.a;if(!action)return;if(action.startsWith('reveal-scores:')){e.preventDefault();e.stopImmediatePropagation();const key=action.slice(14);await patch({[`tables/${key}/results_revealed`]:true});return open(leaderboardUrl(key),'PNPResults','width=1440,height=900')}if(action==='confirm-wipe-table-scores-v2'){e.preventDefault();e.stopImmediatePropagation();return customConfirm({title:'Delete all table scores?',message:'All submitted scores, judge progress, and released results for this table will be removed. Judge QR sessions will remain active.',confirmText:'Delete Scores',onConfirm:async()=>{await patch({[`tables/${S.key}/scores`]:null,[`tables/${S.key}/judge_activity`]:null,[`tables/${S.key}/results_revealed`]:null});notice('All table scores were deleted.')}})}}
document.addEventListener('click',privacyActions,true);
// Keep a draft-save status visible in Firebase until the judge starts the next team.
async function put(path,value){if(!S.db)throw Error('Firebase is not connected');await S.api.set(S.api.ref(S.db,`${ROOT}/${path}`),value);const match=path.match(/^tables\/([^/]+)\/scores\/(judge_\d+)\/([^/]+)$/);if(match&&value?.saved&&!value?.locked)S.session.pendingInitialSave=true;if(match&&value?.locked){const[,key,judge]=match,previous=S.data.tables?.[key]?.scores?.[judge]||{},updates={};Object.entries(previous).forEach(([teamId,score])=>{if(score?.saved||score?.locked)updates[`tables/${key}/scores/${judge}/${teamId}/locked`]=true});if(Object.keys(updates).length)await S.api.update(S.api.ref(S.db,ROOT),updates)}}
async function setJudgeActivity(status,teamId=''){if(!S.db||!S.key||!S.judge)return;if(status==='Waiting for Init'&&S.session.pendingInitialSave){status='Initially Saved';S.session.pendingInitialSave=false}return put(`tables/${S.key}/judge_activity/judge_${S.judge}`,{status,team_id:teamId,updatedAt:Date.now()})}

/* Final administrative UI layer: one sidebar-only, read-only Judge POV. */

function judgePovUrl() {
    const url = new URL(location.origin + location.pathname);
    url.search = '';
    url.searchParams.set('mode', 'judge-pov');
    return url.href;
}

function activityMeta(tableData, judge) {
    const activity = tableData?.judge_activity?.['judge_' + judge] || {};
    const raw = activity.status || 'Waiting for Init';
    const state = raw === 'Locked / Submitted' ? 'locked' : raw === 'Initially Saved' ? 'initialized' : raw === 'Scoring / In-Progress' ? 'scoring' : 'waiting';
    const label = state === 'locked' ? 'LOCKED' : state === 'initialized' ? 'INITIALIZED' : state === 'scoring' ? 'SCORING' : 'WAITING';
    const team = teams(tableData).find(entry => entry.id === activity.team_id);
    return { state, label, team, raw };
}

function dashboard() {
    const tableEntries = tableList();
    const teamCount = tableEntries.reduce((sum, [, tableData]) => sum + teams(tableData).length, 0);
    const live = S.status === 'connected';
    return `<section class="page dashboard-page">${pageHeader('EVENT ADMINISTRATION', 'Live event controls and real-time operational overview.', `<span class="status ${live ? 'ok' : S.status === 'connecting' ? 'wait' : 'bad'}">${live ? '● LIVE EVENT CONNECTED' : S.status === 'connecting' ? '● CONNECTING FIREBASE' : '● FIREBASE UNAVAILABLE'}</span>`)}
        <section class="metrics executive-metrics">
            <article class="metric"><span class="metric-icon">▦</span><b>${tableEntries.length}</b><span>Total tables</span></article>
            <article class="metric"><span class="metric-icon">♙</span><b>${count()}</b><span>Active judges</span></article>
            <article class="metric"><span class="metric-icon">◉</span><b>${teamCount}</b><span>Teams registered</span></article>
            <article class="metric ${live ? 'metric-live' : ''}"><span class="metric-icon">◌</span><b>${live ? 'LIVE' : 'OFFLINE'}</b><span>Event status</span></article>
        </section>
        <section class="dashboard-modules">
            <article class="panel event-settings-card"><header><span class="module-icon">⚙</span><div><p class="eyebrow">EVENT SETTINGS</p><h2>Main event configuration</h2></div></header><label class="field">Main event title<input data-f="title" value="${eventTitle()}" placeholder="Enter main event title"></label><label class="field">Active judges<select data-f="count">${COUNTS.map(number => `<option value="${number}" ${number === count() ? 'selected' : ''}>${number} judges</option>`).join('')}</select></label></article>
            <button class="card module-card" data-a="order"><span class="module-icon">☷</span><h2>Manage Team Order</h2><p>Set the exact team sequence for every table.</p><b>Open team order →</b></button>
            <button class="card module-card" data-a="tables"><span class="module-icon">▦</span><h2>Tables Management</h2><p>Configure criteria, teams, terminals, and scores.</p><b>Manage tables →</b></button>
            <button class="card module-card" data-a="stage-first"><span class="module-icon">◉</span><h2>Live Leaderboard</h2><p>Open the selected table’s presentation monitor.</p><b>Open display ↗</b></button>
        </section>
        <section class="panel session-summary rich-session-summary"><header><p class="eyebrow">QR SESSION ACTIVITY</p><h2>Judge session status</h2><p>Live Firebase session and voting progress across each table.</p></header>${tableEntries.length ? `<div class="rich-session-grid">${tableEntries.map(([key, tableData]) => `<article class="table-session-group"><header><div><p class="eyebrow">${label(key)}</p><h3>${esc(tableData.title || 'Untitled table')}</h3></div><span>${count()} slots</span></header><div>${Array.from({ length: count() }, (_, index) => { const judge = index + 1; const session = sessionList(tableData)[index]; const meta = activityMeta(tableData, judge); return `<article class="session-status-card ${meta.state}"><span class="status-dot"></span><div><b>Judge ${judge}</b><small>${session?.locked ? 'Device session locked' : 'Ready for scan'}</small></div><strong>${meta.label}</strong><button class="mini-reset" data-a="confirm-wipe-judge:${judge}" title="Reset Judge ${judge}">↻</button></article>`; }).join('')}</div></article>`).join('')}</div>` : '<p class="empty">Create a table to start judge session tracking.</p>'}</section>
    </section>`;
}

function editor(tableData) {
    const teamList = teams(tableData), criterionList = criteria(tableData), total = criteriaTotal(tableData), isOver = total > 100;
    const remaining = Math.max(0, 100 - total);
    return `<section class="page table-inspection">${pageHeader(label(S.key), esc(tableData.title), btn('← Tables', 'tables'))}
        <section class="editor elevated-editor">
            <article class="panel configuration-card"><header class="config-card-header"><span class="module-icon">✦</span><div><p class="eyebrow">TABLE CONFIGURATION</p><h2>Title and criteria</h2></div></header><label class="field">Table title<input data-t="title" value="${esc(tableData.title)}" placeholder="Enter table title"></label><div class="criteria-meter"><div><span>POINT ALLOCATION</span><b>${total} / 100 PTS</b></div><i><em style="width:${Math.min(100, total)}%"></em></i></div>${isOver ? `<p class="criteria-warning" role="alert">Criteria total is ${total}/100. Reduce it before judges can save scores.</p>` : `<p class="criteria-status">${remaining} points remaining</p>`}<div class="config-column-labels"><span>CRITERION NAME</span><span>WEIGHT / PTS</span><span></span></div><div class="rows criteria-rows">${criterionList.map(criterion => `<div class="row"><input data-c="${criterion.id}" value="${esc(criterion.name)}" aria-label="Criterion name"><input data-m="${criterion.id}" type="number" min="0" max="100" value="${criterion.max}" aria-label="Maximum criterion points"><button data-a="confirm-delc:${criterion.id}" aria-label="Remove criterion">×</button></div>`).join('')}</div>${btn('+ Add criterion', 'addc')}</article>
            <article class="panel configuration-card"><header class="config-card-header"><span class="module-icon">♙</span><div><p class="eyebrow">TABLE TEAMS</p><h2>Independent team list</h2></div></header><div class="config-column-labels teams-labels"><span>TEAM NAME</span><span>ORDER</span><span></span></div><div class="rows team-rows">${teamList.map((team, index) => `<div class="row"><span class="team-order-pill">TEAM ${index + 1} OF ${teamList.length}</span><input data-n="${team.id}" value="${esc(team.name)}" aria-label="Team name"><span class="position-label">Position ${index + 1}</span><button data-a="confirm-delt:${team.id}" aria-label="Remove team">×</button></div>`).join('')}</div>${btn('+ Add team', 'addt')}</article>
        </section>
        <section class="panel score-summary"><header class="top"><div><p class="eyebrow">LIVE SCORE SUMMARY</p><h2>${eventTitle()}</h2><p>${esc(tableData.title)}</p></div><div class="table-control-actions">${btn(`Reveal Results for ${esc(tableData.title)}`, `reveal-scores:${S.key}`, 'primary')}${btn('Trigger Podium Ceremony', `podium-start:${S.key}`, 'secondary')}${btn('Delete Scores', 'confirm-wipe-table-scores-v2', 'danger')}</div></header>${matrix(tableData)}</section>
        <section class="panel qr-section"><header class="top"><div><p class="eyebrow">JUDGE ACCESS</p><h2>Judge QR codes</h2><p>Each code is a single-device Firebase session.</p></div>${btn('Reset Judge Sessions', 'confirm-reset-sessions', 'danger')}</header><div class="judge-links">${links()}</div></section>
    </section>`;
}

/* Generate the exact QR slots configured for the selected event table. */
const eventManagementRender = render;
render = function eventManagementAwareRender() {
    const result = eventManagementRender();
    const tableData = table();
    if (S.page === 'tables' && tableData && !q.get('mode') && !q.get('view') && window.QRCode) {
        sessionList(tableData).forEach(session => {
            const node = $('#qr' + session.judge);
            if (node && !node.querySelector('img,canvas')) new QRCode(node, { text: judgeUrl(S.key, session.judge), width: 116, height: 116, colorDark: '#001f54', colorLight: '#ffffff' });
        });
    }
    return result;
};

function orderPage() {
    const cards = tableList().map(([key, tableData]) => {
        const teamList = teams(tableData), positions = teamList.map((_, index) => index + 1);
        return `<article class="panel order-card"><p class="eyebrow">${label(key)}</p><h2>${esc(tableData.title)}</h2><div class="rows">${teamList.length ? teamList.map((team, index) => `<div class="row order-row"><span class="team-order-pill">TEAM ${index + 1} OF ${teamList.length}</span><strong>${esc(team.name)}</strong><label>Position <select data-position="${key}:${team.id}">${positions.map(position => `<option value="${position}" ${position === index + 1 ? 'selected' : ''}>${position}</option>`).join('')}</select></label></div>`).join('') : '<p class="empty">No teams in this table.</p>'}</div></article>`;
    }).join('') || '<section class="empty">Create a table before arranging its team order.</section>';
    return `<section class="page">${pageHeader('TEAM ORDER MANAGEMENT', 'Choose the position for each team. Every table remains independently synchronized in real time.')}<section class="order-grid">${cards}</section></section>`;
}

function links() {
    return sessionList(table()).map(session => {
        const live = activityMeta(table(), session.judge);
        const link = judgeUrl(S.key, session.judge);
        return `<article class="link session-card status-${live.state}"><header><div><span class="judge-link-icon">J${session.judge}</span><b>Judge ${session.judge}</b></div><small class="session-badge"><i class="status-dot"></i>${session.locked ? 'SESSION LOCKED' : 'READY FOR SCAN'}</small></header><div class="qr" id="qr${session.judge}"></div><strong class="judge-live-status">${live.label}</strong><code>${esc(link)}</code><p class="session-detail">${session.locked && session.timestamp ? `Claimed ${new Date(session.timestamp).toLocaleString()}` : 'No device has claimed this QR code.'}</p><footer>${btn('Copy link', `copy:${session.judge}`)}${session.locked ? btn('Reset session', `confirm-wipe-judge:${session.judge}`, 'danger') : ''}<a class="primary" href="${esc(link)}" target="_blank" rel="noopener">Open terminal ↗</a></footer></article>`;
    }).join('');
}

function terminal() {
    const tableData = table();
    if (!tableData) return '<section class="page terminal"><div class="empty">This judge terminal table is unavailable.</div></section>';
    const teamList = teams(tableData), member = teamList.find(team => team.id === S.team) || teamList[0], index = teamList.findIndex(team => team.id === member?.id), criterionList = criteria(tableData), allScores = tableData.scores?.['judge_' + S.judge] || {}, isLocked = Object.values(allScores).some(score => score?.locked), saved = allScores?.[member?.id], draft = S.draft[member?.id] || saved?.values || {};
    if (member) S.team = member.id;
    const disabled = isLocked ? 'disabled aria-disabled="true"' : '';
    const teamGrid = teamList.map((team, teamIndex) => { const score = allScores[team.id], hasDraft = !!score?.saved || Object.keys(S.draft[team.id] || {}).length > 0, state = score?.locked ? 'completed' : hasDraft ? 'draft' : 'new'; return `<button type="button" class="judge-team-card ${state} ${team.id === member?.id ? 'selected' : ''}" data-a="team:${team.id}" ${disabled}><small>TEAM ${teamIndex + 1} OF ${teamList.length}</small><b>${esc(team.name)}</b><span>${state === 'completed' ? '✓ COMPLETED' : state === 'draft' ? '● DRAFT SAVED' : '○ NOT STARTED'}</span></button>`; }).join('');
    return `<section class="page terminal mobile-terminal" style="max-width:760px">${pageHeader('PRIVATE JUDGE TERMINAL', esc(tableData.title))}<div class="lock ${S.session.claimed ? 'ok' : S.session.claiming ? 'wait' : 'bad'}">${esc(S.session.message || 'Checking exclusive QR session…')}</div><nav class="judge-team-grid" aria-label="Select a team to score or review">${teamGrid}</nav><article class="panel judge-score-card"><header class="terminal-team-header"><span class="team-sequence">TEAM ${index + 1} OF ${teamList.length}</span><div><h2>${esc(member?.name)}</h2><p>Position ${index + 1}</p></div></header><div class="terminal-criteria">${criterionList.map(criterion => `<label class="criterion"><span><b>${esc(criterion.name)}</b><small>Maximum ${criterion.max} points</small></span><input data-s="${criterion.id}" type="text" inputmode="numeric" pattern="[0-9]*" value="${esc(draft[criterion.id] ?? '')}" ${disabled} aria-label="${esc(criterion.name)} score, maximum ${criterion.max}"></label>`).join('')}${criterionList.length ? `<footer class="terminal-action">${btn(isLocked ? 'SCORES LOCKED' : index === teamList.length - 1 ? 'SUBMIT & LOCK ALL SCORES' : 'SAVE SCORE & NEXT TEAM', 'save-score', 'primary', isLocked || !S.session.claimed ? 'disabled' : '')}</footer>` : '<p>Add criteria in Table Management first.</p>'}</div></article></section>`;
}

function ensureExclusiveJudgePov() {
    if (q.get('mode') || q.get('view') || S.judge) return;
    document.querySelectorAll('[data-a="observer-first"], [data-a^="observer:"], [data-a="judge-pov"]').forEach(node => node.remove());
    const sidebar = document.querySelector('.sidebar');
    if (sidebar && !sidebar.querySelector('.sidebar-nav-link[href*="mode=judge-pov"]')) {
        const link = document.createElement('a');
        link.className = 'sidebar-nav-link';
        link.href = '?mode=judge-pov';
        link.textContent = 'Judge POV';
        sidebar.insertBefore(link, sidebar.querySelector('.sidebar-status'));
    }
}

document.addEventListener('click', function exclusiveJudgePovAction(event) {
    const action = event.target.closest('[data-a]')?.dataset.a;
    if (action !== 'judge-pov') return;
    event.preventDefault();
    event.stopImmediatePropagation();
    location.assign(judgePovUrl());
}, true);

/* Final active Event Management overrides: keep UI and Firebase actions in one sequence. */
function eventSetupDraftFromTable(eventId = '', tableKey = '') {
    const record = eventId ? eventCatalogue().find(item => item.id === eventId) : null;
    const entries = eventActivities(record || { table_keys: {} });
    const selectedKey = tableKey || entries[0]?.[0] || '';
    const tableData = S.data.tables?.[selectedKey] || {};
    return {
        eventId, tableKey: selectedKey, title: record?.title || '', date: record?.event_date || '',
        activityTitle: tableData.title || '', judgeCount: tableJudgeCount(tableData),
        teams: teams(tableData).map(item => ({ id: item.id, name: item.name || '' })),
        criteria: criteria(tableData).map(item => ({ id: item.id, name: item.name || '', max: Number(item.max) || 0 }))
    };
}

function renderEventSetupDraft() {
    const draft = window.eventSetupDraft;
    if (!draft) return;
    const teamsBox = $('#eventSetupTeams'), criteriaBox = $('#eventSetupCriteria'), totalBox = $('#eventSetupCriteriaTotal');
    if (teamsBox) teamsBox.innerHTML = draft.teams.map((item, index) => `<div class="quick-row team"><span>#${index + 1}</span><input data-setup-team="${item.id}" value="${esc(item.name)}" placeholder="Team name" autocomplete="off"><button type="button" data-a="setup-remove-team:${item.id}" aria-label="Remove team">×</button></div>`).join('');
    if (criteriaBox) criteriaBox.innerHTML = draft.criteria.map(item => `<div class="quick-row"><input data-setup-criterion-name="${item.id}" value="${esc(item.name)}" placeholder="Criterion name" autocomplete="off"><input data-setup-criterion-max="${item.id}" type="number" min="1" max="100" value="${item.max}" inputmode="numeric"><button type="button" data-a="setup-remove-criterion:${item.id}" aria-label="Remove criterion">×</button></div>`).join('');
    const total = draft.criteria.reduce((sum, item) => sum + (Number(item.max) || 0), 0);
    if (totalBox) { totalBox.textContent = `${total} / 100 points`; totalBox.classList.toggle('criteria-warning', total !== 100); }
}

function eventSetupModal(eventId = '', tableKey = '') {
    const editing = Boolean(eventId), record = editing ? eventCatalogue().find(item => item.id === eventId) : null;
    window.eventSetupDraft = eventSetupDraftFromTable(eventId, tableKey);
    const draft = window.eventSetupDraft, choices = eventActivities(record || { table_keys: {} });
    if (!editing) { draft.teams = [{ id: crypto.randomUUID(), name: '' }]; draft.criteria = [{ id: crypto.randomUUID(), name: '', max: 0 }]; }
    document.querySelector('#eventSetupModal')?.remove();
    document.body.insertAdjacentHTML('beforeend', `<div class="modal-bg" id="eventSetupModal"><section class="modal event-setup-modal"><p class="eyebrow">EVENT MANAGEMENT</p><h2>${editing ? 'Edit Event Setup' : 'Add Event Setup'}</h2><p class="event-setup-intro">Complete the steps in order. All changes are saved to the selected event and activity record.</p><div class="event-setup-title-grid"><label class="field"><b>Event name</b><input id="eventSetupTitle" value="${esc(draft.title)}" placeholder="Example: Event System" autocomplete="off"></label><label class="field"><b>Date of event</b><input id="eventSetupDate" type="date" value="${esc(draft.date)}"></label></div>${editing && choices.length > 1 ? `<label class="field"><b>Activity / contest to edit</b><select id="eventSetupActivity">${choices.map(([key, tableData]) => `<option value="${key}" ${key === draft.tableKey ? 'selected' : ''}>${esc(tableData.title || label(key))}</option>`).join('')}</select></label>` : ''}<section class="setup-flow"><span>1. JUDGES</span><i></i><span>2. TEAMS</span><i></i><span>3. CRITERIA</span></section><section class="event-setup-step"><header><span>1</span><div><b>Judges</b><small>Enter the activity name and number of private judge terminals.</small></div></header><div class="event-setup-title-grid"><label class="field"><b>Activity / contest name</b><input id="eventSetupActivityTitle" value="${esc(draft.activityTitle)}" placeholder="Example: Dance Competition" autocomplete="off"></label><label class="field"><b>Judge count</b><input id="eventSetupJudgeCount" type="number" min="1" max="9" value="${draft.judgeCount}" inputmode="numeric"></label></div></section><section class="event-setup-step"><header><span>2</span><div><b>Teams</b><small>Add all competing teams in their performance order.</small></div></header><div id="eventSetupTeams" class="quick-rows"></div><button type="button" class="secondary" data-a="setup-add-team">+ Add Team</button></section><section class="event-setup-step"><header><span>3</span><div><b>Criteria</b><small>Add scoring criteria. The total must equal 100 points.</small></div></header><div id="eventSetupCriteria" class="quick-rows"></div><button type="button" class="secondary" data-a="setup-add-criterion">+ Add Criterion</button><p id="eventSetupCriteriaTotal" class="criteria-status"></p></section><footer>${btn('Cancel', 'close-event-setup')}${btn(editing ? 'Save Event Setup' : 'Create Event Setup', editing ? `save-event-setup:${eventId}` : 'create-event-setup', 'primary')}</footer></section></div>`);
    renderEventSetupDraft();
    if (editing && choices.length && !document.querySelector('#eventSetupActivity')) {
        const modal = document.querySelector('#eventSetupModal');
        const flow = modal?.querySelector('.setup-flow');
        if (modal && flow) {
            flow.insertAdjacentHTML('beforebegin', `<label class="field event-activity-picker"><b>Select activity to edit</b><select id="eventSetupActivity">${choices.map(([key, tableData]) => `<option value="${key}" ${key === draft.tableKey ? 'selected' : ''}>${esc(tableData.title || label(key))}</option>`).join('')}</select></label>`);
        }
    }
    setTimeout(() => $('#eventSetupTitle')?.focus(), 0);
}

document.addEventListener('input', event => {
    const target = event.target, draft = window.eventSetupDraft;
    if (!draft) return;
    const team = draft.teams.find(item => item.id === target.dataset?.setupTeam);
    const criterion = draft.criteria.find(item => item.id === target.dataset?.setupCriterionName || item.id === target.dataset?.setupCriterionMax);
    if (team && target.dataset?.setupTeam) team.name = target.value;
    if (criterion && target.dataset?.setupCriterionName) criterion.name = target.value;
    if (criterion && target.dataset?.setupCriterionMax) { criterion.max = Math.max(0, Math.min(100, Number(target.value) || 0)); const total = draft.criteria.reduce((sum, item) => sum + (Number(item.max) || 0), 0), totalBox = $('#eventSetupCriteriaTotal'); if (totalBox) { totalBox.textContent = `${total} / 100 points`; totalBox.classList.toggle('criteria-warning', total !== 100); } }
}, true);

document.addEventListener('change', event => {
    if (event.target.id !== 'eventSetupActivity') return;
    const id = window.eventSetupDraft?.eventId;
    if (id) { document.querySelector('#eventSetupModal')?.remove(); eventSetupModal(id, event.target.value); }
}, true);

document.addEventListener('click', async event => {
    const action = event.target.closest('[data-a]')?.dataset.a, draft = window.eventSetupDraft;
    if (!action) return;
    if (action === 'close-event-setup') { event.preventDefault(); return document.querySelector('#eventSetupModal')?.remove(); }
    if (action === 'shuffle-event-setup-teams') { event.preventDefault(); if (!draft?.teams || draft.teams.length < 2) return notice('Add at least two teams before shuffling.'); for (let index = draft.teams.length - 1; index > 0; index -= 1) { const randomIndex = Math.floor(Math.random() * (index + 1)); [draft.teams[index], draft.teams[randomIndex]] = [draft.teams[randomIndex], draft.teams[index]]; } return renderEventSetupDraft(); }
    if (action === 'setup-add-team') { event.preventDefault(); draft.teams.push({ id: crypto.randomUUID(), name: '' }); return renderEventSetupDraft(); }
    if (action === 'setup-add-criterion') { event.preventDefault(); draft.criteria.push({ id: crypto.randomUUID(), name: '', max: 0 }); return renderEventSetupDraft(); }
    if (action.startsWith('setup-remove-team:')) { event.preventDefault(); draft.teams = draft.teams.filter(item => item.id !== action.slice(18)); return renderEventSetupDraft(); }
    if (action.startsWith('setup-remove-criterion:')) { event.preventDefault(); draft.criteria = draft.criteria.filter(item => item.id !== action.slice(23)); return renderEventSetupDraft(); }
    if (action === 'create-event-setup' || action.startsWith('save-event-setup:')) {
        event.preventDefault(); event.stopImmediatePropagation();
        const isEdit = action.startsWith('save-event-setup:'), eventId = isEdit ? action.slice(17) : `event_${Date.now()}`, title = $('#eventSetupTitle')?.value.trim(), eventDate = $('#eventSetupDate')?.value || '', activityTitle = $('#eventSetupActivityTitle')?.value.trim(), judgeCount = Math.max(1, Math.min(9, Number($('#eventSetupJudgeCount')?.value) || 1));
        if (!title || !activityTitle) return notice('Enter both the event name and activity name.');
        if (!draft.teams.length || draft.teams.some(item => !item.name.trim())) return notice('Add a name for every team.');
        const total = draft.criteria.reduce((sum, item) => sum + (Number(item.max) || 0), 0);
        if (!draft.criteria.length || total !== 100 || draft.criteria.some(item => !item.name.trim() || Number(item.max) < 1)) return notice('Add named criteria that total exactly 100 points.');
        const tableKey = isEdit ? draft.tableKey : LETTERS.map(letter => `table_${letter}`).find(key => !S.data.tables?.[key]);
        if (!tableKey) return notice('Maximum of 10 event activities reached.');
        const teamsData = Object.fromEntries(draft.teams.map((item, index) => [item.id || `team_${Date.now()}_${index}`, { name: item.name.trim(), order: index + 1 }]));
        const criteriaData = Object.fromEntries(draft.criteria.map((item, index) => [item.id || `criterion_${Date.now()}_${index}`, { name: item.name.trim(), max: Number(item.max), order: index + 1 }]));
        const updates = { [`event_catalog/${eventId}/id`]: eventId, [`event_catalog/${eventId}/title`]: title, [`event_catalog/${eventId}/event_date`]: eventDate, [`event_catalog/${eventId}/table_keys/${tableKey}`]: true, [`event_catalog/${eventId}/activity_order/${tableKey}`]: 1, [`event_catalog/${eventId}/updated_at`]: Date.now(), [`tables/${tableKey}/id`]: tableKey, [`tables/${tableKey}/display_label`]: label(tableKey), [`tables/${tableKey}/event_id`]: eventId, [`tables/${tableKey}/title`]: activityTitle, [`tables/${tableKey}/judge_count`]: judgeCount, [`tables/${tableKey}/teams`]: teamsData, [`tables/${tableKey}/criteria`]: criteriaData };
        if (!isEdit) Object.assign(updates, { [`event_catalog/${eventId}/order`]: Date.now(), [`tables/${tableKey}/scores`]: {}, [`tables/${tableKey}/judge_sessions`]: {} });
        await patch(updates); document.querySelector('#eventSetupModal')?.remove(); window.eventSetupDraft = null; return location.assign(eventManagementUrl(eventId));
    }
}, true);

setTimeout(() => { eventEditorModal = eventSetupModal; }, 0);
/* Canonical event scoping and terminology cleanup after legacy declarations load. */
function isDeprecatedLegacyEvent(value) {
    const normalized = String(value || '').toLowerCase().replace(/[^a-z]/g, '');
    return normalized === String.fromCharCode(105,116,109,115,99,104,114,105,115,116,109,97,115,112,97,114,116,121) || normalized === String.fromCharCode(105,116,109,115,99,104,105,114,115,116,109,97,115,112,97,114,116,121);
}

async function purgeDeprecatedLegacyRecords() {
    if (window.purgingDeprecatedEvents) return;
    const obsolete = Object.entries(S.data.event_catalog || {}).filter(([, item]) => isDeprecatedLegacyEvent(item?.title));
    const obsoleteHistory = Object.entries(S.data.table_history || {}).filter(([, item]) => isDeprecatedLegacyEvent(item?.event_title) || isDeprecatedLegacyEvent(item?.table?.title));
    const obsoleteTables = Object.entries(S.data.tables || {}).filter(([, item]) => isDeprecatedLegacyEvent(item?.title));
    const needsPermanentTitle = isDeprecatedLegacyEvent(S.data.main_title) || !String(S.data.main_title || '').trim();
    if (!obsolete.length && !obsoleteHistory.length && !obsoleteTables.length && !needsPermanentTitle) return;
    window.purgingDeprecatedEvents = true;
    const updates = {};
    obsolete.forEach(([eventId, item]) => {
        updates[`event_catalog/${eventId}`] = null;
        updates[`events/${eventId}`] = null;
        Object.keys(item?.table_keys || {}).forEach(tableKey => { updates[`tables/${tableKey}`] = null; });
        if (S.data.event_catalog) delete S.data.event_catalog[eventId];
    });
    obsoleteHistory.forEach(([historyId]) => { updates[`table_history/${historyId}`] = null; });
    obsoleteTables.forEach(([tableKey]) => { updates[`tables/${tableKey}`] = null; delete S.data.tables[tableKey]; });
    if (isDeprecatedLegacyEvent(S.data.main_title) || !String(S.data.main_title || '').trim()) { updates.main_title = 'Event System'; S.data.main_title = 'Event System'; }
    try { await patch(updates); } catch (error) { console.warn('Unable to purge deprecated event records.', error); } finally { window.purgingDeprecatedEvents = false; }
}

setTimeout(() => {
    eventCatalogue = function scopedEventCatalogue() {
        return Object.entries(S.data.event_catalog || {}).filter(([, item]) => item && typeof item === 'object' && !isDeprecatedLegacyEvent(item.title)).map(([id, item]) => ({ id, ...item })).sort((a, b) => Number(a.order || 0) - Number(b.order || 0) || String(a.title || '').localeCompare(String(b.title || '')));
    };
    eventActivities = function scopedEventActivities(eventRecord) {
        if (!eventRecord?.id) return [];
        const permitted = Object.keys(eventRecord.table_keys || {});
        return permitted.map(key => [key, S.data.tables?.[key]]).filter(([, tableData]) => tableData && tableData.event_id === eventRecord.id).sort(([a], [b]) => Number(eventRecord.activity_order?.[a] || 0) - Number(eventRecord.activity_order?.[b] || 0) || a.localeCompare(b));
    };
    const rawSetupModal = eventSetupModal;
    eventEditorModal = function scopedEventEditor(eventId = '') { rawSetupModal(eventId); const modal = $('#eventSetupModal'); if (modal) { modal.innerHTML = modal.innerHTML.replace(/activities?\s*\/\s*contests?/gi, 'Activities').replace(/activities?\s*\/\s*contest/gi, 'Activity'); modal.querySelector('#eventSetupActivity')?.closest('label')?.remove(); const teamBox = modal.querySelector('#eventSetupTeams'), teamStep = teamBox?.closest('.event-setup-step'); if (teamStep) { const heading = teamStep.querySelector('header b'), description = teamStep.querySelector('header small'); if (heading) heading.textContent = 'Manage Team Order'; if (description) description.textContent = 'Arrange the performance sequence from first to last.'; } if (teamBox && !modal.querySelector('[data-a="shuffle-event-setup-teams"]')) { modal.querySelector('[data-a="setup-add-team"]')?.remove(); teamBox.insertAdjacentHTML('afterend', '<div class="manage-team-order-actions"><button type="button" class="secondary" data-a="shuffle-event-setup-teams">Shuffle Team</button><button type="button" class="secondary" data-a="setup-add-team">+ Add Team</button></div>'); } } };
    const rawOverview = eventOverview;
    eventOverview = function scopedEventOverview() { return rawOverview().replace(/NUMBER OF ACTIVITIES\s*\/\s*CONTESTS/g, 'NUMBER OF ACTIVITIES').replace(/Activities?\s*\/\s*Contests?/g, 'Activities').replace(/contest setup/gi, 'activity setup'); };
    const rawWorkspace = eventWorkspace;
    eventWorkspace = function scopedEventWorkspace(record) { return rawWorkspace(record).replace(/Activity\s*\/\s*Contest/g, 'Activity').replace(/Activities?\s*\/\s*Contests?/g, 'Activities'); };
    const rawEditor = editor;
    editor = function scopedActivityEditor(tableData) { return rawEditor(tableData).replace('Independent Team List', 'Manage Team Order').replace('Random Shuffle', 'Shuffle'); };
    const rawDashboard = dashboard;
    dashboard = function focusedDashboard() {
        const markup = rawDashboard();
        return markup.replace(/<section class="dashboard-event-grid">[\s\S]*?<\/section><section class="dashboard-data-grid">/, '<section class="dashboard-data-grid">');
    };
    const rawRender = render;
    render = function scopedEventRender() { purgeDeprecatedLegacyRecords(); const result = rawRender(); standardizeActivityTerminology(); return result; };
    render();
}, 0);

function standardizeActivityTerminology() {
    const replaceTerms = value => String(value || '').replace(/activities\s*\/\s*contests/gi, 'Activities').replace(/activity\s*\/\s*contest/gi, 'Activity').replace(/\bcontests\b/gi, 'Activities').replace(/\bcontest\b/gi, 'Activity');
    const walker = document.createTreeWalker(document.querySelector('#app') || document.body, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(node => { const next = replaceTerms(node.nodeValue); if (next !== node.nodeValue) node.nodeValue = next; });
    document.querySelectorAll('[aria-label],[placeholder],[title]').forEach(element => ['aria-label', 'placeholder', 'title'].forEach(attribute => { if (element.hasAttribute(attribute)) element.setAttribute(attribute, replaceTerms(element.getAttribute(attribute))); }));
}
/* Leaderboard filters and numeric criterion guardrails. */
function leaderboardFilterUrl(eventId = '', activityId = '') { const url = new URL(location.href); url.search = ''; url.searchParams.set('mode', 'leaderboard'); if (eventId) url.searchParams.set('event', eventId); if (activityId && activityId !== 'all') url.searchParams.set('activity', activityId); return url.href; }
function renderCriterionMaximumNotice(total, exceeded = false) { const reached = total >= 100; document.querySelectorAll('.criteria-maximum-notice').forEach(node => node.remove()); if (reached) { const target = document.querySelector('#eventSetupCriteriaTotal, .criteria-status, .criteria-meter'); if (target) target.insertAdjacentHTML('afterend', '<p class="criteria-maximum-notice" role="status">100 / 100 PTS — Maximum of 100 points reached</p>'); } document.querySelectorAll('[data-a="addc"],[data-a="new-table-add-criterion"],[data-a="setup-add-criterion"]').forEach(button => { button.disabled = reached; button.setAttribute('aria-disabled', String(reached)); }); if (exceeded) notice('Maximum of 100 points reached. The value was capped to the remaining points.'); }
function sanitiseNumericInput(input) { const raw = String(input.value || ''), clean = raw.replace(/[^0-9.]/g, '').replace(/(\..*)\./g, '$1').replace(/^(\d*\.\d{2}).*$/, '$1'); if (clean !== raw) input.value = clean; return clean === '' ? 0 : Number(clean) || 0; }
window.addEventListener('focusin', event => { const input = event.target; if (!input?.matches?.('[data-s],[data-m],[data-setup-criterion-max]')) return; input.inputMode = 'decimal'; input.pattern = '[0-9]*[.]?[0-9]*'; if (/^0(?:\.0+)?$/.test(input.value)) input.value = ''; }, true);
window.addEventListener('blur', event => { const input = event.target; if (input?.matches?.('[data-s],[data-m],[data-setup-criterion-max]') && input.value.trim() === '') input.value = '0'; }, true);
window.addEventListener('input', event => { const input = event.target; if (!input?.matches?.('[data-s],[data-m],[data-setup-criterion-max]')) return; let value = sanitiseNumericInput(input); if (!input.matches('[data-m],[data-setup-criterion-max]')) return; const selector = input.matches('[data-setup-criterion-max]') ? '[data-setup-criterion-max]' : '[data-m]', others = [...document.querySelectorAll(selector)].filter(item => item !== input), remaining = Math.max(0, 100 - others.reduce((sum, item) => sum + sanitiseNumericInput(item), 0)), exceeded = value > remaining; if (exceeded) { value = remaining; input.value = String(remaining); } input.max = String(remaining); renderCriterionMaximumNotice(100 - remaining + value, exceeded); }, true);
window.addEventListener('click', event => { const action = event.target.closest?.('[data-a]')?.dataset.a; if (!['addc', 'new-table-add-criterion', 'setup-add-criterion'].includes(action)) return; const selector = action === 'setup-add-criterion' ? '[data-setup-criterion-max]' : action === 'new-table-add-criterion' ? '[data-new-criterion-max]' : '[data-m]', total = [...document.querySelectorAll(selector)].reduce((sum, input) => sum + (Number(input.value) || 0), 0); if (total >= 100) { event.preventDefault(); event.stopImmediatePropagation(); renderCriterionMaximumNotice(100, true); } }, true);
document.addEventListener('change', event => { const input = event.target; if (input.id === 'leaderboardEventFilter') return location.assign(leaderboardFilterUrl(input.value, 'all')); if (input.id === 'leaderboardActivityFilter') return location.assign(leaderboardFilterUrl(q.get('event') || '', input.value)); }, true);
setTimeout(() => { leaderboard = function () { const records = eventCatalogue(), selectedId = q.get('event'), activeEvent = records.find(item => item.id === selectedId) || records[0], activities = activeEvent ? eventActivities(activeEvent) : [], requested = q.get('activity') || 'all', entries = requested === 'all' ? activities : activities.filter(([key]) => key === requested); const board = ([key, tableData]) => { const rows = tableRankings(tableData, !!tableData.results_revealed); return `<article class="tournament-board table-standings-card"><header><span>${esc(label(key))}</span><strong>${esc(tableData.title || 'Untitled activity')}</strong></header><div class="tournament-rail"><span>MEDAL</span><span>TEAM</span><span>SCORE</span><span>RANK</span></div><div class="tournament-matches">${rows.map(row => `<article class="tournament-match tournament-place-${row.rank}"><span class="tournament-seed">${rankingMedal(row.rank)}<i>${row.rank}</i></span><h2>${esc(row.team.name)}</h2><b>${row.ready ? `${row.average.toFixed(2)}%` : 'SCORES PENDING'}</b><small>${advancedPodiumRankLabel(row.rank)}</small></article>`).join('') || '<p class="empty">No teams have been added.</p>'}</div></article>`; }; return `<section class="stage leaderboard-screen tournament-leaderboard ${requested !== 'all' ? 'is-table-final' : 'is-all-tables'}"><div class="leaderboard-frame"><header class="leaderboard-topbar"><div><p>LIVE LEADERBOARD</p><h1>${esc(activeEvent?.title || 'Select an Event')}</h1><strong>${requested === 'all' ? 'ALL ACTIVITIES' : esc(entries[0]?.[1]?.title || 'ACTIVITY STANDINGS')}</strong></div><button class="leaderboard-home" data-a="leaderboard-admin-home">← Back to Dashboard</button></header><section class="leaderboard-filters"><label>Select Event<select id="leaderboardEventFilter"><option value="">Select an event</option>${records.map(record => `<option value="${record.id}" ${record.id === activeEvent?.id ? 'selected' : ''}>${esc(record.title || 'Untitled event')}</option>`).join('')}</select></label><label>Activity / Table<select id="leaderboardActivityFilter" ${activeEvent ? '' : 'disabled'}><option value="all" ${requested === 'all' ? 'selected' : ''}>All Activities / Tables</option>${activities.map(([key, tableData]) => `<option value="${key}" ${key === requested ? 'selected' : ''}>${esc(tableData.title || label(key))}</option>`).join('')}</select></label></section><section class="all-table-standings">${entries.length ? entries.map(board).join('') : '<p class="empty">Select an event with at least one activity to view standings.</p>'}</section></div></section>`; }; }, 0);
eventOverview = function refinedEventOverview() {
    const rows = eventCatalogue().map(eventRecord => {
        const activities = eventActivities(eventRecord);
        const formattedDate = eventRecord.event_date ? new Date(`${eventRecord.event_date}T00:00:00`).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' }) : 'Date not set';
        const canDelete = !(eventRecord.legacy && !S.data.event_catalog?.[eventRecord.id]);
        return `<tr data-event-row="${eventRecord.id}"><td><label class="event-select"><input class="event-record-select" type="checkbox" value="${eventRecord.id}" ${canDelete ? '' : 'disabled'} aria-label="Select ${esc(eventRecord.title || 'event')} for deletion"><strong>${esc(eventRecord.title || 'Untitled event')}</strong></label></td><td><button class="event-count-link" data-a="event-workspace:${eventRecord.id}"><b>${activities.length}</b><span>${activities.length === 1 ? 'Activity / Contest' : 'Activities / Contests'}</span></button></td><td>${esc(formattedDate)}</td><td>${btn('Edit', `edit-event:${eventRecord.id}`, 'secondary')}</td></tr>`;
    }).join('');
    return `<section class="page event-management-overview">${pageHeader('EVENT MANAGEMENT', 'Select an event to view its activities, contest setup, teams, and judge terminals.')}<div class="event-overview-toolbar"><span>EVENT DIRECTORY</span><div class="event-overview-actions">${btn('+ Add', 'add-event-record', 'primary event-add-button')}${btn('Delete', 'delete-selected-events', 'danger event-delete-button')}</div></div><p class="event-selection-help">Select one or more saved events, then choose Delete. Activity result archives remain protected.</p><section class="panel event-overview-panel"><div class="event-overview-table-wrap"><table class="event-overview-table"><thead><tr><th>EVENTS</th><th>NUMBER OF ACTIVITIES / CONTESTS</th><th>DATE OF EVENT</th><th>ACTION</th></tr></thead><tbody>${rows || '<tr><td colspan="4" class="empty">No events created yet. Use Add to create the first event.</td></tr>'}</tbody></table></div></section></section>`;
};

eventEditorModal = function refinedEventEditorModal(eventId = '') {
    const eventRecord = eventId ? eventCatalogue().find(item => item.id === eventId) : null;
    const title = eventRecord?.title || '', date = eventRecord?.event_date || '', activities = eventActivities(eventRecord || { table_keys: {} });
    document.querySelector('#eventEditorModal')?.remove();
    document.body.insertAdjacentHTML('beforeend', `<div class="modal-bg" id="eventEditorModal"><section class="modal event-editor-modal"><p class="eyebrow">EVENT MANAGEMENT</p><h2>${eventRecord ? 'Edit Event and Activities' : 'Add Event'}</h2><label class="field"><b>Event name</b><small>The name shown in the Event Management directory.</small><input id="eventRecordTitle" value="${esc(title)}" placeholder="Example: Event System" autocomplete="off"></label><label class="field"><b>Date of event</b><small>Used in the directory and event records.</small><input id="eventRecordDate" type="date" value="${esc(date)}"></label>${eventRecord ? `<section class="event-activity-editor"><header><b>Activities / contests</b><small>Rename, reorder, or open an existing activity.</small></header><div class="event-activity-rows">${activities.length ? activities.map(([key, tableData], index) => `<div class="event-activity-row"><span>${index + 1}</span><input data-event-activity-title="${key}" value="${esc(tableData.title || '')}" aria-label="Activity name" autocomplete="off"><button type="button" data-a="event-activity-move:${eventRecord.id}:${key}:up" ${index ? '' : 'disabled'}>↑</button><button type="button" data-a="event-activity-move:${eventRecord.id}:${key}:down" ${index < activities.length - 1 ? '' : 'disabled'}>↓</button><button type="button" data-a="event-open-activity:${key}">Open</button></div>`).join('') : '<p class="empty">No activities have been added yet. Use Add Activity / Contest in the event workspace.</p>'}</div></section>` : ''}<footer>${btn('Cancel', 'close-event-editor')}${btn(eventRecord ? 'Save Event Changes' : 'Create Event', eventRecord ? `save-event-record:${eventRecord.id}` : 'create-event-record', 'primary')}</footer></section></div>`);
    setTimeout(() => $('#eventRecordTitle')?.focus(), 0);
};

tableModal = function refinedTableModal() {
    const key = LETTERS.map(letter => `table_${letter}`).find(candidate => !S.data.tables?.[candidate]);
    if (!key) return notice('Maximum of 10 event tables reached.');
    document.querySelector('#tableModal')?.remove();
    document.body.insertAdjacentHTML('beforeend', `<div class="modal-bg" id="tableModal"><section class="modal add-event-modal interactive-add-event"><p class="eyebrow">${label(key)} · EVENT MANAGEMENT</p><h2>Add Event Table</h2><label class="field"><b>Event table name</b><small>Name the event judges will score.</small><input id="newTableTitle" placeholder="Example: Dance Competition" autocomplete="off"></label><section class="quick-setup"><header><b>1. Judges</b><small>Set the number of private judge QR terminals.</small></header><input id="newTableJudgeCount" type="number" min="1" max="9" value="${count()}" inputmode="numeric"></section><section class="quick-setup"><header><b>2. Teams</b><small>Add competing teams and set their performance sequence.</small></header><div id="newTableTeamRows" class="quick-rows"></div><button type="button" class="secondary" data-a="new-table-add-team">+ Add Team</button></section><section class="quick-setup"><header><b>3. Criteria</b><small>Add scoring categories totalling exactly 100 points.</small></header><div id="newTableCriteriaRows" class="quick-rows"></div><button type="button" class="secondary" data-a="new-table-add-criterion">+ Add Criterion</button><p id="newTableCriteriaTotal" class="criteria-status">0 / 100 points</p></section><footer>${btn('Cancel', 'close-table-modal')}${btn(`Create ${label(key)}`, `create-event-table:${key}`, 'primary')}</footer></section></div>`);
    window.eventTableDraft = { criteria: [], teams: [] }; appendEventDraftTeam(); appendEventDraftCriterion(); setTimeout(() => $('#newTableTitle')?.focus(), 0);
};

editor = function refinedEventWorkspaceEditor(tableData) {
    const teamList = teams(tableData), criterionList = criteria(tableData), total = criteriaTotal(tableData), remaining = Math.max(0, 100 - total), isOver = total > 100, judgeCount = tableJudgeCount(tableData);
    return `<section class="page table-inspection ordered-event-workspace">${pageHeader('EVENT MANAGEMENT', esc(tableData.title), btn('← Event Management', 'tables'))}<section class="setup-flow"><span>1. JUDGES</span><i></i><span>2. TEAMS</span><i></i><span>3. CRITERIA</span></section><section class="panel qr-section setup-step judges-step"><header class="top"><div><p class="eyebrow">STEP 1 · JUDGES</p><h2>Judge terminals and QR access</h2><p>Set judge count before team and criteria setup.</p></div><div class="judge-count-control"><label>Judge count<input data-event-judge-count type="number" min="1" max="9" value="${judgeCount}" inputmode="numeric"></label>${btn('Reset Judge Sessions', 'confirm-reset-sessions', 'danger')}</div></header><div class="judge-links">${links()}</div></section><section class="panel configuration-card setup-step teams-step"><header class="config-card-header"><span class="module-icon">♙</span><div><p class="eyebrow">STEP 2 · TEAMS</p><h2>Independent Team List</h2><p>Set the competition roster and performance order.</p></div><div class="team-tools">${btn('Random Shuffle', `shuffle-team-order:${S.key}`, 'secondary')}${btn('+ Add Team', 'addt')}</div></header><div class="config-column-labels teams-labels"><span>TEAM NAME</span><span>ORDER</span><span></span></div><div class="rows team-rows">${teamList.map((team, index) => `<div class="row"><input data-n="${team.id}" value="${esc(team.name)}" aria-label="Team name"><span class="position-label">${index + 1}</span><button data-a="confirm-delt:${team.id}" aria-label="Remove team">×</button></div>`).join('')}</div></section><section class="panel configuration-card setup-step criteria-step"><header class="config-card-header"><span class="module-icon">✦</span><div><p class="eyebrow">STEP 3 · CRITERIA</p><h2>Title and Criteria</h2><p>Set categories totalling exactly 100 points.</p></div></header><label class="field">Event title<input data-t="title" value="${esc(tableData.title)}" placeholder="Enter event title"></label><div class="criteria-meter"><div><span>POINT ALLOCATION</span><b>${total} / 100 PTS</b></div><i><em style="width:${Math.min(100, total)}%"></em></i></div>${isOver ? `<p class="criteria-warning" role="alert">Criteria total is ${total}/100. Reduce it before judges can save scores.</p>` : `<p class="criteria-status">${remaining} points remaining</p>`}<div class="config-column-labels"><span>CRITERION NAME</span><span>WEIGHT / PTS</span><span></span></div><div class="rows criteria-rows">${criterionList.map(criterion => `<div class="row"><input data-c="${criterion.id}" value="${esc(criterion.name)}" aria-label="Criterion name"><input data-m="${criterion.id}" type="number" min="0" max="100" value="${criterion.max}" aria-label="Maximum criterion points"><button data-a="confirm-delc:${criterion.id}" aria-label="Remove criterion">×</button></div>`).join('')}</div>${btn('+ Add Criterion', 'addc')}</section><section class="panel score-summary"><header class="top"><div><p class="eyebrow">LIVE SCORE SUMMARY</p><h2>${esc(tableData.title)}</h2><p>Event judging progress</p></div><div class="table-control-actions">${btn(`Reveal Results for ${esc(tableData.title)}`, `archive-reveal:${S.key}`, 'primary')}${btn('Trigger Podium Ceremony', `podium-start:${S.key}`, 'secondary')}${btn('Delete Scores', 'confirm-wipe-table-scores-v2', 'danger')}</div></header>${matrix(tableData)}</section></section>`;
};

const exclusiveJudgePovObserver = new MutationObserver(ensureExclusiveJudgePov);
exclusiveJudgePovObserver.observe(document.body, { childList: true, subtree: true });

/* Intercept legacy destructive actions before old handlers can open browser confirms. */
window.addEventListener('click', function themedDestructiveActionGuard(event) {
    const action = event.target.closest('[data-a]')?.dataset.a;
    if (!action || action.startsWith('confirm-')) return;
    let options = null;
    if (action === 'reset') {
        options = { title: 'Reset all judge sessions?', message: 'Every active judge device will be disconnected. Scores will remain unchanged.', confirmText: 'Reset Sessions', onConfirm: () => patch({ [`tables/${S.key}/judge_sessions`]: null, [`tables/${S.key}/session_locks`]: null }) };
    } else if (action.startsWith('delete-table:')) {
        const key = action.slice(13);
        options = { title: `Delete ${label(key)}?`, message: 'This permanently removes the table, its teams, criteria, scores, and judge sessions.', confirmText: 'Delete Table', onConfirm: async () => { await put(`tables/${key}`, null); if (S.key === key) nav('tables'); } };
    } else if (action.startsWith('wipe-judge:')) {
        const judge = Number(action.slice(12));
        options = { title: `Reset Judge ${judge}?`, message: 'This removes this judge’s device session and submitted scores for the current table.', confirmText: 'Reset Judge', onConfirm: () => patch({ [`tables/${S.key}/judge_sessions/judge_${judge}`]: null, [`tables/${S.key}/session_locks/judge_${judge}`]: null, [`tables/${S.key}/scores/judge_${judge}`]: null, [`tables/${S.key}/judge_activity/judge_${judge}`]: null }) };
    }
    if (!options) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    customConfirm(options);
}, true);

function render() {
    const root = $('#app');
    const stageMode = q.get('mode') === 'stage';
    const leaderboardMode = q.get('mode') === 'leaderboard';
    const judgePovMode = q.get('mode') === 'judge-pov';
    const terminalMode = (q.get('view') === 'judge' || !!S.judge) && !!S.key;
    const monitorMode = stageMode || leaderboardMode || judgePovMode;
    const side = $('.sidebar'), shell = $('.app-shell'), globalHeader = $('.header');
    document.body.classList.toggle('judge-private', terminalMode);
    if (side) side.style.display = (monitorMode || terminalMode) ? 'none' : '';
    if (globalHeader) globalHeader.style.display = (terminalMode || judgePovMode) ? 'none' : '';
    if (shell) shell.style.gridTemplateColumns = (monitorMode || terminalMode) ? '1fr' : '';
    root.innerHTML = judgePovMode ? observer() : stageMode ? stage() : leaderboardMode ? leaderboard() : terminalMode ? terminal() : S.page === 'tables' ? (table() ? editor(table()) : tablesPage()) : S.page === 'order' ? orderPage() : dashboard();
    const status = $('#sideStatus'), headerTitle = $('#headerEventTitle'), addCriterion = $('[data-a="addc"]');
    if (status) status.textContent = S.status === 'connected' ? 'Firebase connected' : S.status === 'connecting' ? 'Connecting Firebase' : 'Firebase unavailable';
    if (headerTitle) headerTitle.textContent = S.data.main_title ?? '';
    if (addCriterion && table() && criteriaTotal(table()) >= 100) { addCriterion.disabled = true; addCriterion.textContent = '100-point limit reached'; }
    if (S.page === 'tables' && table() && !monitorMode && !terminalMode) Array.from({ length: count() }, (_, index) => index + 1).forEach(judge => { const node = $('#qr' + judge); if (node && window.QRCode) new QRCode(node, { text: judgeUrl(S.key, judge), width: 116, height: 116, colorDark: '#001f54', colorLight: '#ffffff' }); });
    if (terminalMode && !S.session.claimed) root.insertAdjacentHTML('beforeend', `<div class="terminal-session-overlay" role="alert"><section><p class="eyebrow">PRIVATE JUDGE TERMINAL</p><h2>${S.session.claiming ? 'SECURING SESSION' : 'SESSION ACCESS REQUIRED'}</h2><p>${esc(S.session.message || 'Validating this exclusive QR session…')}</p><span>Only the first device that scans this QR link may score.</span></section></div>`);
    ensureExclusiveJudgePov();
}

/* Keep criterion allocation within 100 points while an administrator is typing. */
document.addEventListener('input', function enforceLiveCriterionCeiling(event) {
    const field = event.target;
    const criterionId = field?.dataset?.m;
    if (!criterionId || !table()) return;
    const otherTotal = criteria(table()).filter(criterion => criterion.id !== criterionId).reduce((sum, criterion) => sum + criterion.max, 0);
    const remaining = Math.max(0, 100 - otherTotal);
    const typed = Number(String(field.value).replace(/[^0-9]/g, '')) || 0;
    const allowed = Math.min(remaining, typed);
    if (typed !== allowed) field.value = String(allowed);
    field.max = String(remaining);
}, true);

/* Active team is intentionally shown before switcher cards for mobile scoring clarity. */
function terminal() {
    const tableData = table();
    if (!tableData) return '<section class="page terminal"><div class="empty">This judge terminal table is unavailable.</div></section>';
    const teamList = teams(tableData), member = teamList.find(team => team.id === S.team) || teamList[0], index = teamList.findIndex(team => team.id === member?.id), criterionList = criteria(tableData), allScores = tableData.scores?.['judge_' + S.judge] || {}, isLocked = Object.values(allScores).some(score => score?.locked), saved = allScores?.[member?.id], draft = S.draft[member?.id] || saved?.values || {};
    if (member) S.team = member.id;
    const disabled = isLocked ? 'disabled aria-disabled="true"' : '';
    const teamGrid = teamList.map((team, teamIndex) => { const score = allScores[team.id], hasDraft = !!score?.saved || Object.keys(S.draft[team.id] || {}).length > 0, state = score?.locked ? 'completed' : hasDraft ? 'draft' : 'new'; return `<button type="button" class="judge-team-card ${state} ${team.id === member?.id ? 'selected' : ''}" data-a="team:${team.id}" ${disabled}><small>TEAM ${teamIndex + 1} OF ${teamList.length}</small><b>${esc(team.name)}</b><span>${state === 'completed' ? '✓ COMPLETED' : state === 'draft' ? '● DRAFT SAVED' : '○ NOT STARTED'}</span></button>`; }).join('');
    return `<section class="page terminal mobile-terminal ${isLocked ? 'terminal-locked' : ''}" style="max-width:760px">${pageHeader(`JUDGE ${S.judge} TERMINAL`, esc(tableData.title))}<div class="lock ${S.session.claimed ? 'ok' : S.session.claiming ? 'wait' : 'bad'}">${esc(S.session.message || 'Checking exclusive QR session…')}</div><article class="panel judge-score-card ${isLocked ? 'is-locked' : ''}"><header class="terminal-team-header"><span class="team-sequence">TEAM ${index + 1} OF ${teamList.length}</span><div><h2>${esc(member?.name)}</h2><p>Position ${index + 1}</p></div>${isLocked ? '<span class="terminal-lock-state">🔒 SCORES LOCKED</span>' : ''}</header><nav class="judge-team-grid" aria-label="Select a team to score or review">${teamGrid}</nav><div class="terminal-criteria">${criterionList.map(criterion => `<label class="criterion"><span><b>${esc(criterion.name)}</b><small>Maximum ${criterion.max} points</small></span><input data-s="${criterion.id}" type="text" inputmode="numeric" pattern="[0-9]*" value="${esc(draft[criterion.id] ?? '')}" ${disabled} aria-label="${esc(criterion.name)} score, maximum ${criterion.max}"></label>`).join('')}${criterionList.length ? `<footer class="terminal-action">${btn(isLocked ? 'SCORES LOCKED' : index === teamList.length - 1 ? 'SUBMIT & LOCK ALL SCORES' : 'SAVE SCORE & NEXT TEAM', 'save-score', 'primary', isLocked || !S.session.claimed ? 'disabled' : '')}</footer>` : '<p>Add criteria in Table Management first.</p>'}</div></article></section>`;
}

/* QR links state the view explicitly; score writes continue to use judge_{number}. */
function judgeUrl(key, judge) {
    const url = new URL(location.origin + location.pathname);
    url.searchParams.set('view', 'judge');
    url.searchParams.set('table', key);
    url.searchParams.set('judge', judge);
    return url.href;
}

function tablesPage() {
    const cards = tableList().length ? `<section class="table-grid table-overview-grid">${tableList().map(([key, tableData]) => `<article class="table-overview-card"><header><span class="table-badge">${label(key)}</span><span class="table-status">● ACTIVE</span></header><div class="table-overview-body"><h2>${esc(tableData.title || 'Untitled table')}</h2><p>${teams(tableData).length} teams <i>•</i> ${criteria(tableData).length} criteria <i>•</i> ${criteriaTotal(tableData)}/100 points</p></div><footer>${btn('Inspect table', `table:${key}`, 'secondary')}${btn('Live stage', `stage:${key}`, 'primary')}${btn('Delete Table', `delete-table:${key}`, 'danger')}</footer></article>`).join('')}</section>` : '<section class="empty">No scoring tables have been created.</section>';
    return `<section class="page tables-overview-page">${pageHeader('TABLES MANAGEMENT', 'Each table keeps its own title, teams, criteria, QR terminals, and submitted scores.', btn('+ Add New Table', 'add', 'primary'))}${cards}</section>`;
}

function itemModal(type) {
    const isCriterion = type === 'criterion', tableData = table(), remaining = Math.max(0, 100 - criteriaTotal(tableData));
    if (isCriterion && remaining < 1) return notice('The 100-point criteria limit has been reached.');
    document.querySelector('#itemModal')?.remove();
    document.body.insertAdjacentHTML('beforeend', `<div class="modal-bg" id="itemModal"><section class="modal"><p class="eyebrow">${isCriterion ? 'CRITERIA BOARD' : 'TEAM BOARD'}</p><h2>Add ${isCriterion ? 'criterion' : 'team'}</h2><label class="field">${isCriterion ? 'Criterion name' : 'Team name'}<input id="itemName" autocomplete="off"></label>${isCriterion ? `<label class="field criterion-point-field"><span>Points remaining: <b id="itemRemaining">${remaining}</b></span><input id="itemMax" data-criterion-create-max="${remaining}" type="number" min="1" max="${remaining}" value="1" inputmode="numeric"></label><p class="modal-helper">You may allocate up to ${remaining} point${remaining === 1 ? '' : 's'}.</p>` : ''}<footer>${btn('Cancel', 'close-item-modal')}${btn(`Add ${isCriterion ? 'criterion' : 'team'}`, `create-item:${type}`, 'primary', isCriterion ? 'id="addCriterionModalButton"' : '')}</footer></section></div>`);
    setTimeout(() => $('#itemName')?.focus(), 0);
}

document.addEventListener('input', function criterionCreationClamp(event) {
    const input = event.target;
    if (!input?.dataset?.criterionCreateMax) return;
    const maximum = Number(input.dataset.criterionCreateMax), typed = Number(String(input.value).replace(/[^0-9]/g, '')) || 0;
    const valid = Math.max(0, Math.min(maximum, typed));
    if (typed !== valid) input.value = valid ? String(valid) : '';
    const action = $('#addCriterionModalButton');
    if (action) action.disabled = valid < 1 || valid > maximum;
}, true);

/* Mount Judge POV immediately, even before the first Firebase refresh. */
ensureExclusiveJudgePov();

/* Last Live Stage owner: a viewport-locked monitor with a dynamic single-row judge grid. */
function stage() {
    const tableData = table();
    if (!tableData) return '<section class="stage live-stage"><div class="empty">Table unavailable.</div></section>';
    /*
     * The score record is the source of truth for a completed draft.  Activity
     * intentionally moves to "Waiting for Init" after a save so the terminal
     * can advance to the next team; do not let that transient activity label
     * hide the saved score from the stage monitor.
     */
    const statusKey = (status, judge) => {
        const judgeScores = tableData.scores?.[`judge_${judge}`] || {};
        if (Object.values(judgeScores).some(score => score?.locked)) return 'locked';
        if (Object.values(judgeScores).some(score => score?.saved)) return 'saved';
        return status === 'Scoring / In-Progress' ? 'scoring' : 'waiting';
    };
    const progress = Array.from({ length: count() }, (_, index) => {
        const judge = index + 1, activity = tableData.judge_activity?.[`judge_${judge}`] || {}, team = teams(tableData).find(entry => entry.id === activity.team_id);
        const status = activity.status || 'Waiting for Init';
        return { judge, status, state: statusKey(status, judge), team };
    });
    const active = progress.find(item => item.state === 'scoring')?.team || progress.find(item => item.team)?.team;
    const summary = progress.reduce((total, item) => (total[item.state]++, total), { locked: 0, saved: 0, scoring: 0, waiting: 0 });
    const cards = progress.map(item => {
        const key = item.state, info = { locked: ['#dcfce7', '#166534', 'SUBMITTED / LOCKED'], saved: ['#e0f2fe', '#075985', 'INITIALLY SAVED'], scoring: ['#fef3c7', '#92400e', 'SCORING'], waiting: ['#334155', '#fff', 'WAITING FOR NEXT TEAM'] }[key];
        return `<article class="stage-judge-card"><b style="background:${info[0]};color:${info[1]}">J${item.judge}</b><strong>Judge ${item.judge}</strong><small style="background:${info[0]};color:${info[1]}">${info[2]}</small></article>`;
    }).join('');
    const counters = [['locked', 'LOCKED', '#dcfce7', '#166534'], ['saved', 'INITIALLY SAVED', '#e0f2fe', '#075985'], ['scoring', 'SCORING', '#fef3c7', '#92400e'], ['waiting', 'WAITING', '#334155', '#fff']].map(([key, labelText, background, color]) => `<div style="background:${background};color:${color}"><b>${summary[key]}</b><small>${labelText}</small></div>`).join('');
    return `<section class="stage live-stage"><div class="live-stage-shell" style="--judge-count:${progress.length}"><article class="stage-hero"><p>NOW EVALUATING · ${esc(tableData.title)}</p><h1>${esc(active?.name || 'WAITING FOR NEXT TEAM')}</h1><div class="stage-summary-counters">${counters}</div></article><h2 class="stage-progress-title">JUDGE EVALUATION PROGRESS</h2><section class="stage-judge-grid">${cards}</section></div></section>`;
}

/* Viewport-fit score matrix: judge columns scale proportionally instead of creating a scroll area. */
function matrix(tableData) {
    const judges = Array.from({ length: count() }, (_, index) => index + 1), members = teams(tableData), released = !!tableData.results_revealed;
    if (!members.length) return '<p class="empty">Add teams before scoring.</p>';
    const teamWidth = judges.length >= 7 ? 25 : judges.length >= 5 ? 28 : 32;
    const valueWidth = ((100 - teamWidth) / (judges.length + 1)).toFixed(3);
    return `<div class="score-table-scroll score-table-fit" aria-label="Live score summary"><table class="score"><colgroup><col style="width:${teamWidth}%">${judges.map(() => `<col style="width:${valueWidth}%">`).join('')}<col style="width:${valueWidth}%"></colgroup><thead><tr><th>Team</th>${judges.map(judge => `<th>Judge ${judge}</th>`).join('')}<th>Average</th></tr></thead><tbody>${members.map(member => {
        const records = judges.map(judge => tableData.scores?.['judge_' + judge]?.[member.id]);
        const visible = records.filter(record => released ? (record?.saved || record?.locked) : record?.locked);
        const average = visible.length ? visible.reduce((sum, record) => sum + (Number(record.total) || 0), 0) / visible.length : 0;
        return `<tr><td>${esc(member.name)}</td>${records.map((record, index) => {
            const draft = tableData.draft_scores?.['judge_' + judges[index]]?.[member.id];
            if (released && (record?.saved || record?.locked)) return `<td>${Number(record.total || 0).toFixed(2)}</td>`;
            if (record?.locked) return `<td>${Number(record.total || 0).toFixed(2)}</td>`;
            if (record?.saved) return '<td><span class="initialized-badge">DRAFT<br>SAVED</span></td>';
            if (hasDraftValues(draft) && sessionList(tableData).find(session => session.judge === judges[index])?.locked) return '<td><span class="progress-badge">IN<br>PROGRESS</span></td>';
            return '<td>—</td>';
        }).join('')}<td><b>${visible.length ? average.toFixed(2) : '—'}</b></td></tr>`;
    }).join('')}</tbody></table></div>`;
}

/* Final state presentation layer: only active Firebase sessions may be marked in progress. */
function hasDraftValues(record) {
    return !!record && Object.values(record.values || {}).some(value => value !== '' && value !== null && value !== undefined);
}

function activityMeta(tableData, judge) {
    const judgeKey = 'judge_' + judge, scores = tableData?.scores?.[judgeKey] || {};
    const hasLocked = Object.values(scores).some(score => score?.locked);
    const hasSaved = Object.values(scores).some(score => score?.saved && !score?.locked);
    const session = sessionList(tableData).find(entry => entry.judge === judge);
    const activity = tableData?.judge_activity?.[judgeKey] || {};
    const draft = tableData?.draft_scores?.[judgeKey]?.[activity.team_id];
    const team = teams(tableData).find(entry => entry.id === activity.team_id);
    if (hasLocked) return { state: 'locked', label: 'LOCKED', team, raw: 'Locked / Submitted' };
    if (hasSaved) return { state: 'initialized', label: 'INITIALIZED', team, raw: 'Initially Saved' };
    if (session?.locked && activity.status === 'Scoring / In-Progress' && hasDraftValues(draft)) return { state: 'scoring', label: 'SCORING', team, raw: activity.status };
    return { state: 'waiting', label: session?.locked ? 'WAITING' : 'NOT STARTED', team: session?.locked ? team : null, raw: 'Waiting for Init' };
}

function observerRecordState(saved, draft, sessionLocked) {
    if (saved?.locked) return 'LOCKED';
    if (saved?.saved) return 'DRAFT SAVED';
    if (sessionLocked && hasDraftValues(draft)) return 'IN PROGRESS';
    return 'NOT STARTED';
}

function matrix(tableData) {
    const judges = Array.from({ length: count() }, (_, index) => index + 1), members = teams(tableData), released = !!tableData.results_revealed;
    if (!members.length) return '<p class="empty">Add teams before scoring.</p>';
    return `<div class="score-table-scroll" tabindex="0" aria-label="Scrollable live score summary"><table class="score"><thead><tr><th>Team</th>${judges.map(judge => `<th>Judge ${judge}</th>`).join('')}<th>Average</th></tr></thead><tbody>${members.map(member => {
        const records = judges.map(judge => tableData.scores?.['judge_' + judge]?.[member.id]);
        const visible = records.filter(record => released ? (record?.saved || record?.locked) : record?.locked);
        const average = visible.length ? visible.reduce((sum, record) => sum + (Number(record.total) || 0), 0) / visible.length : 0;
        return `<tr><td>${esc(member.name)}</td>${records.map((record, index) => {
            const draft = tableData.draft_scores?.['judge_' + judges[index]]?.[member.id];
            if (released && (record?.saved || record?.locked)) return `<td>${Number(record.total || 0).toFixed(2)}</td>`;
            if (record?.locked) return `<td>${Number(record.total || 0).toFixed(2)}</td>`;
            if (record?.saved) return '<td><span class="initialized-badge">DRAFT SAVED</span></td>';
            if (hasDraftValues(draft) && sessionList(tableData).find(session => session.judge === judges[index])?.locked) return '<td><span class="progress-badge">IN PROGRESS</span></td>';
            return '<td>—</td>';
        }).join('')}<td><b>${visible.length ? average.toFixed(2) : '—'}</b></td></tr>`;
    }).join('')}</tbody></table></div>`;
}

function pageHeader(moduleTitle, detail, action = '') {
    return `<header class="top module-page-header"><div><p class="eyebrow">ADMINISTRATION MODULE</p><h1>${esc(moduleTitle)}</h1>${detail ? `<p>${detail}</p>` : ''}</div>${action}</header>`;
}

function terminal() {
    const tableData = table();
    if (!tableData) return '<section class="page terminal"><div class="empty">This judge terminal table is unavailable.</div></section>';
    const teamList = teams(tableData), member = teamList.find(team => team.id === S.team) || teamList[0], index = teamList.findIndex(team => team.id === member?.id);
    const criterionList = criteria(tableData), allScores = tableData.scores?.['judge_' + S.judge] || {}, locked = Object.values(allScores).some(score => score?.locked);
    const draft = S.draft[member?.id] || allScores?.[member?.id]?.values || {};
    if (member) S.team = member.id;
    const disabled = locked ? 'disabled readonly aria-disabled="true"' : '';
    const canSave = S.session.claimed && !criteriaOver(tableData) && !locked;
    const teamCards = teamList.map((team, teamIndex) => { const record = allScores[team.id], state = record?.locked ? 'completed' : record?.saved ? 'draft' : 'new'; return `<button type="button" class="judge-team-card ${state} ${team.id === member?.id ? 'selected' : ''}" data-a="team:${team.id}" ${locked ? 'disabled' : ''}><small>TEAM ${teamIndex + 1}</small><b>${esc(team.name)}</b><span>${state === 'completed' ? '✓ COMPLETED' : state === 'draft' ? '● DRAFT SAVED' : '○ NOT STARTED'}</span></button>`; }).join('');
    return `<section class="page terminal mobile-terminal"><div class="lock ${S.session.claimed ? 'ok' : S.session.claiming ? 'wait' : 'bad'}">${esc(S.session.message || 'Checking exclusive QR session…')}</div><article class="panel judge-score-card ${locked ? 'is-locked' : ''}"><header class="terminal-team-header"><span class="team-sequence">TEAM ${index + 1} OF ${teamList.length}</span><div><p>JUDGE ${S.judge} TERMINAL · POSITION ${index + 1}</p><h2>${esc(member?.name)}</h2></div></header><nav class="judge-team-grid" aria-label="Select a team to score or review">${teamCards}</nav><section class="terminal-criteria terminal-criteria-stack">${criterionList.map(criterion => `<label class="criterion"><span><b>${esc(criterion.name)}</b><small>Maximum ${criterion.max} points</small></span><input data-s="${criterion.id}" type="text" inputmode="numeric" pattern="[0-9]*" value="${esc(draft[criterion.id] ?? '')}" ${disabled} aria-label="${esc(criterion.name)} score, maximum ${criterion.max}"></label>`).join('')}</section><footer class="terminal-action">${criterionList.length ? btn(locked ? 'SCORES LOCKED' : index === teamList.length - 1 ? 'SUBMIT & LOCK ALL SCORES' : 'SAVE SCORE & NEXT TEAM', 'save-score', 'primary', canSave ? '' : 'disabled') : '<p>Add criteria in Table Management first.</p>'}</footer></article></section>`;
}

function observer() {
    const groups = tableList().map(([key, tableData]) => {
        const teamList = teams(tableData), criterionList = criteria(tableData);
        const cards = Array.from({ length: count() }, (_, index) => {
            const judge = index + 1, judgeKey = 'judge_' + judge, session = sessionList(tableData).find(item => item.judge === judge), meta = activityMeta(tableData, judge);
            const selectionKey = `${key}:${judge}`, selectedId = teamList.some(team => team.id === S.observerSelection[selectionKey]) ? S.observerSelection[selectionKey] : meta.team?.id || teamList[0]?.id;
            const selectedTeam = teamList.find(team => team.id === selectedId) || teamList[0], saved = tableData.scores?.[judgeKey]?.[selectedTeam?.id], draft = tableData.draft_scores?.[judgeKey]?.[selectedTeam?.id];
            const selectedState = observerRecordState(saved, draft, session?.locked), activeRecord = saved || (session?.locked && hasDraftValues(draft) ? draft : null), values = activeRecord?.values || {};
            const cardsHtml = teamList.map((team, teamIndex) => { const teamSaved = tableData.scores?.[judgeKey]?.[team.id], teamDraft = tableData.draft_scores?.[judgeKey]?.[team.id], state = observerRecordState(teamSaved, teamDraft, session?.locked), record = teamSaved || (session?.locked && hasDraftValues(teamDraft) ? teamDraft : null), tone = state === 'LOCKED' ? 'locked' : state === 'DRAFT SAVED' ? 'saved' : state === 'IN PROGRESS' ? 'progress' : 'new'; return `<button type="button" class="audit-team-card ${tone} ${team.id === selectedTeam?.id ? 'selected' : ''}" data-a="audit-team:${key}:${judge}:${team.id}"><small>TEAM ${teamIndex + 1}</small><b>${esc(team.name)}</b><span>${state}</span><strong>${record ? Number(record.total || 0).toFixed(2) : '—'}</strong></button>`; }).join('');
            const rows = criterionList.map(criterion => `<li><span>${esc(criterion.name)} <small>/ ${criterion.max}</small></span><output>${values[criterion.id] ?? '—'}</output></li>`).join('') || '<li><span>No criteria configured</span></li>';
            return `<article class="judge-audit-card ${meta.state}"><header><span class="judge-preview-id">J${judge}</span><div><small>JUDGE ${judge} TERMINAL</small><strong>${meta.label}</strong></div><i class="status-dot" aria-hidden="true"></i></header><nav class="audit-team-selector">${cardsHtml}</nav><section class="judge-audit-active"><div><span class="team-sequence">${selectedTeam ? `TEAM ${teamList.findIndex(team => team.id === selectedTeam.id) + 1} OF ${teamList.length}` : 'NO TEAM SELECTED'}</span><h3>${esc(selectedTeam?.name || 'Awaiting team')}</h3><p>${selectedState}</p></div><ul class="audit-criteria">${rows}</ul><footer><span>Total awarded by Judge ${judge}</span><b>${activeRecord ? Number(activeRecord.total || 0).toFixed(2) : '—'}</b></footer></section><footer class="audit-readonly">🔒 Read-only Firebase audit view</footer></article>`;
        }).join('');
        return `<section class="judge-pov-table"><header><div><p class="eyebrow">${label(key)}</p><h2>${esc(tableData.title || 'Untitled table')}</h2></div><span>${count()} judge terminals · live audit</span></header><div class="judge-audit-grid">${cards}</div></section>`;
    }).join('');
    return `<section class="page judge-pov-page"><header class="judge-pov-header"><p class="eyebrow">JUDGE POV</p><h1>Live score audit</h1><p>Read-only live status and score audit. Draft values show only while the relevant judge session is active.</p></header>${groups || '<section class="empty">No scoring tables have been created.</section>'}</section>`;
}

/* Inspection reliability: stop the obsolete DOM observer loop and use one direct route. */
if (typeof inspectionControlObserver !== 'undefined') inspectionControlObserver.disconnect();

function tablesPage() {
    const cards = tableList().length
        ? `<section class="table-grid table-overview-grid">${tableList().map(([key, tableData]) => `<article class="table-overview-card"><header><span class="table-badge">${label(key)}</span><span class="table-status">● ACTIVE</span></header><div class="table-overview-body"><h2>${esc(tableData.title || 'Untitled table')}</h2><p>${teams(tableData).length} teams <i>•</i> ${criteria(tableData).length} criteria <i>•</i> ${criteriaTotal(tableData)}/100 points</p></div><footer>${btn('Inspect table', `inspect-table:${key}`, 'secondary')}${btn('Live stage', `stage:${key}`, 'primary')}${btn('Delete Table', `delete-table:${key}`, 'danger')}</footer></article>`).join('')}</section>`
        : '<section class="empty">No scoring tables have been created.</section>';
    return `<section class="page tables-overview-page">${pageHeader('TABLES MANAGEMENT', 'Each table keeps its own title, teams, criteria, QR terminals, and submitted scores.', btn('+ Add New Table', 'add', 'primary'))}${cards}</section>`;
}

document.addEventListener('click', function inspectTableRoute(event) {
    const action = event.target.closest('[data-a]')?.dataset.a;
    if (!action?.startsWith('inspect-table:')) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    const key = action.slice('inspect-table:'.length);
    if (!S.data.tables?.[key]) return notice('That table is no longer available. Refreshing the table list.');
    const url = new URL(location.href);
    url.search = '';
    url.searchParams.set('page', 'tables');
    url.searchParams.set('table', key);
    location.assign(url);
}, true);

/* Remove the obsolete injected podium launcher; the table toolbar owns one action only. */
const cleanLegacyPodiumControls = new MutationObserver(() => {
    document.querySelectorAll('[data-a^="podium:"]').forEach(node => node.remove());
});
cleanLegacyPodiumControls.observe(document.body, { childList: true, subtree: true });

/* Final Firebase podium ceremony: rank-by-rank, host-controlled, and independent of legacy timers. */
function podiumUrl(key) {
    const url = new URL(location.origin + location.pathname);
    url.search = '';
    url.searchParams.set('mode', 'podium');
    url.searchParams.set('table', key);
    return url.href;
}

function podiumResults(tableData) {
    return teams(tableData).map(team => {
        const records = Object.values(tableData.scores || {}).map(judge => judge?.[team.id]).filter(score => score?.saved || score?.locked);
        return { team, score: records.length ? records.reduce((sum, record) => sum + (Number(record.total) || 0), 0) / records.length : 0 };
    }).sort((a, b) => b.score - a.score);
}

function ordinal(rank) {
    const mod = rank % 100;
    if (mod >= 11 && mod <= 13) return `${rank}TH`;
    return `${rank}${rank % 10 === 1 ? 'ST' : rank % 10 === 2 ? 'ND' : rank % 10 === 3 ? 'RD' : 'TH'}`;
}

function podiumRankLabel(rank) {
    return rank === 1 ? 'GRAND CHAMPION' : rank === 2 ? '1ST RUNNER-UP' : rank === 3 ? '2ND RUNNER-UP' : rank === 4 ? '3RD RUNNER-UP' : `${ordinal(rank)} PLACE`;
}

function podiumCard(result, rank, options = {}) {
    const { hidden = false, champion = false, from = 0 } = options;
    const icon = rank === 1 ? '🏆' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : rank === 4 ? '🎖️' : '★';
    return `<article class="podium-award-card ${champion ? 'champion' : ''} ${hidden ? 'podium-hidden-score' : ''}">
        <span class="podium-medal">${icon}</span>
        <p>${podiumRankLabel(rank)}</p>
        <h2>${esc(result.team.name)}</h2>
        <b class="podium-score" ${hidden ? '' : `data-podium-score="${Number(result.score || 0)}" data-podium-from="${Number(from || 0)}"`}>${hidden ? '???' : '0.00%'}</b>
    </article>`;
}

function podium() {
    const tableData = table();
    if (!tableData) return '<section class="podium-screen"><div class="empty">Table unavailable.</div></section>';
    const rows = podiumResults(tableData), total = rows.length;
    if (!total) return '<section class="podium-screen"><div class="empty">Add teams and submitted scores before opening the ceremony.</div></section>';
    const ceremony = tableData.ceremony || { phase: 'idle', revealed: 0 };
    const phase = ceremony.phase || 'idle', revealed = Math.max(0, Math.min(Number(ceremony.revealed) || 0, Math.max(0, total - 2)));
    const lower = Array.from({ length: revealed }, (_, index) => {
        const rank = total - index, result = rows[rank - 1];
        return podiumCard(result, rank);
    });
    const runner = rows[1], champion = rows[0];
    const hostControls = `<div class="podium-host-controls">
        ${phase === 'idle' ? btn('Begin Rank Reveal', 'podium-next', 'primary') : ''}
        ${phase === 'revealing' ? btn('Reveal Next Rank', 'podium-next', 'primary') : ''}
        ${phase === 'finalists' ? btn('Reveal 1st Runner-Up Score', 'podium-next', 'primary') : ''}
        ${phase === 'runnerup-paused' ? btn('Crown the Champion', 'podium-next', 'primary') : ''}
        ${phase === 'champion' ? btn('Ceremony Complete', 'podium-next', 'secondary', 'disabled') : ''}
    </div>`;
    const finalistStage = total > 1 && ['finalists', 'runnerup-paused', 'champion'].includes(phase)
        ? `<section class="podium-finalists">
            ${podiumCard(runner, 2, { hidden: phase === 'finalists' })}
            ${podiumCard(champion, 1, { champion: true, hidden: phase !== 'champion', from: runner.score })}
          </section>` : '';
    const intro = phase === 'runnerup-paused' ? '1ST RUNNER-UP REVEALED · HOST PAUSE ACTIVE' : phase === 'champion' ? 'THE GRAND CHAMPION' : phase === 'finalists' ? 'FINAL TWO CONTENDERS' : 'LIVE AWARDS CEREMONY';
    return `<section class="podium-screen"><div class="podium-shell"><header class="podium-header"><p>${esc(eventTitle())}</p><h1>${esc(tableData.title)}</h1><span>${intro}</span></header><section class="podium-rank-grid podium-count-${total}">${lower.join('')}</section>${finalistStage}${hostControls}<p class="podium-note">Scores are calculated from live Firebase results. Only the ceremony host advances each reveal.</p></div></section>`;
}

function animatePodiumScores() {
    document.querySelectorAll('[data-podium-score]').forEach(node => {
        const target = Number(node.dataset.podiumScore || 0), start = Number(node.dataset.podiumFrom || 0), duration = 2100, startedAt = performance.now();
        const tick = now => {
            const progress = Math.min(1, (now - startedAt) / duration);
            const eased = 1 - Math.pow(1 - progress, 4);
            node.textContent = `${(start + (target - start) * eased).toFixed(2)}%`;
            if (progress < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
    });
}

async function podiumCeremonyAction(event) {
    const action = event.target.closest('[data-a]')?.dataset.a;
    if (!action) return;
    if (action.startsWith('podium-start:')) {
        event.preventDefault(); event.stopImmediatePropagation();
        const key = action.slice('podium-start:'.length), tableData = S.data.tables?.[key];
        if (podiumResults(tableData || {}).length < 2) return notice('Add at least two scored teams before starting a podium ceremony.');
        await patch({ [`tables/${key}/ceremony`]: { phase: 'idle', revealed: 0, startedAt: Date.now(), updatedAt: Date.now() } });
        location.assign(podiumUrl(key));
    }
    if (action !== 'podium-next') return;
    event.preventDefault(); event.stopImmediatePropagation();
    const tableData = table(), ceremony = tableData?.ceremony || {}, total = podiumResults(tableData).length;
    if (!total || ceremony.phase === 'champion') return;
    const revealed = Number(ceremony.revealed) || 0;
    let next = { ...ceremony, updatedAt: Date.now() };
    if (ceremony.phase === 'idle') next = { ...next, phase: total <= 2 ? 'finalists' : 'revealing', revealed: 0 };
    else if (ceremony.phase === 'revealing' && revealed + 1 < total - 2) next = { ...next, revealed: revealed + 1 };
    else if (ceremony.phase === 'revealing') next = { ...next, phase: 'finalists', revealed: Math.max(0, total - 2) };
    else if (ceremony.phase === 'finalists') next = { ...next, phase: 'runnerup-paused' };
    else if (ceremony.phase === 'runnerup-paused') next = { ...next, phase: 'champion' };
    await patch({ [`tables/${S.key}/ceremony`]: next });
}

document.addEventListener('click', podiumCeremonyAction, true);

/* Final route override: podium is a dedicated full-screen ceremony monitor. */
function render() {
    const root = $('#app');
    const stageMode = q.get('mode') === 'stage', leaderboardMode = q.get('mode') === 'leaderboard', judgePovMode = q.get('mode') === 'judge-pov', podiumMode = q.get('mode') === 'podium';
    const terminalMode = (q.get('view') === 'judge' || !!S.judge) && !!S.key, monitorMode = stageMode || leaderboardMode || podiumMode;
    const side = $('.sidebar'), shell = $('.app-shell'), globalHeader = $('.header');
    document.body.classList.toggle('judge-private', terminalMode);
    if (side) side.style.display = (monitorMode || terminalMode) ? 'none' : '';
    if (globalHeader) globalHeader.style.display = (terminalMode || podiumMode) ? 'none' : '';
    if (shell) shell.style.gridTemplateColumns = (monitorMode || terminalMode) ? '1fr' : '';
    if (terminalMode && document.activeElement?.matches?.('[data-s]') && Date.now() < (S.observerDraftQuietUntil || 0)) return;
    root.innerHTML = podiumMode ? podium() : judgePovMode ? observer() : stageMode ? stage() : leaderboardMode ? leaderboard() : terminalMode ? terminal() : S.page === 'tables' ? (table() ? editor(table()) : tablesPage()) : S.page === 'order' ? orderPage() : dashboard();
    const status = $('#sideStatus'), headerTitle = $('#headerEventTitle'), addCriterion = $('[data-a="addc"]');
    if (status) status.textContent = S.status === 'connected' ? 'Firebase connected' : S.status === 'connecting' ? 'Connecting Firebase' : 'Firebase unavailable';
    if (headerTitle) headerTitle.textContent = S.data.main_title ?? '';
    if (addCriterion && table() && criteriaTotal(table()) >= 100) { addCriterion.disabled = true; addCriterion.textContent = '100-point limit reached'; }
    if (S.page === 'tables' && table() && !monitorMode && !terminalMode) Array.from({ length: count() }, (_, index) => index + 1).forEach(judge => { const node = $('#qr' + judge); if (node && window.QRCode) new QRCode(node, { text: judgeUrl(S.key, judge), width: 116, height: 116, colorDark: '#001f54', colorLight: '#ffffff' }); });
    if (terminalMode && !S.session.claimed) root.insertAdjacentHTML('beforeend', `<div class="terminal-session-overlay" role="alert"><section><p class="eyebrow">PRIVATE JUDGE TERMINAL</p><h2>${S.session.claiming ? 'SECURING SESSION' : 'SESSION ACCESS REQUIRED'}</h2><p>${esc(S.session.message || 'Validating this exclusive QR session…')}</p><span>Only the first device that scans this QR link may score.</span></section></div>`);
    if (podiumMode) animatePodiumScores();
    ensureExclusiveJudgePov();
}

/* Interactive, read-only team inspection for every Judge POV terminal. */
S.observerSelection = S.observerSelection || {};

function observerRecordState(saved, draft) {
    if (saved?.locked) return 'LOCKED';
    if (saved?.saved) return 'DRAFT SAVED';
    if (draft) return 'IN PROGRESS';
    return 'NOT STARTED';
}

function observer() {
    const groups = tableList().map(([key, tableData]) => {
        const teamList = teams(tableData), criterionList = criteria(tableData);
        const cards = Array.from({ length: count() }, (_, index) => {
            const judge = index + 1, judgeKey = 'judge_' + judge;
            const activity = tableData.judge_activity?.[judgeKey] || {};
            const meta = activityMeta(tableData, judge);
            const selectionKey = `${key}:${judge}`;
            const defaultTeamId = activity.team_id || teamList[0]?.id || '';
            const selectedTeamId = teamList.some(team => team.id === S.observerSelection[selectionKey]) ? S.observerSelection[selectionKey] : defaultTeamId;
            const selectedTeam = teamList.find(team => team.id === selectedTeamId) || teamList[0];
            const savedScore = tableData.scores?.[judgeKey]?.[selectedTeam?.id];
            const draftScore = tableData.draft_scores?.[judgeKey]?.[selectedTeam?.id];
            const activeRecord = savedScore || draftScore;
            const activeValues = activeRecord?.values || {};
            const selectedState = observerRecordState(savedScore, draftScore);
            const position = selectedTeam ? teamList.findIndex(team => team.id === selectedTeam.id) + 1 : 0;
            const teamCards = teamList.map((team, teamIndex) => {
                const saved = tableData.scores?.[judgeKey]?.[team.id];
                const draft = tableData.draft_scores?.[judgeKey]?.[team.id];
                const record = saved || draft, state = observerRecordState(saved, draft);
                const tone = state === 'LOCKED' ? 'locked' : state === 'DRAFT SAVED' ? 'saved' : state === 'IN PROGRESS' ? 'progress' : 'new';
                return `<button type="button" class="audit-team-card ${tone} ${team.id === selectedTeam?.id ? 'selected' : ''}" data-a="audit-team:${key}:${judge}:${team.id}"><small>TEAM ${teamIndex + 1}</small><b>${esc(team.name)}</b><span>${state}</span><strong>${record ? Number(record.total || 0).toFixed(2) : '—'}</strong></button>`;
            }).join('');
            const criteriaRows = criterionList.length ? criterionList.map(criterion => `<li><span>${esc(criterion.name)} <small>/ ${criterion.max}</small></span><output>${activeValues[criterion.id] ?? '—'}</output></li>`).join('') : '<li><span>No criteria configured</span></li>';
            return `<article class="judge-audit-card ${meta.state}"><header><span class="judge-preview-id">J${judge}</span><div><small>JUDGE ${judge} TERMINAL</small><strong>${selectedState}</strong></div><i class="status-dot" aria-hidden="true"></i></header><nav class="audit-team-selector" aria-label="Read-only team score selection for Judge ${judge}">${teamCards}</nav><section class="judge-audit-active"><div><span class="team-sequence">${position ? `TEAM ${position} OF ${teamList.length}` : 'NO TEAM SELECTED'}</span><h3>${esc(selectedTeam?.name || 'Awaiting team')}</h3><p>${position ? `Position ${position} · ${selectedState}` : 'No current position'}</p></div><ul class="audit-criteria">${criteriaRows}</ul><footer><span>Total awarded by Judge ${judge}</span><b>${activeRecord ? Number(activeRecord.total || 0).toFixed(2) : '—'}</b></footer></section><footer class="audit-readonly">🔒 Read-only Firebase audit view</footer></article>`;
        }).join('');
        return `<section class="judge-pov-table"><header><div><p class="eyebrow">${label(key)}</p><h2>${esc(tableData.title || 'Untitled table')}</h2></div><span>${count()} judge terminals · live audit</span></header><div class="judge-audit-grid">${cards}</div></section>`;
    }).join('');
    return `<section class="page judge-pov-page"><header class="judge-pov-header"><p class="eyebrow">JUDGE POV</p><h1>Live score audit</h1><p>Select any team card to inspect its live criteria breakdown and total. This view cannot submit, change, or lock scores.</p></header>${groups || '<section class="empty">No scoring tables have been created.</section>'}</section>`;
}

document.addEventListener('click', function selectObserverTeam(event) {
    const action = event.target.closest('[data-a]')?.dataset.a;
    if (!action?.startsWith('audit-team:')) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    const [, key, judge, teamId] = action.split(':');
    S.observerSelection[`${key}:${judge}`] = teamId;
    render();
}, true);

/* Private draft channel: visible to the read-only Judge POV, never to the Live Stage. */
document.addEventListener('input', function syncJudgeDraftForObserver(event) {
    const input = event.target;
    if (!input?.dataset?.s || !S.db || !S.api || !S.key || !S.judge || !S.team || !S.session.claimed) return;
    S.observerDraftQuietUntil = Date.now() + 900;
    clearTimeout(S.observerDraftTimer);
    S.observerDraftTimer = setTimeout(async () => {
        const tableData = table(), values = S.draft[S.team] || {}, criterionList = criteria(tableData);
        const total = criterionList.reduce((sum, criterion) => sum + (Number(values[criterion.id]) || 0), 0);
        try {
            await put(`tables/${S.key}/draft_scores/judge_${S.judge}/${S.team}`, { values, total, status: 'In Progress', updatedAt: Date.now() });
        } catch (error) {
            console.warn('Observer draft sync failed:', error);
        }
    }, 220);
}, true);

function render() {
    const root = $('#app');
    const stageMode = q.get('mode') === 'stage', leaderboardMode = q.get('mode') === 'leaderboard', judgePovMode = q.get('mode') === 'judge-pov';
    const terminalMode = (q.get('view') === 'judge' || !!S.judge) && !!S.key, monitorMode = stageMode || leaderboardMode;
    const side = $('.sidebar'), shell = $('.app-shell'), globalHeader = $('.header');
    document.body.classList.toggle('judge-private', terminalMode);
    if (side) side.style.display = (monitorMode || terminalMode) ? 'none' : '';
    if (globalHeader) globalHeader.style.display = terminalMode ? 'none' : '';
    if (shell) shell.style.gridTemplateColumns = (monitorMode || terminalMode) ? '1fr' : '';
    if (terminalMode && document.activeElement?.matches?.('[data-s]') && Date.now() < (S.observerDraftQuietUntil || 0)) return;
    root.innerHTML = judgePovMode ? observer() : stageMode ? stage() : leaderboardMode ? leaderboard() : terminalMode ? terminal() : S.page === 'tables' ? (table() ? editor(table()) : tablesPage()) : S.page === 'order' ? orderPage() : dashboard();
    const status = $('#sideStatus'), headerTitle = $('#headerEventTitle'), addCriterion = $('[data-a="addc"]');
    if (status) status.textContent = S.status === 'connected' ? 'Firebase connected' : S.status === 'connecting' ? 'Connecting Firebase' : 'Firebase unavailable';
    if (headerTitle) headerTitle.textContent = S.data.main_title ?? '';
    if (addCriterion && table() && criteriaTotal(table()) >= 100) { addCriterion.disabled = true; addCriterion.textContent = '100-point limit reached'; }
    if (S.page === 'tables' && table() && !monitorMode && !terminalMode) Array.from({ length: count() }, (_, index) => index + 1).forEach(judge => { const node = $('#qr' + judge); if (node && window.QRCode) new QRCode(node, { text: judgeUrl(S.key, judge), width: 116, height: 116, colorDark: '#001f54', colorLight: '#ffffff' }); });
    if (terminalMode && !S.session.claimed) root.insertAdjacentHTML('beforeend', `<div class="terminal-session-overlay" role="alert"><section><p class="eyebrow">PRIVATE JUDGE TERMINAL</p><h2>${S.session.claiming ? 'SECURING SESSION' : 'SESSION ACCESS REQUIRED'}</h2><p>${esc(S.session.message || 'Validating this exclusive QR session…')}</p><span>Only the first device that scans this QR link may score.</span></section></div>`);
    ensureExclusiveJudgePov();
}

/* Last render owner: keeps the new ceremony route ahead of historic render layers. */
function render() {
    const root = $('#app');
    const stageMode = q.get('mode') === 'stage', leaderboardMode = q.get('mode') === 'leaderboard', judgePovMode = q.get('mode') === 'judge-pov', podiumMode = q.get('mode') === 'podium';
    const terminalMode = (q.get('view') === 'judge' || !!S.judge) && !!S.key, monitorMode = stageMode || leaderboardMode || podiumMode;
    const side = $('.sidebar'), shell = $('.app-shell'), globalHeader = $('.header');
    document.body.classList.toggle('judge-private', terminalMode);
    if (side) side.style.display = (monitorMode || terminalMode) ? 'none' : '';
    if (globalHeader) globalHeader.style.display = (terminalMode || podiumMode) ? 'none' : '';
    if (shell) shell.style.gridTemplateColumns = (monitorMode || terminalMode) ? '1fr' : '';
    root.style.marginLeft = monitorMode || terminalMode ? '0' : '';
    if (terminalMode && document.activeElement?.matches?.('[data-s]') && Date.now() < (S.observerDraftQuietUntil || 0)) return;
    root.innerHTML = podiumMode ? podium() : judgePovMode ? observer() : stageMode ? stage() : leaderboardMode ? leaderboard() : terminalMode ? terminal() : S.page === 'tables' ? (table() ? editor(table()) : tablesPage()) : S.page === 'order' ? orderPage() : dashboard();
    const status = $('#sideStatus'), headerTitle = $('#headerEventTitle'), addCriterion = $('[data-a="addc"]');
    if (status) status.textContent = S.status === 'connected' ? 'Firebase connected' : S.status === 'connecting' ? 'Connecting Firebase' : 'Firebase unavailable';
    if (headerTitle) headerTitle.textContent = S.data.main_title ?? '';
    if (addCriterion && table() && criteriaTotal(table()) >= 100) { addCriterion.disabled = true; addCriterion.textContent = '100-point limit reached'; }
    if (S.page === 'tables' && table() && !monitorMode && !terminalMode) Array.from({ length: count() }, (_, index) => index + 1).forEach(judge => { const node = $('#qr' + judge); if (node && window.QRCode) new QRCode(node, { text: judgeUrl(S.key, judge), width: 116, height: 116, colorDark: '#001f54', colorLight: '#ffffff' }); });
    if (terminalMode && !S.session.claimed) root.insertAdjacentHTML('beforeend', `<div class="terminal-session-overlay" role="alert"><section><p class="eyebrow">PRIVATE JUDGE TERMINAL</p><h2>${S.session.claiming ? 'SECURING SESSION' : 'SESSION ACCESS REQUIRED'}</h2><p>${esc(S.session.message || 'Validating this exclusive QR session…')}</p><span>Only the first device that scans this QR link may score.</span></section></div>`);
    if (podiumMode) animatePodiumScores();
    ensureExclusiveJudgePov();
}

/* Final observer state override: stale drafts cannot appear active without a live lock. */
function activityMeta(tableData, judge) {
    const judgeKey = `judge_${judge}`, scores = tableData?.scores?.[judgeKey] || {}, session = sessionList(tableData).find(entry => entry.judge === judge), activity = tableData?.judge_activity?.[judgeKey] || {};
    const team = teams(tableData).find(entry => entry.id === activity.team_id), draft = tableData?.draft_scores?.[judgeKey]?.[activity.team_id];
    if (Object.values(scores).some(score => score?.locked)) return { state: 'locked', label: 'LOCKED', team };
    if (Object.values(scores).some(score => score?.saved)) return { state: 'initialized', label: 'INITIALIZED', team };
    if (session?.locked && activity.status === 'Scoring / In-Progress' && hasDraftValues(draft)) return { state: 'scoring', label: 'SCORING', team };
    return { state: 'waiting', label: session?.locked ? 'WAITING' : 'NOT STARTED', team: session?.locked ? team : null };
}

function observerRecordState(saved, draft, sessionLocked) {
    if (saved?.locked) return 'LOCKED';
    if (saved?.saved) return 'DRAFT SAVED';
    return sessionLocked && hasDraftValues(draft) ? 'IN PROGRESS' : 'NOT STARTED';
}

function observer() {
    const groups = tableList().map(([key, tableData]) => {
        const teamList = teams(tableData), criterionList = criteria(tableData);
        const judges = Array.from({ length: count() }, (_, index) => {
            const judge = index + 1, judgeKey = `judge_${judge}`, session = sessionList(tableData).find(item => item.judge === judge), meta = activityMeta(tableData, judge), selectionKey = `${key}:${judge}`;
            const selectedId = teamList.some(team => team.id === S.observerSelection[selectionKey]) ? S.observerSelection[selectionKey] : meta.team?.id || teamList[0]?.id;
            const selected = teamList.find(team => team.id === selectedId) || teamList[0], saved = tableData.scores?.[judgeKey]?.[selected?.id], draft = tableData.draft_scores?.[judgeKey]?.[selected?.id];
            const state = observerRecordState(saved, draft, session?.locked), record = saved || (session?.locked && hasDraftValues(draft) ? draft : null), values = record?.values || {};
            const choices = teamList.map((team, index) => { const teamSaved = tableData.scores?.[judgeKey]?.[team.id], teamDraft = tableData.draft_scores?.[judgeKey]?.[team.id], teamState = observerRecordState(teamSaved, teamDraft, session?.locked), teamRecord = teamSaved || (session?.locked && hasDraftValues(teamDraft) ? teamDraft : null), tone = teamState === 'LOCKED' ? 'locked' : teamState === 'DRAFT SAVED' ? 'saved' : teamState === 'IN PROGRESS' ? 'progress' : 'new'; return `<button type="button" class="audit-team-card ${tone} ${team.id === selected?.id ? 'selected' : ''}" data-a="audit-team:${key}:${judge}:${team.id}"><small>TEAM ${index + 1}</small><b>${esc(team.name)}</b><span>${teamState}</span><strong>${teamRecord ? Number(teamRecord.total || 0).toFixed(2) : '—'}</strong></button>`; }).join('');
            const breakdown = criterionList.map(criterion => `<li><span>${esc(criterion.name)} <small>/ ${criterion.max}</small></span><output>${values[criterion.id] ?? '—'}</output></li>`).join('') || '<li><span>No criteria configured</span></li>';
            return `<article class="judge-audit-card ${meta.state}"><header><span class="judge-preview-id">J${judge}</span><div><small>JUDGE ${judge} TERMINAL</small><strong>${meta.label}</strong></div><i class="status-dot" aria-hidden="true"></i></header><nav class="audit-team-selector">${choices}</nav><section class="judge-audit-active"><div><span class="team-sequence">${selected ? `TEAM ${teamList.findIndex(team => team.id === selected.id) + 1} OF ${teamList.length}` : 'NO TEAM SELECTED'}</span><h3>${esc(selected?.name || 'Awaiting team')}</h3><p>${state}</p></div><ul class="audit-criteria">${breakdown}</ul><footer><span>Total awarded by Judge ${judge}</span><b>${record ? Number(record.total || 0).toFixed(2) : '—'}</b></footer></section><footer class="audit-readonly">🔒 Read-only Firebase audit view</footer></article>`;
        }).join('');
        return `<section class="judge-pov-table"><header><div><p class="eyebrow">${label(key)}</p><h2>${esc(tableData.title || 'Untitled table')}</h2></div><span>${count()} judge terminals · live audit</span></header><div class="judge-audit-grid">${judges}</div></section>`;
    }).join('');
    return `<section class="page judge-pov-page"><header class="judge-pov-header"><p class="eyebrow">JUDGE POV</p><h1>Live score audit</h1><p>Draft information appears only while the matching Firebase judge session is active.</p></header>${groups || '<section class="empty">No scoring tables have been created.</section>'}</section>`;
}

/* Last matrix owner: no horizontal scrolling, proportional judge columns. */
function matrix(tableData) {
    const judges = Array.from({ length: count() }, (_, index) => index + 1), members = teams(tableData), released = !!tableData.results_revealed;
    if (!members.length) return '<p class="empty">Add teams before scoring.</p>';
    const teamWidth = judges.length >= 7 ? 25 : judges.length >= 5 ? 28 : 32, valueWidth = ((100 - teamWidth) / (judges.length + 1)).toFixed(3);
    return `<div class="score-table-scroll score-table-fit" aria-label="Live score summary"><table class="score"><colgroup><col style="width:${teamWidth}%">${judges.map(() => `<col style="width:${valueWidth}%">`).join('')}<col style="width:${valueWidth}%"></colgroup><thead><tr><th>Team</th>${judges.map(judge => `<th>Judge ${judge}</th>`).join('')}<th>Average</th></tr></thead><tbody>${members.map(member => {
      const records = judges.map(judge => tableData.scores?.['judge_' + judge]?.[member.id]), visible = records.filter(record => released ? (record?.saved || record?.locked) : record?.locked), average = visible.length ? visible.reduce((sum, record) => sum + (Number(record.total) || 0), 0) / visible.length : 0;
      return `<tr><td>${esc(member.name)}</td>${records.map((record, index) => { const draft = tableData.draft_scores?.['judge_' + judges[index]]?.[member.id]; if (released && (record?.saved || record?.locked)) return `<td>${Number(record.total || 0).toFixed(2)}</td>`; if (record?.locked) return `<td>${Number(record.total || 0).toFixed(2)}</td>`; if (record?.saved) return '<td><span class="initialized-badge">DRAFT<br>SAVED</span></td>'; if (hasDraftValues(draft) && sessionList(tableData).find(session => session.judge === judges[index])?.locked) return '<td><span class="progress-badge">IN<br>PROGRESS</span></td>'; return '<td>—</td>'; }).join('')}<td><b>${visible.length ? average.toFixed(2) : '—'}</b></td></tr>`;
    }).join('')}</tbody></table></div>`;
}

ensureExclusiveJudgePov();
/* ==========================================================================
   LIVE WINNERS REVEAL · Firebase-backed host ceremony
   This layer keeps the existing Podium URL and Firebase ceremony node, while
   adding the full stage sequence requested by the event host.
============================================================================ */

function advancedPodiumRankLabel(rank) {
    if (rank === 1) return 'CHAMPION';
    if (rank === 2) return '1ST RUNNER-UP';
    return `${ordinal(rank - 1)} RUNNER-UP`;
}

function revealRuntime() {
    S.revealRuntime ||= { signature: '', timers: [] };
    return S.revealRuntime;
}

function revealWait(callback, ms) {
    const runtime = revealRuntime();
    const timer = setTimeout(callback, ms);
    runtime.timers.push(timer);
    return timer;
}

function clearRevealTimers() {
    const runtime = revealRuntime();
    runtime.timers.forEach(clearTimeout);
    runtime.timers = [];
    clearTimeout(runtime.lowerLoopTimer);
    clearTimeout(runtime.finalLoopTimer);
    runtime.lowerLoopTimer = null;
    runtime.finalLoopTimer = null;
    runtime.lowerLoopActive = false;
    runtime.finalLoopActive = false;
    runtime.lowerStopping = false;
    runtime.finalStopping = false;
    runtime.signature = '';
}

function revealScore(node, from, target, duration, complete) {
    if (!node) return complete?.();
    const started = performance.now();
    const frame = now => {
        const progress = Math.min(1, (now - started) / duration);
        const eased = 1 - Math.pow(1 - progress, 3);
        node.textContent = `${(from + ((target - from) * eased)).toFixed(2)}%`;
        if (progress < 1) requestAnimationFrame(frame);
        else {
            node.dataset.revealValue = String(target);
            node.textContent = `${Number(target).toFixed(2)}%`;
            complete?.();
        }
    };
    requestAnimationFrame(frame);
}

function revealAudio(champion = false) {
    try {
        const Context = window.AudioContext || window.webkitAudioContext;
        if (!Context) return;
        const context = new Context();
        const notes = champion ? [523, 659, 784, 1047] : [440, 554, 659];
        notes.forEach((frequency, index) => {
            const oscillator = context.createOscillator(), gain = context.createGain(), at = context.currentTime + (index * .13);
            oscillator.type = 'triangle'; oscillator.frequency.value = frequency;
            gain.gain.setValueAtTime(.001, at);
            gain.gain.exponentialRampToValueAtTime(.1, at + .03);
            gain.gain.exponentialRampToValueAtTime(.001, at + .25);
            oscillator.connect(gain).connect(context.destination);
            oscillator.start(at); oscillator.stop(at + .27);
        });
        revealWait(() => context.close(), 1100);
    } catch (_) { /* Browsers can block sound until the host clicks; animation still works. */ }
}

function revealConfetti(champion = false) {
    document.querySelector('.reveal-confetti')?.remove();
    const layer = document.createElement('div'); layer.className = 'reveal-confetti';
    for (let index = 0; index < (champion ? 110 : 70); index += 1) {
        const piece = document.createElement('i');
        piece.style.left = `${Math.random() * 100}%`;
        piece.style.setProperty('--delay', `${Math.random() * .65}s`);
        piece.style.setProperty('--drift', `${(Math.random() - .5) * 260}px`);
        piece.style.background = ['#fbbf24', '#ffffff', '#38bdf8', '#f97316', '#22c55e'][index % 5];
        layer.append(piece);
    }
    document.body.append(layer);
    revealWait(() => layer.remove(), champion ? 6500 : 4300);
}

function startRevealNameLoop(names) {
    const runtime = revealRuntime();
    if (runtime.lowerLoopActive) return;
    runtime.lowerLoopActive = true;
    let turn = Math.floor(Math.random() * Math.max(1, names.length));
    const spin = () => {
        if (!runtime.lowerLoopActive) return;
        const node = document.querySelector('#revealRankRoulette');
        if (node) node.textContent = names[turn++ % names.length];
        runtime.lowerLoopTimer = setTimeout(spin, 85);
    };
    spin();
}

function stopRevealNameLoop(names, winner) {
    const runtime = revealRuntime();
    runtime.lowerLoopActive = false;
    clearTimeout(runtime.lowerLoopTimer);
    return new Promise(resolve => {
        let turn = Math.floor(Math.random() * Math.max(1, names.length)), step = 0;
        const slow = () => {
            const node = document.querySelector('#revealRankRoulette');
            if (node) node.textContent = names[turn++ % names.length];
            step += 1;
            if (step < 10) return setTimeout(slow, 90 + (step * step * 13));
            if (node) { node.textContent = winner; node.classList.add('is-winner'); }
            resolve();
        };
        slow();
    });
}

function startFinalistNameLoop(names) {
    const runtime = revealRuntime();
    if (runtime.finalLoopActive) return;
    runtime.finalLoopActive = true;
    let leftTurn = Math.floor(Math.random() * Math.max(1, names.length)), rightTurn = Math.floor(Math.random() * Math.max(1, names.length));
    const spin = () => {
        if (!runtime.finalLoopActive) return;
        const left = document.querySelector('#revealRunnerName'), right = document.querySelector('#revealChampionName');
        if (left) left.textContent = names[leftTurn++ % names.length];
        if (right) right.textContent = names[rightTurn++ % names.length];
        runtime.finalLoopTimer = setTimeout(spin, 78);
    };
    spin();
}

function stopFinalistNameLoop(runnerName, championName) {
    const runtime = revealRuntime();
    runtime.finalLoopActive = false;
    clearTimeout(runtime.finalLoopTimer);
    const names = [runnerName, championName];
    return new Promise(resolve => {
        let leftTurn = Math.floor(Math.random() * 2), rightTurn = Math.floor(Math.random() * 2), step = 0;
        const slow = () => {
            const left = document.querySelector('#revealRunnerName'), right = document.querySelector('#revealChampionName');
            if (left) left.textContent = names[leftTurn++ % 2];
            if (right) right.textContent = names[rightTurn++ % 2];
            step += 1;
            if (step < 11) return setTimeout(slow, 80 + (step * step * 12));
            if (left) { left.textContent = runnerName; left.classList.remove('is-blinking'); left.classList.add('is-winner'); }
            if (right) { right.textContent = championName; right.classList.remove('is-blinking'); right.classList.add('is-winner'); }
            resolve();
        };
        slow();
    });
}

function saveRevealPhase(next) {
    const ceremony = table()?.ceremony || {};
    return patch({ [`tables/${S.key}/ceremony`]: { ...ceremony, ...next, updatedAt: Date.now() } });
}

function lowerRevealCard(result, rank, phase) {
    const revealed = phase === 'rank-revealed', scoreVerified = phase === 'rank-loop' || revealed;
    const medalClass = revealed ? `medal-tier-${rank} is-placement-locked` : '';
    return `<main class="reveal-rank-stage ${revealed ? 'is-revealed' : ''}">
        <section class="reveal-score-card ${medalClass}">
            <b id="revealRankScore" data-reveal-target="${Number(result.score || 0)}">${scoreVerified ? `${Number(result.score || 0).toFixed(2)}%` : '0.00%'}</b>
            <div id="revealRankRoulette" class="reveal-roulette ${medalClass}">${revealed ? esc(result.team.name) : phase === 'rank-rolling' ? 'CALCULATING SCORE…' : 'SCORE VERIFIED'}</div>
        </section>
        ${revealed ? `<aside class="reveal-placement ${medalClass}"><small>OFFICIAL PLACEMENT</small><strong>${rank === 1 ? '🏆' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : '🏅'}</strong><h2>${podiumRankLabel(rank)}</h2></aside>` : ''}
    </main>`;
}

function finalShowdown(resultRows, phase) {
    const champion = resultRows[0], runner = resultRows[1], resolved = phase === 'final-resolved', cycling = phase === 'final-loop' || phase === 'final-stopping';
    const leftName = resolved ? runner.team.name : '';
    const rightName = resolved ? champion.team.name : '';
    const runnerScore = phase === 'final-climb' ? '0.00%' : `${Number(runner.score || 0).toFixed(2)}%`;
    const championScore = phase === 'final-climb' ? '0.00%' : phase === 'final-loop' ? `${Number(runner.score || 0).toFixed(2)}%` : `${Number(champion.score || 0).toFixed(2)}%`;
    const heading = phase === 'final-climb' ? 'THE FINAL TWO' : phase === 'final-loop' ? 'Hold your breath' : phase === 'final-stopping' ? 'THE RESULTS ARE OFFICIAL' : 'THE RESULTS ARE OFFICIAL';
    return `<section class="reveal-final-stage"><p class="reveal-final-heading">${heading}</p><div class="reveal-final-grid">
        <article class="reveal-final-card ${resolved ? `medal-tier-${runner.rank} is-placement-locked` : ''}"><small>${resolved ? advancedPodiumRankLabel(runner.rank) : ''}</small><b id="revealRunnerScore" data-reveal-target="${Number(runner.score || 0)}">${runnerScore}</b><div id="revealRunnerName" class="reveal-roulette ${cycling ? 'is-blinking' : ''}">${esc(leftName)}</div></article>
        <article class="reveal-final-card champion ${resolved ? `is-crowned medal-tier-${champion.rank} is-placement-locked` : ''}"><small>${resolved ? advancedPodiumRankLabel(champion.rank) : ''}</small><b id="revealChampionScore" data-reveal-target="${Number(champion.score || 0)}">${championScore}</b><div id="revealChampionName" class="reveal-roulette ${cycling ? 'is-blinking' : ''}">${esc(rightName)}</div></article>
    </div>${resolved ? `<section class="reveal-crown"><span>🏆</span><h2>${esc(champion.team.name)}</h2><p>CHAMPION · ${Number(champion.score || 0).toFixed(2)}%</p></section>` : ''}</section>`;
}

function advancedPodium() {
    const tableData = table();
    if (!tableData) return '<section class="reveal-screen"><div class="empty">Table unavailable.</div></section>';
    const resultRows = podiumResults(tableData), total = resultRows.length;
    if (total < 2) return '<section class="reveal-screen"><div class="empty">At least two teams with Firebase scores are required to begin the ceremony.</div></section>';
    const ceremony = tableData.ceremony || { phase: 'idle', revealed: 0 }, phase = ceremony.phase || 'idle', revealed = Math.max(0, Number(ceremony.revealed) || 0);
    if (phase === 'idle') return `<section class="reveal-screen"><div class="reveal-entry"><p>LIVE WINNERS REVEAL</p><h1>${eventTitle()}</h1><h2>${esc(tableData.title)}</h2><button class="reveal-start" data-a="advanced-reveal-start">REVEAL</button><small>Official scores synchronized from Firebase</small></div></section>`;
    /* Prior placements stay in Firebase but are intentionally not shown on stage. */
    const completed = '';
    const activeIndex = total - revealed - 1, activeRow = resultRows[activeIndex], activeRank = activeRow?.rank || activeIndex + 1;
    const main = ['rank-rolling', 'rank-loop', 'rank-revealed'].includes(phase) ? lowerRevealCard(activeRow, activeRank, phase) : ['final-climb', 'final-loop', 'final-stopping', 'final-resolved'].includes(phase) ? finalShowdown(resultRows, phase) : '';
    const next = phase === 'rank-loop' ? '<button class="reveal-next" data-a="advanced-reveal-stop">STOP & REVEAL TEAM</button>' : phase === 'rank-revealed' ? `<button class="reveal-next" data-a="advanced-reveal-next">${revealed + 1 < total - 2 ? 'REVEAL NEXT POSITION →' : 'BEGIN FINAL SHOWDOWN →'}</button>` : phase === 'final-loop' ? '<button class="reveal-next" data-a="advanced-final-stop">LOCK FINAL POSITIONS</button>' : phase === 'final-resolved' ? '<button class="reveal-next" data-a="advanced-reveal-leaderboard">VIEW FINAL LEADERBOARD →</button>' : '';
    return `<section class="reveal-screen"><div class="reveal-shell"><header class="reveal-header"><h1>${eventTitle()}</h1><span>${esc(tableData.title)}</span></header>${completed ? `<section class="reveal-complete-row">${completed}</section>` : ''}${main}${next}</div></section>`;
}

function advancedAnimatePodiumScores() {
    const tableData = table(), ceremony = tableData?.ceremony, phase = ceremony?.phase;
    if (!tableData || !phase || phase === 'idle') return;
    const runtime = revealRuntime(), signature = `${S.key}:${phase}:${ceremony.revealed || 0}:${ceremony.updatedAt || 0}`;
    if (runtime.signature === signature) return;
    runtime.signature = signature;
    const rows = podiumResults(tableData), names = rows.map(row => row.team.name), revealed = Number(ceremony.revealed) || 0;
    if (phase === 'rank-rolling') {
        const rank = rows.length - revealed, row = rows[rank - 1];
        revealScore(document.querySelector('#revealRankScore'), 0, Number(row.score || 0), 6500, () => saveRevealPhase({ phase: 'rank-loop' }));
    } else if (phase === 'rank-loop') {
        startRevealNameLoop(names);
    } else if (phase === 'final-climb') {
        const runner = rows[1];
        revealScore(document.querySelector('#revealRunnerScore'), 0, Number(runner.score || 0), 6200);
        revealScore(document.querySelector('#revealChampionScore'), 0, Number(runner.score || 0), 6200, () => saveRevealPhase({ phase: 'final-loop' }));
    } else if (phase === 'final-loop') {
        startFinalistNameLoop([rows[0].team.name, rows[1].team.name]);
    }
}

async function advancedRevealActions(event) {
    const action = event.target.closest('[data-a]')?.dataset.a;
    if (!action || q.get('mode') !== 'podium') return;
    if (action === 'advanced-reveal-start') {
        event.preventDefault(); clearRevealTimers();
        const total = podiumResults(table()).length;
        return saveRevealPhase({ phase: total === 2 ? 'final-climb' : 'rank-rolling', revealed: 0, startedAt: Date.now() });
    }
    if (action === 'advanced-reveal-next') {
        event.preventDefault();
        const ceremony = table()?.ceremony || {}, total = podiumResults(table()).length, revealed = Number(ceremony.revealed) || 0;
        return revealed + 1 < total - 2 ? saveRevealPhase({ phase: 'rank-rolling', revealed: revealed + 1 }) : saveRevealPhase({ phase: 'final-climb', revealed: Math.max(0, total - 2) });
    }
    if (action === 'advanced-reveal-stop') {
        event.preventDefault();
        const runtime = revealRuntime(); if (runtime.lowerStopping) return;
        runtime.lowerStopping = true;
        try {
            const rows = podiumResults(table()), revealed = Number(table()?.ceremony?.revealed) || 0, rank = rows.length - revealed, row = rows[rank - 1];
            await stopRevealNameLoop(rows.map(entry => entry.team.name), row.team.name);
            revealConfetti(false); revealAudio(false);
            return saveRevealPhase({ phase: 'rank-revealed' });
        } finally { runtime.lowerStopping = false; }
    }
    if (action === 'advanced-final-stop') {
        event.preventDefault();
        const runtime = revealRuntime(); if (runtime.finalStopping) return;
        runtime.finalStopping = true;
        try {
            const rows = podiumResults(table()), champion = rows[0], runner = rows[1];
            await saveRevealPhase({ phase: 'final-stopping' });
            await Promise.all([
                stopFinalistNameLoop(runner.team.name, champion.team.name),
                new Promise(resolve => revealScore(document.querySelector('#revealChampionScore'), Number(runner.score || 0), Number(champion.score || 0), 4400, resolve))
            ]);
            revealConfetti(true); revealAudio(true);
            return saveRevealPhase({ phase: 'final-resolved' });
        } finally { runtime.finalStopping = false; }
    }
    if (action === 'advanced-reveal-reset') { event.preventDefault(); clearRevealTimers(); return saveRevealPhase({ phase: 'idle', revealed: 0, startedAt: Date.now() }); }
}
document.addEventListener('click', advancedRevealActions, true);

/* Final ceremony owners. This appended block intentionally overrides only the
   older basic ceremony helpers and leaves every original function unchanged. */
function podiumRankLabel(rank) { return advancedPodiumRankLabel(rank); }
function podium() { return advancedPodium(); }
function animatePodiumScores() { return advancedAnimatePodiumScores(); }

/* Table-scoped leaderboard owner. It intentionally reads only the selected
   table's roster and score node, so standings can never mix between tables. */
function leaderboard() {
    const scopedTable = q.get('scope') === 'table' ? table() : null;
    const entries = scopedTable ? [[S.key, scopedTable]] : tableList();
    if (!entries.length) return '<section class="stage leaderboard-screen"><div class="empty">No scoring tables are available.</div></section>';
    const tablePanel = ([key, tableData]) => {
        const rows = tableRankings(tableData, !!tableData.results_revealed);
        return `<article class="tournament-board table-standings-card" aria-label="${esc(tableData.title)} standings"><header><span>${esc(label(key))}</span><strong>${esc(tableData.title)}</strong></header><div class="tournament-rail"><span>MEDAL</span><span>TEAM</span><span>SCORE</span><span>RANK</span></div><div class="tournament-matches">${rows.map(row => `<article class="tournament-match tournament-place-${row.rank}"><span class="tournament-seed" aria-label="Rank ${row.rank}">${rankingMedal(row.rank)}<i>${row.rank}</i></span><h2>${esc(row.team.name)}</h2><b>${row.ready ? `${row.average.toFixed(2)}%` : 'SCORES PENDING'}</b><small>${advancedPodiumRankLabel(row.rank)}</small></article>`).join('') || '<p class="empty">No teams have been added.</p>'}</div></article>`;
    };
    const title = scopedTable ? `${esc(scopedTable.title)} · FINAL STANDINGS` : 'ALL TABLE STANDINGS';
    return `<section class="stage leaderboard-screen tournament-leaderboard ${scopedTable ? 'is-table-final' : 'is-all-tables'}"><div class="leaderboard-frame"><header class="leaderboard-topbar"><div><p>LIVE LEADERBOARD</p><h1>${eventTitle()}</h1><strong>${title}</strong></div><button class="leaderboard-home" data-a="leaderboard-admin-home">← Back to Dashboard</button></header><section class="all-table-standings">${entries.map(tablePanel).join('')}</section></div></section>`;
}

/* Final ceremony handoff: the leaderboard remains a separate monitor view. */
document.addEventListener('click', event => {
    const action = event.target.closest('[data-a]')?.dataset.a;
    if (action !== 'advanced-reveal-leaderboard' || q.get('mode') !== 'podium') return;
    event.preventDefault();
    clearRevealTimers();
    const url = new URL(location.href);
    url.search = '';
    url.searchParams.set('mode', 'leaderboard');
    url.searchParams.set('scope', 'table');
    if (S.key) url.searchParams.set('table', S.key);
    location.assign(url);
}, true);

/* Event Judging System naming and dashboard data presentation. */
function confirmedWinnerHistory() {
    return tableList().flatMap(([key, tableData]) => {
        const finalized = tableData?.results_revealed || tableData?.ceremony?.phase === 'complete';
        if (!finalized) return [];
        const winner = tableRankings(tableData, true).find(row => row.ready);
        return winner ? [{ key, tableData, winner }] : [];
    });
}

function dashboard() {
    const tableEntries = tableList(), teamCount = tableEntries.reduce((sum, [, tableData]) => sum + teams(tableData).length, 0);
    const live = S.status === 'connected', winners = confirmedWinnerHistory();
    const liveTables = tableEntries.map(([key, tableData]) => {
        const activity = Array.from({ length: count() }, (_, index) => tableData.judge_activity?.[`judge_${index + 1}`] || {});
        const activeId = activity.find(entry => entry.status === 'Scoring / In-Progress')?.team_id || activity.find(entry => entry.team_id)?.team_id;
        const activeTeam = teams(tableData).find(team => team.id === activeId);
        return `<article class="live-table-feed-card"><header><span>${label(key)}</span><b>${esc(tableData.title || 'Untitled event')}</b></header><p><strong>Now evaluating:</strong> ${esc(activeTeam?.name || 'Waiting for a judge')}</p><small>Competing teams: ${teams(tableData).map(team => esc(team.name)).join(' · ') || 'No teams added'}</small></article>`;
    }).join('') || '<p class="empty">Create an event table to receive live team updates.</p>';
    const history = winners.length ? winners.map(({ key, tableData, winner }) => `<article class="winner-history-card"><span>🏆 ${label(key)}</span><b>${esc(winner.team.name)}</b><small>${esc(tableData.title || eventTitle())}</small><strong>${Number(winner.average || winner.score || 0).toFixed(2)}%</strong></article>`).join('') : '<p class="empty">Confirmed winning teams will appear here after results are revealed.</p>';
    return `<section class="page dashboard-page">${pageHeader('EVENT JUDGING SYSTEM', 'Live event setup, winning history, and real-time table monitoring.', `<span class="status ${live ? 'ok' : S.status === 'connecting' ? 'wait' : 'bad'}">${live ? '● LIVE EVENT CONNECTED' : S.status === 'connecting' ? '● CONNECTING FIREBASE' : '● FIREBASE UNAVAILABLE'}</span>`)}
        <section class="metrics executive-metrics"><article class="metric"><span class="metric-icon">▦</span><b>${tableEntries.length}</b><span>Active tables</span></article><article class="metric"><span class="metric-icon">♙</span><b>${count()}</b><span>Active judges</span></article><article class="metric"><span class="metric-icon">◉</span><b>${teamCount}</b><span>Teams registered</span></article><article class="metric ${live ? 'metric-live' : ''}"><span class="metric-icon">◌</span><b>${live ? 'LIVE' : 'OFFLINE'}</b><span>Event status</span></article></section>
        <section class="dashboard-event-grid"><article class="panel event-settings-card"><header><span class="module-icon">⚙</span><div><p class="eyebrow">EVENT CONFIGURATION</p><h2>Event Judging System</h2></div></header><label class="field">Main event title<input data-f="title" value="${esc(eventTitle())}" placeholder="Enter main event title"></label><label class="field">Active judges<select data-f="count">${COUNTS.map(number => `<option value="${number}" ${number === count() ? 'selected' : ''}>${number} judges</option>`).join('')}</select></label></article></section>
        <section class="dashboard-data-grid"><article class="panel dashboard-data-panel"><header><p class="eyebrow">EVENT WINNERS</p><h2>Event Winners</h2></header><div class="winner-history-list">${history}</div></article><article class="panel dashboard-data-panel"><header><p class="eyebrow">LIVE ACTIVE TABLES</p><h2>Team activity feed</h2></header><div class="live-table-feed">${liveTables}</div></article></section>
    </section>`;
}

function tablesPage() {
    const cards = tableList().length ? `<section class="table-grid table-overview-grid">${tableList().map(([key, tableData]) => `<article class="table-overview-card"><header><span class="table-badge">${label(key)}</span><span class="table-status">● ACTIVE</span></header><div class="table-overview-body"><h2>${esc(tableData.title || 'Untitled event')}</h2><p>${teams(tableData).length} teams <i>•</i> ${criteria(tableData).length} criteria <i>•</i> ${criteriaTotal(tableData)}/100 points</p></div><footer>${btn('Inspect Event', `inspect-table:${key}`, 'secondary')}${btn('Live stage', `stage:${key}`, 'primary')}${btn('Delete Table', `delete-table:${key}`, 'danger')}</footer></article>`).join('')}</section>` : '<section class="empty">No judging events have been created.</section>';
    return `<section class="page tables-overview-page">${pageHeader('EVENT MANAGEMENT', 'Create and manage each event’s criteria, team order, judge terminals, and scores.', btn('+ Add Event Table', 'add', 'primary'))}${cards}</section>`;
}

function editor(tableData) {
    const teamList = teams(tableData), criterionList = criteria(tableData), total = criteriaTotal(tableData), remaining = Math.max(0, 100 - total), isOver = total > 100;
    return `<section class="page table-inspection">${pageHeader('EVENT MANAGEMENT', esc(tableData.title), btn('← Event Management', 'tables'))}
        <section class="editor elevated-editor"><article class="panel configuration-card"><header class="config-card-header"><span class="module-icon">✦</span><div><p class="eyebrow">EVENT SETUP</p><h2>Title and Criteria</h2></div></header><label class="field">Event title<input data-t="title" value="${esc(tableData.title)}" placeholder="Enter event title"></label><div class="criteria-meter"><div><span>POINT ALLOCATION</span><b>${total} / 100 PTS</b></div><i><em style="width:${Math.min(100, total)}%"></em></i></div>${isOver ? `<p class="criteria-warning" role="alert">Criteria total is ${total}/100. Reduce it before judges can save scores.</p>` : `<p class="criteria-status">${remaining} points remaining</p>`}<div class="config-column-labels"><span>CRITERION NAME</span><span>WEIGHT / PTS</span><span></span></div><div class="rows criteria-rows">${criterionList.map(criterion => `<div class="row"><input data-c="${criterion.id}" value="${esc(criterion.name)}" aria-label="Criterion name"><input data-m="${criterion.id}" type="number" min="0" max="100" value="${criterion.max}" aria-label="Maximum criterion points"><button data-a="confirm-delc:${criterion.id}" aria-label="Remove criterion">×</button></div>`).join('')}</div>${btn('+ Add Criterion', 'addc')}</article>
        <article class="panel configuration-card"><header class="config-card-header"><span class="module-icon">♙</span><div><p class="eyebrow">EVENT TEAMS</p><h2>Independent Team List</h2></div></header><div class="config-column-labels teams-labels"><span>TEAM NAME</span><span>ORDER</span><span></span></div><div class="rows team-rows">${teamList.map((team, index) => `<div class="row"><input data-n="${team.id}" value="${esc(team.name)}" aria-label="Team name"><span class="position-label">${index + 1}</span><button data-a="confirm-delt:${team.id}" aria-label="Remove team">×</button></div>`).join('')}</div>${btn('+ Add Team', 'addt')}</article></section>
        <section class="panel score-summary"><header class="top"><div><p class="eyebrow">LIVE SCORE SUMMARY</p><h2>${esc(tableData.title)}</h2><p>Event judging progress</p></div><div class="table-control-actions">${btn(`Reveal Results for ${esc(tableData.title)}`, `reveal-scores:${S.key}`, 'primary')}${btn('Trigger Podium Ceremony', `podium-start:${S.key}`, 'secondary')}${btn('Delete Scores', 'confirm-wipe-table-scores-v2', 'danger')}</div></header>${matrix(tableData)}</section><section class="panel qr-section"><header class="top"><div><p class="eyebrow">JUDGE ACCESS</p><h2>Judge QR codes</h2><p>Each code is a single-device Firebase session.</p></div>${btn('Reset Judge Sessions', 'confirm-reset-sessions', 'danger')}</header><div class="judge-links">${links()}</div></section></section>`;
}

function tableModal() {
    const key = LETTERS.map(letter => `table_${letter}`).find(candidate => !S.data.tables?.[candidate]);
    if (!key) return notice('Maximum of 10 event tables reached.');
    document.querySelector('#tableModal')?.remove();
    document.body.insertAdjacentHTML('beforeend', `<div class="modal-bg" id="tableModal"><section class="modal add-event-modal"><p class="eyebrow">${label(key)} · EVENT MANAGEMENT</p><h2>Add Event Table</h2><p class="modal-helper">Complete the event title now. After creation, Event Management lets you add teams, set their order, configure criteria, and issue judge QR terminals.</p><label class="field"><b>Event table name</b><small>This identifies the event category judges will score.</small><input id="newTableTitle" value="" placeholder="Example: Dance Competition" autocomplete="off"></label><div class="add-table-guide"><p><b>Judge count</b><span>Set the number of judge terminals in Event Configuration.</span></p><p><b>Criteria setup</b><span>Add score categories that total exactly 100 points.</span></p><p><b>Team order</b><span>Add competing teams, then arrange their performance order.</span></p></div><footer>${btn('Cancel', 'close-table-modal')}${btn(`Create ${label(key)}`, `create-table:${key}`, 'primary')}</footer></section></div>`);
    setTimeout(() => $('#newTableTitle')?.focus(), 0);
}

/*
 * Firebase streams changes for every judge.  A focused mobile score field must
 * remain mounted while those unrelated changes arrive or Android/iOS will hide
 * its numeric keyboard.  The save handler deliberately blurs the field before
 * changing teams, so the next-team screen still renders immediately on save.
 */
const scoreInputSafeRender = render;
render = function firebaseSafeTerminalRender() {
    const terminalMode = (q.get('view') === 'judge' || !!S.judge) && !!S.key;
    if (terminalMode && document.activeElement?.matches?.('[data-s]')) return;
    return scoreInputSafeRender();
};

/* Clean judge access labels: the card title is the judge name only. */
function links() {
    return sessionList(table()).map(session => {
        const live = activityMeta(table(), session.judge), link = judgeUrl(S.key, session.judge);
        return `<article class="link session-card status-${live.state}"><header><div><b>Judge ${session.judge}</b></div><small class="session-badge"><i class="status-dot"></i>${session.locked ? 'SESSION LOCKED' : 'READY FOR SCAN'}</small></header><div class="qr" id="qr${session.judge}"></div><strong class="judge-live-status">${live.label}</strong><code>${esc(link)}</code><p class="session-detail">${session.locked && session.timestamp ? `Claimed ${new Date(session.timestamp).toLocaleString()}` : 'No device has claimed this QR code.'}</p><footer>${btn('Copy link', `copy:${session.judge}`)}${session.locked ? btn('Reset session', `confirm-wipe-judge:${session.judge}`, 'danger') : ''}<a class="primary" href="${esc(link)}" target="_blank" rel="noopener">Open terminal ↗</a></footer></article>`;
    }).join('');
}

/* Final judge-terminal owner: every team must be saved before all scores can lock. */
function terminal() {
    const tableData = table();
    if (!tableData) return '<section class="page terminal"><div class="empty">This judge terminal table is unavailable.</div></section>';
    const teamList = teams(tableData), member = teamList.find(team => team.id === S.team) || teamList[0], index = teamList.findIndex(team => team.id === member?.id);
    const criterionList = criteria(tableData), allScores = tableData.scores?.[`judge_${S.judge}`] || {}, isLocked = Object.values(allScores).some(score => score?.locked);
    const draft = S.draft[member?.id] || allScores?.[member?.id]?.values || {}, savedCount = teamList.filter(team => allScores[team.id]?.saved).length;
    const allTeamsScored = teamList.length > 0 && savedCount === teamList.length;
    if (member) S.team = member.id;
    const disabled = isLocked ? 'disabled readonly aria-disabled="true"' : '';
    const canSave = S.session.claimed && !criteriaOver(tableData) && !isLocked;
    const actionLabel = isLocked ? 'SCORES LOCKED' : allTeamsScored ? 'SUBMIT & LOCK ALL SCORES' : 'SAVE TEAM SCORE';
    const teamCards = teamList.map((team, teamIndex) => {
        const record = allScores[team.id], state = record?.locked ? 'completed' : record?.saved ? 'draft' : 'new';
        return `<button type="button" class="judge-team-card ${state} ${team.id === member?.id ? 'selected' : ''}" data-a="team:${team.id}" ${isLocked ? 'disabled' : ''}><small>TEAM ${teamIndex + 1}</small><b>${esc(team.name)}</b><span>${state === 'completed' ? '✓ COMPLETED' : state === 'draft' ? '● SCORED' : '○ NOT STARTED'}</span></button>`;
    }).join('');
    const progress = `${savedCount} OF ${teamList.length} TEAMS SCORED`;
    return `<section class="page terminal mobile-terminal"><div class="lock ${S.session.claimed ? 'ok' : S.session.claiming ? 'wait' : 'bad'}">${esc(S.session.message || 'Checking exclusive QR session…')}</div><article class="panel judge-score-card ${isLocked ? 'is-locked' : ''}"><header class="terminal-team-header"><span class="team-sequence">TEAM ${index + 1} OF ${teamList.length}</span><div><p>JUDGE ${S.judge} TERMINAL · POSITION ${index + 1}</p><h2>${esc(member?.name)}</h2></div></header><nav class="judge-team-grid" aria-label="Select a team to score or review">${teamCards}</nav><p class="terminal-score-progress">${progress}${allTeamsScored && !isLocked ? ' · READY TO LOCK' : ''}</p><section class="terminal-criteria terminal-criteria-stack">${criterionList.map(criterion => `<label class="criterion"><span><b>${esc(criterion.name)}</b><small>Maximum ${criterion.max} points</small></span><input data-s="${criterion.id}" type="text" inputmode="numeric" pattern="[0-9]*" value="${esc(draft[criterion.id] ?? '')}" ${disabled} aria-label="${esc(criterion.name)} score, maximum ${criterion.max}"></label>`).join('')}</section><footer class="terminal-action">${criterionList.length ? btn(actionLabel, 'save-score', 'primary', canSave ? '' : 'disabled') : '<p>Add criteria in Table Management first.</p>'}</footer>${!isLocked && !allTeamsScored ? '<p class="terminal-score-hint">Score and save every team before final locking becomes available.</p>' : isLocked ? '<p class="terminal-score-hint">All team scores are locked.</p>' : ''}</article></section>`;
}

/* Window capture runs before older score handlers and blocks partial final locks. */
window.addEventListener('click', async event => {
    const action = event.target.closest?.('[data-a]')?.dataset.a;
    const judgeTerminal = (q.get('view') === 'judge' || !!S.judge) && !!S.key;
    if (action !== 'save-score' || !judgeTerminal) return;
    event.preventDefault();
    event.stopPropagation();
    const judgeNumber = Number(q.get('judge'));
    if (!Number.isInteger(judgeNumber) || judgeNumber < 1) return notice('This terminal has no valid judge slot. Please scan the QR code again.');
    const judgeKey = `judge_${judgeNumber}`;
    const tableData = table(), teamList = teams(tableData), member = teamList.find(team => team.id === S.team) || teamList[0], criterionList = criteria(tableData), allScores = tableData?.scores?.[judgeKey] || {}, values = S.draft[member?.id] || allScores?.[member?.id]?.values || {};
    if (!member || !S.session.claimed) return notice('QR terminal is not secured.');
    if (criteriaOver(tableData)) return notice('Criteria exceed 100 points. Saving is blocked.');
    if (criterionList.some(criterion => values[criterion.id] === '' || values[criterion.id] === undefined || Number(values[criterion.id]) < 0 || Number(values[criterion.id]) > criterion.max)) return notice('Complete every criterion within its maximum.');
    const allTeamsSaved = teamList.length > 0 && teamList.every(team => allScores[team.id]?.saved);
    if (allTeamsSaved) {
        return customConfirm({
            title: 'Lock all team scores?',
            message: `You scored all ${teamList.length} teams. Are you sure you want to lock in this scorecard? Scores cannot be edited after locking.`,
            confirmText: 'Yes, Lock Scores',
            onConfirm: async () => {
                const updates = {};
                teamList.forEach(team => {
                    const existing = allScores[team.id];
                    updates[`tables/${S.key}/scores/${judgeKey}/${team.id}`] = { ...existing, locked: true, saved: true, updatedAt: Date.now() };
                });
                await patch(updates);
                await put(`tables/${S.key}/judge_activity/${judgeKey}`, { status: 'Locked / Submitted', team_id: member.id, updatedAt: Date.now() });
                notice('All team scores submitted and locked.');
                render();
                scrollJudgeTerminalToTop();
            }
        });
    }
    const total = criterionList.reduce((sum, criterion) => sum + (Number(values[criterion.id]) || 0), 0);
    await put(`tables/${S.key}/scores/${judgeKey}/${member.id}`, { values, total, saved: true, locked: false, updatedAt: Date.now() });
    const nextTeam = teamList.find(team => team.id !== member.id && !allScores[team.id]?.saved);
    if (nextTeam) S.team = nextTeam.id;
    await put(`tables/${S.key}/judge_activity/${judgeKey}`, { status: 'Waiting for Init', team_id: S.team, updatedAt: Date.now() });
    notice(nextTeam ? 'Team score saved. Complete the remaining teams.' : 'Team score saved. Review all teams, then lock the scorecard.');
    render();
    scrollJudgeTerminalToTop();
}, true);

function scrollJudgeTerminalToTop() {
    requestAnimationFrame(() => {
        const app = $('#app');
        app?.scrollTo?.({ top: 0, behavior: 'smooth' });
        window.scrollTo?.({ top: 0, behavior: 'smooth' });
        document.querySelector('.mobile-terminal')?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
    });
}

/* Dense table rankings: tied scores share a placement; the next placement has no gap. */
function denseRank(rows, valueField = 'score') {
    let lastValue = null, rank = 0;
    return rows.map((row, index) => {
        const value = Number(row[valueField] || 0);
        if (lastValue === null || Math.abs(value - lastValue) > 0.000001) rank += 1;
        lastValue = value;
        return { ...row, rank, position: index + 1 };
    });
}

function podiumResults(tableData) {
    const rows = teams(tableData).map(team => {
        const records = Object.values(tableData?.scores || {}).map(judge => judge?.[team.id]).filter(score => score?.saved || score?.locked);
        const score = records.length ? records.reduce((sum, record) => sum + (Number(record.total) || 0), 0) / records.length : 0;
        return { team, score, ready: records.length > 0 };
    }).sort((left, right) => right.score - left.score || String(left.team.name).localeCompare(String(right.team.name)));
    return denseRank(rows, 'score');
}

function tableRankings(tableData, includeSaved) {
    const rows = teams(tableData).map(team => {
        const scores = Object.values(tableData?.scores || {}).map(judgeScores => judgeScores?.[team.id])
            .filter(score => includeSaved ? (score?.saved || score?.locked) : score?.locked);
        const average = scores.length ? scores.reduce((sum, score) => sum + (Number(score.total) || 0), 0) / scores.length : 0;
        return { team, average, ready: scores.length > 0, score: average };
    }).sort((left, right) => right.average - left.average || String(left.team.name).localeCompare(String(right.team.name)));
    return denseRank(rows, 'average');
}

function rankingMedal(rank) {
    return rank === 1 ? '🏆' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : rank === 4 ? '🎖️' : '★';
}

/* This listener runs before legacy document handlers and preserves the admin tab. */
window.addEventListener('click', event => {
    const action = event.target.closest?.('[data-a]')?.dataset.a;
    if (!action?.startsWith('podium-start:')) return;
    event.preventDefault();
    event.stopPropagation();
    const key = action.slice('podium-start:'.length), tableData = S.data.tables?.[key];
    if (podiumResults(tableData || {}).length < 2) return notice('Add at least two scored teams before starting a podium ceremony.');
    window.open(podiumUrl(key), '_blank', 'noopener,noreferrer');
    patch({ [`tables/${key}/ceremony`]: { phase: 'idle', revealed: 0, startedAt: Date.now(), updatedAt: Date.now() } })
        .catch(error => notice(error?.message || 'Could not synchronize ceremony state.'));
}, true);

/* Final presentation render owner: leaderboard is a headerless, table-only monitor. */
function render() {
    const root = $('#app');
    const stageMode = q.get('mode') === 'stage', leaderboardMode = q.get('mode') === 'leaderboard', judgePovMode = q.get('mode') === 'judge-pov', podiumMode = q.get('mode') === 'podium';
    const terminalMode = (q.get('view') === 'judge' || !!S.judge) && !!S.key, monitorMode = stageMode || leaderboardMode || podiumMode;
    const side = $('.sidebar'), shell = $('.app-shell'), globalHeader = $('.header');
    document.body.classList.toggle('judge-private', terminalMode);
    document.body.classList.toggle('leaderboard-monitor', leaderboardMode);
    if (side) side.style.display = (monitorMode || terminalMode) ? 'none' : '';
    if (globalHeader) globalHeader.style.display = (terminalMode || podiumMode || leaderboardMode) ? 'none' : '';
    if (shell) shell.style.gridTemplateColumns = (monitorMode || terminalMode) ? '1fr' : '';
    root.style.marginLeft = monitorMode || terminalMode ? '0' : '';
    if (terminalMode && document.activeElement?.matches?.('[data-s]') && Date.now() < (S.observerDraftQuietUntil || 0)) return;
    root.innerHTML = podiumMode ? podium() : judgePovMode ? observer() : stageMode ? stage() : leaderboardMode ? leaderboard() : terminalMode ? terminal() : S.page === 'tables' ? (table() ? editor(table()) : tablesPage()) : S.page === 'order' ? orderPage() : dashboard();
    const status = $('#sideStatus'), headerTitle = $('#headerEventTitle'), addCriterion = $('[data-a="addc"]');
    if (status) status.textContent = S.status === 'connected' ? 'Firebase connected' : S.status === 'connecting' ? 'Connecting Firebase' : 'Firebase unavailable';
    if (headerTitle) headerTitle.textContent = S.data.main_title ?? '';
    if (addCriterion && table() && criteriaTotal(table()) >= 100) { addCriterion.disabled = true; addCriterion.textContent = '100-point limit reached'; }
    if (S.page === 'tables' && table() && !monitorMode && !terminalMode) Array.from({ length: count() }, (_, index) => index + 1).forEach(judge => { const node = $('#qr' + judge); if (node && window.QRCode) new QRCode(node, { text: judgeUrl(S.key, judge), width: 116, height: 116, colorDark: '#001f54', colorLight: '#ffffff' }); });
    if (terminalMode && !S.session.claimed) root.insertAdjacentHTML('beforeend', `<div class="terminal-session-overlay" role="alert"><section><p class="eyebrow">PRIVATE JUDGE TERMINAL</p><h2>${S.session.claiming ? 'SECURING SESSION' : 'SESSION ACCESS REQUIRED'}</h2><p>${esc(S.session.message || 'Validating this exclusive QR session…')}</p><span>Only the first device that scans this QR link may score.</span></section></div>`);
    if (podiumMode) animatePodiumScores();
    ensureExclusiveJudgePov();
}

/* Live Leaderboard always opens the selected table's score standings, never an audience monitor. */
document.addEventListener('click', event => {
    const action = event.target.closest('[data-a]')?.dataset.a;
    if (action === 'stage-first') {
        event.preventDefault();
        event.stopImmediatePropagation();
        if (!tableList().length) return notice('Create a table first.');
        const url = new URL(location.href);
        url.search = '';
        url.searchParams.set('mode', 'leaderboard');
        url.searchParams.set('scope', 'all');
        return location.assign(url);
    }
    if (action === 'leaderboard-admin-home') {
        event.preventDefault();
        event.stopImmediatePropagation();
        clearRevealTimers();
        return location.assign(location.pathname);
    }
}, true);

/* --------------------------------------------------------------------------
   Event Management: creation controls and immutable audit history.
   -------------------------------------------------------------------------- */
function tableJudgeCount(tableData) {
    return Math.max(1, Math.min(9, Number(tableData?.judge_count || count()) || count()));
}

function archiveKey(key) {
    return `${key}_${Date.now()}`;
}

async function archiveTableSnapshot(key, tableData, reason = 'results_revealed') {
    if (!tableData) return null;
    const id = archiveKey(key);
    const rankings = tableRankings(tableData, true).map(row => ({
        team_id: row.team.id, team_name: row.team.name, score: Number(row.average || row.score || 0), rank: row.rank, position: row.position
    }));
    const snapshot = {
        id, source_table_key: key, reason, archived_at: Date.now(), event_title: String(S.data.main_title || ''),
        table: JSON.parse(JSON.stringify(tableData)), rankings
    };
    await put(`table_history/${id}`, snapshot);
    return snapshot;
}

function auditHistoryEntries() {
    const archived = Object.values(S.data.table_history || {}).filter(Boolean).sort((a, b) => Number(b.archived_at || 0) - Number(a.archived_at || 0));
    const existingKeys = new Set(archived.map(item => item.source_table_key));
    const fallback = tableList().filter(([key, tableData]) => (tableData.results_revealed || tableData.ceremony?.phase === 'complete') && !existingKeys.has(key))
        .map(([key, tableData]) => ({ id: `live_${key}`, source_table_key: key, event_title: String(S.data.main_title || ''), table: tableData, rankings: tableRankings(tableData, true), live: true }));
    return [...archived, ...fallback];
}

function resultAuditMarkup(snapshot) {
    const tableData = snapshot?.table || {}, judgeCount = tableJudgeCount(tableData), rankingRows = snapshot.rankings?.length ? snapshot.rankings : tableRankings(tableData, true);
    const judgeColumns = Array.from({ length: judgeCount }, (_, index) => index + 1);
    const teamRows = teams(tableData).map(team => {
        const row = rankingRows.find(item => (item.team_id || item.team?.id) === team.id) || {};
        return `<tr><td>${row.rank ? `#${row.rank}` : '—'}</td><td><b>${esc(team.name)}</b></td>${judgeColumns.map(judge => `<td>${Number(tableData.scores?.[`judge_${judge}`]?.[team.id]?.total || 0).toFixed(2)}</td>`).join('')}<td><b>${Number(row.score || row.average || 0).toFixed(2)}</b></td></tr>`;
    }).join('') || '<tr><td colspan="99">No teams are stored in this historical record.</td></tr>';
    return `<section class="history-audit"><header><p class="eyebrow">ARCHIVED EVENT RESULTS</p><h2>${esc(tableData.title || 'Untitled event')}</h2><p>${esc(snapshot.event_title || 'Event Judging System')} · preserved ${snapshot.archived_at ? new Date(snapshot.archived_at).toLocaleString() : 'from active table'}</p></header><section class="history-ranking-list">${rankingRows.map(row => `<article><span>${row.rank === 1 ? '🏆' : `#${row.rank || '—'}`}</span><div><b>${esc(row.team_name || row.team?.name || 'Team')}</b><small>${row.rank === 1 ? 'Champion' : `Rank ${row.rank || '—'}`}</small></div><strong>${Number(row.score || row.average || 0).toFixed(2)}%</strong></article>`).join('')}</section><section class="history-criteria"><b>Criteria used</b><span>${criteria(tableData).map(item => `${esc(item.name)} (${item.max})`).join(' · ') || 'No criteria recorded'}</span></section><div class="history-score-table"><table><thead><tr><th>Rank</th><th>Team</th>${judgeColumns.map(judge => `<th>Judge ${judge}</th>`).join('')}<th>Final average</th></tr></thead><tbody>${teamRows}</tbody></table></div></section>`;
}

function openHistoryAudit(id) {
    const snapshot = auditHistoryEntries().find(item => item.id === id);
    if (!snapshot) return notice('This historical event record is unavailable.');
    document.querySelector('#historyAuditModal')?.remove();
    document.body.insertAdjacentHTML('beforeend', `<div class="modal-bg history-modal-bg" id="historyAuditModal"><section class="modal history-modal"><button class="history-close" data-a="close-history-audit" aria-label="Close results">×</button>${resultAuditMarkup(snapshot)}<footer>${btn('Close', 'close-history-audit')}</footer></section></div>`);
}

function dashboard() {
    const tableEntries = tableList(), teamCount = tableEntries.reduce((sum, [, tableData]) => sum + teams(tableData).length, 0), live = S.status === 'connected';
    const history = auditHistoryEntries();
    const winnerCards = history.length ? history.map(snapshot => {
        const winner = (snapshot.rankings || tableRankings(snapshot.table, true))[0];
        return `<button class="winner-history-card" data-a="view-history:${snapshot.id}"><span>🏆 ${esc(label(snapshot.source_table_key || 'table'))}</span><b>${esc(winner?.team_name || winner?.team?.name || 'Winner pending')}</b><small>${esc(snapshot.table?.title || 'Untitled event')} · ${winner?.rank === 1 ? 'Champion' : `Rank ${winner?.rank || '—'}`}</small><strong>${Number(winner?.score || winner?.average || 0).toFixed(2)}%</strong><em>View full audit →</em></button>`;
    }).join('') : '<p class="empty">Confirmed winners will appear here after results are revealed.</p>';
    const liveCards = tableEntries.length ? tableEntries.map(([key, tableData]) => {
        const slots = Array.from({ length: tableJudgeCount(tableData) }, (_, index) => index + 1), activities = slots.map(judge => tableData.judge_activity?.[`judge_${judge}`] || {});
        const activeId = activities.find(item => item.status === 'Scoring / In-Progress')?.team_id || activities.find(item => item.team_id)?.team_id;
        const activeTeam = teams(tableData).find(team => team.id === activeId), complete = activities.filter((activity, index) => Object.values(tableData.scores?.[`judge_${index + 1}`] || {}).some(score => score?.locked)).length;
        return `<article class="live-table-feed-card"><header><span>${label(key)}</span><b>${esc(tableData.title || 'Untitled event')}</b><strong>${complete}/${slots.length} locked</strong></header><p><strong>Now evaluating:</strong> ${esc(activeTeam?.name || 'Waiting for a judge')}</p><div class="live-progress"><i style="width:${slots.length ? (complete / slots.length) * 100 : 0}%"></i></div><small>Teams: ${teams(tableData).map(team => esc(team.name)).join(' · ') || 'No teams added'}</small></article>`;
    }).join('') : '<p class="empty">Create an event table to receive real-time team updates.</p>';
    return `<section class="page dashboard-page">${pageHeader('EVENT JUDGING SYSTEM', 'Live event setup, audit history, and real-time table monitoring.', `<span class="status ${live ? 'ok' : S.status === 'connecting' ? 'wait' : 'bad'}">${live ? '● LIVE EVENT CONNECTED' : S.status === 'connecting' ? '● CONNECTING FIREBASE' : '● FIREBASE UNAVAILABLE'}</span>`)}<section class="metrics executive-metrics"><article class="metric"><span class="metric-icon">▦</span><b>${tableEntries.length}</b><span>Active events</span></article><article class="metric"><span class="metric-icon">♙</span><b>${count()}</b><span>Active judges</span></article><article class="metric"><span class="metric-icon">◉</span><b>${teamCount}</b><span>Teams registered</span></article><article class="metric ${live ? 'metric-live' : ''}"><span class="metric-icon">◌</span><b>${live ? 'LIVE' : 'OFFLINE'}</b><span>Event status</span></article></section><section class="dashboard-event-grid"><article class="panel event-settings-card"><header><span class="module-icon">⚙</span><div><p class="eyebrow">EVENT CONFIGURATION</p><h2>Event Judging System</h2></div></header><label class="field">Main event title<input data-f="title" value="${esc(eventTitle())}" placeholder="Enter main event title"></label><label class="field">Default judge count<select data-f="count">${COUNTS.map(number => `<option value="${number}" ${number === count() ? 'selected' : ''}>${number} judges</option>`).join('')}</select></label></article></section><section class="dashboard-data-grid"><article class="panel dashboard-data-panel"><header><p class="eyebrow">EVENT WINNERS</p><h2>Event Winners</h2><p>Open any entry to inspect preserved rankings and judge totals.</p></header><div class="winner-history-list">${winnerCards}</div></article><article class="panel dashboard-data-panel"><header><p class="eyebrow">LIVE ACTIVE TABLES</p><h2>Team activity feed</h2><p>Live Firebase progress for every active event table.</p></header><div class="live-table-feed">${liveCards}</div></article></section></section>`;
}

function tablesPage() {
    const cards = tableList().length ? `<section class="table-grid table-overview-grid">${tableList().map(([key, tableData]) => `<article class="table-overview-card"><header><span class="table-badge">${label(key)}</span><span class="table-status">● ACTIVE</span></header><div class="table-overview-body"><h2>${esc(tableData.title || 'Untitled event')}</h2><p>${teams(tableData).length} teams <i>•</i> ${criteria(tableData).length} criteria <i>•</i> ${criteriaTotal(tableData)}/100 points <i>•</i> ${tableJudgeCount(tableData)} judges</p></div><footer>${btn('Inspect Event', `inspect-table:${key}`, 'secondary')}${btn('Live stage', `stage:${key}`, 'primary')}${btn('Delete Event', `archive-delete-table:${key}`, 'danger')}</footer></article>`).join('')}</section>` : '<section class="empty">No judging events have been created.</section>';
    return `<section class="page tables-overview-page">${pageHeader('EVENT MANAGEMENT', 'Create and manage each event’s criteria, team order, judge terminals, and scores.', btn('+ Add Event Table', 'add', 'primary'))}${cards}</section>`;
}

function tableModal() {
    const key = LETTERS.map(letter => `table_${letter}`).find(candidate => !S.data.tables?.[candidate]);
    if (!key) return notice('Maximum of 10 event tables reached.');
    document.querySelector('#tableModal')?.remove();
    document.body.insertAdjacentHTML('beforeend', `<div class="modal-bg" id="tableModal"><section class="modal add-event-modal interactive-add-event"><p class="eyebrow">${label(key)} · EVENT MANAGEMENT</p><h2>Add Event Table</h2><label class="field"><b>Event table name</b><small>Name the event judges will score.</small><input id="newTableTitle" placeholder="Example: Dance Competition" autocomplete="off"></label><label class="field"><b>Judge count</b><small>Number of private judge QR terminals for this event.</small><input id="newTableJudgeCount" type="number" min="1" max="9" value="${count()}" inputmode="numeric"></label><section class="quick-setup"><header><b>Criteria setup</b><small>Add categories. Their points must total exactly 100 before scoring begins.</small></header><div id="newTableCriteriaRows" class="quick-rows"></div><button type="button" class="secondary" data-a="new-table-add-criterion">+ Add Criterion</button><p id="newTableCriteriaTotal" class="criteria-status">0 / 100 points</p></section><section class="quick-setup"><header><b>Team order</b><small>Add competing teams. Use arrows to set the performance sequence.</small></header><div id="newTableTeamRows" class="quick-rows"></div><button type="button" class="secondary" data-a="new-table-add-team">+ Add Team</button></section><footer>${btn('Cancel', 'close-table-modal')}${btn(`Create ${label(key)}`, `create-event-table:${key}`, 'primary')}</footer></section></div>`);
    window.eventTableDraft = { criteria: [], teams: [] };
    appendEventDraftCriterion(); appendEventDraftTeam();
    setTimeout(() => $('#newTableTitle')?.focus(), 0);
}

function appendEventDraftCriterion() { window.eventTableDraft ||= { criteria: [], teams: [] }; window.eventTableDraft.criteria.push({ id: crypto.randomUUID(), name: '', max: 0 }); renderEventDraft(); }
function appendEventDraftTeam() { window.eventTableDraft ||= { criteria: [], teams: [] }; window.eventTableDraft.teams.push({ id: crypto.randomUUID(), name: '' }); renderEventDraft(); }
function renderEventDraft() {
    const draft = window.eventTableDraft || { criteria: [], teams: [] }, criteriaBox = $('#newTableCriteriaRows'), teamBox = $('#newTableTeamRows'), totalBox = $('#newTableCriteriaTotal');
    if (criteriaBox) criteriaBox.innerHTML = draft.criteria.map((criterion, index) => `<div class="quick-row"><input data-new-criterion-name="${criterion.id}" value="${esc(criterion.name)}" placeholder="Criterion name" autocomplete="off"><input data-new-criterion-max="${criterion.id}" type="number" min="0" max="100" value="${criterion.max}" inputmode="numeric" aria-label="Criterion points"><button type="button" data-a="new-table-remove-criterion:${criterion.id}" aria-label="Remove criterion">×</button></div>`).join('');
    if (teamBox) teamBox.innerHTML = draft.teams.map((team, index) => `<div class="quick-row team"><span>${index + 1}</span><input data-new-team-name="${team.id}" value="${esc(team.name)}" placeholder="Team name" autocomplete="off"><button type="button" data-a="new-table-team-up:${team.id}" ${index ? '' : 'disabled'} aria-label="Move team up">↑</button><button type="button" data-a="new-table-team-down:${team.id}" ${index < draft.teams.length - 1 ? '' : 'disabled'} aria-label="Move team down">↓</button><button type="button" data-a="new-table-remove-team:${team.id}" aria-label="Remove team">×</button></div>`).join('');
    const total = draft.criteria.reduce((sum, criterion) => sum + (Number(criterion.max) || 0), 0);
    if (totalBox) { totalBox.textContent = `${total} / 100 points`; totalBox.classList.toggle('criteria-warning', total > 100); }
}

document.addEventListener('input', event => {
    const target = event.target, draft = window.eventTableDraft;
    if (!draft) return;
    const criterion = draft.criteria.find(item => item.id === target.dataset?.newCriterionName || item.id === target.dataset?.newCriterionMax), team = draft.teams.find(item => item.id === target.dataset?.newTeamName);
    if (target.dataset?.newCriterionName && criterion) criterion.name = target.value;
    if (target.dataset?.newCriterionMax && criterion) criterion.max = Math.max(0, Math.min(100, Number(target.value) || 0));
    if (target.dataset?.newTeamName && team) team.name = target.value;
    if (criterion || team) renderEventDraft();
}, true);

document.addEventListener('click', async event => {
    const action = event.target.closest('[data-a]')?.dataset.a;
    if (!action) return;
    const draft = window.eventTableDraft;
    if (action === 'new-table-add-criterion') { event.preventDefault(); return appendEventDraftCriterion(); }
    if (action === 'new-table-add-team') { event.preventDefault(); return appendEventDraftTeam(); }
    if (action.startsWith('new-table-remove-criterion:')) { event.preventDefault(); draft.criteria = draft.criteria.filter(item => item.id !== action.slice(27)); return renderEventDraft(); }
    if (action.startsWith('new-table-remove-team:')) { event.preventDefault(); draft.teams = draft.teams.filter(item => item.id !== action.slice(22)); return renderEventDraft(); }
    if (action.startsWith('new-table-team-')) { event.preventDefault(); const moving = action.includes('-up:'), id = action.slice(action.lastIndexOf(':') + 1), index = draft.teams.findIndex(item => item.id === id), next = moving ? index - 1 : index + 1; if (index >= 0 && draft.teams[next]) [draft.teams[index], draft.teams[next]] = [draft.teams[next], draft.teams[index]]; return renderEventDraft(); }
    if (action.startsWith('create-event-table:')) { event.preventDefault(); event.stopImmediatePropagation(); const key = action.slice(19), title = $('#newTableTitle')?.value.trim(), judgeCount = Math.max(1, Math.min(9, Number($('#newTableJudgeCount')?.value) || count())), total = draft.criteria.reduce((sum, item) => sum + (Number(item.max) || 0), 0); if (!title) return notice('Enter an event table name.'); if (!draft.criteria.length || total !== 100 || draft.criteria.some(item => !item.name.trim() || Number(item.max) < 1)) return notice('Add named criteria that total exactly 100 points.'); if (!draft.teams.length || draft.teams.some(item => !item.name.trim())) return notice('Add a name for every team.'); const criteriaData = Object.fromEntries(draft.criteria.map((item, index) => [`criterion_${Date.now()}_${index}`, { name: item.name.trim(), max: Number(item.max), order: index + 1 }])), teamsData = Object.fromEntries(draft.teams.map((item, index) => [`team_${Date.now()}_${index}`, { name: item.name.trim(), order: index + 1 }])); await put(`tables/${key}`, { id: key, display_label: label(key), title, judge_count: judgeCount, teams: teamsData, criteria: criteriaData, scores: {}, judge_sessions: {} }); document.querySelector('#tableModal')?.remove(); window.eventTableDraft = null; return nav('tables', key); }
    if (action.startsWith('archive-reveal:')) { event.preventDefault(); event.stopImmediatePropagation(); const key = action.slice(15), tableData = S.data.tables?.[key]; await archiveTableSnapshot(key, tableData, 'results_revealed'); await patch({ [`tables/${key}/results_revealed`]: true }); return open(leaderboardUrl(key), 'PNPResults', 'width=1440,height=900'); }
    if (action.startsWith('archive-delete-table:')) { event.preventDefault(); event.stopImmediatePropagation(); const key = action.slice(21), tableData = S.data.tables?.[key]; return customConfirm({ title: 'Archive and delete event?', message: 'A complete results snapshot will be preserved for audit transparency before this event table is deleted.', confirmText: 'Archive & Delete', onConfirm: async () => { await archiveTableSnapshot(key, tableData, 'deleted'); await put(`tables/${key}`, null); if (S.key === key) nav('tables'); } }); }
    if (action.startsWith('view-history:')) { event.preventDefault(); return openHistoryAudit(action.slice(13)); }
    if (action === 'close-history-audit') { event.preventDefault(); return document.querySelector('#historyAuditModal')?.remove(); }
}, true);

/* Event Management refinement: persistent event selection, deletion, and setup order. */
function eventOverview() {
    const rows = eventCatalogue().map(eventRecord => {
        const activities = eventActivities(eventRecord);
        const formattedDate = eventRecord.event_date ? new Date(`${eventRecord.event_date}T00:00:00`).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' }) : 'Date not set';
        const canDelete = !(eventRecord.legacy && !S.data.event_catalog?.[eventRecord.id]);
        return `<tr data-event-row="${eventRecord.id}"><td><label class="event-select"><input class="event-record-select" type="checkbox" value="${eventRecord.id}" ${canDelete ? '' : 'disabled'} aria-label="Select ${esc(eventRecord.title || 'event')} for deletion"><span></span><strong>${esc(eventRecord.title || 'Untitled event')}</strong></label></td><td><button class="event-count-link" data-a="event-workspace:${eventRecord.id}" aria-label="Open ${esc(eventRecord.title || 'event')} activities"><b>${activities.length}</b><span>${activities.length === 1 ? 'Activity / Contest' : 'Activities / Contests'}</span></button></td><td>${esc(formattedDate)}</td><td>${btn('Edit', `edit-event:${eventRecord.id}`, 'secondary')}</td></tr>`;
    }).join('');
    return `<section class="page event-management-overview">${pageHeader('EVENT MANAGEMENT', 'Select an event to view its activities, contest setup, teams, and judge terminals.')}
        <div class="event-overview-toolbar"><span>EVENT DIRECTORY</span><div class="event-overview-actions"><button class="primary event-add-button" data-a="add-event-record">+ Add</button><button class="danger event-delete-button" data-a="delete-selected-events">Delete</button></div></div>
        <p class="event-selection-help">Select one or more saved events, then choose Delete. Deleting an event removes its event record only; activity result archives remain protected.</p>
        <section class="panel event-overview-panel"><div class="event-overview-table-wrap"><table class="event-overview-table"><thead><tr><th>EVENTS</th><th>NUMBER OF ACTIVITIES / CONTESTS</th><th>DATE OF EVENT</th><th class="event-action-heading">ACTION</th></tr></thead><tbody>${rows || '<tr><td colspan="4" class="empty">No events created yet. Use Add to create the first event.</td></tr>'}</tbody></table></div></section></section>`;
}

function eventEditorModal(eventId = '') {
    const eventRecord = eventId ? eventCatalogue().find(item => item.id === eventId) : null;
    const title = eventRecord?.title || '', date = eventRecord?.event_date || '';
    const activities = eventActivities(eventRecord || { table_keys: {} });
    document.querySelector('#eventEditorModal')?.remove();
    document.body.insertAdjacentHTML('beforeend', `<div class="modal-bg" id="eventEditorModal"><section class="modal event-editor-modal"><p class="eyebrow">EVENT MANAGEMENT</p><h2>${eventRecord ? 'Edit Event and Activities' : 'Add Event'}</h2><label class="field"><b>Event name</b><small>The name shown in the Event Management directory.</small><input id="eventRecordTitle" value="${esc(title)}" placeholder="Example: Event System" autocomplete="off"></label><label class="field"><b>Date of event</b><small>Used in the directory and event records.</small><input id="eventRecordDate" type="date" value="${esc(date)}"></label>${eventRecord ? `<section class="event-activity-editor"><header><b>Activities / contests</b><small>Rename, reorder, or open an existing activity.</small></header><div class="event-activity-rows">${activities.length ? activities.map(([key, tableData], index) => `<div class="event-activity-row"><span>${index + 1}</span><input data-event-activity-title="${key}" value="${esc(tableData.title || '')}" aria-label="Activity name" autocomplete="off"><button type="button" data-a="event-activity-move:${eventRecord.id}:${key}:up" ${index ? '' : 'disabled'} aria-label="Move activity up">↑</button><button type="button" data-a="event-activity-move:${eventRecord.id}:${key}:down" ${index < activities.length - 1 ? '' : 'disabled'} aria-label="Move activity down">↓</button><button type="button" data-a="event-open-activity:${key}" aria-label="Open activity">Open</button></div>`).join('') : '<p class="empty">No activities have been added yet. Use Add Activity / Contest in the event workspace.</p>'}</div></section>` : ''}<footer>${btn('Cancel', 'close-event-editor')}${btn(eventRecord ? 'Save Event Changes' : 'Create Event', eventRecord ? `save-event-record:${eventRecord.id}` : 'create-event-record', 'primary')}</footer></section></div>`);
    setTimeout(() => $('#eventRecordTitle')?.focus(), 0);
}

function tableModal() {
    const key = LETTERS.map(letter => `table_${letter}`).find(candidate => !S.data.tables?.[candidate]);
    if (!key) return notice('Maximum of 10 event tables reached.');
    document.querySelector('#tableModal')?.remove();
    document.body.insertAdjacentHTML('beforeend', `<div class="modal-bg" id="tableModal"><section class="modal add-event-modal interactive-add-event"><p class="eyebrow">${label(key)} · EVENT MANAGEMENT</p><h2>Add Event Table</h2><label class="field"><b>Event table name</b><small>Name the event judges will score.</small><input id="newTableTitle" placeholder="Example: Dance Competition" autocomplete="off"></label><section class="quick-setup"><header><b>1. Judges</b><small>Set the number of private judge QR terminals for this event.</small></header><input id="newTableJudgeCount" type="number" min="1" max="9" value="${count()}" inputmode="numeric" aria-label="Judge count"></section><section class="quick-setup"><header><b>2. Teams</b><small>Add competing teams. Use arrows to set the performance sequence.</small></header><div id="newTableTeamRows" class="quick-rows"></div><button type="button" class="secondary" data-a="new-table-add-team">+ Add Team</button></section><section class="quick-setup"><header><b>3. Criteria</b><small>Add scoring categories. Their points must total exactly 100 before scoring begins.</small></header><div id="newTableCriteriaRows" class="quick-rows"></div><button type="button" class="secondary" data-a="new-table-add-criterion">+ Add Criterion</button><p id="newTableCriteriaTotal" class="criteria-status">0 / 100 points</p></section><footer>${btn('Cancel', 'close-table-modal')}${btn(`Create ${label(key)}`, `create-event-table:${key}`, 'primary')}</footer></section></div>`);
    window.eventTableDraft = { criteria: [], teams: [] };
    appendEventDraftTeam(); appendEventDraftCriterion();
    setTimeout(() => $('#newTableTitle')?.focus(), 0);
}

function editor(tableData) {
    const teamList = teams(tableData), criterionList = criteria(tableData), total = criteriaTotal(tableData), remaining = Math.max(0, 100 - total), isOver = total > 100, judgeCount = tableJudgeCount(tableData);
    return `<section class="page table-inspection ordered-event-workspace">${pageHeader('EVENT MANAGEMENT', esc(tableData.title), btn('← Event Management', 'tables'))}
        <section class="setup-flow"><span>1. JUDGES</span><i></i><span>2. TEAMS</span><i></i><span>3. CRITERIA</span></section>
        <section class="panel qr-section setup-step judges-step"><header class="top"><div><p class="eyebrow">STEP 1 · JUDGES</p><h2>Judge terminals and QR access</h2><p>Set the number of judges before starting team and criteria setup.</p></div><div class="judge-count-control"><label>Judge count<input data-event-judge-count type="number" min="1" max="9" value="${judgeCount}" inputmode="numeric"></label>${btn('Reset Judge Sessions', 'confirm-reset-sessions', 'danger')}</div></header><div class="judge-links">${links()}</div></section>
        <section class="panel configuration-card setup-step teams-step"><header class="config-card-header"><span class="module-icon">♙</span><div><p class="eyebrow">STEP 2 · TEAMS</p><h2>Independent Team List</h2><p>Set the competition roster and performance order.</p></div><div class="team-tools">${btn('Random Shuffle', `shuffle-team-order:${S.key}`, 'secondary')}${btn('+ Add Team', 'addt')}</div></header><div class="config-column-labels teams-labels"><span>TEAM NAME</span><span>ORDER</span><span></span></div><div class="rows team-rows">${teamList.map((team, index) => `<div class="row"><input data-n="${team.id}" value="${esc(team.name)}" aria-label="Team name"><span class="position-label">${index + 1}</span><button data-a="confirm-delt:${team.id}" aria-label="Remove team">×</button></div>`).join('')}</div></section>
        <section class="panel configuration-card setup-step criteria-step"><header class="config-card-header"><span class="module-icon">✦</span><div><p class="eyebrow">STEP 3 · CRITERIA</p><h2>Title and Criteria</h2><p>Set categories that total exactly 100 points.</p></div></header><label class="field">Event title<input data-t="title" value="${esc(tableData.title)}" placeholder="Enter event title"></label><div class="criteria-meter"><div><span>POINT ALLOCATION</span><b>${total} / 100 PTS</b></div><i><em style="width:${Math.min(100, total)}%"></em></i></div>${isOver ? `<p class="criteria-warning" role="alert">Criteria total is ${total}/100. Reduce it before judges can save scores.</p>` : `<p class="criteria-status">${remaining} points remaining</p>`}<div class="config-column-labels"><span>CRITERION NAME</span><span>WEIGHT / PTS</span><span></span></div><div class="rows criteria-rows">${criterionList.map(criterion => `<div class="row"><input data-c="${criterion.id}" value="${esc(criterion.name)}" aria-label="Criterion name"><input data-m="${criterion.id}" type="number" min="0" max="100" value="${criterion.max}" aria-label="Maximum criterion points"><button data-a="confirm-delc:${criterion.id}" aria-label="Remove criterion">×</button></div>`).join('')}</div>${btn('+ Add Criterion', 'addc')}</section>
        <section class="panel score-summary"><header class="top"><div><p class="eyebrow">LIVE SCORE SUMMARY</p><h2>${esc(tableData.title)}</h2><p>Event judging progress</p></div><div class="table-control-actions">${btn(`Reveal Results for ${esc(tableData.title)}`, `archive-reveal:${S.key}`, 'primary')}${btn('Trigger Podium Ceremony', `podium-start:${S.key}`, 'secondary')}${btn('Delete Scores', 'confirm-wipe-table-scores-v2', 'danger')}</div></header>${matrix(tableData)}</section></section>`;
}

document.addEventListener('click', async event => {
    const action = event.target.closest('[data-a]')?.dataset.a;
    if (!action) return;
    if (action === 'delete-selected-events') {
        event.preventDefault(); event.stopImmediatePropagation();
        const ids = [...document.querySelectorAll('.event-record-select:checked')].map(input => input.value).filter(id => S.data.event_catalog?.[id]);
        if (!ids.length) return notice('Select at least one saved event to delete.');
        return customConfirm({ title: `Delete ${ids.length} selected ${ids.length === 1 ? 'event' : 'events'}?`, message: 'This removes each selected event and its owned activities from Firebase. Archived result history remains available for audit.', confirmText: 'Delete selected events', onConfirm: async () => { const updates = {}; ids.forEach(id => { const eventRecord = S.data.event_catalog?.[id] || {}; updates[`event_catalog/${id}`] = null; updates[`events/${id}`] = null; Object.keys(eventRecord.table_keys || {}).forEach(tableKey => { updates[`tables/${tableKey}`] = null; }); }); await patch(updates); notice('Selected event records deleted.'); } });
    }
    if (action.startsWith('shuffle-team-order:')) {
        event.preventDefault(); event.stopImmediatePropagation();
        const key = action.slice(19), list = [...teams(S.data.tables?.[key] || {})];
        if (list.length < 2) return notice('Add at least two teams before shuffling.');
        for (let index = list.length - 1; index > 0; index -= 1) { const randomIndex = Math.floor(Math.random() * (index + 1)); [list[index], list[randomIndex]] = [list[randomIndex], list[index]]; }
        const updates = Object.fromEntries(list.map((team, index) => [`tables/${key}/teams/${team.id}/order`, index + 1]));
        await patch(updates); return notice('Team performance order shuffled and saved.');
    }
}, true);

document.addEventListener('change', async event => {
    const input = event.target;
    if (!input.matches('[data-event-judge-count]')) return;
    const judgeCount = Math.max(1, Math.min(9, Number(input.value) || 1));
    input.value = judgeCount;
    await patch({ [`tables/${S.key}/judge_count`]: judgeCount });
    notice('Judge count updated.');
}, true);

function editor(tableData) {
    const teamList = teams(tableData), criterionList = criteria(tableData), total = criteriaTotal(tableData), remaining = Math.max(0, 100 - total), isOver = total > 100;
    return `<section class="page table-inspection">${pageHeader('EVENT MANAGEMENT', esc(tableData.title), btn('← Event Management', 'tables'))}<section class="editor elevated-editor"><article class="panel configuration-card"><header class="config-card-header"><span class="module-icon">✦</span><div><p class="eyebrow">EVENT SETUP</p><h2>Title and Criteria</h2></div></header><label class="field">Event title<input data-t="title" value="${esc(tableData.title)}" placeholder="Enter event title"></label><div class="criteria-meter"><div><span>POINT ALLOCATION</span><b>${total} / 100 PTS</b></div><i><em style="width:${Math.min(100, total)}%"></em></i></div>${isOver ? `<p class="criteria-warning" role="alert">Criteria total is ${total}/100. Reduce it before judges can save scores.</p>` : `<p class="criteria-status">${remaining} points remaining</p>`}<div class="config-column-labels"><span>CRITERION NAME</span><span>WEIGHT / PTS</span><span></span></div><div class="rows criteria-rows">${criterionList.map(criterion => `<div class="row"><input data-c="${criterion.id}" value="${esc(criterion.name)}" aria-label="Criterion name"><input data-m="${criterion.id}" type="number" min="0" max="100" value="${criterion.max}" aria-label="Maximum criterion points"><button data-a="confirm-delc:${criterion.id}" aria-label="Remove criterion">×</button></div>`).join('')}</div>${btn('+ Add Criterion', 'addc')}</article><article class="panel configuration-card"><header class="config-card-header"><span class="module-icon">♙</span><div><p class="eyebrow">EVENT TEAMS</p><h2>Independent Team List</h2></div></header><div class="config-column-labels teams-labels"><span>TEAM NAME</span><span>ORDER</span><span></span></div><div class="rows team-rows">${teamList.map((team, index) => `<div class="row"><input data-n="${team.id}" value="${esc(team.name)}" aria-label="Team name"><span class="position-label">${index + 1}</span><button data-a="confirm-delt:${team.id}" aria-label="Remove team">×</button></div>`).join('')}</div>${btn('+ Add Team', 'addt')}</article></section><section class="panel score-summary"><header class="top"><div><p class="eyebrow">LIVE SCORE SUMMARY</p><h2>${esc(tableData.title)}</h2><p>Event judging progress</p></div><div class="table-control-actions">${btn(`Reveal Results for ${esc(tableData.title)}`, `archive-reveal:${S.key}`, 'primary')}${btn('Trigger Podium Ceremony', `podium-start:${S.key}`, 'secondary')}${btn('Delete Scores', 'confirm-wipe-table-scores-v2', 'danger')}</div></header>${matrix(tableData)}</section><section class="panel qr-section"><header class="top"><div><p class="eyebrow">JUDGE ACCESS</p><h2>Judge QR codes</h2><p>Each code is a single-device Firebase session.</p></div>${btn('Reset Judge Sessions', 'confirm-reset-sessions', 'danger')}</header><div class="judge-links">${links()}</div></section></section>`;
}

/* Last render wrapper: cover every event-specific judge slot when QR cards mount. */
const eventSpecificQrRender = render;
render = function eventSpecificQrRenderOwner() {
    const result = eventSpecificQrRender();
    const current = table();
    if (S.page === 'tables' && current && !q.get('mode') && !q.get('view') && window.QRCode) sessionList(current).forEach(session => {
        const node = $('#qr' + session.judge);
        if (node && !node.querySelector('img,canvas')) new QRCode(node, { text: judgeUrl(S.key, session.judge), width: 116, height: 116, colorDark: '#001f54', colorLight: '#ffffff' });
    });
    return result;
};

/* Event Management hierarchy: event catalogue first, then activity workspace. */
function eventCatalogue() {
    const source = S.data.event_catalog || {};
    const saved = Object.entries(source).filter(([, item]) => item && typeof item === 'object').map(([id, item]) => ({ id, ...item }));
    const assigned = new Set(saved.flatMap(item => Object.keys(item.table_keys || {})));
    const unassigned = tableList().filter(([key]) => !assigned.has(key));
    const legacy = unassigned.length ? [{
        id: 'current_event',
        title: S.data.main_title || 'Event Judging System',
        event_date: S.data.event_date || '',
        table_keys: Object.fromEntries(unassigned.map(([key]) => [key, true])),
        legacy: true
    }] : [];
    return [...legacy, ...saved].sort((a, b) => Number(a.order || 0) - Number(b.order || 0) || String(a.title || '').localeCompare(String(b.title || '')));
}

function currentEventId() { return q.get('event') || ''; }
function selectedEvent() { return eventCatalogue().find(item => item.id === currentEventId()) || null; }
function eventActivities(eventRecord) {
    if (!eventRecord) return [];
    const allowed = eventRecord.table_keys || {};
    const entries = tableList().filter(([key]) => eventRecord.legacy || allowed[key]);
    return entries.sort(([a], [b]) => Number(eventRecord.activity_order?.[a] || 0) - Number(eventRecord.activity_order?.[b] || 0) || a.localeCompare(b));
}

function eventManagementUrl(eventId = '') {
    const url = new URL(location.href);
    url.search = '';
    url.searchParams.set('page', 'tables');
    if (eventId) url.searchParams.set('event', eventId);
    return url.href;
}

function eventOverview() {
    const rows = eventCatalogue().map(eventRecord => {
        const activities = eventActivities(eventRecord);
        const formattedDate = eventRecord.event_date ? new Date(`${eventRecord.event_date}T00:00:00`).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' }) : 'Date not set';
        return `<tr><td><strong>${esc(eventRecord.title || 'Untitled event')}</strong></td><td><button class="event-count-link" data-a="event-workspace:${eventRecord.id}" aria-label="Open ${esc(eventRecord.title || 'event')} activities"><b>${activities.length}</b><span>${activities.length === 1 ? 'Activity / Contest' : 'Activities / Contests'}</span></button></td><td>${esc(formattedDate)}</td><td>${btn('Edit', `edit-event:${eventRecord.id}`, 'secondary')}</td></tr>`;
    }).join('');
    return `<section class="page event-management-overview">${pageHeader('EVENT MANAGEMENT', 'Select an event to view its activities, contest setup, teams, and judge terminals.')}
        <div class="event-overview-toolbar"><span>EVENT DIRECTORY</span><button class="primary event-add-button" data-a="add-event-record">+ Add</button></div>
        <section class="panel event-overview-panel"><div class="event-overview-table-wrap"><table class="event-overview-table"><thead><tr><th>EVENTS</th><th>NUMBER OF ACTIVITIES / CONTESTS</th><th>DATE OF EVENT</th><th class="event-action-heading">ACTION</th></tr></thead><tbody>${rows || '<tr><td colspan="4" class="empty">No events created yet. Use Add to create the first event.</td></tr>'}</tbody></table></div></section></section>`;
}

function eventWorkspace(eventRecord) {
    const activities = eventActivities(eventRecord);
    const cards = activities.length ? `<section class="table-grid table-overview-grid">${activities.map(([key, tableData]) => `<article class="table-overview-card"><header><span class="table-badge">${label(key)}</span><span class="table-status">● ACTIVE</span></header><div class="table-overview-body"><h2>${esc(tableData.title || 'Untitled activity')}</h2><p>${teams(tableData).length} teams <i>•</i> ${criteria(tableData).length} criteria <i>•</i> ${criteriaTotal(tableData)}/100 points <i>•</i> ${tableJudgeCount(tableData)} judges</p></div><footer>${btn('Open activity', `inspect-table:${key}`, 'secondary')}${btn('Live stage', `stage:${key}`, 'primary')}${btn('Delete activity', `archive-delete-table:${key}`, 'danger')}</footer></article>`).join('')}</section>` : '<section class="empty">No activities yet. Add an activity to begin event setup.</section>';
    const dateText = eventRecord.event_date ? new Date(`${eventRecord.event_date}T00:00:00`).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' }) : 'Date not set';
    return `<section class="page tables-overview-page event-workspace-page">${pageHeader(esc(eventRecord.title || 'EVENT MANAGEMENT'), `Event date: ${esc(dateText)} · ${activities.length} ${activities.length === 1 ? 'activity' : 'activities'}`, `${btn('← All Events', 'event-overview', 'secondary')}${btn('+ Add Activity / Contest', `add-event-activity:${eventRecord.id}`, 'primary')}`)}${cards}</section>`;
}

function tablesPage() {
    const eventRecord = selectedEvent();
    return eventRecord ? eventWorkspace(eventRecord) : eventOverview();
}

function eventEditorModal(eventId = '') {
    const eventRecord = eventId ? eventCatalogue().find(item => item.id === eventId) : null;
    const title = eventRecord?.title || '', date = eventRecord?.event_date || '';
    const activities = eventActivities(eventRecord || { table_keys: {} });
    document.querySelector('#eventEditorModal')?.remove();
    document.body.insertAdjacentHTML('beforeend', `<div class="modal-bg" id="eventEditorModal"><section class="modal event-editor-modal"><p class="eyebrow">EVENT MANAGEMENT</p><h2>${eventRecord ? 'Edit Event and Activities' : 'Add Event'}</h2><label class="field"><b>Event name</b><small>The name shown in the Event Management directory.</small><input id="eventRecordTitle" value="${esc(title)}" placeholder="Example: Event System" autocomplete="off"></label><label class="field"><b>Date of event</b><small>Used in the directory and event records.</small><input id="eventRecordDate" type="date" value="${esc(date)}"></label>${eventRecord ? `<section class="event-activity-editor"><header><b>Activities / contests</b><small>Rename activities below, or add another activity to this event.</small></header><div class="event-activity-rows">${activities.length ? activities.map(([key, tableData], index) => `<div class="event-activity-row"><span>${index + 1}</span><input data-event-activity-title="${key}" value="${esc(tableData.title || '')}" aria-label="Activity name" autocomplete="off"><button type="button" data-a="event-activity-move:${eventRecord.id}:${key}:up" ${index ? '' : 'disabled'} aria-label="Move activity up">↑</button><button type="button" data-a="event-activity-move:${eventRecord.id}:${key}:down" ${index < activities.length - 1 ? '' : 'disabled'} aria-label="Move activity down">↓</button><button type="button" data-a="event-open-activity:${key}" aria-label="Open activity">Open</button></div>`).join('') : '<p class="empty">No activities have been added yet.</p>'}</div><button type="button" class="secondary" data-a="add-event-activity:${eventRecord.id}">+ Add Activity / Contest</button></section>` : ''}<footer>${btn('Cancel', 'close-event-editor')}${btn(eventRecord ? 'Save Event Changes' : 'Create Event', eventRecord ? `save-event-record:${eventRecord.id}` : 'create-event-record', 'primary')}</footer></section></div>`);
    setTimeout(() => $('#eventRecordTitle')?.focus(), 0);
}

function activityModal(eventId) {
    const key = LETTERS.map(letter => `table_${letter}`).find(candidate => !S.data.tables?.[candidate]);
    if (!key) return notice('Maximum of 10 event activities reached.');
    document.querySelector('#eventActivityModal')?.remove();
    document.body.insertAdjacentHTML('beforeend', `<div class="modal-bg" id="eventActivityModal"><section class="modal event-editor-modal"><p class="eyebrow">EVENT MANAGEMENT</p><h2>Add Activity / Contest</h2><label class="field"><b>Activity or contest name</b><small>This opens the full activity workspace after it is created.</small><input id="newActivityTitle" placeholder="Example: Dance Competition" autocomplete="off"></label><label class="field"><b>Judge count</b><small>Sets the number of private judge terminals for this activity.</small><input id="newActivityJudges" type="number" min="1" max="9" value="${count()}" inputmode="numeric"></label><footer>${btn('Cancel', 'close-activity-modal')}${btn('Create Activity', `create-event-activity:${eventId}:${key}`, 'primary')}</footer></section></div>`);
    setTimeout(() => $('#newActivityTitle')?.focus(), 0);
}

document.addEventListener('click', async event => {
    const action = event.target.closest('[data-a]')?.dataset.a;
    if (!action) return;
    if (action === 'event-overview') { event.preventDefault(); event.stopImmediatePropagation(); return location.assign(eventManagementUrl()); }
    if (action === 'add-event-record') { event.preventDefault(); event.stopImmediatePropagation(); return eventEditorModal(); }
    if (action === 'close-event-editor') { event.preventDefault(); return document.querySelector('#eventEditorModal')?.remove(); }
    if (action === 'close-activity-modal') { event.preventDefault(); return document.querySelector('#eventActivityModal')?.remove(); }
    if (action.startsWith('event-workspace:')) { event.preventDefault(); event.stopImmediatePropagation(); return location.assign(eventManagementUrl(action.slice(16))); }
    if (action.startsWith('edit-event:')) { event.preventDefault(); event.stopImmediatePropagation(); return eventSetupModal(action.slice(11)); }
    if (action === 'create-event-record') { event.preventDefault(); event.stopImmediatePropagation(); const title = $('#eventRecordTitle')?.value.trim(); const date = $('#eventRecordDate')?.value || ''; if (!title) return notice('Enter the event name.'); const id = `event_${Date.now()}`; await put(`event_catalog/${id}`, { id, title, event_date: date, table_keys: {}, activity_order: {}, order: Date.now(), updated_at: Date.now() }); document.querySelector('#eventEditorModal')?.remove(); return location.assign(eventManagementUrl(id)); }
    if (action.startsWith('save-event-record:')) { event.preventDefault(); event.stopImmediatePropagation(); const id = action.slice(18), title = $('#eventRecordTitle')?.value.trim(), date = $('#eventRecordDate')?.value || ''; if (!title) return notice('Enter the event name.'); const updates = { [`event_catalog/${id}/title`]: title, [`event_catalog/${id}/event_date`]: date, [`event_catalog/${id}/updated_at`]: Date.now(), [`events/${id}/title`]: title, [`events/${id}/event_date`]: date, [`events/${id}/updated_at`]: Date.now() }; document.querySelectorAll('[data-event-activity-title]').forEach(input => { const activityTitle = input.value.trim() || 'Untitled activity'; updates[`tables/${input.dataset.eventActivityTitle}/title`] = activityTitle; updates[`events/${id}/activities/${input.dataset.eventActivityTitle}/title`] = activityTitle; }); await patch(updates); document.querySelector('#eventEditorModal')?.remove(); return notice('Event name and activity names saved.'); }
    if (action.startsWith('add-event-activity:')) { event.preventDefault(); event.stopImmediatePropagation(); document.querySelector('#eventEditorModal')?.remove(); return activityModal(action.slice(19)); }
    if (action.startsWith('create-event-activity:')) { event.preventDefault(); event.stopImmediatePropagation(); const [, eventId, key] = action.match(/^create-event-activity:([^:]+):(table_[A-J])$/) || []; const title = $('#newActivityTitle')?.value.trim(), judgeCount = Math.max(1, Math.min(9, Number($('#newActivityJudges')?.value) || count())); if (!eventId || !key || !title) return notice('Enter an activity name.'); const existing = eventActivities(eventCatalogue().find(item => item.id === eventId)); const draftTeams = (window.activityDraft?.teams || []).filter(item => item.name.trim()); const teamsData = Object.fromEntries(draftTeams.map((item, index) => [item.id, { name: item.name.trim(), order: index + 1 }])); const tableData = { id: key, display_label: label(key), title, judge_count: judgeCount, teams: teamsData, criteria: {}, scores: {}, judge_sessions: {}, event_id: eventId }; await patch({ [`tables/${key}`]: tableData, [`event_catalog/${eventId}/table_keys/${key}`]: true, [`event_catalog/${eventId}/activity_order/${key}`]: existing.length + 1, [`event_catalog/${eventId}/updated_at`]: Date.now() }); document.querySelector('#eventActivityModal')?.remove(); window.activityDraft = null; return nav('tables', key); }
    if (action.startsWith('event-open-activity:')) { event.preventDefault(); event.stopImmediatePropagation(); return nav('tables', action.slice(20)); }
    if (action.startsWith('event-activity-move:')) { event.preventDefault(); event.stopImmediatePropagation(); const [, eventId, key, direction] = action.match(/^event-activity-move:([^:]+):(table_[A-J]):(up|down)$/) || []; const record = eventCatalogue().find(item => item.id === eventId), entries = eventActivities(record), index = entries.findIndex(([activityKey]) => activityKey === key), swapIndex = direction === 'up' ? index - 1 : index + 1; if (!record || index < 0 || !entries[swapIndex]) return; const order = { ...(record.activity_order || {}) }, other = entries[swapIndex][0]; order[key] = swapIndex + 1; order[other] = index + 1; await patch({ [`event_catalog/${eventId}/activity_order`]: order, [`event_catalog/${eventId}/updated_at`]: Date.now() }); return eventEditorModal(eventId); }
}, true);

/* Final runtime assignments: these follow all legacy duplicate declarations. */
eventOverview = function () { const rows=eventCatalogue().map(record=>{const list=eventActivities(record),date=record.event_date?new Date(`${record.event_date}T00:00:00`).toLocaleDateString(undefined,{year:'numeric',month:'long',day:'numeric'}):'Date not set',removable=!(record.legacy&&!S.data.event_catalog?.[record.id]);return `<tr><td><label class="event-select"><input class="event-record-select" type="checkbox" value="${record.id}" ${removable?'':'disabled'} aria-label="Select ${esc(record.title||'event')}"><strong>${esc(record.title||'Untitled event')}</strong></label></td><td><button class="event-count-link" data-a="event-workspace:${record.id}"><b>${list.length}</b><span>${list.length===1?'Activity / Contest':'Activities / Contests'}</span></button></td><td>${esc(date)}</td><td>${btn('Edit',`edit-event:${record.id}`,'secondary')}</td></tr>`}).join('');return `<section class="page event-management-overview">${pageHeader('EVENT MANAGEMENT','Select an event to view its activities, contest setup, teams, and judge terminals.')}<div class="event-overview-toolbar"><span>EVENT DIRECTORY</span><div class="event-overview-actions">${btn('+ Add','add-event-record','primary event-add-button')}${btn('Delete','delete-selected-events','danger event-delete-button')}</div></div><p class="event-selection-help">Select one or more saved events, then choose Delete. Activity result archives remain protected.</p><section class="panel event-overview-panel"><div class="event-overview-table-wrap"><table class="event-overview-table"><thead><tr><th>EVENTS</th><th>NUMBER OF ACTIVITIES / CONTESTS</th><th>DATE OF EVENT</th><th>ACTION</th></tr></thead><tbody>${rows||'<tr><td colspan="4" class="empty">No events created yet. Use Add to create the first event.</td></tr>'}</tbody></table></div></section></section>`;};
eventEditorModal = function(eventId=''){const record=eventId?eventCatalogue().find(item=>item.id===eventId):null,title=record?.title||'',date=record?.event_date||'',list=eventActivities(record||{table_keys:{}});document.querySelector('#eventEditorModal')?.remove();document.body.insertAdjacentHTML('beforeend',`<div class="modal-bg" id="eventEditorModal"><section class="modal event-editor-modal"><p class="eyebrow">EVENT MANAGEMENT</p><h2>${record?'Edit Event and Activities':'Add Event'}</h2><label class="field"><b>Event name</b><small>The name shown in the Event Management directory.</small><input id="eventRecordTitle" value="${esc(title)}" autocomplete="off"></label><label class="field"><b>Date of event</b><small>Used in the directory and event records.</small><input id="eventRecordDate" type="date" value="${esc(date)}"></label>${record?`<section class="event-activity-editor"><header><b>Activities / contests</b><small>Rename, reorder, or open an existing activity.</small></header><div class="event-activity-rows">${list.length?list.map(([key,t],i)=>`<div class="event-activity-row"><span>${i+1}</span><input data-event-activity-title="${key}" value="${esc(t.title||'')}" aria-label="Activity name" autocomplete="off"><button type="button" data-a="event-activity-move:${record.id}:${key}:up" ${i?'':'disabled'}>↑</button><button type="button" data-a="event-activity-move:${record.id}:${key}:down" ${i<list.length-1?'':'disabled'}>↓</button><button type="button" data-a="event-open-activity:${key}">Open</button></div>`).join(''):'<p class="empty">No activities have been added yet. Use Add Activity / Contest in the event workspace.</p>'}</div></section>`:''}<footer>${btn('Cancel','close-event-editor')}${btn(record?'Save Event Changes':'Create Event',record?`save-event-record:${record.id}`:'create-event-record','primary')}</footer></section></div>`);setTimeout(()=>$('#eventRecordTitle')?.focus(),0)};
tableModal = function(){const key=LETTERS.map(letter=>`table_${letter}`).find(candidate=>!S.data.tables?.[candidate]);if(!key)return notice('Maximum of 10 event tables reached.');document.querySelector('#tableModal')?.remove();document.body.insertAdjacentHTML('beforeend',`<div class="modal-bg" id="tableModal"><section class="modal add-event-modal interactive-add-event"><p class="eyebrow">${label(key)} · EVENT MANAGEMENT</p><h2>Add Event Table</h2><label class="field"><b>Event table name</b><small>Name the event judges will score.</small><input id="newTableTitle" autocomplete="off"></label><section class="quick-setup"><header><b>1. Judges</b><small>Set the number of private judge QR terminals.</small></header><input id="newTableJudgeCount" type="number" min="1" max="9" value="${count()}" inputmode="numeric"></section><section class="quick-setup"><header><b>2. Teams</b><small>Add competing teams and set the performance sequence.</small></header><div id="newTableTeamRows" class="quick-rows"></div><button type="button" class="secondary" data-a="new-table-add-team">+ Add Team</button></section><section class="quick-setup"><header><b>3. Criteria</b><small>Add scoring categories totalling exactly 100 points.</small></header><div id="newTableCriteriaRows" class="quick-rows"></div><button type="button" class="secondary" data-a="new-table-add-criterion">+ Add Criterion</button><p id="newTableCriteriaTotal" class="criteria-status">0 / 100 points</p></section><footer>${btn('Cancel','close-table-modal')}${btn(`Create ${label(key)}`,`create-event-table:${key}`,'primary')}</footer></section></div>`);window.eventTableDraft={criteria:[],teams:[]};appendEventDraftTeam();appendEventDraftCriterion();setTimeout(()=>$('#newTableTitle')?.focus(),0)};
editor = function(t){const ts=teams(t),cs=criteria(t),total=criteriaTotal(t),remaining=Math.max(0,100-total),over=total>100,jc=tableJudgeCount(t);return `<section class="page table-inspection ordered-event-workspace">${pageHeader('EVENT MANAGEMENT',esc(t.title),btn('← Event Management','tables'))}<section class="setup-flow"><span>1. JUDGES</span><i></i><span>2. TEAMS</span><i></i><span>3. CRITERIA</span></section><section class="panel qr-section setup-step judges-step"><header class="top"><div><p class="eyebrow">STEP 1 · JUDGES</p><h2>Judge terminals and QR access</h2><p>Set judge count before team and criteria setup.</p></div><div class="judge-count-control"><label>Judge count<input data-event-judge-count type="number" min="1" max="9" value="${jc}" inputmode="numeric"></label>${btn('Reset Judge Sessions','confirm-reset-sessions','danger')}</div></header><div class="judge-links">${links()}</div></section><section class="panel configuration-card setup-step teams-step"><header class="config-card-header"><span class="module-icon">♙</span><div><p class="eyebrow">STEP 2 · TEAMS</p><h2>Independent Team List</h2><p>Set the competition roster and performance order.</p></div><div class="team-tools">${btn('Random Shuffle',`shuffle-team-order:${S.key}`,'secondary')}${btn('+ Add Team','addt')}</div></header><div class="config-column-labels teams-labels"><span>TEAM NAME</span><span>ORDER</span><span></span></div><div class="rows team-rows">${ts.map((x,i)=>`<div class="row"><input data-n="${x.id}" value="${esc(x.name)}"><span class="position-label">${i+1}</span><button data-a="confirm-delt:${x.id}">×</button></div>`).join('')}</div></section><section class="panel configuration-card setup-step criteria-step"><header class="config-card-header"><span class="module-icon">✦</span><div><p class="eyebrow">STEP 3 · CRITERIA</p><h2>Title and Criteria</h2><p>Set categories totalling exactly 100 points.</p></div></header><label class="field">Event title<input data-t="title" value="${esc(t.title)}"></label><div class="criteria-meter"><div><span>POINT ALLOCATION</span><b>${total} / 100 PTS</b></div><i><em style="width:${Math.min(100,total)}%"></em></i></div>${over?`<p class="criteria-warning">Criteria total is ${total}/100. Reduce it before judges can save scores.</p>`:`<p class="criteria-status">${remaining} points remaining</p>`}<div class="config-column-labels"><span>CRITERION NAME</span><span>WEIGHT / PTS</span><span></span></div><div class="rows criteria-rows">${cs.map(c=>`<div class="row"><input data-c="${c.id}" value="${esc(c.name)}"><input data-m="${c.id}" type="number" min="0" max="100" value="${c.max}"><button data-a="confirm-delc:${c.id}">×</button></div>`).join('')}</div>${btn('+ Add Criterion','addc')}</section><section class="panel score-summary"><header class="top"><div><p class="eyebrow">LIVE SCORE SUMMARY</p><h2>${esc(t.title)}</h2><p>Event judging progress</p></div><div class="table-control-actions">${btn(`Reveal Results for ${esc(t.title)}`,`archive-reveal:${S.key}`,'primary')}${btn('Trigger Podium Ceremony',`podium-start:${S.key}`,'secondary')}${btn('Delete Scores','confirm-wipe-table-scores-v2','danger')}</div></header>${matrix(t)}</section></section>`;};
/* Final activity workspace refinement: table first, judge links second. */
/*
function activityStatus(t,id){const scores=Object.values(t?.scores||{}).map(group=>group?.[id]).filter(Boolean);if(scores.some(x=>x?.locked))return['Submitted / Locked','locked'];if(scores.some(x=>x?.saved))return['Scored','scored'];const active=Object.values(t?.judge_activity||{}).some(x=>x?.team_id===id&&x?.status==='Scoring / In-Progress');return[active?'In progress':'Not scored',active?'progress':'waiting']}
function activityTableView(t){const judges=Array.from({length:tableJudgeCount(t)},(_,i)=>i+1),members=teams(t);if(!members.length)return'<p class="empty">No teams have been added yet. Use Edit activity to add teams and set the performance order.</p>';const rows=members.map((member,index)=>{const scores=judges.map(j=>t.scores?.[`judge_${j}`]?.[member.id]),saved=scores.filter(x=>x?.saved||x?.locked),average=saved.length?saved.reduce((sum,x)=>sum+(Number(x.total)||0),0)/saved.length:null,[status,state]=activityStatus(t,member.id);return`<tr><td><strong>#${index+1}</strong></td><td><strong>${esc(member.name)}</strong></td>${scores.map(x=>`<td>${x?.saved||x?.locked?Number(x.total||0).toFixed(2):'—'}</td>`).join('')}<td>${average===null?'—':`<strong>${average.toFixed(2)}</strong>`}</td><td><span class="activity-status-chip ${state}">${status}</span></td></tr>`}).join('');return`<div class="activity-table-wrap"><table class="score activity-score-table"><thead><tr><th>ORDER</th><th>TEAM</th>${judges.map(j=>`<th>JUDGE ${j}</th>`).join('')}<th>AVERAGE</th><th>STATUS</th></tr></thead><tbody>${rows}</tbody></table></div>`}
editor=function(t){return`<section class="page table-inspection activity-workspace">${pageHeader('ACTIVITY VIEW',esc(t.title),btn('← Event Management','tables'))}<section class="panel activity-table-section">${activityTableView(t)}</section><section class="panel activity-judge-links"><div class="judge-links">${links()}</div></section></section>`};
function renderActivityDraft(){const box=$('#activityTeamRows'),draft=window.activityDraft;if(!box||!draft)return;box.innerHTML=draft.teams.map((team,i)=>`<div class="quick-row team"><span>#${i+1}</span><input data-activity-team="${team.id}" value="${esc(team.name)}" placeholder="Team name" autocomplete="off"><b class="order-label"></b><button type="button" data-a="activity-team-up:${team.id}" ${i?'':'disabled'}>↑</button><button type="button" data-a="activity-team-down:${team.id}" ${i<draft.teams.length-1?'':'disabled'}>↓</button><button type="button" data-a="activity-team-remove:${team.id}">×</button></div>`).join('')}
function shuffleActivityDraft(){const draft=window.activityDraft;if(!draft||draft.teams.length<2)return notice('Add at least two teams before shuffling.');for(let i=draft.teams.length-1;i>0;i-=1){const j=Math.floor(Math.random()*(i+1));[draft.teams[i],draft.teams[j]]=[draft.teams[j],draft.teams[i]]}renderActivityDraft()}
activityModal=function(eventId){const key=LETTERS.map(letter=>`table_${letter}`).find(candidate=>!S.data.tables?.[candidate]);if(!key)return notice('Maximum of 10 event activities reached.');window.activityDraft={teams:[{id:`team_${Date.now()}_1`,name:''}]};document.querySelector('#eventActivityModal')?.remove();document.body.insertAdjacentHTML('beforeend',`<div class="modal-bg" id="eventActivityModal"><section class="modal event-editor-modal activity-editor-modal"><p class="eyebrow">EVENT MANAGEMENT</p><h2>Add Activity / Contest</h2><label class="field"><b>Activity or contest name</b><input id="newActivityTitle" placeholder="Example: Dance Competition" autocomplete="off"></label><label class="field"><b>Judge count</b><input id="newActivityJudges" type="number" min="1" max="9" value="${count()}" inputmode="numeric"></label><section class="manage-team-order"><header><div><b>Manage Team Order</b><small>Arrange the performance sequence from first to last.</small></div>${btn('Shuffle Team','shuffle-activity-draft','secondary')}</header><div id="activityTeamRows" class="quick-rows"></div><button type="button" class="secondary" data-a="activity-team-add">+ Add Team</button></section><footer>${btn('Cancel','close-activity-modal')}${btn('Create Activity',`create-event-activity:${eventId}:${key}`,'primary')}</footer></section></div>`);renderActivityDraft();setTimeout(()=>$('#newActivityTitle')?.focus(),0)};
function activityEditModal(key){const t=S.data.tables?.[key];if(!t)return notice('Activity unavailable.');window.activityDraft={key,teams:teams(t).map(x=>({id:x.id,name:x.name}))};document.querySelector('#activityEditModal')?.remove();document.body.insertAdjacentHTML('beforeend',`<div class="modal-bg" id="activityEditModal"><section class="modal event-editor-modal activity-editor-modal"><p class="eyebrow">EDIT ACTIVITY</p><h2>${esc(t.title||'Activity')}</h2><label class="field"><b>Activity or contest name</b><input id="editActivityTitle" value="${esc(t.title||'')}" autocomplete="off"></label><label class="field"><b>Judge count</b><input id="editActivityJudges" type="number" min="1" max="9" value="${tableJudgeCount(t)}"></label><section class="manage-team-order"><header><div><b>Manage Team Order</b><small>Use the labels to confirm who performs first and last.</small></div>${btn('Shuffle Team','shuffle-activity-edit','secondary')}</header><div id="activityTeamRows" class="quick-rows"></div><button type="button" class="secondary" data-a="activity-team-add">+ Add Team</button></section><footer>${btn('Cancel','close-activity-edit')}${btn('Save Activity Changes',`save-activity:${key}`,'primary')}</footer></section></div>`);renderActivityDraft()}
eventWorkspace=function(record){const activities=eventActivities(record),dateText=record.event_date?new Date(`${record.event_date}T00:00:00`).toLocaleDateString(undefined,{year:'numeric',month:'long',day:'numeric'}):'Date not set',cards=activities.length?`<section class="table-grid table-overview-grid">${activities.map(([key,t])=>`<article class="table-overview-card"><header><span class="table-badge">${label(key)}</span><span class="table-status">● ACTIVE</span></header><div class="table-overview-body"><h2>${esc(t.title||'Untitled activity')}</h2><p>${teams(t).length} teams <i>•</i> ${tableJudgeCount(t)} judges</p></div><footer>${btn('Open activity',`inspect-table:${key}`,'secondary')}${btn('Live stage',`stage:${key}`,'primary')}</footer></article>`).join('')}</section>`:'<section class="empty">No activities yet. Add an activity to begin event setup.</section>`;return`<section class="page tables-overview-page event-workspace-page">${pageHeader(esc(record.title||'EVENT MANAGEMENT'),`Event date: ${esc(dateText)} · ${activities.length} ${activities.length===1?'activity':'activities'}`,`${btn('← All Events','event-overview','secondary')}${btn('+ Add Activity / Contest',`add-event-activity:${record.id}`,'primary')}`)}${cards}</section>`};
document.addEventListener('input',event=>{const target=event.target,draft=window.activityDraft,id=target.dataset?.activityTeam;if(draft&&id){const team=draft.teams.find(x=>x.id===id);if(team)team.name=target.value}},true);
document.addEventListener('click',async event=>{const action=event.target.closest('[data-a]')?.dataset.a,draft=window.activityDraft;if(!action)return;if(action==='shuffle-activity-draft'||action==='shuffle-activity-edit'){event.preventDefault();event.stopImmediatePropagation();return shuffleActivityDraft()}if(action==='activity-team-add'){event.preventDefault();if(draft){draft.teams.push({id:`team_${Date.now()}_${draft.teams.length+1}`,name:''});renderActivityDraft()}return}if(action.startsWith('activity-team-remove:')){event.preventDefault();if(draft){draft.teams=draft.teams.filter(x=>x.id!==action.slice(20));renderActivityDraft()}return}if(action.startsWith('activity-team-up:')||action.startsWith('activity-team-down:')){event.preventDefault();if(draft){const id=action.slice(action.lastIndexOf(':')+1),i=draft.teams.findIndex(x=>x.id===id),next=action.startsWith('activity-team-up:')?i-1:i+1;if(i>=0&&draft.teams[next])[draft.teams[i],draft.teams[next]]=[draft.teams[next],draft.teams[i]];renderActivityDraft()}return}if(action.startsWith('edit-activity:')){event.preventDefault();event.stopImmediatePropagation();return activityEditModal(action.slice(14))}if(action==='close-activity-edit'){event.preventDefault();window.activityDraft=null;return document.querySelector('#activityEditModal')?.remove()}if(action.startsWith('save-activity:')){event.preventDefault();event.stopImmediatePropagation();const key=action.slice(15),title=$('#editActivityTitle')?.value.trim();if(!title)return notice('Enter an activity name.');if(!draft?.teams?.length||draft.teams.some(x=>!x.name.trim()))return notice('Add a name for every team.');const teamsData=Object.fromEntries(draft.teams.map((x,i)=>[x.id,{name:x.name.trim(),order:i+1}])),judgeCount=Math.max(1,Math.min(9,Number($('#editActivityJudges')?.value)||1));await patch({[`tables/${key}/title`]:title,[`tables/${key}/judge_count`]:judgeCount,[`tables/${key}/teams`]:teamsData,[`tables/${key}/updated_at`]:Date.now()});window.activityDraft=null;document.querySelector('#activityEditModal')?.remove();return notice('Activity and team order saved.')}},true);
*/

function activityStatus(t,id){const scores=Object.values(t?.scores||{}).map(group=>group?.[id]).filter(Boolean);if(scores.some(x=>x?.locked))return['Submitted / Locked','locked'];if(scores.some(x=>x?.saved))return['Scored','scored'];return['Not scored','waiting']}
function activityTableView(t){const judges=Array.from({length:tableJudgeCount(t)},(_,i)=>i+1),members=teams(t);const rows=members.map((m,i)=>{const scores=judges.map(j=>t.scores?.['judge_'+j]?.[m.id]),saved=scores.filter(x=>x?.saved||x?.locked),avg=saved.length?saved.reduce((s,x)=>s+(Number(x.total)||0),0)/saved.length:null,[status,state]=activityStatus(t,m.id);return '<tr><td><strong>#'+(i+1)+'</strong></td><td><strong>'+esc(m.name)+'</strong></td>'+scores.map(x=>'<td>'+(x?.saved||x?.locked?Number(x.total||0).toFixed(2):'—')+'</td>').join('')+'<td>'+(avg===null?'—':'<strong>'+avg.toFixed(2)+'</strong>')+'</td><td><span class="activity-status-chip '+state+'">'+status+'</span></td></tr>'}).join('');return members.length?'<div class="activity-table-wrap"><table class="score activity-score-table"><thead><tr><th>ORDER</th><th>TEAM</th>'+judges.map(j=>'<th>JUDGE '+j+'</th>').join('')+'<th>AVERAGE</th><th>STATUS</th></tr></thead><tbody>'+rows+'</tbody></table></div>':'<p class="empty">No teams have been added yet. Use Edit activity to add teams and set the performance order.</p>'}
editor=function(t){return '<section class="page table-inspection activity-workspace">'+pageHeader('ACTIVITY VIEW',esc(t.title),btn('← Event Management','tables'))+'<section class="panel activity-table-section">'+activityTableView(t)+'</section><section class="panel activity-judge-links"><div class="judge-links">'+links()+'</div></section></section>'};
eventWorkspace=function(record){const activities=eventActivities(record),cards=activities.length?'<section class="table-grid table-overview-grid">'+activities.map(([key,t])=>'<article class="table-overview-card"><header><span class="table-badge">'+label(key)+'</span><span class="table-status">● ACTIVE</span></header><div class="table-overview-body"><h2>'+esc(t.title||'Untitled activity')+'</h2><p>'+teams(t).length+' teams · '+tableJudgeCount(t)+' judges</p></div><footer>'+btn('Open activity','inspect-table:'+key,'secondary')+btn('Live stage','stage:'+key,'primary')+btn('Delete activity','archive-delete-table:'+key,'danger')+'</footer></article>').join('')+'</section>':'<section class="empty">No activities yet. Add an activity to begin event setup.</section>';return '<section class="page tables-overview-page event-workspace-page">'+pageHeader(esc(record.title||'EVENT MANAGEMENT'),'Event activities',btn('← All Events','event-overview','secondary')+btn('+ Add Activity / Contest','add-event-activity:'+record.id,'primary'))+cards+'</section>'};
/* Requested Fisher–Yates team shuffle. Existing field names and Firebase paths remain unchanged. */
function shuffleTeam(list=window.activityDraft?.teams||window.eventTableDraft?.teams||[]){if(!Array.isArray(list)||list.length<2)return list;for(let i=list.length-1;i>0;i-=1){const j=Math.floor(Math.random()*(i+1));[list[i],list[j]]=[list[j],list[i]]}return list}
const previousTableModal=tableModal;
tableModal=function(){previousTableModal();const teamBox=$('#newTableTeamRows'),teamPanel=teamBox?.closest('.quick-setup');if(!teamBox||!teamPanel)return;const heading=teamPanel.querySelector('header b'),description=teamPanel.querySelector('header small');if(heading)heading.textContent='Manage Team Order';if(description)description.textContent='Arrange the performance sequence from first to last.';teamPanel.querySelector('header')?.insertAdjacentHTML('beforeend','<button type="button" class="secondary" data-a="new-table-shuffle-team">Shuffle Team</button>')};
const previousRenderEventDraft=renderEventDraft;
renderEventDraft=function(){previousRenderEventDraft();const rows=[...document.querySelectorAll('#newTableTeamRows .quick-row.team')];rows.forEach((row,index)=>{const marker=row.querySelector('span');if(marker)marker.textContent='#'+(index+1)})};
shuffleActivityDraft=function(){const draft=window.activityDraft;if(!draft||draft.teams.length<2)return notice('Add at least two teams before shuffling.');shuffleTeam(draft.teams);renderActivityDraft()};
document.addEventListener('click',event=>{if(event.target.closest('[data-a="new-table-shuffle-team"]')){event.preventDefault();shuffleTeam(window.eventTableDraft?.teams||[]);renderEventDraft()}},true);
function renderActivityDraft(){const box=$('#activityTeamRows'),draft=window.activityDraft;if(!box||!draft)return;box.innerHTML=draft.teams.map((team,i)=>'<div class="quick-row team"><span>#'+(i+1)+'</span><input data-activity-team="'+team.id+'" value="'+esc(team.name)+'" placeholder="Team name"><b class="order-label"></b><button data-a="activity-team-up:'+team.id+'" '+(i?'':'disabled')+'>↑</button><button data-a="activity-team-down:'+team.id+'" '+(i<draft.teams.length-1?'':'disabled')+'>↓</button><button data-a="activity-team-remove:'+team.id+'">×</button></div>').join('')}
function shuffleActivityDraft(){const d=window.activityDraft;if(!d||d.teams.length<2)return notice('Add at least two teams before shuffling.');for(let i=d.teams.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[d.teams[i],d.teams[j]]=[d.teams[j],d.teams[i]]}renderActivityDraft()}
activityModal=function(eventId){const key=LETTERS.map(x=>'table_'+x).find(x=>!S.data.tables?.[x]);if(!key)return notice('Maximum of 10 event activities reached.');window.activityDraft={teams:[]};document.body.insertAdjacentHTML('beforeend','<div class="modal-bg" id="eventActivityModal"><section class="modal event-editor-modal activity-editor-modal"><p class="eyebrow">EVENT MANAGEMENT</p><h2>Add Activity / Contest</h2><label class="field"><b>Activity or contest name</b><input id="newActivityTitle" placeholder="Example: Dance Competition"></label><label class="field"><b>Judge count</b><input id="newActivityJudges" type="number" min="1" max="9" value="'+count()+'"></label><section class="manage-team-order"><header><div><b>Manage Team Order</b><small>Arrange the performance sequence from first to last.</small></div>'+btn('Shuffle Team','shuffle-activity-draft','secondary')+'</header><div id="activityTeamRows" class="quick-rows"></div><button class="secondary" data-a="activity-team-add">+ Add Team</button></section><footer>'+btn('Cancel','close-activity-modal')+btn('Create Activity','create-event-activity:'+eventId+':'+key,'primary')+'</footer></section></div>');window.activityDraft.teams.push({id:'team_'+Date.now(),name:''});renderActivityDraft()};
function activityEditModal(key){const t=S.data.tables?.[key];if(!t)return notice('Activity unavailable.');window.activityDraft={key,teams:teams(t).map(x=>({id:x.id,name:x.name}))};document.body.insertAdjacentHTML('beforeend','<div class="modal-bg" id="activityEditModal"><section class="modal event-editor-modal activity-editor-modal"><p class="eyebrow">EDIT ACTIVITY</p><h2>'+esc(t.title||'Activity')+'</h2><label class="field"><b>Activity or contest name</b><input id="editActivityTitle" value="'+esc(t.title||'')+'"></label><label class="field"><b>Judge count</b><input id="editActivityJudges" type="number" min="1" max="9" value="'+tableJudgeCount(t)+'"></label><section class="manage-team-order"><header><div><b>Manage Team Order</b><small>Confirm who performs first and last.</small></div>'+btn('Shuffle Team','shuffle-activity-edit','secondary')+'</header><div id="activityTeamRows" class="quick-rows"></div><button class="secondary" data-a="activity-team-add">+ Add Team</button></section><footer>'+btn('Cancel','close-activity-edit')+btn('Save Activity Changes','save-activity:'+key,'primary')+'</footer></section></div>');renderActivityDraft()}
document.addEventListener('input',e=>{const d=window.activityDraft,id=e.target.dataset?.activityTeam;if(d&&id){const t=d.teams.find(x=>x.id===id);if(t)t.name=e.target.value}},true);
document.addEventListener('click',async e=>{const a=e.target.closest('[data-a]')?.dataset.a,d=window.activityDraft;if(!a)return;if(a==='shuffle-activity-draft'||a==='shuffle-activity-edit'){e.preventDefault();e.stopImmediatePropagation();return shuffleActivityDraft()}if(a==='activity-team-add'){e.preventDefault();d?.teams.push({id:'team_'+Date.now()+'_'+(d.teams.length+1),name:''});return renderActivityDraft()}if(a.startsWith('activity-team-remove:')){e.preventDefault();if(d)d.teams=d.teams.filter(x=>x.id!==a.slice(20));return renderActivityDraft()}if(a.startsWith('activity-team-up:')||a.startsWith('activity-team-down:')){e.preventDefault();if(d){const id=a.slice(a.lastIndexOf(':')+1),i=d.teams.findIndex(x=>x.id===id),n=a.startsWith('activity-team-up:')?i-1:i+1;if(i>=0&&d.teams[n])[d.teams[i],d.teams[n]]=[d.teams[n],d.teams[i]];renderActivityDraft()}return}if(a.startsWith('edit-activity:')){e.preventDefault();e.stopImmediatePropagation();return activityEditModal(a.slice(14))}if(a==='close-activity-edit'){e.preventDefault();window.activityDraft=null;return $('#activityEditModal')?.remove()}if(a.startsWith('save-activity:')){e.preventDefault();e.stopImmediatePropagation();const key=a.slice(15),title=$('#editActivityTitle')?.value.trim();if(!title||!d?.teams?.length||d.teams.some(x=>!x.name.trim()))return notice('Enter a name and complete every team.');const data=Object.fromEntries(d.teams.map((x,i)=>[x.id,{name:x.name.trim(),order:i+1}]));await patch({['tables/'+key+'/title']:title,['tables/'+key+'/judge_count']:Math.max(1,Math.min(9,Number($('#editActivityJudges')?.value)||1)),['tables/'+key+'/teams']:data});window.activityDraft=null;$('#activityEditModal')?.remove();return notice('Activity and team order saved.')}},true);

/* Event Management refinement: keep the row Edit button as the only edit control. */
function activeFeedEvent() {
    const records = eventCatalogue();
    const storedId = localStorage.getItem('activeEventId') || S.activeFeedEventId;
    return records.find(record => record.id === q.get('event')) || records.find(record => record.id === storedId) || records[0] || null;
}

function activeFeedTables(record) {
    return record ? eventActivities(record) : tableList();
}

function scopedTeamFeedMarkup(record) {
    const entries = activeFeedTables(record);
    if (!entries.length) return '<p class="empty">No activities are available for this event.</p>';
    return entries.map(([key, tableData]) => {
        const slots = Array.from({ length: tableJudgeCount(tableData) }, (_, index) => index + 1);
        const activities = slots.map(judge => tableData.judge_activity?.['judge_' + judge] || {});
        const activeId = activities.find(item => item.status === 'Scoring / In-Progress')?.team_id || activities.find(item => item.team_id)?.team_id;
        const activeTeam = teams(tableData).find(team => team.id === activeId);
        const complete = activities.filter((activity, index) => Object.values(tableData.scores?.['judge_' + (index + 1)] || {}).some(score => score?.locked)).length;
        return `<article class="live-table-feed-card" data-feed-table="${esc(key)}"><header><span>${label(key)}</span><b>${esc(tableData.title || 'Untitled activity')}</b><strong>${complete}/${slots.length} locked</strong></header><p><strong>Now evaluating:</strong> ${esc(activeTeam?.name || 'Waiting for a judge')}</p><div class="live-progress"><i style="width:${slots.length ? (complete / slots.length) * 100 : 0}%"></i></div><small>Teams: ${teams(tableData).map(team => esc(team.name)).join(' · ') || 'No teams added'}</small></article>`;
    }).join('');
}

function syncScopedTeamFeed() {
    if (S.page !== 'dashboard') return;
    const feed = document.querySelector('.live-table-feed'), record = activeFeedEvent();
    if (!feed || !record) return;
    S.activeFeedEventId = record.id;
    const panel = feed.closest('.dashboard-data-panel'), heading = panel?.querySelector('h2');
    if (heading) heading.textContent = 'Team Activity Feed';
    if (panel && !panel.querySelector('.active-feed-event-name')) {
        const note = document.createElement('p');
        note.className = 'active-feed-event-name';
        note.dataset.feedEvent = record.id;
        note.textContent = 'Active event: ' + (record.title || 'Untitled event');
        heading?.after(note);
    } else if (panel?.querySelector('.active-feed-event-name')) {
        const note = panel.querySelector('.active-feed-event-name');
        note.dataset.feedEvent = record.id;
        note.textContent = 'Active event: ' + (record.title || 'Untitled event');
    }
    feed.innerHTML = scopedTeamFeedMarkup(record);
    if (S.db && S.api && S.feedEventNodeId !== record.id) {
        if (typeof S.feedUnsubscribe === 'function') S.feedUnsubscribe();
        S.feedEventNodeId = record.id;
        S.feedUnsubscribe = S.api.onValue(S.api.ref(S.db, `${ROOT}/event_catalog/${record.id}`), () => {
            const current = activeFeedEvent();
            if (current) {
                const liveFeed = document.querySelector('.live-table-feed');
                if (liveFeed) liveFeed.innerHTML = scopedTeamFeedMarkup(current);
            }
        });
    }
}

const baseEventManagementRender = render;
const baseEventManagementUrl = eventManagementUrl;
eventManagementUrl = function activeEventManagementUrl(eventId = '') {
    if (eventId) localStorage.setItem('activeEventId', eventId);
    return baseEventManagementUrl(eventId);
};
render = function eventManagementRender() {
    baseEventManagementRender();
    document.querySelectorAll('.dashboard-page .top .status').forEach(status => status.remove());
    syncScopedTeamFeed();
};

/* Final activity controls and clean judge cards. */
links = function cleanJudgeLinks() {
    return sessionList(table()).map(session => {
        const live = activityMeta(table(), session.judge);
        return `<article class="link session-card status-${live.state}"><header><div><b>Judge ${session.judge}</b></div><small class="session-badge"><i class="status-dot"></i>${session.locked ? 'SESSION LOCKED' : 'READY FOR SCAN'}</small></header><div class="qr" id="qr${session.judge}"></div><strong class="judge-live-status">${live.label}</strong><p class="session-detail">${session.locked && session.timestamp ? `Claimed ${new Date(session.timestamp).toLocaleString()}` : 'No device has claimed this QR code.'}</p><footer>${btn('Copy link', `copy:${session.judge}`)}${session.locked ? btn('Reset session', `confirm-wipe-judge:${session.judge}`, 'danger') : ''}<a class="primary" href="${esc(judgeUrl(S.key, session.judge))}" target="_blank" rel="noopener">Open terminal ↗</a></footer></article>`;
    }).join('');
};

editor = function streamlinedActivityEditor(tableData) {
    return `<section class="page table-inspection activity-workspace">${pageHeader('ACTIVITY VIEW', esc(tableData.title), btn('← Event Management', 'tables'))}<section class="activity-control-bar"><div><p class="eyebrow">ACTIVITY CONTROLS</p><strong>Manage live results for this activity.</strong></div><div class="activity-control-actions">${btn('Reveal Score', `reveal-scores:${S.key}`, 'primary')}${btn('Show Podium', `podium-start:${S.key}`, 'secondary')}${btn('Reset Table', 'confirm-wipe-table-scores-v2', 'danger')}</div></section><section class="panel activity-table-section">${activityTableView(tableData)}</section><section class="panel activity-judge-links"><div class="judge-links">${links()}</div></section></section>`;
};

/* Final Judge POV: preserve the existing audit layout and add only cascading selectors. */
function judgePovEventSelection() {
    const records = eventCatalogue();
    const requested = q.get('judgeEvent') || localStorage.getItem('judgePovEventId') || '';
    return records.find(record => record.id === requested) || records[0] || null;
}

function judgePovActivitySelection(eventRecord) {
    const activities = eventActivities(eventRecord);
    const requested = q.get('judgeActivity') || localStorage.getItem('judgePovActivityId') || activities[0]?.[0] || 'all';
    return requested === 'all' ? ['all', null] : activities.find(([key]) => key === requested) || activities[0] || null;
}

function judgePovLiveBind(activityKey) {
    if (!S.db || !S.api || !activityKey || activityKey === 'all' || S.judgePovActivityNode === activityKey) return;
    if (typeof S.judgePovUnsubscribe === 'function') S.judgePovUnsubscribe();
    S.judgePovActivityNode = activityKey;
    S.judgePovUnsubscribe = S.api.onValue(S.api.ref(S.db, `${ROOT}/tables/${activityKey}`), snapshot => {
        const live = snapshot.val();
        if (!live || !S.data.tables) return;
        S.data.tables[activityKey] = live;
        if (q.get('mode') === 'judge-pov') render();
    });
}

observer = function scopedJudgePov() {
    const eventRecord = judgePovEventSelection();
    const selectedActivity = judgePovActivitySelection(eventRecord);
    const activityKey = selectedActivity?.[0] || 'all';
    const tableData = selectedActivity?.[1] || (activityKey !== 'all' ? S.data.tables?.[activityKey] : null);
    const events = eventCatalogue();
    const activities = eventActivities(eventRecord);
    const selectorBar = `<section class="judge-pov-selector-bar"><label>Select Event<select id="judgePovEventSelector"><option value="">Select Event</option>${events.map(item => `<option value="${esc(item.id)}" ${item.id === eventRecord?.id ? 'selected' : ''}>${esc(item.title || 'Event System')}</option>`).join('')}</select></label><label>Activity / Table<select id="judgePovActivitySelector" ${activities.length ? '' : 'disabled'}><option value="all" ${activityKey === 'all' ? 'selected' : ''}>All Activities / Tables</option>${activities.map(([key, item]) => `<option value="${esc(key)}" ${key === activityKey ? 'selected' : ''}>${esc(item.title || label(key))}</option>`).join('')}</select></label></section>`;
    const groups = activityKey === 'all' ? activities : (tableData ? [[activityKey, tableData]] : []);
    const auditGroups = groups.map(([key, data]) => {
        const teamList = teams(data), criterionList = criteria(data);
        const judges = Array.from({ length: count() }, (_, index) => {
            const judge = index + 1, judgeKey = `judge_${judge}`, session = sessionList(data).find(item => item.judge === judge), meta = activityMeta(data, judge), selectionKey = `${key}:${judge}`;
            const selectedId = teamList.some(team => team.id === S.observerSelection?.[selectionKey]) ? S.observerSelection[selectionKey] : meta.team?.id || teamList[0]?.id;
            const selected = teamList.find(team => team.id === selectedId) || teamList[0], saved = data.scores?.[judgeKey]?.[selected?.id], draft = data.draft_scores?.[judgeKey]?.[selected?.id];
            const state = observerRecordState(saved, draft, session?.locked), record = saved || (session?.locked && hasDraftValues(draft) ? draft : null), values = record?.values || {};
            const choices = teamList.map((team, teamIndex) => { const teamSaved = data.scores?.[judgeKey]?.[team.id], teamDraft = data.draft_scores?.[judgeKey]?.[team.id], teamState = observerRecordState(teamSaved, teamDraft, session?.locked), teamRecord = teamSaved || (session?.locked && hasDraftValues(teamDraft) ? teamDraft : null), tone = teamState === 'LOCKED' ? 'locked' : teamState === 'DRAFT SAVED' ? 'saved' : teamState === 'IN PROGRESS' ? 'progress' : 'new'; return `<button type="button" class="audit-team-card ${tone} ${team.id === selected?.id ? 'selected' : ''}" data-a="audit-team:${key}:${judge}:${team.id}"><small>TEAM ${teamIndex + 1}</small><b>${esc(team.name)}</b><span>${teamState}</span><strong>${teamRecord ? Number(teamRecord.total || 0).toFixed(2) : '—'}</strong></button>`; }).join('');
            const breakdown = criterionList.map(criterion => `<li><span>${esc(criterion.name)} <small>/ ${criterion.max}</small></span><output>${values[criterion.id] ?? '—'}</output></li>`).join('') || '<li><span>No criteria configured</span></li>';
            return `<article class="judge-audit-card ${meta.state}"><header><span class="judge-preview-id">J${judge}</span><div><small>JUDGE ${judge} TERMINAL</small><strong>${meta.label}</strong></div><i class="status-dot" aria-hidden="true"></i></header><nav class="audit-team-selector">${choices}</nav><section class="judge-audit-active"><div><span class="team-sequence">${selected ? `TEAM ${teamList.findIndex(team => team.id === selected.id) + 1} OF ${teamList.length}` : 'NO TEAM SELECTED'}</span><h3>${esc(selected?.name || 'Awaiting team')}</h3><p>${state}</p></div><ul class="audit-criteria">${breakdown}</ul><footer><span>Total awarded by Judge ${judge}</span><b>${record ? Number(record.total || 0).toFixed(2) : '—'}</b></footer></section><footer class="audit-readonly">🔒 Read-only Firebase audit view</footer></article>`;
        }).join('');
        return `<section class="judge-pov-table"><header><div><p class="eyebrow">${label(key)}</p><h2>${esc(data.title || 'Untitled table')}</h2></div><span>${count()} judge terminals · live audit</span></header><div class="judge-audit-grid">${judges}</div></section>`;
    }).join('');
    return `<section class="page judge-pov-page">${selectorBar}<header class="judge-pov-header"><p class="eyebrow">JUDGE POV</p><h1>Live score audit</h1><p>Draft information appears only while the matching Firebase judge session is active.</p></header>${auditGroups || '<section class="empty">Select an event and activity to view the live Judge POV.</section>'}</section>`;
};

document.addEventListener('change', event => {
    const target = event.target;
    if (target?.id !== 'judgePovEventSelector' && target?.id !== 'judgePovActivitySelector') return;
    const url = new URL(location.href);
    url.searchParams.set('mode', 'judge-pov');
    if (target.id === 'judgePovEventSelector') {
        localStorage.setItem('judgePovEventId', target.value);
        localStorage.removeItem('judgePovActivityId');
        url.searchParams.set('judgeEvent', target.value);
        url.searchParams.delete('judgeActivity');
    } else {
        localStorage.setItem('judgePovActivityId', target.value);
        url.searchParams.set('judgeActivity', target.value);
    }
    location.assign(url.href);
}, true);

const judgePovRender = render;
render = function finalJudgePovRender() {
    judgePovRender();
    document.querySelectorAll('.setup-flow').forEach(stepBar => stepBar.remove());
    const safeTitle = eventTitle();
    const headerTitle = document.querySelector('#headerEventTitle');
    if (headerTitle) headerTitle.textContent = safeTitle;
    if (q.get('mode') === 'judge-pov') judgePovLiveBind(judgePovActivitySelection(judgePovEventSelection())?.[0] || '');
};

setTimeout(() => {
    const headerTitle = document.querySelector('#headerEventTitle');
    if (headerTitle) headerTitle.textContent = eventTitle();
}, 0);

/* Event Winners: show the latest live result only after every judge completes. */
function allJudgesSubmitted(tableData) {
    const members = teams(tableData), judgeCount = tableJudgeCount(tableData);
    if (!members.length || !judgeCount) return false;
    return Array.from({ length: judgeCount }, (_, index) => {
        const scores = tableData?.scores?.[`judge_${index + 1}`] || {};
        const completedTeams = members.every(team => scores[team.id]?.saved || scores[team.id]?.locked);
        const submitted = Object.values(scores).some(score => score?.locked);
        return completedTeams && submitted;
    }).every(Boolean);
}

const originalAuditHistoryEntries = auditHistoryEntries;
auditHistoryEntries = function liveEventWinnerHistory() {
    const archived = originalAuditHistoryEntries().filter(snapshot => snapshot.live || snapshot.reason === 'deleted' || allJudgesSubmitted(snapshot.table));
    const archivedKeys = new Set(archived.map(snapshot => snapshot.source_table_key));
    const live = tableList().filter(([key, tableData]) => allJudgesSubmitted(tableData) && !archived.some(snapshot => snapshot.source_table_key === key && snapshot.live)).map(([key, tableData]) => ({
        id: `live_${key}`,
        source_table_key: key,
        reason: 'live_finalized',
        event_title: String(S.data.main_title || 'Event System'),
        table: JSON.parse(JSON.stringify(tableData)),
        rankings: tableRankings(tableData, true)
    }));
    return [...live, ...archived.filter(snapshot => !live.some(item => item.source_table_key === snapshot.source_table_key))];
};

/* Add Activity criteria editor: keep criteria in the same activity save operation. */
function renderActivityCriteriaDraft() {
    const box = $('#newActivityCriteriaRows'), draft = window.activityDraft;
    if (!box || !draft) return;
    box.innerHTML = (draft.criteria || []).map(item => `<div class="quick-row"><input data-activity-criterion-name="${item.id}" value="${esc(item.name)}" placeholder="Criterion name"><input data-activity-criterion-max="${item.id}" type="number" min="1" max="100" value="${item.max || ''}" placeholder="Points"><button type="button" data-a="activity-criterion-remove:${item.id}">×</button></div>`).join('');
}

function addActivityCriteriaEditor() {
    const modal = $('#eventActivityModal');
    if (!modal || modal.querySelector('#newActivityCriteriaRows')) return;
    window.activityDraft.criteria = [{ id: `criterion_${Date.now()}_1`, name: '', max: 0 }];
    const footer = modal.querySelector('footer');
    footer?.insertAdjacentHTML('beforebegin', `<section class="activity-criteria-editor"><header><b>Criteria</b><small>Add the scoring criteria for this activity.</small></header><div id="newActivityCriteriaRows" class="quick-rows"></div><button type="button" class="secondary" data-a="activity-criterion-add">+ Add Criterion</button><p id="newActivityCriteriaTotal" class="criteria-status">0 / 100 points</p></section>`);
    renderActivityCriteriaDraft();
}

const baseActivityModalWithOrder = activityModal;
activityModal = function activityModalWithCriteria(eventId) {
    baseActivityModalWithOrder(eventId);
    addActivityCriteriaEditor();
};

document.addEventListener('input', event => {
    const draft = window.activityDraft, target = event.target;
    if (!draft || !target?.dataset) return;
    const criterionId = target.dataset.activityCriterionName || target.dataset.activityCriterionMax;
    if (!criterionId || !draft.criteria) return;
    const criterion = draft.criteria.find(item => item.id === criterionId);
    if (!criterion) return;
    if (target.dataset.activityCriterionName) criterion.name = target.value;
    if (target.dataset.activityCriterionMax) criterion.max = Math.max(0, Math.min(100, Number(target.value) || 0));
    const total = draft.criteria.reduce((sum, item) => sum + (Number(item.max) || 0), 0);
    const totalBox = $('#newActivityCriteriaTotal');
    if (totalBox) { totalBox.textContent = `${total} / 100 points`; totalBox.classList.toggle('criteria-warning', total > 100); }
}, true);

document.addEventListener('click', event => {
    const action = event.target.closest('[data-a]')?.dataset.a, draft = window.activityDraft;
    if (!action || !draft) return;
    if (action === 'activity-criterion-add') {
        event.preventDefault();
        draft.criteria ||= [];
        draft.criteria.push({ id: `criterion_${Date.now()}_${draft.criteria.length + 1}`, name: '', max: 0 });
        return renderActivityCriteriaDraft();
    }
    if (action.startsWith('activity-criterion-remove:')) {
        event.preventDefault();
        draft.criteria = (draft.criteria || []).filter(item => item.id !== action.slice(26));
        return renderActivityCriteriaDraft();
    }
}, true);

const firebasePatchWithActivityCriteria = patch;
patch = async function patchActivityCriteria(values) {
    const draft = window.activityDraft;
    if (draft?.criteria) {
        const nextValues = { ...values };
        Object.entries(nextValues).forEach(([path, value]) => {
            if (!/^tables\/table_[A-J]$/.test(path) || !value || typeof value !== 'object') return;
            nextValues[path] = { ...value, criteria: Object.fromEntries((draft.criteria || []).filter(item => item.name.trim() && Number(item.max) > 0).map((item, index) => [item.id, { name: item.name.trim(), max: Number(item.max), order: index + 1 }])) };
        });
        return firebasePatchWithActivityCriteria(nextValues);
    }
    return firebasePatchWithActivityCriteria(values);
};

/* Keep team-order editing available in every table setup modal. */
const baseEventSetupModalWithTeamOrder = eventSetupModal;
eventSetupModal = function eventSetupModalWithTeamOrder(eventId = '', tableKey = '') {
    baseEventSetupModalWithTeamOrder(eventId, tableKey);
    const modal = $('#eventSetupModal');
    const teamBox = modal?.querySelector('#eventSetupTeams');
    const teamStep = teamBox?.closest('.event-setup-step');
    if (!modal || !teamBox || !teamStep) return;
    const heading = teamStep.querySelector('header b');
    const description = teamStep.querySelector('header small');
    if (heading) heading.textContent = 'Manage Team Order';
    if (description) description.textContent = 'Arrange the performance sequence from first to last.';
    modal.querySelector('[data-a="setup-add-team"]')?.remove();
    if (!modal.querySelector('[data-a="shuffle-event-setup-teams"]')) {
        teamBox.insertAdjacentHTML('afterend', '<div class="manage-team-order-actions"><button type="button" class="secondary" data-a="shuffle-event-setup-teams">Shuffle Team</button><button type="button" class="secondary" data-a="setup-add-team">+ Add Team</button></div>');
    }
};

/* Add the activity picker to the existing Event Management Edit modal. */
const baseEventEditorModalWithActivityPicker = eventEditorModal;
eventEditorModal = function eventEditorModalWithActivityPicker(eventId = '') {
    baseEventEditorModalWithActivityPicker(eventId);
    const modal = $('#eventEditorModal');
    const record = eventCatalogue().find(item => item.id === eventId);
    const activities = eventActivities(record || { table_keys: {} });
    const activitySection = modal?.querySelector('.event-activity-editor');
    if (!modal || !activitySection || !activities.length || modal.querySelector('#eventEditActivityPicker')) return;
    activitySection.insertAdjacentHTML('beforebegin', `<label class="field"><b>Select activity to edit</b><select id="eventEditActivityPicker"><option value="">Choose an activity</option>${activities.map(([key, item]) => `<option value="${esc(key)}">${esc(item.title || label(key))}</option>`).join('')}</select></label>`);
    modal.querySelector('#eventEditActivityPicker')?.addEventListener('change', event => {
        const input = modal.querySelector(`[data-event-activity-title="${event.target.value}"]`);
        input?.focus();
        input?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
};
