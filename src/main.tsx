import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';
import { Bank, Board, Game, Kind, Team, uid, familyBank, emergenciesBank, everydayBank, buildBoard, applyOutcome, undo as undoGame, scores, validateGame, DEMO_BOARDS, toCsv, parseCsv, validateImportObj, guardFormula, ARTIFACTS, Outcome } from './domain';
import { t } from './i18n';
type Locale='en-GB'|'zh-Hans';
const SHAPES:Team['shape'][]=['cross','circle','triangle','diamond'];
const SHAPE_ICON:Record<string,string>={cross:'✕',circle:'○',triangle:'△',diamond:'◆'};
const TEAM_COLORS=['#c0392b','#1a6fb5','#7a4fb5','#1e8449'];
function load<T>(k:string,f:T):T{try{const v=localStorage.getItem(k);return v?JSON.parse(v):f}catch{return f}}
function save(k:string,v:unknown){try{localStorage.setItem(k,JSON.stringify(v))}catch{alert('Storage unavailable — please export a backup. Your data may not persist.')}}

function App(){
 const [locale,setLocale]=useState<Locale>(()=>load('gridlock-locale','en-GB'));
 const [screen,setScreen]=useState<'home'|'create'|'play'>('home');
 const [banks,setBanks]=useState<Bank[]>(()=>load('gridlock-banks',[familyBank(),emergenciesBank(),everydayBank()]));
 const [bank,setBank]=useState<Bank>(()=>banks[0]);
 const [vocab,setVocab]=useState(()=>familyBank().questions.filter(q=>q.kind==='word').map(q=>q.prompt).join('\n'));
 const [sents,setSents]=useState(()=>familyBank().questions.filter(q=>q.kind==='sentence').map(q=>q.prompt).join('\n'));
 const [tasks,setTasks]=useState(()=>familyBank().questions.filter(q=>q.kind==='task').map(q=>q.prompt).join('\n'));
 const [size,setSize]=useState<3|4|5>(3);
 const [boardKind,setBoardKind]=useState<'word'|'sentence'|'task'|'mixed'>('word');
 const [mode,setMode]=useState<'classic'|'challenge'|'collaborative'>('classic');
 const [teamCount,setTeamCount]=useState(2);
 const [teamNames,setTeamNames]=useState(['Team A','Team B','Team C','Team D']);
 const [winRule,setWinRule]=useState<'line'|'points'>('line');
 const [allowReuse,setAllowReuse]=useState(false);
 const [seconds,setSeconds]=useState(0);
 const [instruction,setInstruction]=useState<string>(DEMO_BOARDS.word.instruction);
 const [board,setBoard]=useState<Board|null>(null);
 const [game,setGame]=useState<Game|null>(null);
 const [savedBoards,setSavedBoards]=useState<Board[]>(()=>load('gridlock-boards',[]));
 const [selected,setSelected]=useState<string|undefined>();
 const [projector,setProjector]=useState(false);
 const [timer,setTimer]=useState<number|undefined>(undefined);
 const [pausedTimer,setPausedTimer]=useState(false);
 const [msg,setMsg]=useState('');
 const [dark,setDark]=useState(false);
 const [showDownloads,setShowDownloads]=useState(false);
 const [showAnswer,setShowAnswer]=useState(false);
 const [importText,setImportText]=useState('');
 const [seed,setSeed]=useState('gridlock-demo-seed');
 const timerRef=useRef<any>(null);

 useEffect(()=>{save('gridlock-locale',locale);document.documentElement.lang=locale},[locale]);
 useEffect(()=>{if(game)save('gridlock-game',game)},[game]);
 // Global single-key shortcuts (U/P/F/Esc) on the play screen, on window so they still
 // work when focus has fallen to <body> (e.g. after the marking button unmounts).
 useEffect(()=>{
   if(screen!=='play'||!game)return;
   const h=(e:KeyboardEvent)=>{const el=e.target as HTMLElement;const tag=el?.tagName;if(tag==='INPUT'||tag==='TEXTAREA'||tag==='SELECT'||el?.isContentEditable||e.isComposing||e.metaKey||e.ctrlKey||e.altKey)return;
     if(e.key==='Escape'&&projector)setProjector(false);
     else if(e.key==='u'||e.key==='U')doUndo();
     else if(e.key==='p'||e.key==='P')setPausedTimer(p=>!p);
     else if(e.key==='f'||e.key==='F')document.documentElement.requestFullscreen?.().catch(()=>{});};
   window.addEventListener('keydown',h);return()=>window.removeEventListener('keydown',h);
 });
 useEffect(()=>{save('gridlock-banks',banks)},[banks]);
 useEffect(()=>{if(seconds>0&&game?.phase==='active'&&!pausedTimer&&!projector){timerRef.current=setInterval(()=>setTimer((s)=>{if(s===undefined)return seconds;if(s<=1){clearInterval(timerRef.current);return 0}return s-1}),1000)}return()=>clearInterval(timerRef.current)},[seconds,game?.phase,pausedTimer,projector,selected]);

 const buildFromText=(txtVocab=vocab,txtSents=sents,txtTasks=tasks,fixedKind?:typeof boardKind,fixedSize?:typeof size,exactTexts?:string[])=>{
   const lines=(s:string,k:Kind)=>s.split(/\r?\n/).map(x=>x.trim()).filter(Boolean).map(p=>({id:uid(),kind:k,prompt:p,updatedAt:new Date().toISOString()}));
   const qs=[...lines(txtVocab,'word'),...lines(txtSents,'sentence'),...lines(txtTasks,'task')];
   const b:Bank={id:bank?.id||uid(),name:bank?.name||'My lesson',questions:qs,boardInstructions:instruction,createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()};
   setBank(b);
   try{
     let bd:Board;
     if(exactTexts){const kind=(fixedKind||'word') as Kind;const ordered=exactTexts.map(txt=>qs.find(q=>q.prompt===txt)||{id:uid(),kind,prompt:txt,updatedAt:new Date().toISOString()});bd=buildBoard(b,fixedSize||3,kind,seed,{fixedOrder:ordered,instruction});}
     else if((fixedKind||boardKind)==='mixed'){const need=(fixedSize||size)**2;const wc=Math.ceil(need/3),sc=Math.floor(need/3),tc=need-wc-sc;bd=buildBoard(b,fixedSize||size,'mixed',seed,{counts:{word:wc,sentence:sc,task:tc},instruction,allowReuse});}
     else bd=buildBoard(b,fixedSize||size,(fixedKind||boardKind) as Exclude<typeof boardKind,'mixed'>,seed,{instruction,allowReuse});
     setBoard(bd);setMsg('Board generated — every square shows its real content. Preview and edit before play.');return bd;
   }catch(e:any){setMsg(e.message);return null}
 };
 const startGame=(bd:Board)=>{
   const teams:Team[]=Array.from({length:mode==='collaborative'?1:teamCount},(_,i)=>({id:'team'+i,name:mode==='collaborative'?'Whole class':(teamNames[i]||`Team ${i+1}`),shape:SHAPES[i]}));
   let wr:any; if(mode==='collaborative')wr={kind:'collaborative',target:Math.ceil(bd.size*bd.size/2)};else if(mode==='classic')wr={kind:'line',length:3};else if(teamCount>2)wr={kind:'points'};else wr=winRule==='points'?{kind:'points'}:{kind:'line',length:bd.size};
   const g:Game={schemaVersion:1,id:uid(),bankId:bd.bankId,bankSnapshot:bd.contentSnapshot,config:{mode,size:bd.size,teams,winRule:wr,allowQuestionReuse:allowReuse,secondsPerTurn:seconds||undefined,seed},cells:bd.cells,turns:[],phase:'active',currentTeamId:teams[0].id,boardId:bd.id,timerRemaining:seconds||undefined,createdAt:new Date().toISOString(),updatedAt:new Date().toISOString(),instruction:bd.instruction,winnerTeamId:null,isDraw:false,history:[]};
   const errs=validateGame(g);if(errs.length){setMsg('Invalid board: '+errs.join('; '));return}
   setGame(g);setSelected(undefined);if(seconds)setTimer(seconds);setScreen('play');setMsg('');
 };
 const demo=(kind:'word'|'sentence'|'task')=>{
   const tex=DEMO_BOARDS[kind].texts;
   setInstruction(DEMO_BOARDS[kind].instruction);
   const bd=buildFromText(vocab,sents,tasks,kind,3,[...tex]);
   if(bd){setBoardKind(kind);setSize(3);setMode('classic');setTimeout(()=>startGame(bd),50)}
 };
 const mark=(outcome:Outcome)=>{
   if(!game||!selected)return;try{const g=applyOutcome(game,selected,outcome);setGame(g);if(outcome!=='retry')setSelected(undefined);setMsg(outcome==='correct'?`Correct — claimed by ${game.config.teams.find(x=>x.id===game.currentTeamId)?.name} (teacher-marked).`:outcome==='retry'?'Try again — same team, same square.':'Left available — content unchanged.');if(seconds)setTimer(seconds)}catch(e:any){setMsg(e.message)}
 };
 const doUndo=()=>{if(!game)return;try{const g=undoGame(game);setGame(g);setSelected(g.selectedCellId);setMsg('Undone. Board content unchanged.')}catch(e:any){setMsg(e.message)}};
 const sc=game?scores(game):{};
 const currentTeam=game?.config.teams.find(x=>x.id===game.currentTeamId);
 const selectedCell=game?.cells.find(c=>c.id===selected);
 const selectedQ=selectedCell?game?.bankSnapshot.find(q=>q.id===selectedCell.questionId):undefined;
 const editCell=(cellId:string,val:string)=>{if(!board)return;const nb={...board,contentSnapshot:board.contentSnapshot.map(q=>q.id===board.cells.find(c=>c.id===cellId)?.questionId?{...q,prompt:val}:q)};setBoard(nb)};

 const download=(content:string,name:string,type='text/plain')=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([content],{type}));a.download=name;a.click()};
 const exportPNG=()=>{
   const c=document.createElement('canvas');c.width=1920;c.height=1080;const x=c.getContext('2d')!;x.fillStyle='#F8F7F2';x.fillRect(0,0,1920,1080);x.fillStyle='#14263D';x.font='bold 64px sans-serif';x.textAlign='center';x.fillText('Gridlock — Make every square count',960,90);
   const src=board||(game?{cells:game.cells,contentSnapshot:game.bankSnapshot,size:game.config.size}:null);if(!src)return;const n=src.size;const cw=560,ch=280,gap=10;const ox=(1920-(cw*n))/2,oy=140;
   src.cells.forEach((cell,i)=>{const r=Math.floor(i/n),col=i%n;const q=src.contentSnapshot.find(q=>q.id===cell.questionId);x.fillStyle=(r+col)%2?'#FFF6E5':'#DFF0D8';x.fillRect(ox+col*cw,oy+r*ch,cw,ch);x.strokeStyle='#111';x.lineWidth=6;x.strokeRect(ox+col*cw,oy+r*ch,cw,ch);x.fillStyle='#000';x.font='bold 52px sans-serif';const words=(q?.prompt||'').split(' ');let line='',ly=oy+r*ch+100;for(const w of words){if(x.measureText(line+w).width>cw-40){x.fillText(line.trim(),ox+col*cw+cw/2,ly);ly+=62;line=''}line+=w+' '}x.fillText(line.trim(),ox+col*cw+cw/2,ly);if(cell.ownerTeamId){x.font='bold 80px sans-serif';x.fillText('✕',ox+col*cw+cw/2,oy+r*ch+ch-20)}});
   const a=document.createElement('a');a.href=c.toDataURL('image/png');a.download='gridlock-board.png';a.click();
 };

 return <div className={'app '+(dark?'dark':'')}>
  <header>
   <div className="brand"><span className="mark" aria-hidden>▦</span><div><h1>Gridlock</h1><p>{t(locale,'tagline')}</p></div></div>
   <nav aria-label="Primary">
    <select aria-label={t(locale,'language')} value={locale} onChange={e=>setLocale(e.target.value as Locale)}><option value="en-GB">English (UK)</option><option value="zh-Hans">简体中文</option></select>
    <button onClick={()=>setDark(!dark)}>{dark?'☀ Light':'🌙 Dark'}</button>
    <button onClick={()=>setShowDownloads(!showDownloads)}>{t(locale,'download')}</button>
   </nav>
  </header>
  {showDownloads&&<section className="panel" aria-label="Downloads"><h2>Download Gridlock</h2><p className="note">Pre-release: links will work after the first <code>v1.0.0</code> tagged Release publishes. Manual workflow runs build candidate artifacts only.</p>
   <div className="pills">{ARTIFACTS.slice(0,5).map(f=><a key={f} className="pill" href={`https://github.com/purysho/Gridlock/releases/latest/download/${f}`} download>{f}</a>)}</div>
   <p className="note">Browser/PWA: use “Add to Home Screen” after first load for offline play. Desktop installs are unsigned — see README for SmartScreen / Gatekeeper / AppImage notes.</p></section>}
  <div className="sr-live" role="status" aria-live="polite" data-testid="live-status">{game&&currentTeam?`${t(locale,'nextTurn')}: ${currentTeam.name} ${SHAPE_ICON[currentTeam.shape]}`:''} {timer!==undefined?`Timer: ${timer} seconds`:''}</div>

  {screen==='home'&&<main>
    <section className="hero"><h2>{locale==='zh-Hans'?'把词汇、句子和任务变成可见的投影棋盘。':'Turn vocabulary, sentences and tasks into visible projector boards.'}</h2>
    <p>Every square shows its real word, sentence or task before play. Students choose what they can see; the teacher judges the spoken answer and awards the square. No accounts, no server, no uploads — everything stays on this device.</p>
    <div className="row"><button className="primary big" onClick={()=>demo('word')}>▶ {t(locale,'tryDemo')} — Family vocabulary</button>
    <button className="big" onClick={()=>{setScreen('create');buildFromText()}}>{t(locale,'create')}</button></div>
    <div className="row wrap"><button onClick={()=>demo('sentence')}>Family sentences demo</button><button onClick={()=>demo('task')}>Family tasks demo</button>
    {game&&<button onClick={()=>setScreen('play')}>Resume saved game</button>}</div>
    <p className="note">Public demo uses fictional teams. Suitable for bilingual primary, ESL/EAL and tutoring (A1–A2). Practice tool — not a validated intervention.</p></section>

    <section className="grid3">
      {[['Family — Vocabulary','grandpa · grandma · uncle · aunt · cousin · father · mother · brother · sister'],['Family — Sentences','Is he your grandpa? · He\'s my uncle. · We are happy together!'],['Family — Tasks','Say 6 family words. · Spell: uncle · Tell us about your family.']].map(([a,b])=><article key={a} className="card"><h3>{a}</h3><p>{b}</p></article>)}
    </section>
    <section className="panel"><h2>How it works</h2><ol><li>Paste vocabulary, target sentences and optional tasks — answers are never required.</li><li>Generate a 3×3, 4×4 or 5×5 board. Preview every cell; edit or shuffle before play.</li><li>Students pick a visible square and answer aloud. Teacher marks Correct / Try again / Incorrect / Skip.</li><li>Use Projector view for the class screen — teacher-only answers stay out of the projected page.</li></ol>
    <p><strong>Keyboard:</strong> arrow keys move between squares · Enter/Space select · <code>U</code> undo · <code>P</code> pause · <code>F</code> fullscreen · <code>Esc</code> exits projector.</p></section>
  </main>}

  {screen==='create'&&<main>
    <h2>{t(locale,'create')} / {t(locale,'lessonBank')}</h2>
    {msg&&<p className="msg" role="alert">{msg}</p>}
    <div className="cols">
      <section className="panel">
        <label>{t(locale,'vocabulary')}<textarea rows={6} value={vocab} onChange={e=>setVocab(e.target.value)} aria-label={t(locale,'vocabulary')}/></label>
        <label>{t(locale,'sentences')}<textarea rows={6} value={sents} onChange={e=>setSents(e.target.value)} aria-label={t(locale,'sentences')}/></label>
        <label>{t(locale,'tasks')}<textarea rows={6} value={tasks} onChange={e=>setTasks(e.target.value)} aria-label={t(locale,'tasks')}/></label>
        <label>{t(locale,'instruction')}<input value={instruction} onChange={e=>setInstruction(e.target.value)}/></label>
        <div className="row"><button onClick={()=>{const w=vocab.split(/\n/).filter(Boolean);const ts=w.map(x=>`Spell: ${x}`);setTasks(tasks+'\n'+ts.join('\n'))}}>Add “Spell: …” tasks from vocabulary</button></div>
        <details><summary>{t(locale,'import')} / {t(locale,'export')}</summary>
          <textarea rows={4} value={importText} onChange={e=>setImportText(e.target.value)} placeholder="Paste CSV or JSON here…"/>
          <div className="row wrap">
            <button onClick={()=>{try{const rows=parseCsv(importText);const qs=rows.map(r=>({id:uid(),kind:((r.kind||'word') as Kind),prompt:(r.text||r.question||'').trim(),referenceAnswer:r.answer,hint:r.hint,topic:r.topic,difficulty:r.difficulty as any,updatedAt:new Date().toISOString()})).filter(q=>q.prompt);const kind=qs[0]?.kind||'word';if(kind==='word')setVocab(qs.map(q=>q.prompt).join('\n'));else if(kind==='sentence')setSents(qs.map(q=>q.prompt).join('\n'));else setTasks(qs.map(q=>q.prompt).join('\n'));setMsg(`Imported ${qs.length} rows. Check for blanks/duplicates before generating.`)}catch(e:any){setMsg(e.message)}}}>Import CSV</button>
            <button onClick={()=>{const v=validateImportObj(JSON.parse(importText));if(v.ok&&v.questions){setVocab(v.questions.filter(q=>q.kind==='word').map(q=>q.prompt).join('\n'));setSents(v.questions.filter(q=>q.kind==='sentence').map(q=>q.prompt).join('\n'));setTasks(v.questions.filter(q=>q.kind==='task').map(q=>q.prompt).join('\n'));setMsg(`Imported ${v.questions.length} questions from JSON backup.`)}else setMsg(v.error||'Invalid JSON')}}>Import JSON (replace)</button>
            <button onClick={()=>download(toCsv(bank.questions),'gridlock-bank.csv','text/csv')}>Export CSV</button>
            <button onClick={()=>download(JSON.stringify({schemaVersion:1,bank},null,2),'gridlock-backup.json','application/json')}>Export JSON backup</button>
            <button onClick={()=>download(`${vocab}\n---\n${sents}\n---\n${tasks}`,'gridlock-bank.txt')}>Export plain text</button>
          </div><p className="note">CSV export guards formula injection (leading = + − @ are prefixed). Max prompt 400 chars; oversized import rows are dropped with a warning above.</p>
        </details>
      </section>
      <section className="panel">
        <label>{t(locale,'mode')}<select value={mode} onChange={e=>{setMode(e.target.value as any);if(e.target.value==='classic'){setSize(3);setTeamCount(2)}}}><option value="classic">{t(locale,'classic')}</option><option value="challenge">{t(locale,'challenge')}</option><option value="collaborative">{t(locale,'collaborative')}</option></select></label>
        <label>{t(locale,'boardSize')}<select value={size} onChange={e=>setSize(+e.target.value as any)}><option>3</option><option>4</option><option>5</option></select></label>
        <label>Board content<select value={boardKind} onChange={e=>setBoardKind(e.target.value as any)}><option value="word">Vocabulary</option><option value="sentence">Sentences</option><option value="task">Tasks</option><option value="mixed">Mixed</option></select></label>
        {mode!=='collaborative'&&<><label>{t(locale,'teams')}<select value={teamCount} onChange={e=>setTeamCount(+e.target.value)}><option>2</option><option>3</option><option>4</option></select></label>
        {teamCount>2&&<p className="warn">⚠ More than 2 teams: points-only scoring (shown prominently before play).</p>}
        {mode==='challenge'&&teamCount===2&&<label>Win condition<select value={winRule} onChange={e=>setWinRule(e.target.value as any)}><option value="line">{t(locale,'lineWin')}</option><option value="points">{t(locale,'points')}</option></select></label>}</>}
        {teamNames.slice(0,mode==='collaborative'?1:teamCount).map((n,i)=><label key={i}>Team {i+1} name<input value={n} onChange={e=>{const a=[...teamNames];a[i]=e.target.value;setTeamNames(a)}}/></label>)}
        <label>{t(locale,'timer')}<input type="number" min={0} max={180} value={seconds} onChange={e=>setSeconds(Math.min(180,Math.max(0,+e.target.value)))}/></label>
        <label>Seed<input value={seed} onChange={e=>setSeed(e.target.value)}/></label>
        <label><input type="checkbox" checked={allowReuse} onChange={e=>setAllowReuse(e.target.checked)}/> Allow repeated content across cells (off by default)</label>
        <p className="note">Exact win condition: {mode==='classic'?'First to complete a line of 3 wins; full board with no line = draw.':mode==='collaborative'?'Whole class wins by claiming the target number of squares together.':'Configured line length, or most points when the board is full (points-only for 3–4 teams).'}</p>
        <div className="row wrap"><button className="primary" onClick={()=>buildFromText()}>{t(locale,'generate')}</button>
        <button onClick={()=>{setSeed(uid().slice(0,8));setTimeout(()=>buildFromText(),0)}}>{t(locale,'shuffle')}</button>
        <button disabled={!board} onClick={()=>board&&startGame(board)}>▶ {t(locale,'start')}</button>
        <button disabled={!board} onClick={()=>{if(board){setSavedBoards([...savedBoards,board]);save('gridlock-boards',[...savedBoards,board]);setMsg('Board saved.')}}}>{t(locale,'saveBoard')}</button></div>
        {savedBoards.length>0&&<><h3>Saved boards ({savedBoards.length})</h3>{savedBoards.map((b,i)=><div key={i} className="row"><span>{b.size}×{b.size} · {b.kind}</span><button onClick={()=>{setBoard(b);startGame(b)}}>Play</button></div>)}</>}
      </section>
    </div>
    {board&&<section className="panel"><h2>{t(locale,'preview')}</h2><p>{board.instruction}</p>
      <div className={`board size${board.size}`}>{board.cells.map((c,i)=>{const qq=board.contentSnapshot.find(q=>q.id===c.questionId);return <div key={c.id} className={`cell ${(Math.floor(i/board.size)+i)%2?'cream':'green'}`}><input aria-label={`Edit cell ${i+1}`} value={qq?.prompt||''} onChange={e=>editCell(c.id,e.target.value)}/></div>})}</div>
      <div className="row wrap"><button onClick={exportPNG}>Export board PNG (1920×1080)</button><button onClick={()=>window.print()}>Print bank sheet</button></div>
    </section>}
    <button onClick={()=>setScreen('home')}>← Back</button>
  </main>}

  {screen==='play'&&game&&<main className={projector?'projector':''}>
    {msg&&<p className="msg" role="alert">{msg}</p>}
    {!projector&&<div className="toolbar row wrap">
      <button onClick={()=>setProjector(true)}>🖥 {t(locale,'projectorView')}</button>
      <button onClick={doUndo} disabled={!game.history?.length}>{t(locale,'undo')} (U)</button>
      <button onClick={()=>setGame({...game,phase:game.phase==='paused'?'active':'paused'})}>{game.phase==='paused'?t(locale,'resume'):t(locale,'pause')} (P)</button>
      <button onClick={()=>document.documentElement.requestFullscreen?.().catch(()=>{})}>⛶ Fullscreen (F)</button>
      <button onClick={()=>{if(confirm('Reset this game? Board content will be regenerated from the saved board.')){setGame(null);setScreen('create')}}}>{t(locale,'reset')}</button>
      <button onClick={()=>{if(confirm('End now with no winner?'))setGame({...game,phase:'ended',winnerTeamId:null,isDraw:false})}}>{t(locale,'endGame')}</button>
      <button onClick={exportPNG}>Export PNG</button>
      <label>Change turn (teacher override, logged)<select value={game.currentTeamId} onChange={e=>setGame({...game,currentTeamId:e.target.value,turns:[...game.turns,{turnId:uid(),teamId:e.target.value,cellId:selected||'',questionId:selectedQ?.id||'',outcome:'skipped',at:new Date().toISOString()}]} )}>{game.config.teams.map(t2=><option key={t2.id} value={t2.id}>{t2.name}</option>)}</select></label>
    </div>}
    <div className="scorebar" aria-label="Scores">
      {game.config.teams.map((tm,i)=><span key={tm.id} className={`score ${tm.id===game.currentTeamId?'current':''}`} style={{borderColor:TEAM_COLORS[i]}}>{SHAPE_ICON[tm.shape]} {tm.name}: {sc[tm.id]||0}{tm.id===game.currentTeamId?' ← '+t(locale,'nextTurn'):''}</span>)}
      {timer!==undefined&&<span className="score">⏱ {timer}s {pausedTimer?'(paused)':''}</span>}
      <span className="score">{game.phase==='paused'?'⏸ Paused':game.phase==='ended'?'🏁 Ended':'▶ Active'}</span>
    </div>
    <p className="instruction">{game.instruction}</p>
    {game.phase==='ended'&&<section className="panel result"><h2>{game.winnerTeamId?`🏆 ${game.config.teams.find(x=>x.id===game.winnerTeamId)?.name} wins!`:game.isDraw?'Draw — board full, no line.':'Game ended — no winner declared.'}</h2><p>Scores: {game.config.teams.map(x=>`${x.name} ${sc[x.id]||0}`).join(' · ')}</p><div className="row"><button className="primary" onClick={()=>{setScreen('create')}}>Replay / edit bank</button><button onClick={()=>setProjector(false)}>Teacher view</button></div></section>}
    {game.phase==='paused'&&<p className="msg">Paused — timer stopped, board frozen. Press Resume to continue.</p>}
    <div className={`board size${game.config.size} ${projector?'bigboard':''}`} role="grid" aria-label="Gridlock board">
      {game.cells.map((c,i)=>{const qq=game.bankSnapshot.find(q=>q.id===c.questionId);const owner=game.config.teams.find(x=>x.id===c.ownerTeamId);const oi=game.config.teams.findIndex(x=>x.id===c.ownerTeamId);
        return <button key={c.id} role="gridcell" aria-label={`${qq?.prompt||''}${owner?`, claimed by ${owner.name}`:''}`} disabled={!!c.ownerTeamId||game.phase!=='active'} data-focused={selected===c.id}
        className={`cellbtn ${(Math.floor(i/game.config.size)+i)%2?'cream':'green'} ${selected===c.id?'selected':''} ${c.ownerTeamId?'claimed':''}`}
        style={c.ownerTeamId?{boxShadow:`inset 0 0 0 6px ${TEAM_COLORS[oi]}`}:{}}
        onClick={()=>{setSelected(c.id);setGame({...game,selectedCellId:c.id})}}
        onKeyDown={(e)=>{const n=game.config.size;let ni=i;if(e.key==='ArrowRight')ni=Math.min(game.cells.length-1,i+1);if(e.key==='ArrowLeft')ni=Math.max(0,i-1);if(e.key==='ArrowDown')ni=Math.min(game.cells.length-1,i+n);if(e.key==='ArrowUp')ni=Math.max(0,i-n);if(ni!==i){e.preventDefault();(e.currentTarget.parentElement?.children[ni] as HTMLElement)?.focus()}}}>
        <span className="celltext">{qq?.prompt}</span>{owner&&<span className="owner" aria-hidden>{SHAPE_ICON[owner.shape]} {owner.name}</span>}
      </button>})}
    </div>
    {selectedQ&&!projector&&<section className="panel marking" aria-label="Teacher marking">
      <h3>Selected: “{selectedQ.prompt}” — {currentTeam?.name} to answer</h3>
      {selectedQ.hint&&<p>Hint: {selectedQ.hint}</p>}
      <div className="row wrap"><button className="primary" onClick={()=>mark('correct')}>✓ {t(locale,'correct')}</button><button onClick={()=>mark('retry')}>↺ {t(locale,'retry')}</button><button onClick={()=>mark('incorrect')}>✕ {t(locale,'incorrect')}</button><button onClick={()=>mark('skip')}>→ {t(locale,'skip')}</button></div>
    </section>}
    {selectedQ&&projector&&<div className="row"><span className="enlarged">“{selectedQ.prompt}”</span></div>}
    {!projector&&<section className="panel"><h3>{t(locale,'teacherView')}</h3>
      {selectedQ?.referenceAnswer&&!showAnswer&&<button onClick={()=>{if(confirm('Students may see this screen. Reveal the reference answer?'))setShowAnswer(true)}}>Reveal reference answer (confirm)</button>}
      {showAnswer&&selectedQ?.referenceAnswer&&<p><strong>{t(locale,'referenceAnswer')}:</strong> {selectedQ.referenceAnswer}</p>}
      <p className="note">{projector?'Projector view: answers are not in this page.':'Outcomes are teacher-marked, not automatically verified.'} Turns recorded: {game.turns.length}</p>
      <details><summary>Turn history</summary><ul>{game.turns.slice().reverse().map(tr=><li key={tr.turnId}>{new Date(tr.at).toLocaleTimeString()} — {game.config.teams.find(x=>x.id===tr.teamId)?.name}: {tr.outcome}</li>)}</ul></details>
    </section>}
    {projector&&<button onClick={()=>setProjector(false)}>Exit projector (Esc)</button>}
  </main>}
  <footer><p>Gridlock v1.0.0 · MIT · by Purysho (Oliver Mclennan) · <a href="https://github.com/purysho/Gridlock">github.com/purysho/Gridlock</a> · {t(locale,'version')} 1.0.0 · Offline-first — no account, no tracking, no server.</p></footer>
 </div>
}
createRoot(document.getElementById('root')!).render(<React.StrictMode><App/></React.StrictMode>);
if('serviceWorker' in navigator && !location.hostname.includes('electron')){window.addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}))}
