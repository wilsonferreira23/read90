// Simula apenas o controlador. As respostas artificiais exercitam ramos, sem estimar aprendizagem humana.
import {DAY,budget,compare,decide} from './adaptacao.ts'
import assert from 'node:assert/strict'
const examples=[]
const exams=[1,7,14,21,30,45,60,75,90]
for(const name of ['vantagem persistente','empate','piora após adoção','dados incompletos','ganho imediato sem retenção']){
 const rows=[],timeline=[]
 let immediateA=0,immediateB=0
 let prev={state:'baseline',until:0}, firstActive=null
 for(let ordinal=1;ordinal<=90;ordinal++){
   const kind=exams.includes(ordinal)?'exam':'normal'
   const gates=budget(ordinal,kind,70)
   const clock=ordinal*DAY
   const summary=compare(rows,'WRITE','demo',clock)
   assert.equal(summary.enrolled,rows.filter(p=>p.endedAt+14*DAY<=clock).length)
   const decision=decide(summary,prev.state,ordinal,true,false,prev.until)
   if(prev.state!==decision.state)timeline.push({ordinal,state:decision.state,reason:decision.reason})
   prev=decision
   if(decision.state==='personalized'&&!firstActive)firstActive=ordinal
   if(!gates.enroll||decision.state==='cooldown')continue
   const i=rows.length
   const base=i%2===1
   const alternative=name==='empate'||name==='ganho imediato sem retenção'?base:
      name==='piora após adoção'&&ordinal>=45?false:true
   // O acerto durante a prática é registrado em separado. Nunca informa a escolha.
   immediateA+=Number(base)
   immediateB+=Number(name==='ganho imediato sem retenção'||alternative)
   const probe=ordinal+(exams.includes(ordinal+9)?10:9)
   assert(!exams.includes(probe)&&probe<=89)
   function arm(id,pass,missing=false){
     return {skill:id+i,family:'source',afterFamily:'unseen',seconds:90,at:clock,afterAt:missing?null:probe*DAY,
       outcome:missing?null:pass?'pass':'miss',clean:true}
   }
   rows.push({id:'pair'+i,ordinal,mode:'WRITE',protocol:'demo',revision:1,endedAt:clock+120000,validMatch:true,
     a:arm('a',base),b:arm('b',alternative,name==='dados incompletos'&&i%2===0)})
 }
 if(name==='vantagem persistente')assert.equal(prev.state,'personalized')
 else if(name==='piora após adoção')assert(firstActive&&timeline.filter(t=>t.state==='cooldown').length===1&&prev.state!=='personalized')
 else assert.equal(firstActive,null)
 const end=compare(rows,'WRITE','demo',90*DAY)
 if(name==='ganho imediato sem retenção')assert(immediateB>immediateA&&end.b===end.a)
 if(name==='dados incompletos')assert(end.coverage<.8)
 examples.push({cenario:name,pares:rows.length,acertosNoTreino:[immediateA,immediateB],
   paresMaduros:end.enrolled,paresCompletos:end.observed,acertosPosteriores:[end.a,end.b],
   mudancas:timeline,estadoFinal:prev.state})
}
console.log(JSON.stringify({tipo:'SIMULAÇÃO DO CONTROLADOR · SEM DADOS DE ALUNO',cenarios:examples},null,2))
