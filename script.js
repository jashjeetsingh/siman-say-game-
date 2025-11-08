const pads = Array.from(document.querySelectorAll('.pad'));
const startBtn = document.getElementById('start');
const strictBtn = document.getElementById('strict');
const levelEl = document.getElementById('level');
const bestEl = document.getElementById('best');
const speedSelect = document.getElementById('speed');

let sequence = [];
let playerIndex = 0;
let playing = false;
let strict = false;
let level = 0;
let best = Number(localStorage.getItem('simon_best') || 0);
bestEl.textContent = `Best: ${best}`;

const AudioCtx = window.AudioContext || window.webkitAudioContext;
const audioCtx = AudioCtx ? new AudioCtx() : null;
function playTone(freq, duration=300){
  if(!audioCtx) return;
  const o = audioCtx.createOscillator();
  const g = audioCtx.createGain();
  o.type = 'sine';
  o.frequency.value = freq;
  g.gain.value = 0.12;
  o.connect(g);
  g.connect(audioCtx.destination);
  o.start();
  setTimeout(()=>{g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.02); o.stop();}, duration);
}

const freqs = [392, 330, 262, 196];

function flashPad(i, ms=300){
  const pad = pads[i];
  pad.classList.add('active');
  playTone(freqs[i], ms);
  setTimeout(()=>pad.classList.remove('active'), ms);
}

function sleep(ms){return new Promise(r=>setTimeout(r,ms));}

async function playSequence(){
  const speed = Number(speedSelect.value);
  await sleep(300);
  for(let i=0;i<sequence.length;i++){
    flashPad(sequence[i], Math.max(120, speed - 120));
    await sleep(speed);
  }
}

function nextRound(){
  sequence.push(Math.floor(Math.random()*4));
  level = sequence.length;
  levelEl.textContent = `Level: ${level}`;
  playerIndex = 0;
  playSequence();
}

function resetGame(){
  sequence = [];
  playerIndex = 0;
  level = 0;
  levelEl.textContent = `Level: ${level}`;
  playing = false;
}

function startGame(){
  sequence = [];
  level = 0;
  playing = true;
  nextRound();
}

function handlePlayerInput(i){
  if(!playing) return;
  flashPad(i, 180);
  if(i === sequence[playerIndex]){
    playerIndex++;
    if(playerIndex === sequence.length){
      if(level > best){ best = level; localStorage.setItem('simon_best', best); bestEl.textContent = `Best: ${best}`; }
      setTimeout(()=> nextRound(), 600);
    }
  } else {
    playMistake();
    if(strict){ setTimeout(()=> startGame(), 900); }
    else { playerIndex = 0; setTimeout(()=> playSequence(), 900); }
  }
}

function playMistake(){
  if(audioCtx){
    playTone(120, 120); setTimeout(()=>playTone(140,120), 150); setTimeout(()=>playTone(100,120), 300);
  }
  pads.forEach(p=>p.classList.add('active'));
  setTimeout(()=>pads.forEach(p=>p.classList.remove('active')), 300);
}

pads.forEach((pad, idx)=>{
  pad.addEventListener('mousedown', ()=> handlePlayerInput(idx));
  pad.addEventListener('touchstart', (e)=>{ e.preventDefault(); handlePlayerInput(idx); }, {passive:false});
});

startBtn.addEventListener('click', ()=>{
  if(audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
  startGame();
});

strictBtn.addEventListener('click', ()=>{
  strict = !strict;
  strictBtn.textContent = `Strict: ${strict? 'on':'off'}`;
});

window.addEventListener('keydown', (e)=>{
  if(e.key >= '1' && e.key <= '4'){
    const idx = Number(e.key) - 1;
    handlePlayerInput(idx);
  } else if(e.key === 's' || e.key === 'S'){
    startBtn.click();
  }
});

pads.forEach((p, i)=>{
  p.tabIndex = 0;
  p.addEventListener('keydown', (e)=>{ if(e.key === 'Enter' || e.key === ' ') handlePlayerInput(i); });
});