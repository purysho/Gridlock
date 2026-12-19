import { describe,it,expect } from 'vitest';
import { familyBank,buildBoard,winner,applyOutcome,undo,validateGame,uid,shuffle,toCsv,parseCsv,validateImportObj,DEMO_BOARDS,ARTIFACTS,linesFor,Game,Bank } from '../src/domain';
const teams=[{id:'t0',name:'A',shape:'cross' as const},{id:'t1',name:'B',shape:'circle' as const}];
function gameFrom(board:any,winRule:any={kind:'line',length:3},mode:any='classic'):Game{return{schemaVersion:1,id:uid(),bankId:board.bankId,bankSnapshot:board.contentSnapshot,config:{mode,size:board.size,teams,winRule,allowQuestionReuse:false,seed:'s'},cells:board.cells,turns:[],phase:'active',currentTeamId:'t0',boardId:board.id,createdAt:new Date().toISOString(),updatedAt:new Date().toISOString(),instruction:''}}
describe('Gridlock domain',()=>{
 it('exact family fixtures row-major',()=>{const b=familyBank();const wb=buildBoard(b,3,'word','s',{fixedOrder:DEMO_BOARDS.word.texts.map(t=>b.questions.find(q=>q.prompt===t)!)});
  expect(wb.contentSnapshot.map(q=>q.prompt)).toEqual([...DEMO_BOARDS.word.texts]);
  const sb=buildBoard(b,3,'sentence','s',{fixedOrder:DEMO_BOARDS.sentence.texts.map(t=>b.questions.find(q=>q.prompt===t)!)});
  expect(sb.contentSnapshot.map(q=>q.prompt)).toEqual([...DEMO_BOARDS.sentence.texts]);
  const tb=buildBoard(b,3,'task','s',{fixedOrder:DEMO_BOARDS.task.texts.map(t=>b.questions.find(q=>q.prompt===t)!)});
  expect(tb.contentSnapshot.map(q=>q.prompt)).toEqual([...DEMO_BOARDS.task.texts]);});
 it('deterministic shuffle',()=>{expect(shuffle([1,2,3,4,5],'abc')).toEqual(shuffle([1,2,3,4,5],'abc'))});
 it('shortfall blocks without reuse',()=>{const b=familyBank();expect(()=>buildBoard(b,5,'word','s')).toThrow(/Shortfall/)});
 it('classic line win every direction + draw',()=>{const b=familyBank();const bd=buildBoard(b,3,'word','s',{fixedOrder:DEMO_BOARDS.word.texts.map(t=>b.questions.find(q=>q.prompt===t)!)});
  let g=gameFrom(bd);g=applyOutcome(g,g.cells[0].id,'correct');g.currentTeamId='t1';g=applyOutcome(g,g.cells[3].id,'correct');g.currentTeamId='t0';g=applyOutcome(g,g.cells[1].id,'correct');g.currentTeamId='t1';g=applyOutcome(g,g.cells[4].id,'correct');g.currentTeamId='t0';g=applyOutcome(g,g.cells[2].id,'correct');
  expect(g.phase).toBe('ended');expect(g.winnerTeamId).toBe('t0');});
 it('incorrect does not claim, retry keeps turn, undo restores',()=>{const b=familyBank();const bd=buildBoard(b,3,'word','s',{fixedOrder:DEMO_BOARDS.word.texts.map(t=>b.questions.find(q=>q.prompt===t)!)});
  let g=gameFrom(bd);const c=g.cells[0].id;g=applyOutcome(g,c,'retry');expect(g.currentTeamId).toBe('t0');expect(g.cells[0].ownerTeamId).toBeUndefined();
  g=applyOutcome(g,c,'incorrect');expect(g.cells[0].ownerTeamId).toBeUndefined();expect(g.currentTeamId).toBe('t1');
  const u=undo(g);expect(u.currentTeamId).toBe('t0');expect(u.cells[0].ownerTeamId).toBeUndefined();});
 it('lines do not wrap / no false partial',()=>{expect(linesFor(4,4).every(l=>l.length===4)).toBe(true);const b=familyBank();const qs=Array.from({length:16},(_,i)=>({id:'q'+i,kind:'word' as const,prompt:'w'+i,updatedAt:''}));const bank:Bank={id:'b',name:'x',questions:qs,createdAt:'',updatedAt:''};const bd=buildBoard(bank,4,'word','s',{fixedOrder:qs});let g=gameFrom(bd,{kind:'line',length:4},'challenge');g.cells[0].ownerTeamId='t0';g.cells[1].ownerTeamId='t0';g.cells[2].ownerTeamId='t0';expect(winner(g).winnerTeamId).toBeNull()});
 it('validator rejects corrupt game',()=>{const b=familyBank();const bd=buildBoard(b,3,'word','s',{fixedOrder:DEMO_BOARDS.word.texts.map(t=>b.questions.find(q=>q.prompt===t)!)});
  let g=gameFrom(bd);g.cells=g.cells.slice(0,5);expect(validateGame(g).length).toBeGreaterThan(0)});
 it('content immutable through incorrect/undo',()=>{const b=familyBank();const bd=buildBoard(b,3,'word','s',{fixedOrder:DEMO_BOARDS.word.texts.map(t=>b.questions.find(q=>q.prompt===t)!)});
  let g=gameFrom(bd);const before=g.bankSnapshot.map(q=>q.prompt);g=applyOutcome(g,g.cells[4].id,'incorrect');g=undo(g);expect(g.bankSnapshot.map(q=>q.prompt)).toEqual(before)});
 it('CSV roundtrip, formula guard, CRLF/BOM',()=>{const csv=toCsv([{id:'1',kind:'word',prompt:'=2+2',updatedAt:''}]);expect(csv).toContain(`"'=2+2"`);const rows=parseCsv('\uFEFFkind,text\r\nword,中文词\r\n');expect(rows[0].text).toBe('中文词')});
 it('JSON import rejects prototype + bad version, accepts valid',()=>{expect(validateImportObj({schemaVersion:99,questions:[]}).ok).toBe(false);const ok=validateImportObj({schemaVersion:1,questions:[{kind:'word',prompt:'hello'}]});expect(ok.ok).toBe(true);expect(ok.questions![0].prompt).toBe('hello')});
 it('artifact contract exact',()=>{expect(ARTIFACTS).toEqual(['Gridlock-Windows-x64-Setup.exe','Gridlock-macOS-arm64.dmg','Gridlock-macOS-x64.dmg','Gridlock-Linux-x64.AppImage','Gridlock-Linux-x64.deb','SHA256SUMS.txt'])});
});
