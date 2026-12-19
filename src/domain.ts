export type Locale='en-GB'|'zh-Hans';
export type Kind='word'|'sentence'|'task';
export type Question={id:string;kind:Kind;prompt:string;sourceIds?:string[];templateId?:string;referenceAnswer?:string;hint?:string;topic?:string;difficulty?:'easy'|'standard'|'challenge';updatedAt:string};
export type Bank={id:string;name:string;questions:Question[];boardInstructions?:string;createdAt:string;updatedAt:string};
export type Team={id:string;name:string;shape:'circle'|'cross'|'triangle'|'diamond'};
export type Mode='classic'|'challenge'|'collaborative';
export type WinRule={kind:'line';length:3|4|5}|{kind:'points'}|{kind:'collaborative';target:number};
export type Config={mode:Mode;size:3|4|5;teams:Team[];winRule:WinRule;allowQuestionReuse:boolean;secondsPerTurn?:number;seed:string};
export type Cell={id:string;ownerTeamId?:string;questionId:string;attempted:boolean};
export type BoardKind=Kind|'mixed';
export type Board={id:string;bankId:string;size:3|4|5;kind:BoardKind;instruction:string;cells:Cell[];contentSnapshot:Question[];seed:string};
export type Outcome='correct'|'incorrect'|'retry'|'skipped'|'skip';
export type Turn={turnId:string;teamId:string;cellId:string;questionId:string;outcome:Outcome;at:string};
export type Game={schemaVersion:number;id:string;bankId:string;bankSnapshot:Question[];config:Config;cells:Cell[];turns:Turn[];phase:'setup'|'active'|'paused'|'ended';currentTeamId:string;boardId:string;selectedCellId?:string;timerRemaining?:number;createdAt:string;updatedAt:string;instruction:string;winnerTeamId?:string|null;isDraw?:boolean;history?:Game[]};
export const ARTIFACTS=['Gridlock-Windows-x64-Setup.exe','Gridlock-macOS-arm64.dmg','Gridlock-macOS-x64.dmg','Gridlock-Linux-x64.AppImage','Gridlock-Linux-x64.deb','SHA256SUMS.txt'] as const;
export const uid=()=> (typeof globalThis.crypto!=='undefined'&&'randomUUID' in globalThis.crypto)?(globalThis.crypto as Crypto).randomUUID():'id-'+Math.random().toString(36).slice(2)+Date.now();
export function mulberry32(seedStr:string){let a=0;for(let i=0;i<seedStr.length;i++)a=(a*31+seedStr.charCodeAt(i))>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296}}
export function shuffle<T>(arr:T[],seed:string):T[]{const r=mulberry32(seed);const a=[...arr];for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
export function linesFor(size:number,len:number):number[][]{const lines:number[][]=[];const idx=(r:number,c:number)=>r*size+c;
 for(let r=0;r<size;r++)for(let c=0;c+len<=size;c++)lines.push(Array.from({length:len},(_,k)=>idx(r,c+k)));
 for(let c=0;c<size;c++)for(let r=0;r+len<=size;r++)lines.push(Array.from({length:len},(_,k)=>idx(r+k,c)));
 for(let r=0;r+len<=size;r++)for(let c=0;c+len<=size;c++)lines.push(Array.from({length:len},(_,k)=>idx(r+k,c+k)));
 for(let r=0;r+len<=size;r++)for(let c=len-1;c<size;c++)lines.push(Array.from({length:len},(_,k)=>idx(r+k,c-k)));
 return lines}
export function winner(game:{cells:Cell[];config:Config}):{winnerTeamId:string|null;isDraw:boolean}{
 const {size,teams,winRule,mode}=game.config;const cells=game.cells;
 const full=cells.every(c=>c.ownerTeamId);
 if(mode==='collaborative'&&winRule.kind==='collaborative'){const n=cells.filter(c=>c.ownerTeamId).length;return{winnerTeamId:n>=winRule.target?(teams[0]?.id??null):null,isDraw:false}}
 if(winRule.kind==='line'){for(const line of linesFor(size,winRule.length)){const owners=line.map(i=>cells[i]?.ownerTeamId);if(owners[0]&&owners.every(o=>o===owners[0]))return{winnerTeamId:owners[0]!,isDraw:false}}}
 if(winRule.kind==='points'&&full){let best: string|null=null,bestN=-1,tie=false;for(const t of teams){const n=cells.filter(c=>c.ownerTeamId===t.id).length;if(n>bestN){bestN=n;best=t.id;tie=false}else if(n===bestN)tie=true}return{winnerTeamId:tie?null:best,isDraw:tie}}
 return{winnerTeamId:null,isDraw:full&&(winRule.kind==='line')};
}
export function scores(game:Game){const m:Record<string,number>={};game.config.teams.forEach(t=>m[t.id]=0);game.cells.forEach(c=>{if(c.ownerTeamId)m[c.ownerTeamId]=(m[c.ownerTeamId]||0)+1});return m}
export function validateGame(game:Game):string[]{const e:string[]=[];const size=game.config.size;
 if(game.schemaVersion!==1)e.push('unsupported schemaVersion');
 if(game.cells.length!==size*size)e.push(`board must have ${size*size} cells`);
 const seen=new Set<string>();for(const c of game.cells){if(seen.has(c.id))e.push('duplicate cell id '+c.id);seen.add(c.id);if(!c.questionId)e.push('cell without questionId');if(c.ownerTeamId&&!game.config.teams.some(t=>t.id===c.ownerTeamId))e.push('cell owner not a team')}
 const ids=new Set(game.bankSnapshot.map(q=>q.id));for(const c of game.cells)if(!ids.has(c.questionId))e.push('cell question not in snapshot');
 if(!game.config.teams.some(t=>t.id===game.currentTeamId)&&game.phase==='active')e.push('current team invalid');
 if(game.phase==='ended'&&!game.winnerTeamId&&!game.isDraw)e.push('ended without winner/draw flag may be set only via explicit end');
 // duplicate content policy
 if(!game.config.allowQuestionReuse){const qs=game.cells.map(c=>c.questionId);if(new Set(qs).size!==qs.length)e.push('duplicate question content not permitted')}
 return e}
export function applyOutcome(game:Game,cellId:string,outcome:Outcome,now=new Date().toISOString()):Game{
 if(game.phase!=='active')throw new Error('Game is not active');
 const idx=game.cells.findIndex(c=>c.id===cellId);if(idx<0)throw new Error('Cell not found');
 const cell=game.cells[idx];if(cell.ownerTeamId)throw new Error('Cell already claimed');
 const snapshot:Game=JSON.parse(JSON.stringify(game));snapshot.history=[...(game.history||[]),snapshot].slice(-50);delete snapshot.history; // history stored on new game below
 const next:Game=JSON.parse(JSON.stringify(game));next.history=[...(game.history||[]),JSON.parse(JSON.stringify({...game,history:undefined}))].slice(-50);
 if(outcome==='correct')next.cells[idx].ownerTeamId=game.currentTeamId;
 next.cells[idx].attempted=true;
 const normOutcome:Outcome=outcome==='skip'?'skipped':outcome;
 next.turns=[...game.turns,{turnId:uid(),teamId:game.currentTeamId,cellId,questionId:cell.questionId,outcome:normOutcome,at:now}];
 next.updatedAt=now;
 if(outcome==='retry'){next.selectedCellId=cellId;next.phase='active';return next}
 next.selectedCellId=undefined;
 const order=game.config.teams.map(t=>t.id);const cur=order.indexOf(game.currentTeamId);next.currentTeamId=order[(cur+1)%order.length];
 const w=winner(next);next.winnerTeamId=w.winnerTeamId;next.isDraw=w.isDraw;
 if(w.winnerTeamId||w.isDraw)next.phase='ended';
 else if(next.cells.every(c=>c.ownerTeamId)){ // points mode decided in winner()
   if(next.config.winRule.kind==='points'){next.phase='ended'}}
 return next}
export function undo(game:Game):Game{if(!game.history?.length)throw new Error('Nothing to undo');const prev=game.history[game.history.length-1];const copy:Game=JSON.parse(JSON.stringify(prev));copy.history=game.history.slice(0,-1);return copy}
export function buildBoard(bank:Bank,size:3|4|5,kind:BoardKind,seed:string,opts:{allowReuse?:boolean;counts?:Partial<Record<Kind,number>>;instruction?:string;fixedOrder?:Question[]}={}):Board{
 const need=size*size;let chosen:Question[]=[];
 if(opts.fixedOrder){chosen=opts.fixedOrder.slice(0,need);if(chosen.length<need)throw new Error(`Shortfall: need ${need}, have ${chosen.length} (${need-chosen.length} missing)`)}
 else if(kind==='mixed'&&opts.counts){for(const k of['word','sentence','task']as Kind[]){const n=opts.counts[k]||0;const pool=shuffle(bank.questions.filter(q=>q.kind===k),seed+k);if(pool.length<n)throw new Error(`Shortfall for ${k}: need ${n}, have ${pool.length} (${n-pool.length} missing)`);chosen.push(...pool.slice(0,n))}chosen=shuffle(chosen,seed)}
 else{const pool=shuffle(bank.questions.filter(q=>q.kind===kind),seed);if(pool.length<need){if(!opts.allowReuse)throw new Error(`Shortfall: need ${need} distinct ${kind} items, have ${pool.length} (${need-pool.length} missing). Add content, choose a smaller board, or enable repeats.`);for(let i=0;chosen.length<need;i++)chosen.push(pool[i%pool.length])}else chosen=pool.slice(0,need)}
 if(chosen.some(q=>!q.prompt.trim()))throw new Error('Empty prompt');
 const snapshot:Question[]=JSON.parse(JSON.stringify(chosen));
 return{id:uid(),bankId:bank.id,size,kind,instruction:opts.instruction||bank.boardInstructions||'',seed,contentSnapshot:snapshot,cells:chosen.map((q,i)=>({id:'cell-'+i+'-'+q.id,questionId:q.id,attempted:false}))}}

export function templateTasks(words:string[]):Question[]{const out:Question[]=[];for(const w of words.filter(Boolean)){out.push({id:uid(),kind:'task',prompt:`Spell: ${w}`,updatedAt:new Date().toISOString()});out.push({id:uid(),kind:'task',prompt:`Make a sentence with ${w}`,updatedAt:new Date().toISOString()})}return out}
export function guardFormula(s:string){return /^[=+\-@|]/.test(s)?`'${s}`:s}
export function toCsv(qs:Question[]):string{const esc=(v:string)=>`"${guardFormula(v).replaceAll('"','""')}"`;return['kind,text,answer,hint,topic,difficulty',...qs.map(q=>[q.kind,q.prompt,q.referenceAnswer||'',q.hint||'',q.topic||'',q.difficulty||''].map(esc).join(','))].join('\r\n')}
export function parseCsv(text:string):Record<string,string>[]{
 const clean=text.replace(/^\uFEFF/,'');const rows:string[][]=[];let row:string[]=[],cur='',q=false;
 for(let i=0;i<clean.length;i++){const ch=clean[i];if(q){if(ch=='"'){if(clean[i+1]=='"'){cur+='"';i++}else q=false}else cur+=ch}else if(ch=='"')q=true;else if(ch==','){row.push(cur);cur=''}else if(ch=='\n'){row.push(cur);rows.push(row);row=[];cur=''}else if(ch!='\r')cur+=ch}
 if(cur||row.length){row.push(cur);rows.push(row)}
 const head=rows[0].map(h=>h.trim().toLowerCase());return rows.slice(1).filter(r=>r.some(c=>c.trim())).map(r=>Object.fromEntries(head.map((h,i)=>[h,r[i]||'']))) }
export function validateImportObj(obj:unknown):{ok:boolean;error?:string;questions?:Question[]}{
 if(typeof obj!=='object'||!obj||Array.isArray(obj))return{ok:false,error:'JSON must be an object'};
 const o=obj as any;if(Object.prototype.hasOwnProperty.call(o,'__proto__')||Object.prototype.hasOwnProperty.call(o,'constructor'))return{ok:false,error:'Forbidden prototype key'};
 if(o.schemaVersion!==undefined&&o.schemaVersion!==1)return{ok:false,error:'Unsupported schema version'};
 const arr=o.questions||o.bank?.questions;if(!Array.isArray(arr))return{ok:false,error:'No questions array found'};
 const qs:Question[]=[];for(const r of arr){const kind=(r.kind||'word')as Kind;if(!['word','sentence','task'].includes(kind))continue;const prompt=String(r.prompt||r.text||r.question||'').trim();if(!prompt||prompt.length>400)continue;qs.push({id:String(r.id||uid()),kind,prompt,referenceAnswer:r.referenceAnswer||r.answer,hint:r.hint,topic:r.topic,difficulty:r.difficulty,updatedAt:r.updatedAt||new Date().toISOString()})}
 return{ok:true,questions:qs}}
export function q(kind:Kind,prompt:string,extra:Partial<Question>={}):Question{return{id:uid(),kind,prompt,updatedAt:new Date().toISOString(),...extra}}
export function familyBank():Bank{const now=new Date().toISOString();
 const words=['grandpa','grandma','uncle','aunt','cousin','father','mother','brother','sister'].map(p=>q('word',p));
 const sents=['Is he your grandpa?','No, she isn\'t.','He\'s my uncle.','You have a big family.','Who\'s she?','Yes, he is.','We are happy together!','She\'s my aunt.','I love my family.'].map(p=>q('sentence',p));
 const tasks=['Say 6 family words.','Ask a friend: Is he your ___?','Spell: uncle','Say the family chant.','Say a word with Rr, Ss or Tt.','Spell: aunt','Say: No, he isn\'t. He\'s my cousin.','Tell us about your family.','Say: We are happy together!'].map(p=>q('task',p));
 return{id:'demo-family',name:'Family (demo)',questions:[...words,...sents,...tasks],boardInstructions:'The other team asks “Is he / she your ___?” Answer in full.',createdAt:now,updatedAt:now}}
export function emergenciesBank():Bank{const now=new Date().toISOString();const words=['fire','flood','firefighter','ambulance','police officer','paramedic','emergency','fire engine','police car'];const gloss=['火','洪水','消防员','救护车','警察','急救员','紧急情况','消防车','警车'];const qs=words.map((p,i)=>q('word',p,{hint:gloss[i],topic:'emergencies',difficulty:'standard',referenceAnswer:gloss[i]}));return{id:'demo-emerg',name:'School and emergencies',questions:qs,boardInstructions:'Say the word, then read the Chinese gloss aloud together.',createdAt:now,updatedAt:now}}
export function everydayBank():Bank{const now=new Date().toISOString();const tasks=['I was walking home when ___','She was cooking while ___','Put the book ___ the table.','The cat is ___ the bed.','What were you doing at 7pm?','He was reading ___ the park.','We were playing ___ the afternoon.','Say what you were doing yesterday evening.','Describe your morning using “was / were”.'].map(p=>q('task',p));const sents=['I was walking home when it started to rain.','The cat is under the bed.','We were playing in the afternoon.'].map(p=>q('sentence',p));return{id:'demo-everyday',name:'Everyday English',questions:[...tasks,...sents],boardInstructions:'Read with good pronunciation, then answer the teacher.',createdAt:now,updatedAt:now}}
export const DEMO_BOARDS={
 word:{instruction:'The other team asks “Is he / she your ___?” Answer in full: “No, he isn\'t. He\'s my uncle.”',texts:['grandpa','grandma','uncle','aunt','cousin','father','mother','brother','sister']},
 sentence:{instruction:'Read the sentence with good pronunciation.',texts:['Is he your grandpa?','No, she isn\'t.','He\'s my uncle.','You have a big family.','Who\'s she?','Yes, he is.','We are happy together!','She\'s my aunt.','I love my family.']},
 task:{instruction:'The team chooses who answers.',texts:['Say 6 family words.','Ask a friend: Is he your ___?','Spell: uncle','Say the family chant.','Say a word with Rr, Ss or Tt.','Spell: aunt','Say: No, he isn\'t. He\'s my cousin.','Tell us about your family.','Say: We are happy together!']}
} as const;
