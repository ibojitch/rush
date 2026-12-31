/* Rush procedural audio: Web Audio setup, music, and sound effects. */
(function(root){
  const MASTER_VOLUME=.34;
  let muted=false,ac=null,master=null,musicBus=null,sfxBus=null,delay=null,delayGain=null;
  let musicTimer=0,musicStep=0;
  // Stage 3 uses a user-owned, 64 kbps Opus recording. Stream through the
  // browser's media element rather than decoding the entire 4-minute song to RAM.
  const STAGE3_BGM="assets/stage03-bgm.ogg?v=0.76", STAGE3_DURATION=263.56;
  const RECORDED_TRACKS={2:STAGE3_BGM,3:"assets/stage04-bgm.ogg?v=0.89",6:"assets/stage07-bgm.ogg"};
  let track=null,trackStage=-1,trackFailed=false,trackPending=false,trackWait=0,trackToken=0;
  let trackEpoch=0,trackStall=0,trackPosition=null;
  let musicPlaying=false,musicStage=-1,musicStar=false,stage6Allied=false,musicCampfire=false;
  // Short, pre-rendered voice supplied by the game creator. Separate from the music clock.
  let helpVoice=null,helpVoiceActive=false;
  const VICTORY_GAP_MS=2000,VICTORY_FADE_MS=2400;
  let victoryLogo=null,victoryPhase="none",victoryElapsed=0,victoryToken=0,victoryPending=false,victoryClear=false;
  function musicLevel(value){if(musicBus)musicBus.gain.value=.72*Math.max(0,Math.min(1,value));}
  function victoryGap(){
    if(victoryPhase!=="logo")return;
    victoryPhase="gap";victoryElapsed=0;victoryToken++;victoryPending=false;
    if(victoryLogo)victoryLogo.pause();
  }
  function resetStage7Victory(){
    victoryToken++;victoryPending=false;victoryElapsed=0;victoryPhase="none";victoryClear=false;
    if(victoryLogo){victoryLogo.pause();try{victoryLogo.currentTime=0;}catch{}}
    victoryLogo=null;musicLevel(1);
  }
  function resumeVictoryLogo(){
    if(victoryPhase!=="logo"||!victoryLogo||victoryPending||(!musicPlaying&&!victoryClear))return;
    if(victoryLogo.ended){victoryGap();return;}
    if(!victoryLogo.paused)return;
    const token=++victoryToken;victoryPending=true;
    try{Promise.resolve(victoryLogo.play()).then(()=>{if(victoryToken===token)victoryPending=false;}).catch(()=>{if(victoryToken===token)victoryGap();});}
    catch{if(victoryToken===token)victoryGap();}
  }
  function stage7Victory(){
    if(musicStage!==6||victoryPhase!=="none")return;
    pauseTrack();musicLevel(0);victoryPhase="logo";victoryElapsed=0;
    try{
      if(typeof root.Audio!=="function"){victoryGap();return;}
      const candidate=new root.Audio();
      if(!candidate.canPlayType('audio/ogg; codecs="opus"')){victoryGap();return;}
      candidate.preload="auto";candidate.loop=false;candidate.volume=MASTER_VOLUME*.95;candidate.muted=muted;
      candidate.addEventListener("ended",()=>{if(victoryLogo===candidate)victoryGap();});
      candidate.addEventListener("error",()=>{if(victoryLogo===candidate)victoryGap();});
      victoryLogo=candidate;candidate.src="assets/stage07-victory.ogg";resumeVictoryLogo();
    }catch{victoryGap();}
  }
  function advanceStage7Victory(dt){
    if(victoryPhase==="logo"){
      victoryElapsed+=dt;resumeVictoryLogo();
      if(victoryElapsed>18000)victoryGap(); // bounded media failure fallback
      return true;
    }
    if(victoryPhase==="gap"){
      victoryElapsed+=dt;
      if(victoryElapsed<VICTORY_GAP_MS)return true;
      victoryPhase="fade";victoryElapsed=0;musicTimer=0;musicStep=0;musicLevel(0);
    }
    if(victoryPhase==="fade"){
      victoryElapsed+=dt;musicLevel(victoryElapsed/VICTORY_FADE_MS);
      if(victoryElapsed>=VICTORY_FADE_MS)victoryPhase="normal";
    }
    return false;
  }
  function prepareHelpVoice(){
    if(helpVoice||typeof root.Audio!=="function")return;
    try{
      const candidate=new root.Audio();
      if(!candidate.canPlayType('audio/ogg; codecs="opus"'))return;
      candidate.preload="auto";candidate.loop=false;candidate.volume=.58;candidate.muted=muted;
      const finish=()=>{if(helpVoice===candidate)helpVoiceActive=false;};
      candidate.addEventListener("ended",finish);candidate.addEventListener("error",finish);
      helpVoice=candidate;candidate.src="assets/stage06-ibojitch-help.ogg?v=0.95";
    }catch{}
  }
  function playHelpVoice(){
    if(!helpVoiceActive||!helpVoice||!musicPlaying||musicStage!==5)return;
    const candidate=helpVoice;
    if(candidate.ended){helpVoiceActive=false;return;}
    try{Promise.resolve(candidate.play()).catch(()=>{if(helpVoice===candidate)helpVoiceActive=false;});}
    catch{helpVoiceActive=false;}
  }
  function helpCall(){
    if(musicStage!==5)return;
    prepareHelpVoice();if(!helpVoice)return;
    try{helpVoice.currentTime=0;}catch{}
    helpVoiceActive=true;playHelpVoice();
  }
  function resetHelpVoice(){
    helpVoiceActive=false;
    if(helpVoice){helpVoice.pause();try{helpVoice.currentTime=0;}catch{}}
    helpVoice=null;
  }
  function pauseTrack(rewind=false){
    if(track&&(trackPending||!track.paused)){trackToken++;trackEpoch++;trackPending=false;trackWait=0;track.pause();}
    trackStall=0;trackPosition=null;
    if(track&&rewind){trackEpoch++;try{track.currentTime=0;}catch{}}
  }
  function failTrack(){
    trackFailed=true;pauseTrack();
  }
    function recordedTrack(index){return musicCampfire?STAGE3_BGM:index===5&&stage6Allied?"assets/stage06-ally-bgm.ogg?v=0.95":index===6&&victoryPhase!=="none"?undefined:RECORDED_TRACKS[index];}
  function setStage6Ally(enabled){stage6Allied=!!enabled;if(musicPlaying&&musicStage===5&&stage6Allied&&!musicStar&&!musicCampfire)playRecorded();}
  function playRecorded(dt=0){
    const trackKey=musicCampfire?"campfire":musicStage;
    if(trackStage!==trackKey){pauseTrack(true);trackToken++;track=null;trackStage=trackKey;trackFailed=false;trackPending=false;trackWait=0;}
    if(trackFailed||!recordedTrack(musicStage))return false;
    try{
      if(!track){
        if(typeof root.Audio!=="function"){trackFailed=true;return false;}
        const candidate=new root.Audio();
        if(!candidate.canPlayType('audio/ogg; codecs="opus"')){trackFailed=true;return false;}
        candidate.preload="none";candidate.loop=true;candidate.volume=MASTER_VOLUME*.72*(musicCampfire ? .6 : 1);candidate.muted=muted;
        candidate.addEventListener("error",()=>{if(track===candidate)failTrack();});
        candidate.addEventListener("seeking",()=>{if(track===candidate){trackEpoch++;trackStall=0;trackPosition=null;}});
        track=candidate;candidate.src=recordedTrack(musicStage);
      }
      if(trackPending){
        trackWait+=dt;
        if(trackWait>=8000){failTrack();return false;}
        return true;
      }
      if(!track.paused){
        // A stalled stream must not disable boss attacks indefinitely.
        const position=track.currentTime;
        if(trackPosition!==null&&position===trackPosition)trackStall+=dt;
        else trackStall=0;
        trackPosition=position;
        if(trackStall>=8000){failTrack();return false;}
        return true;
      }
      trackPending=true;trackWait=0;const token=++trackToken;
      const started=track.play();
      Promise.resolve(started).then(()=>{
        if(token!==trackToken)return;
        trackPending=false;trackWait=0;
      }).catch(()=>{if(token===trackToken)failTrack();});
      return true;
    }catch{failTrack();return false;}
  }
  function setPlaying(playing,index,star=false,campfire=false,clear=false){
    musicPlaying=!!playing;musicStage=index;musicCampfire=!!campfire;musicStar=!!star&&!musicCampfire;
    if(index!==6&&victoryPhase!=="none")resetStage7Victory();
    victoryClear=index===6&&!!clear;
    if(index===6&&victoryLogo&&victoryPhase==="logo"){
      if(musicPlaying||victoryClear)resumeVictoryLogo();
      else{victoryToken++;victoryPending=false;victoryLogo.pause();}
    }
    if(index!==5||musicCampfire)resetHelpVoice();else if(musicPlaying){prepareHelpVoice();if(helpVoiceActive)playHelpVoice();}else if(helpVoice)helpVoice.pause();
    if(musicPlaying&&recordedTrack(musicStage)&&!musicStar)playRecorded();
    else pauseTrack();
  }

  function audio(){
    if(!ac){
      const AC=root.AudioContext||root.webkitAudioContext;
      if(!AC)return null;
      ac=new AC();master=ac.createGain();musicBus=ac.createGain();sfxBus=ac.createGain();
      const compressor=ac.createDynamicsCompressor();delay=ac.createDelay(.6);delayGain=ac.createGain();
      master.gain.value=MASTER_VOLUME;musicBus.gain.value=.72;sfxBus.gain.value=.95;
      delay.delayTime.value=.19;delayGain.gain.value=.18;
      musicBus.connect(master);sfxBus.connect(master);musicBus.connect(delay);sfxBus.connect(delay);delay.connect(delayGain);delayGain.connect(master);
      master.connect(compressor);compressor.connect(ac.destination);
    }
    if(ac.state==="suspended")ac.resume();
    return ac;
  }

  function setMuted(next){
    muted=!!next;const a=audio();
    if(master&&a)master.gain.setValueAtTime(muted?0:MASTER_VOLUME,a.currentTime);
    if(track)track.muted=muted;
    if(helpVoice)helpVoice.muted=muted;
    if(victoryLogo)victoryLogo.muted=muted;
    // Muting audio does not stop the song clock or change game difficulty.
    if(musicPlaying&&recordedTrack(musicStage)&&!musicStar)playRecorded();
  }

  function voice(f1,f2=f1,d=.12,type="square",v=.12,options={}){
    if(muted)return;const a=audio();if(!a)return;
    const t=a.currentTime+(options.delay||0),o=a.createOscillator(),g=a.createGain(),filter=a.createBiquadFilter();
    o.type=type;o.detune.value=options.detune||0;o.frequency.setValueAtTime(Math.max(30,f1),t);o.frequency.exponentialRampToValueAtTime(Math.max(30,f2),t+d);
    filter.type="lowpass";filter.frequency.setValueAtTime(options.cutoff||5200,t);if(options.cutoffEnd)filter.frequency.exponentialRampToValueAtTime(options.cutoffEnd,t+d);
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+(options.attack||.008));g.gain.exponentialRampToValueAtTime(.0001,t+d);
    o.connect(filter);filter.connect(g);g.connect(options.bus||sfxBus);o.start(t);o.stop(t+d+.03);
  }

  function noise(d=.08,v=.06,options={}){
    if(muted)return;const a=audio();if(!a)return;
    const length=Math.max(1,Math.floor(a.sampleRate*d)),buffer=a.createBuffer(1,length,a.sampleRate),data=buffer.getChannelData(0);
    for(let i=0;i<length;i++)data[i]=(Math.random()*2-1)*(1-i/length);
    const source=a.createBufferSource(),filter=a.createBiquadFilter(),g=a.createGain(),t=a.currentTime+(options.delay||0);
    filter.type=options.filterType||"highpass";filter.frequency.value=options.cutoff||900;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);
    source.buffer=buffer;source.connect(filter);filter.connect(g);g.connect(options.bus||sfxBus);source.start(t);
  }

  const sfx={helpCall,radio:()=>noise(.28,.12,{filterType:"bandpass",cutoff:1800}),
    jump:()=>{voice(250,620,.14,"square",.12,{cutoff:2600});voice(500,900,.10,"sine",.07,{delay:.025});},
    shot:()=>{voice(1050,170,.11,"sawtooth",.10,{cutoff:4200,cutoffEnd:500});voice(1700,420,.07,"square",.055);noise(.07,.045,{cutoff:1600});},
    shotUnlock:()=>{[523.25,659.25,783.99].forEach((f,i)=>voice(f,f,.16,"triangle",.11,{delay:i*.07,cutoff:3600}));},
    voiceFail:()=>{voice(190,95,.10,"sine",.045,{cutoff:750,cutoffEnd:280});noise(.05,.018,{cutoff:1200});},
    bossLaser:()=>{voice(150,72,.48,"sawtooth",.06,{cutoff:1200,cutoffEnd:440});noise(.18,.025,{cutoff:2400});},
    voiceAttack:kind=>{
      if(kind==="p"){voice(760,380,.09,"square",.075,{cutoff:3200});noise(.045,.022,{cutoff:2600});}
      else if(kind==="s"){noise(.20,.04,{cutoff:4200});voice(980,640,.16,"triangle",.035,{cutoff:3000});}
      else if(kind==="b"){[0,.075,.15].forEach((delay,i)=>voice(180-i*18,105-i*12,.11,"square",.06,{delay,cutoff:1100}));}
      else{voice(105,48,.36,"sawtooth",.09,{cutoff:850,cutoffEnd:260});[0,.08,.16,.24].forEach((delay,i)=>voice(180-i*20,105-i*12,.10,"triangle",.035,{delay,cutoff:900}));}
    },
    hit:()=>{voice(190,55,.18,"sawtooth",.14,{cutoff:1300,cutoffEnd:250});voice(95,45,.22,"square",.07);noise(.12,.075,{cutoff:420});},
    coin:()=>{voice(740,740,.09,"square",.09,{cutoff:3600});voice(1110,1110,.12,"triangle",.08,{delay:.065});voice(1480,1480,.16,"sine",.045,{delay:.12});},
    heal:()=>{[523.25,659.25,783.99].forEach((f,i)=>voice(f,f*1.01,.24,"sine",.08,{delay:i*.07,attack:.02}));},
    maxHp:()=>{[392,523.25,659.25,783.99].forEach((f,i)=>voice(f,f*1.015,.34,"triangle",.085,{delay:i*.075,attack:.025}));},
    star:()=>{[523.25,659.25,783.99,1046.5,1318.5].forEach((f,i)=>voice(f,f*1.02,.28,"square",.065,{delay:i*.055,cutoff:4800}));},
    enemyShot:()=>{voice(360,115,.16,"sawtooth",.055,{cutoff:1800,cutoffEnd:350});noise(.055,.025,{cutoff:2100});},
    awakenStart:()=>{voice(115,42,.43,"sine",.12,{cutoff:700,cutoffEnd:260});noise(.32,.055,{filterType:"lowpass",cutoff:1300});},
    awakenReveal:()=>{voice(450,1900,.38,"sine",.075,{attack:.025,cutoff:3400});voice(1730,2350,.28,"triangle",.045,{delay:.14,cutoff:5000});noise(.23,.035,{cutoff:5200});},
    clear:()=>{
      [523.25,659.25,783.99,1046.5].forEach((f,i)=>{voice(f,f,.28,"triangle",.10,{delay:i*.105,bus:sfxBus});voice(f/2,f/2,.34,"sine",.055,{delay:i*.105,bus:sfxBus});});
      [523.25,659.25,783.99].forEach(f=>voice(f,f,.75,"sine",.035,{delay:.48,bus:sfxBus}));
    }
  };

  function resetMusic(stageReset=false){
    musicTimer=0;musicStep=0;
    if(stageReset){
      musicPlaying=false;musicStage=-1;musicStar=false;stage6Allied=false;musicCampfire=false;resetHelpVoice();resetStage7Victory();pauseTrack(true);
      // A new attempt gets one fresh media load after a failure, not a retry loop.
      if(trackFailed){trackToken++;track=null;trackStage=-1;trackFailed=false;trackPending=false;trackWait=0;trackStall=0;trackPosition=null;trackEpoch++;}
    }
  }
  function updateMusic({dt,player,theme,stageIndex}){
    musicStage=stageIndex;musicStar=player.starTime>0;
    if(stageIndex!==6&&victoryPhase!=="none")resetStage7Victory();
    if(stageIndex===6&&victoryPhase!=="none"&&advanceStage7Victory(dt))return;
    if(musicPlaying&&recordedTrack(musicStage)&&!musicStar&&playRecorded(dt))return;
    if(muted){pauseTrack();return;}
    pauseTrack();musicTimer-=dt;if(musicTimer>0)return;
    if(player.starTime>0){
      musicTimer=95;const starNotes=[523.25,659.25,783.99,1046.5,783.99,659.25,880,1046.5],step=musicStep%16,f=starNotes[musicStep%starNotes.length];
      voice(f,f*1.005,.13,"square",.045,{cutoff:5200,bus:musicBus});if(step%2===0)voice(step%4===0?130.81:196,step%4===0?130.81:196,.18,"triangle",.06,{cutoff:1100,bus:musicBus});if(step%2===1)noise(.035,.025,{cutoff:5200,bus:musicBus});if(step%4===0)voice(105,48,.10,"sine",.075,{cutoff:420,bus:musicBus});musicStep++;return;
    }
    musicTimer=170;const notes=theme.notes,step=musicStep%16;
    if(![3,7,11].includes(step)){const f=notes[musicStep%notes.length]*(step===14?2:1);voice(f,f*.998,.24,stageIndex===2?"triangle":"square",.035,{attack:.018,cutoff:stageIndex===0?3400:2600,bus:musicBus});voice(f*2,f*2,.16,"sine",.012,{delay:.012,bus:musicBus});}
    if(step%4===0){const bass=step%8===0?notes[0]/2:notes[2]/2;voice(bass,bass*.99,.52,"triangle",.075,{attack:.012,cutoff:850,bus:musicBus});voice(92,48,.13,"sine",.09,{cutoff:350,bus:musicBus});}
    if(step%8===0)[notes[0],notes[2],notes[4]].forEach((f,i)=>voice(f/2,f/2,.9,"sine",.022,{delay:i*.012,attack:.08,cutoff:1800,bus:musicBus}));
    if(step%2===1)noise(.045,stageIndex===2?.016:.026,{cutoff:4200,bus:musicBus});if(step===6||step===14)noise(.11,.03,{filterType:"bandpass",cutoff:1200,bus:musicBus});musicStep++;
  }

  ["pointerdown","keydown","touchstart"].forEach(ev=>root.addEventListener(ev,audio,{once:true,capture:true}));
  function stage3Clock(){
    if((trackStage===2&&trackFailed)||typeof root.Audio!=="function")return {state:"unavailable"};
    if(!musicPlaying||musicStage!==2||musicStar)return {state:"suspended"};
    if(trackStage!==2||!track||trackPending||track.paused||track.seeking||track.readyState<2)return {state:"waiting"};
    const time=track.currentTime, reported=track.duration;
    if(!Number.isFinite(time)||time<0)return {state:"waiting"};
    // Cloudflare Pages ignores Range for Ogg; Chromium plays it normally but
    // can report Infinity until EOF. The version-pinned file is known to be
    // 263.56 s. Keep finite metadata (including mismatches) authoritative.
    const duration=Number.isFinite(reported)&&reported>0?reported:STAGE3_DURATION;
    return {state:"playing",time,duration,epoch:trackEpoch,durationSource:duration===reported?"media":"known-file"};
  }
  root.RushSound={audio,setMuted,resetMusic,updateMusic,setPlaying,setStage6Ally,stage7Victory,isHelpCallPlaying:()=>helpVoiceActive,stage3Clock,sfx};
})(globalThis);
