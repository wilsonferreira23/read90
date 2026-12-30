// Read90 2.0. Funções puras de referência. Nenhum acesso a rede, CLI ou banco.
export const inferenceArgs = Object.freeze(['-p','--model','claude-sonnet-5-6','--effort','medium','--output-format','json'])
export type Mode='READ'|'WRITE'
type Track='maintenance'|'normal'|'intensive'|'exam'
export type Outcome='pass'|'miss'|'assisted'|'pending'|'invalid'
export const plans = {
  maintenance: [6,6,8,0], normal:[15,22,33,5], intensive:[15,35,45,10],
  diagnostic:[30,25,35,10], intermediate:[30,25,40,10], milestone:[30,35,35,10], final:[30,30,45,10]
} as const
type State={track:Track, active:number, budget:number, read:boolean, write:boolean,
  examDone:boolean, covered:boolean, fatigueConfirmed:boolean}
export function finish(s:State){
  if(s.budget<=0||s.budget>110||s.active<0||!Number.isFinite(s.active+s.budget)) throw Error('time')
  const limit=s.active>=s.budget
  if(s.track==='maintenance')return limit?'maintained':'continue'
  if(s.track==='exam'&&!s.examDone)return limit?'resume':'continue'
  if(!s.read||!s.write)return limit?'resume':'continue'
  if(limit)return 'budget'
  if(s.track==='exam')return s.covered?'complete':'continue'
  if(s.covered&&s.active>=s.budget*.75)return 'complete'
  if(s.active>=30&&s.fatigueConfirmed)return 'reduced'
  return 'continue'
}
type Item={id:string,source:'practice'|'assessment'|'holdout',slot:'review'|'transfer'|'repair'|'core'|'new',
  mode:Mode, ready:boolean, seconds:number, due:number, lastSeen:number, misses:number,
  family:string, skill:string}
type Context={now:number, left:number, mode:Mode, slot:Item['slot'], previous:string, focus:string}
export function choose(xs:readonly Item[], c:Context):Item|null{
  // Chamar somente para o bloco atual, após checar a cota por família e o teto de alvos novos.
  const ok=xs.filter(x=>x.source==='practice'&&x.ready&&x.mode===c.mode&&x.slot===c.slot
    &&x.seconds>0&&x.seconds<=c.left&&x.due<=c.now&&x.family!==c.previous)
  ok.sort((a,b)=>a.due-b.due || Number(b.skill===c.focus)-Number(a.skill===c.focus)
    ||b.misses-a.misses||a.lastSeen-b.lastSeen||(a.id<b.id?-1:a.id===b.id?0:1))
  return ok[0]??null
}
type Evidence={key:string, skill:string, mode:Mode, family:string, time:number,
  state:Outcome, primary:boolean, guided:boolean,revision:number, selectionOnly?:boolean}
export function retained(xs:readonly Evidence[],skill:string,mode:Mode){
  const byId=new Map<string,Evidence>()
  for(const x of xs)if(x.revision>(byId.get(x.key)?.revision??-1))byId.set(x.key,x)
  let streak:Evidence[]=[]
  let independent:number|null=null, lastGuided:number|null=null
  let status='unseen'
  for(const x of [...byId.values()].sort((a,b)=>a.time-b.time||(a.key<b.key?-1:a.key===b.key?0:1))){
    if(x.mode!==mode||x.skill!==skill||x.state==='invalid')continue
    if(x.guided)lastGuided=x.time
    if(!x.primary||x.state==='pending')continue
    if(x.state!=='pass'||x.guided){streak=[];independent=null;status='review';continue}
    if(independent!==null && !x.selectionOnly && x.time-Math.max(independent,lastGuided??independent)>=7*86400000
      && !streak.some(y=>y.family===x.family))status='retained'
    // Conservador: duas recuperações com intervalo real de pelo menos 24h.
    if(independent===null&&streak.some(y=>y.family!==x.family&&(!y.selectionOnly||!x.selectionOnly)&&x.time-y.time>=86400000)){
      independent=x.time;status='independent'
    } else if(independent===null)status='practice'
    streak.push(x)
  }
  return status
}
export type Probe={error:'auxiliary'|'meaning'|'time'|'other', count:number,
  recognized:boolean|null, controlled:boolean|null, newContext:boolean|null}
export function diagnose(p:Probe){
  if(p.count<2||p.recognized===null)return 'probe'
  if(!p.recognized)return 'contrast_meaning'
  if(p.controlled===null)return 'probe'
  if(!p.controlled)return p.error==='auxiliary'?'teach_base_form':'teach_structure'
  if(p.newContext===null)return 'probe'
  return p.newContext?'delayed_check':'vary_context'
}
export function summarize(xs:Outcome[]){
 const confirmed=xs.filter(x=>x!=='pending'&&x!=='invalid')
 const successes=confirmed.filter(x=>x==='pass').length
 const h0=confirmed.filter(x=>x!=='assisted').length
 return {n:confirmed.length,successes,autonomy:confirmed.length?successes/confirmed.length:null,
  h0:h0?successes/h0:null,pending:xs.filter(x=>x==='pending').length}
}
// A entrada agregada deve conter uma única primeira oportunidade por apresentação.
type Pair={id:string, initial:Outcome, after:Outcome|null, days:number, sameFamily:boolean, minutes:number}
export function delayedYield(pairs:Pair[]){
 const unique=new Map(pairs.map(p=>[p.id,p]))
 const target=[...unique.values()].filter(p=>['miss','assisted'].includes(p.initial))
 const measured=target.filter(p=>p.days>=7&&p.days<=14&&!p.sameFamily&&p.after!==null&&
   p.after!=='pending'&&p.after!=='invalid')
 const minutes=target.reduce((n,x)=>n+x.minutes,0)
 const passed=measured.filter(p=>p.after==='pass').length
 const coverage=target.length?measured.length/target.length:null
 return {passed,eligible:target.length,observed:measured.length,coverage,
   perHour:minutes>0&&measured.length>=10&&(coverage??0)>=.8?60*passed/minutes:null}
}
