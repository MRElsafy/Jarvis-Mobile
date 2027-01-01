// ===== ألعاب G =====
let gameBox=null;
function openGame(title){
  if(gameBox)gameBox.remove();
  gameBox=document.createElement('div');
  gameBox.style.cssText='position:fixed;inset:0;background:rgba(2,11,20,.97);z-index:60;overflow:auto;padding:16px;text-align:center';
  gameBox.innerHTML='<h2 style="color:#a5f3fc">'+title+'</h2>'
    +'<div id="gameBody"></div>'
    +'<button onclick="gameBox.remove()" style="margin-top:14px;background:#0c2a3a;color:#a5f3fc;border:1px solid #22d3ee;border-radius:10px;padding:10px 22px;font-size:16px">اقفل اللعبة</button>';
  document.body.appendChild(gameBox);
  return document.getElementById('gameBody');
}
// ===== الشطرنج =====
const PIECES={r:'♜',n:'♞',b:'♝',q:'♛',k:'♚',p:'♟',R:'♖',N:'♘',B:'♗',Q:'♕',K:'♔',P:'♙'};
let board=[],selected=null;
function startChess(){
  let body=openGame('♟ شطرنج، انت الأبيض');
  board=[
    ['r','n','b','q','k','b','n','r'],
    ['p','p','p','p','p','p','p','p'],
    ['','','','','','','',''],['','','','','','','',''],
    ['','','','','','','',''],['','','','','','','',''],
    ['P','P','P','P','P','P','P','P'],
    ['R','N','B','Q','K','B','N','R']];
  selected=null;
  body.innerHTML='<div id="chessMsg" style="color:#a5f3fc;margin-bottom:10px">دوس على قطعة وبعدين على الخانة اللي هتروحها</div>'
    +'<div id="chessBoard" style="display:grid;grid-template-columns:repeat(8,42px);justify-content:center"></div>';
  drawChess();
  speak('يلا شطرنج، انت الأبيض وابدأ انت');
}
function drawChess(){
  let el=document.getElementById('chessBoard');if(!el)return;
  el.innerHTML='';
  for(let r=0;r<8;r++)for(let c=0;c<8;c++){
    let d=document.createElement('div');
    let piece=board[r][c];
    d.textContent=PIECES[piece]||'';
    d.style.cssText='width:42px;height:42px;font-size:30px;display:flex;align-items:center;justify-content:center;cursor:pointer;'
      +'background:'+((r+c)%2?'#155e75':'#a5f3fc')+';'
      +'color:'+(piece==piece.toUpperCase()&&piece?'#fff':'#000')+';'
      +(selected&&selected[0]==r&&selected[1]==c?'outline:3px solid #facc15;':'');
    d.onclick=()=>chessTap(r,c);
    el.appendChild(d);
  }
}
function chessMoves(r,c){
  let p=board[r][c],white=p==p.toUpperCase(),moves=[];
  let dirs={n:[[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]],
    k:[[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]],
    b:[[-1,-1],[-1,1],[1,-1],[1,1]],r:[[-1,0],[1,0],[0,-1],[0,1]]};
  dirs.q=[...dirs.b,...dirs.r];
  let type=p.toLowerCase();
  if(type=='p'){
    let dir=white?-1:1,start=white?6:1;
    if(!board[r+dir]||!board[r+dir][c])moves.push([r+dir,c]);
    if(r==start&&!board[r+dir][c]&&!board[r+2*dir][c])moves.push([r+2*dir,c]);
    [-1,1].forEach(dc=>{
      let t=board[r+dir]&&board[r+dir][c+dc];
      if(t&&(t==t.toUpperCase())!=white)moves.push([r+dir,c+dc]);
    });
  }else if(type=='n'||type=='k'){
    dirs[type].forEach(([dr,dc])=>{
      let nr=r+dr,nc=c+dc;
      if(nr<0||nr>7||nc<0||nc>7)return;
      let t=board[nr][nc];
      if(!t||(t==t.toUpperCase())!=white)moves.push([nr,nc]);
    });
  }else{
    dirs[type].forEach(([dr,dc])=>{
      let nr=r+dr,nc=c+dc;
      while(nr>=0&&nr<8&&nc>=0&&nc<8){
        let t=board[nr][nc];
        if(!t)moves.push([nr,nc]);
        else{if((t==t.toUpperCase())!=white)moves.push([nr,nc]);break}
        nr+=dr;nc+=dc;
      }
    });
  }
  return moves;
}
function chessTap(r,c){
  let msg=document.getElementById('chessMsg');
  if(selected){
    let moves=chessMoves(selected[0],selected[1]);
    if(moves.some(([mr,mc])=>mr==r&&mc==c)){
      let captured=board[r][c];
      board[r][c]=board[selected[0]][selected[1]];
      board[selected[0]][selected[1]]='';
      if(board[r][c]=='P'&&r==0)board[r][c]='Q';
      selected=null;drawChess();
      if(captured=='k'){msg.textContent='كش ملك، انت كسبت';speak('كش ملك، انت كسبتني');return}
      msg.textContent='دوري أنا...';
      setTimeout(chessAI,600);
      return;
    }
  }
  let p=board[r][c];
  selected=(p&&p==p.toUpperCase())?[r,c]:null;
  drawChess();
}
function chessAI(){
  let msg=document.getElementById('chessMsg');if(!msg)return;
  let all=[];
  for(let r=0;r<8;r++)for(let c=0;c<8;c++){
    let p=board[r][c];
    if(p&&p==p.toLowerCase())
      chessMoves(r,c).forEach(([mr,mc])=>all.push({r,c,mr,mc,capture:board[mr][mc]}));
  }
  if(!all.length){msg.textContent='معنديش حركة، انت كسبت';return}
  let captures=all.filter(x=>x.capture);
  let move=(captures.length?captures:all)[Math.floor(Math.random()*(captures.length?captures.length:all.length))];
  let captured=board[move.mr][move.mc];
  board[move.mr][move.mc]=board[move.r][move.c];
  board[move.r][move.c]='';
  if(board[move.mr][move.mc]=='p'&&move.mr==7)board[move.mr][move.mc]='q';
  drawChess();
  if(captured=='K'){msg.textContent='كش ملك، أنا كسبت';speak('كش ملك، أنا كسبت المرة دي');return}
  msg.textContent=captured?'أكلت قطعتك، دورك':'لعبت، دورك';
}
// ===== الدومينو =====
let myTiles=[],aiTiles=[],pile=[],ends=null;
function startDomino(){
  let body=openGame('🁢 دومينو');
  let all=[];
  for(let i=0;i<=6;i++)for(let j=i;j<=6;j++)all.push([i,j]);
  all.sort(()=>Math.random()-.5);
  myTiles=all.slice(0,7);aiTiles=all.slice(7,14);pile=all.slice(14);
  ends=null;
  body.innerHTML='<div id="domMsg" style="color:#a5f3fc;margin-bottom:10px"></div>'
    +'<div id="domBoard" style="font-size:26px;color:#fff;min-height:44px"></div>'
    +'<div style="color:#67e8f9;margin:12px 0 6px">قطعك، دوس على اللي هتلعبها</div>'
    +'<div id="domHand"></div>'
    +'<button id="domDraw" style="margin-top:12px;background:#0c2a3a;color:#a5f3fc;border:1px solid #22d3ee;border-radius:10px;padding:10px 20px">اسحب من الكومة</button>';
  document.getElementById('domDraw').onclick=()=>{
    if(pile.length){myTiles.push(pile.pop());drawDomino('سحبت قطعة')}
    else drawDomino('الكومة خلصت');
  };
  drawDomino('ابدأ انت، دوس على أي قطعة');
  speak('يلا دومينو، ابدأ انت');
}
function tileText(t){return '['+t[0]+'|'+t[1]+']'}
function drawDomino(msg){
  let m=document.getElementById('domMsg');if(!m)return;
  m.textContent=msg+' | قطع G: '+aiTiles.length+' | الكومة: '+pile.length;
  document.getElementById('domBoard').textContent=
    ends?'الطرفين: '+ends[0]+' و '+ends[1]:'لسه مفيش لعب';
  let hand=document.getElementById('domHand');
  hand.innerHTML='';
  myTiles.forEach((t,i)=>{
    let b=document.createElement('button');
    b.textContent=tileText(t);
    b.style.cssText='margin:4px;background:#0c2a3a;color:#fff;border:1px solid #22d3ee;border-radius:10px;padding:12px 10px;font-size:18px';
    b.onclick=()=>playDomino(i);
    hand.appendChild(b);
  });
}
function fits(t){
  if(!ends)return 0;
  if(t[0]==ends[0]||t[1]==ends[0])return 0;
  if(t[0]==ends[1]||t[1]==ends[1])return 1;
  return -1;
}
function place(t,side){
  if(!ends){ends=[t[0],t[1]];return}
  let other=t[0]==ends[side]?t[1]:t[0];
  ends[side]=other;
}
function playDomino(i){
  let t=myTiles[i],side=fits(t);
  if(side<0){drawDomino('القطعة دي ما تنفعش على الطرفين');return}
  myTiles.splice(i,1);place(t,side);
  if(!myTiles.length){drawDomino('خلصت قطعك، انت كسبت');speak('انت كسبت الدومينو');return}
  drawDomino('لعبت '+tileText(t)+'، دوري...');
  setTimeout(dominoAI,700);
}
function dominoAI(){
  let i=aiTiles.findIndex(t=>fits(t)>=0);
  while(i<0&&pile.length){aiTiles.push(pile.pop());i=aiTiles.findIndex(t=>fits(t)>=0)}
  if(i<0){drawDomino('معنديش لعب، العب انت');return}
  let t=aiTiles.splice(i,1)[0];
  place(t,fits(t));
  if(!aiTiles.length){drawDomino('G لعب '+tileText(t)+' وخلص، هو كسب');speak('أنا كسبت الدومينو');return}
  drawDomino('G لعب '+tileText(t)+'، دورك');
}
window.startChess=startChess;
window.startDomino=startDomino;
