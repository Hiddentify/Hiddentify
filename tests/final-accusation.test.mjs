import assert from "node:assert/strict";
import test, {after} from "node:test";
import {fileURLToPath} from "node:url";
import React from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {createServer} from "vite";
import react from "@vitejs/plugin-react";

const root=fileURLToPath(new URL("..",import.meta.url));
const vite=await createServer({configFile:false,appType:"custom",root,plugins:[react()],resolve:{alias:{"@":root}},server:{middlewareMode:true,hmr:false}});
after(()=>vite.close());
const {FinalAccusation}=await vite.ssrLoadModule("/components/final-accusation.tsx");
const noop=()=>{};
function render(count,required,locked=false,guesses=[]){
  const players=Array.from({length:count},(_,i)=>({id:`player-${i}`,name:`Player ${i}`,character:{name:`Suspect ${i}`,job:"Guest"},accusationSubmitted:i===0&&locked,accusationTargetIds:["secret-target"]}));
  return renderToStaticMarkup(React.createElement(FinalAccusation,{game:{room:{killerCount:required},me:{id:"player-0",isHost:true,accusationSubmitted:locked},players,case:{title:"Case test"},allSubmitted:false,discussion:{enabled:false,messages:[]}},clues:[{id:"a",number:1,packet:1,text:"A released clue."}],guesses,setGuesses:noop,accuse:noop,reveal:noop,busy:false,error:"",sendDiscussion:async()=>true,privateFolder:null}));
}
test("renders all ten suspects without exposing ballot targets",()=>{
  const html=render(10,3);
  assert.equal((html.match(/class="fa-suspect /g)||[]).length,10);
  assert.match(html,/Select all 3 killers/);
  assert.match(html,/A released clue/);
  assert.doesNotMatch(html,/secret-target/);
  assert.match(html,/class="fa-confirm" disabled=""/);
  assert.match(html,/class="fa-reveal" disabled=""/);
});
test("complete selections enable submission; locked ballots cannot be changed",()=>{
  const valid=render(6,2,false,["player-1","player-2"]);
  assert.doesNotMatch(valid,/class="fa-confirm" disabled=""/);
  const locked=render(6,2,true);
  assert.match(locked,/Your ballot is locked/);
  assert.doesNotMatch(locked,/class="fa-confirm"/);
});
