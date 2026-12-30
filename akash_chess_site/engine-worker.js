/* AKASH CHESS search worker. Requires chess.js 1.4.0 from the local offline cache. */
importScripts(new URL('./vendor/chess.min.js', self.location.href).href);
const VALUE={p:100,n:320,b:335,r:500,q:900,k:20000};
const table=new Map();
function evaluate(g){
 if(g.isCheckmate()) return g.turn()==='w'?-100000:100000;
 if(g.isDraw()) return 0;
 let score=0; const b=g.board();
 for(let r=0;r<8;r++)for(let f=0;f<8;f++){const p=b[r][f];if(!p)continue;let v=VALUE[p.type];const center=3.5-(Math.abs(3.5-f)+Math.abs(3.5-r))/2; if(p.type==='p')v+= (p.color==='w'?6-r:r-1)*7+center*5;if(p.type==='n'||p.type==='b')v+=center*13;if(p.type==='q')v+=center*3;if(p.type==='k'&&g.history().length>20)v+=center*5;score+=(p.color==='w'?1:-1)*v;}
 // Small mobility and check bonuses; all legal-move queries remain within worker.
 const turn=g.turn(); const mobility=g.moves().length;score+=(turn==='w'?1:-1)*mobility*2;
 if(g.isCheck())score+=(turn==='w'?-1:1)*24;
 return score;
}
function orderMoves(g,moves,ttMove){return moves.map(m=>{let s=0;if(m.san===ttMove)s+=100000;if(m.captured)s+=1000+VALUE[m.captured]*10-VALUE[m.piece];if(m.promotion)s+=800+VALUE[m.promotion];if(m.san.includes('+'))s+=80;if(m.san.includes('#'))s+=1000000;return {m,s};}).sort((a,b)=>b.s-a.s).map(x=>x.m);}
function search(g,depth,alpha,beta,deadline){
 if(Date.now()>deadline)throw 'timeout';
 if(depth<=0||g.isGameOver())return evaluate(g);
 const key=g.fen(),entry=table.get(key);let ttMove=entry?.move;
 if(entry&&entry.depth>=depth){if(entry.flag==='exact')return entry.score;if(entry.flag==='lower')alpha=Math.max(alpha,entry.score);else beta=Math.min(beta,entry.score);if(alpha>=beta)return entry.score;}
 const maximizing=g.turn()==='w';let best=maximizing?-Infinity:Infinity,bestMove=null;const a0=alpha,b0=beta;
 for(const m of orderMoves(g,g.moves({verbose:true}),ttMove)){g.move(m);const val=search(g,depth-1,alpha,beta,deadline);g.undo();if(maximizing){if(val>best){best=val;bestMove=m.san;}alpha=Math.max(alpha,best);}else{if(val<best){best=val;bestMove=m.san;}beta=Math.min(beta,best);}if(beta<=alpha)break;}
 let flag='exact';if(best<=a0)flag='upper';else if(best>=b0)flag='lower';table.set(key,{depth,score:best,move:bestMove,flag});if(table.size>50000)table.clear();return best;
}
onmessage=e=>{const {fen,id,level='medium',purpose='hint'}=e.data;try{const g=new Chess(fen);if(g.isGameOver()){postMessage({id,fen,purpose,move:null,reason:'No legal moves are available.'});return;}const cfg=level==='easy'?{max:1,ms:450}:level==='hard'?{max:4,ms:2400}:{max:3,ms:1400};if(purpose==='hint'){cfg.max=level==='hard'?4:3;cfg.ms=1800;}const deadline=Date.now()+cfg.ms;let best=g.moves({verbose:true})[0],bestScore=null,completed=0;for(let d=1;d<=cfg.max;d++){try{const rootMoves=orderMoves(g,g.moves({verbose:true}),null);let local=null,localScore=g.turn()==='w'?-Infinity:Infinity;for(const m of rootMoves){if(Date.now()>deadline)throw 'timeout';g.move(m);const v=search(g,d-1,-Infinity,Infinity,deadline);g.undo();if((g.turn()==='w'&&v>localScore)||(g.turn()==='b'&&v<localScore)){localScore=v;local=m;}}if(local){best=local;bestScore=localScore;completed=d;}}catch(_){break;}}
 if(level==='easy'&&purpose==='ai'&&Math.random()<0.28){const ms=g.moves({verbose:true});best=ms[Math.floor(Math.random()*ms.length)];}
 postMessage({id,fen,purpose,move:best?{from:best.from,to:best.to,san:best.san,promotion:best.promotion||null,piece:best.piece,captured:best.captured||null,flags:best.flags}:null,score:bestScore,depth:completed});
 }catch(err){postMessage({id,fen,purpose,error:String(err)});}};
