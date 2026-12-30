// Port 1:1 de referencia/adaptacao.ts. Não alterar sem repetir o teste diferencial em tests/adaptive.
// Nenhuma dependência de rede. O aplicativo valida o contrato na fronteira de entrada.
import type { Modality as Mode, Outcome } from './types.ts'
export const VERSION='adaptive-2.2.0'
export const DAY=86_400_000
type Arm='A'|'B'
type Segment={id:string, revision:number}
const check=(ok:boolean,msg:string)=>{ if(!ok)throw new Error(msg) }
function current<T extends Segment>(rows:readonly T[]): T[] {
  const out=new Map<string,T>(), seen=new Map<string,string>()
  for(const row of rows) {
    check(!!row.id && Number.isSafeInteger(row.revision) && row.revision>=1,'revision')
    const prev=out.get(row.id)
    const key=JSON.stringify([row.id,row.revision])
    // Os DTOs podem conter objetos aninhados. Usar todos os campos ao verificar revisões.
    const stable=JSON.stringify(row,(_,value)=>value&&typeof value==='object'&&!Array.isArray(value)
      ?Object.fromEntries(Object.keys(value).sort().map(k=>[k,value[k]])):value)
    if(seen.has(key))check(seen.get(key)===stable,'conflict')
    seen.set(key,stable)
    if(!prev||row.revision>prev.revision)out.set(row.id,row)
  }
  return [...out.values()]
}
export type Observation=Segment & {mode:Mode,skill:string,at:number,outcome:Outcome,
  eligible:boolean, // primeira tentativa independente de prática construída, com alvo observado
  predictedRecall?:number}
export function knowledge(rows:readonly Observation[],skill:string,mode:Mode){
  let p=.2,n=0
  const slip=.15,guess=.20,learn=.08
  const xs=current(rows).filter(r=>r.mode===mode&&r.skill===skill&&r.eligible)
    .sort((a,b)=>a.at-b.at||(a.id<b.id?-1:1))
  for(const r of xs){
    if(!['pass','miss'].includes(r.outcome))continue
    const ok=r.outcome==='pass'
    const yes=p*(ok?1-slip:slip), no=(1-p)*(ok?guess:1-guess)
    p=learn+(1-learn)*yes/(yes+no);n++
  }
  return {p,n,signal:n<4?'unknown':p<.4?'repair':p>.85?'probe':'ordinary'}
}
// Verificar se o FSRS superestima a recordação. O adaptador FSRS fornece a previsão anterior à resposta.
export function memory(rows:readonly Observation[],mode:Mode){
  const graded=current(rows).filter(x=>x.eligible&&x.mode===mode&&
    (x.outcome==='pass'||x.outcome==='miss')&&x.predictedRecall!==undefined)
    .sort((a,b)=>a.at-b.at||(a.id<b.id?-1:1)).slice(-60)
  const residuals=graded.map(x=>{
    const r=x.predictedRecall!
    check(Number.isFinite(r)&&r>=0&&r<=1,'recall')
    return (x.outcome==='pass'?1:0)-r
  })
  const avg=(xs:number[])=>xs.reduce((a,b)=>a+b,0)/xs.length
  const brier=residuals.length?avg(residuals.map(x=>x*x)):null
  if(graded.length<60)return {n:graded.length,brier,blocks:[],extra:false}
  const blocks=[avg(residuals.slice(0,30)),avg(residuals.slice(30))]
  return {n:60,brier,blocks,extra:blocks.every(x=>x<=-.10+1e-12)}
}
export type ArmTrial={
  skill:string, family:string, afterFamily:string|null, seconds:number, at:number,
  afterAt:number|null, outcome:Outcome|'skip'|null, clean:boolean
}
export type Pair=Segment & {mode:Mode,protocol:string,ordinal:number,endedAt:number,
  a:ArmTrial,b:ArmTrial,validMatch:boolean}
export function allocate(seedDraw:number,orderDraw:number) {
  check(seedDraw>=0&&seedDraw<1&&orderDraw>=0&&orderDraw<1,'draw')
  return {firstTarget:seedDraw<.5?'A':'B',firstShown:orderDraw<.5?'A':'B',pA:.5}
}
export function budget(ordinal:number,kind:'normal'|'intensive'|'exam'|'maintenance',activeMinutes:number){
  check(Number.isFinite(activeMinutes)&&activeMinutes>=0&&activeMinutes<=110,'budget')
  const eligible=Number.isInteger(ordinal)&&ordinal>=8&&ordinal<=89&&![14,21,30,45,60,75].includes(ordinal)&&(kind==='normal'||kind==='intensive')
  return {capSeconds:eligible?Math.floor(activeMinutes*60*.15):0,
    enroll:eligible&&ordinal<=75,policy:eligible&&ordinal>=29}
}
function score(t:ArmTrial,asOf:number){
  if(!t.clean||!t.family||!t.afterFamily||t.family===t.afterFamily||t.afterAt===null||t.afterAt>asOf)return null
  const elapsed=t.afterAt-t.at
  if(!Number.isFinite(elapsed)||elapsed<7*DAY||elapsed>14*DAY)return null
  if(t.outcome==='pass')return 1
  return ['miss','assisted','skip'].includes(t.outcome??'')?0:null
}
export function compare(rows:readonly Pair[],mode:Mode,protocol:string,asOf:number){
  check(Number.isFinite(asOf),'asOf')
  const matured=current(rows).filter(x=>x.mode===mode&&x.protocol===protocol&&x.endedAt+14*DAY<=asOf)
    .sort((a,b)=>a.endedAt-b.endedAt||(a.id<b.id?-1:1))
  let a=0,b=0,secA=0,secB=0,observed=0,wins=0,losses=0
  const gaps:number[]=[]
  const weeks=new Set<number>()
  for(const p of matured){
    check([p.a,p.b].every(t=>Number.isFinite(t.seconds)&&t.seconds>=0&&Number.isFinite(t.at)&&t.at<=p.endedAt),'trial data')
    secA+=p.a.seconds;secB+=p.b.seconds
    const x=score(p.a,asOf),y=score(p.b,asOf)
    if(!p.validMatch||x===null||y===null||p.a.skill===p.b.skill||!p.a.seconds||!p.b.seconds)continue
    if(Math.abs((p.a.afterAt!-p.a.at)-(p.b.afterAt!-p.b.at))>DAY)continue
    a+=x;b+=y;observed++
    wins+=Number(y>x);losses+=Number(x>y)
    gaps.push(y-x);weeks.add(Math.floor((p.ordinal-1)/7))
  }
  const enrolled=matured.length, coverage=enrolled?observed/enrolled:null
  const usable=observed>=20&&(coverage??0)>=.8&&weeks.size>=2
  const gap=observed?(b-a)/observed:null
  const rateA=usable&&secA>0?a*3600/secA:null
  const rateB=usable&&secB>0?b*3600/secB:null
  const lift=rateA!==null&&rateA>0&&rateB!==null?rateB/rateA-1:null
  const recent=gaps.slice(-10)
  const lastGap=recent.length===10?recent.reduce((v,x)=>v+x,0)/10:null
  // A pior hipótese para pares faltantes não pode inverter o sinal observado.
  const lowerGap=enrolled?(b-a-(enrolled-observed))/enrolled:null
  const informative=wins+losses>=8
  const promote=usable&&informative&&gap!==null&&gap>=.10&&lowerGap!==null&&lowerGap>0
    &&rateB!==null&&rateA!==null&&rateB>=rateA&&lastGap!==null&&lastGap>0
  return {mode,protocol,enrolled,observed,a,b,secA,secB,wins,losses,coverage,usable,gap,rateA,rateB,lift,
    lowerGap,lastGap,promote}
}
export type Summary=ReturnType<typeof compare>
export type Policy='baseline'|'trial'|'personalized'|'cooldown'
export function decide(s:Summary,prior:Policy,ordinal:number,optedIn:boolean,incident:boolean,coolUntil=0){
  // Chamar também quando uma adjudicação substituir uma evidência.
  // Levar o prazo anterior até a resolução do incidente, mesmo se a opção estiver desligada.
  // Para um incidente distinto, o orquestrador fixa novo prazo antes da chamada.
  const hold=incident&&coolUntil===0?ordinal+7:coolUntil
  if(!optedIn||ordinal<8)return {state:'baseline',until:hold,reason:'inactive'} as const
  if(incident)return {state:'cooldown',until:hold,reason:'quality'} as const
  if(ordinal<=coolUntil)return {state:'cooldown',until:coolUntil,reason:'hold'} as const
  const harm=s.lastGap!==null&&s.lastGap<=-.20
  if((prior==='cooldown'||coolUntil>0)&&harm)return {state:'cooldown',until:coolUntil,reason:'hold-harm'} as const
  if(harm||(prior==='personalized'&&!s.promote))
    return {state:'cooldown',until:ordinal+7,reason:harm?'harm':'lost-evidence'} as const
  if(ordinal>=29&&s.promote&&!harm)return {state:'personalized',until:0,reason:'supported'} as const
  return {state:'trial',until:0,reason:'collect'} as const
}
export function selectFormat(state:Policy,eligible:boolean,draw:number):{arm:Arm,pB:number}{
  check(draw>=0&&draw<1,'draw')
  const pB=state==='personalized'&&eligible ? .8 : 0
  return {arm:draw<pB?'B':'A',pB}
}
