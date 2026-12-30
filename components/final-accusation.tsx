"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Check, ChevronDown, Clipboard, Eye, Gavel, LockKeyhole, MessageCircle, Send, Users } from "lucide-react";
import { choose, useLanguage } from "@/components/language";

export type DiscussionMessage = {id:string;senderPlayerId:string;senderName:string;body:string;createdAt:string};
type Suspect = {id:string;name:string;character:{name:string;job:string}|null;accusationSubmitted:boolean};
type FinalGame = {
  room:{killerCount:number};
  me:{id:string;isHost:boolean;accusationSubmitted:boolean};
  players:Suspect[];
  case:{title:string}|null;
  allSubmitted:boolean;
  discussion?:{enabled:boolean;messages:DiscussionMessage[]};
};
type Props = {game:FinalGame;clues:{id:string;number:number;text:string;packet:number}[];guesses:string[];setGuesses:(ids:string[])=>void;accuse:()=>void;reveal:()=>void;busy:boolean;error:string;sendDiscussion:(message:string)=>Promise<boolean>;privateFolder:ReactNode};

function Portrait({index}:{index:number}) {
  return <span aria-hidden="true" className="fa-portrait" style={{backgroundPosition:`${(index%5)*25}% ${Math.floor(index/5)*100}%`}} />;
}

export function FinalAccusation({game,clues,guesses,setGuesses,accuse,reveal,busy,error,sendDiscussion,privateFolder}:Props) {
  const {language}=useLanguage();
  const l=(en:string,sq:string)=>choose(language,en,sq);
  const [message,setMessage]=useState("");
  const [activePanel,setActivePanel]=useState<"evidence"|"discussion"|null>(null);
  const chatScroll=useRef<HTMLDivElement>(null);
  const required=game.room.killerCount;
  const voted=game.players.filter(p=>p.accusationSubmitted).length;
  const messages=game.discussion?.messages??[];
  const lastMessage=messages.at(-1)?.id;
  useEffect(()=>{if(chatScroll.current)chatScroll.current.scrollTop=chatScroll.current.scrollHeight},[lastMessage,activePanel]);
  const selected=guesses.filter(id=>game.players.some(p=>p.id===id));
  function toggle(id:string){
    if(busy||game.me.accusationSubmitted)return;
    if(selected.includes(id))setGuesses(selected.filter(x=>x!==id));
    else if(required===1)setGuesses([id]);
    else if(selected.length<required)setGuesses([...selected,id]);
  }
  async function submit(e:FormEvent){
    e.preventDefault();const body=message.trim();if(!body||busy||!game.discussion?.enabled)return;
    if(await sendDiscussion(body))setMessage(current=>current.trim()===body?"":current);
  }
  return <section className="fa-screen" aria-label={l("Final accusation","Akuza përfundimtare")}>
    <header className="fa-heading">
      <div><p>{game.case?.title}</p><h1>{l("Final Accusation","Akuza përfundimtare")}</h1></div>
      <div className="fa-status" aria-live="polite"><Users/><strong>{voted}/{game.players.length}</strong><span>{l("voted","kanë votuar")}</span><LockKeyhole/></div>
    </header>
    <div className="fa-mobile-tabs"><button onClick={()=>setActivePanel(activePanel==="evidence"?null:"evidence")} aria-expanded={activePanel==="evidence"}><Clipboard/>{l("Evidence","Provat")} ({clues.length})</button><button onClick={()=>setActivePanel(activePanel==="discussion"?null:"discussion")} aria-expanded={activePanel==="discussion"}><MessageCircle/>{l("Discussion","Diskutimi")}</button></div>
    <div className="fa-layout">
      <aside className={`fa-panel fa-evidence ${activePanel==="evidence"?"fa-open":""}`}>
        <h2><Clipboard/>{l("Evidence","Provat")}</h2>
        <div className="fa-panel-scroll">{clues.length?clues.map(clue=><article key={clue.id}><small>{l("Evidence","Prova")} {clue.number} · {l("Packet","Pakoja")} {clue.packet}</small><p>{clue.text}</p></article>):<p>{l("No released evidence.","Nuk ka prova të publikuara.")}</p>}</div>
      </aside>
      <div className="fa-table-scene">
        <div className="fa-scene-shade"/>
        <div className="fa-seats">{game.players.map((p,index)=>{
          const angle=2*Math.PI*index/game.players.length-Math.PI/2;
          return <button type="button" key={p.id} className={`fa-seat ${selected.includes(p.id)&&!game.me.accusationSubmitted?"fa-seat-selected":""}`} style={{left:`${50+38*Math.cos(angle)}%`,top:`${50+36*Math.sin(angle)}%`}} onClick={()=>toggle(p.id)} disabled={busy||game.me.accusationSubmitted} aria-label={p.character?.name??p.name}>
            <Portrait index={index}/><span>{p.character?.name??p.name}</span>
          </button>;
        })}</div>
        <div className="fa-scene-caption">{l("The final gathering","Mbledhja përfundimtare")}</div>
      </div>
      <aside className={`fa-panel fa-chat ${activePanel==="discussion"?"fa-open":""}`}>
        <h2><MessageCircle/>{l("Discussion","Diskutimi")}</h2>
        <div className="fa-panel-scroll fa-messages" role="log" aria-live="polite" ref={chatScroll}>
          {!game.discussion?.enabled?<p>{l("Room chat is unavailable. Discuss the evidence aloud.","Biseda në dhomë nuk është aktive. Diskutoni provat me zë.")}</p>:messages.length===0?<p>{l("Share your findings with everyone.","Ndaji zbulimet me të gjithë.")}</p>:messages.map(m=><div key={m.id} className={m.senderPlayerId===game.me.id?"fa-mine":""}><strong>{m.senderName}</strong><p>{m.body}</p></div>)}
          <div aria-hidden="true"/>
        </div>
        {game.discussion?.enabled&&<form className="fa-chat-form" onSubmit={submit}><input aria-label={l("Discussion message","Mesazhi i diskutimit")} value={message} onChange={e=>setMessage(e.target.value)} maxLength={280} placeholder={l("Type a message…","Shkruaj mesazh…")}/><button type="submit" disabled={busy||!message.trim()} aria-label={l("Send message","Dërgo mesazhin")}><Send/></button></form>}
      </aside>
      <section className="fa-ballot">
        <div className="fa-ballot-header"><div><h2>{required===1?l("Vote for the culprit","Voto për fajtorin"):l(`Select all ${required} killers`,`Zgjidh të ${required} vrasësit`)}</h2><p>{l("Votes stay secret until the host reveals the result.","Votat mbeten sekrete derisa drejtuesi të zbulojë rezultatin.")}</p></div>{!game.me.accusationSubmitted&&<span>{selected.length}/{required} {l("selected","zgjedhur")}</span>}</div>
        {game.me.accusationSubmitted?<div className="fa-locked"><Check/>{l("Your ballot is locked. Waiting for everyone to vote.","Vota jote u mbyll. Në pritje të votave të të gjithëve.")}</div>:<>
          <div className="fa-suspects">{game.players.map((p,index)=><button key={p.id} type="button" className={`fa-suspect ${selected.includes(p.id)?"fa-selected":""}`} aria-pressed={selected.includes(p.id)} onClick={()=>toggle(p.id)} disabled={busy||(required>1&&selected.length>=required&&!selected.includes(p.id))}><Portrait index={index}/><span className="fa-suspect-name">{p.character?.name??p.name}</span><small>{p.name}</small>{selected.includes(p.id)&&<Check className="fa-selection-mark"/>}</button>)}</div>
          <button className="fa-confirm" disabled={selected.length!==required||busy} onClick={accuse}><Gavel/>{l("Confirm accusation","Konfirmo akuzën")}</button>
        </>}
        <p className="fa-rule">{l("Investigators win when more than half of all ballots name the complete killer team.","Hetuesit fitojnë kur më shumë se gjysma e votave identifikojnë ekipin e plotë të vrasësve.")}</p>
        {game.me.isHost&&<button className="fa-reveal" disabled={!game.allSubmitted||busy} onClick={reveal}><Eye/>{l("Reveal vote & winner","Zbulo votat dhe fituesin")}</button>}
        {error&&<p role="alert" className="fa-error">{error}</p>}
      </section>
    </div>
    <details className="fa-private"><summary><LockKeyhole/>{l("Private role folder","Dosja private e rolit")}<ChevronDown/></summary>{privateFolder}</details>
  </section>;
}
