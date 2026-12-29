/* Stage 3 pre-aligned performance data from the user's existing audio.
 * Source asset: assets/stage03-bgm.ogg (Git blob 8968b4008c11053513846d264c011eb64439c254).
 * Times are milliseconds relative to the existing 263.56-second track.
 * The runtime never calls a speech recognition or music API. */
(function(root){
  "use strict";
  const DURATION=263560, MAX_ADVANCE=450;
  const catalogAttacks=Object.freeze([[13874,"小さな頃の　日曜日"],[20082,"朝日が差し込む　お手洗い"],[26920,"耳をすませば　聞こえてきた"],[33306,"誰かが僕を　呼ぶような声"],[39521,"便器の中を　のぞき込むと"],[45887,"そこには小さな　命のかたち"],[53366,"あの日の僕は　まだ知らなかった"],[59021,"君にも声が　あるということ"],[68649,"うんこの鳴き声　聞こえるかい"],[74474,"どこか懐かしい　優しい声"],[81416,"昨日食べた　あのごはんが"],[87554,"姿を変えて　旅に出る"],[93849,"ありがとう　さようなら"],[97119,"君のことは　忘れない"],[100565,"レバーをそっと　引きながら"],[104319,"僕は静かに　見送った"],[108349,"ウンコー"],[109944,"ウンコー"],[111548,"ウンコッコー"],[114823,"ウンコー"],[116425,"ウンコー"],[118027,"ウンコッコー"],[120860,"大人になって　忙しくなって"],[124126,"ゆっくり座ることも　なくなった"],[127329,"出そうで出ない　そんな朝には"],[130342,"人生の厳しさを　知りました"],[133666,"力を入れても　ダメなとき"],[137084,"力を抜いたら　うまくいく"],[139940,"そんな当たり前の　ことさえも"],[143446,"君が僕に　教えてくれた"],[151269,"形も色も　違うけど"],[156116,"みんな誰かの　大切なうんこ"],[162474,"この広い空の　下で今日も"],[169460,"誰かがそっと　踏ん張っている"],[180345,"うんこの鳴き声　聞こえるかい"],[186132,"あの日と変わらぬ　優しい声"],[192989,"どんなに辛い　昨日だって"],[198661,"水に流して　生きてゆこう"],[205303,"ありがとう　さようなら"],[208619,"また明日も　会えるかな"],[211865,"紙がないことに　気づいたのは"],[215819,"君を見送った　そのあとでした"]].map(Object.freeze));
  // Estimated extra vocal cues from an audio listen of the non-catalog outro.
  // Not word-level verified: keep separate so the exact written lyrics stay auditable.
  const outroAttacks=Object.freeze([[220350,"ウンコー"],[221950,"ウンコー"],[223550,"ウンコー"],[226850,"ウンコー"],[228450,"ウンコー"],[230050,"ウンコー"]].map(Object.freeze));

  // Suno measured beat onsets (72.3 BPM overall, original 263.56 s version).
  const beats=Object.freeze([589,1434,2277,3117,3955,4791,5627,6465,7305,8145,8987,9830,10673,11516,12358,13196,14031,14860,15686,16510,17333,18156,18979,19803,20626,21451,22276,23102,23928,24755,25583,26411,27239,28065,28889,29710,30530,31351,32174,32997,33822,34648,35476,36303,37131,37958,38785,39609,40434,41257,42079,42900,43720,44541,45363,46185,47008,47832,48656,49481,50307,51133,51960,52788,53616,54445,55274,56102,56931,57759,58588,59417,60245,61077,61913,62753,63597,64444,65292,66140,66988,67835,68683,69529,70370,71205,72035,72860,73682,74505,75327,76150,76974,77798,78621,79445,80270,81095,81920,82745,83570,84394,85218,86041,86863,87685,88505,89327,90148,90970,91792,92615,93440,94269,95099,95930,96761,97589,98413,99235,100055,100874,101691,102509,103327,104146,104967,105789,106613,107437,108261,109082,109901,110717,111531,112343,113155,113966,114777,115588,116398,117209,118020,118831,119642,120453,121265,122078,122891,123704,124517,125330,126143,126958,127774,128590,129406,130223,131041,131858,132676,133493,134311,135128,135945,136762,137579,138396,139213,140030,140846,141663,142479,143297,144113,144930,145748,146565,147384,148202,149021,149841,150662,151483,152302,153121,153939,154757,155573,156392,157210,158028,158848,159666,160486,161304,162123,162941,163759,164577,165395,166213,167032,167850,168667,169484,170300,171117,171933,172750,173573,174403,175240,176082,176932,177788,178650,179516,180376,181224,182057,182879,183691,184502,185313,186125,186936,187748,188559,189371,190183,190997,191813,192632,193454,194278,195102,195925,196747,197566,198385,199201,200018,200835,201652,202469,203288,204108,204930,205754,206578,207401,208224,209048,209871,210694,211517,212340,213163,213985,214808,215631,216454,217276,218099,218922,219745,220567,221390,222213,223036,223858,224681,225504,226326,227149,227971,228793,229616,230439,231263,232086,232910,233733,234553,235373,236193,237012,237833,238656,239485,240329,241190,242069,242966,243881,244814,245748,246670,247580,248476,249360,250231,251101,251971,252843,253715,254603,255506,256426,257355,258285,259214,260143,261072,262001,262931]);
  const vocals=Object.freeze([[13874,15646],[16295,16579],[17299,17379],[18008,18846],[20082,22834],[23832,23912],[24070,25430],[26920,28890],[29973,31916],[33306,34116],[34920,35265],[35459,36463],[36614,37067],[39493,39601],[40251,42133],[43254,45048],[45887,46773],[46906,48226],[48492,51011],[53366,54400],[55840,58256],[59021,59902],[60203,60976],[62484,62882],[63292,65353],[68649,73695],[74474,77236],[77734,80346],[81416,82804],[83102,83182],[83347,83716],[84382,85024],[85172,86647],[87554,89997],[90152,91582],[93849,96706],[97119,98580],[98683,100003],[100565,100645],[100874,102380],[102841,103899],[104319,104479],[104899,106283],[106495,107901],[108349,109393],[109944,110990],[111548,113018],[114823,115886],[116425,117502],[118027,119489],[120860,122362],[122497,123975],[124126,126091],[126509,127005],[127329,130155],[130342,133347],[133666,133746],[134321,135384],[135541,136453],[136869,138579],[138821,139722],[139940,141843],[141997,142387],[142905,143145],[143446,144756],[145110,147269],[150214,152685],[152976,154868],[156116,156795],[157494,160600],[162474,165336],[165603,166707],[166839,168415],[169460,171030],[172776,172856],[173033,175242],[180345,180425],[180568,182447],[182615,184144],[184751,184911],[186132,188650],[189330,191804],[192989,193229],[193803,195172],[196195,198187],[198661,200641],[201199,203204],[205303,208169],[208619,211264],[211865,213832],[214301,215562],[215819,217409],[217604,219492],[220350,221530],[221950,223250],[223550,225350],[226850,228050],[228450,229650],[230050,231650]].map(Object.freeze));
  // Preserve the source lyric-card text; split only at its written spaces.
  // Internal cue times are estimated from the existing aligned vocal spans.
  function splitCatalogAttacks(){
    return catalogAttacks.flatMap(([start,line],i)=>{
      const words=line.trim().split(/\s+/u);
      if(words.length===1)return [[start,words[0]]];
      const limit=catalogAttacks[i+1]?.[0]??outroAttacks[0][0];
      const spans=vocals.filter(([a,b])=>b>start&&a<limit);
      const end=Math.min(limit-100,Math.max(start+400,...spans.map(s=>s[1])));
      const total=words.reduce((n,w)=>n+Array.from(w).length,0);
      let count=0,previous=start;
      return words.map((word,j)=>{
        let onset=start;
        if(j){
          const estimate=start+(end-start)*count/total;
          const possible=spans.map(s=>s[0]).filter(t=>t>=previous+500&&t<=limit-500);
          const nearest=possible.sort((a,b)=>Math.abs(a-estimate)-Math.abs(b-estimate))[0];
          onset=Math.round(Math.max(previous+500,Math.min(limit-500,nearest!==undefined&&Math.abs(nearest-estimate)<=700?nearest:estimate)));
        }
        count+=Array.from(word).length;previous=onset;
        return [onset,word];
      });
    });
  }
  const attacks=Object.freeze([...splitCatalogAttacks(),...outroAttacks].map(Object.freeze));
  function create(){return {previous:null,epoch:null,engaged:false};}
  function usable(clock){return clock&&clock.state==="playing"&&Number.isFinite(clock.time)&&
    Number.isFinite(clock.duration)&&Math.abs(clock.duration*1000-DURATION)<250&&clock.time>=0;}
  function cross(state,clock,engaged,events,timeOf){
    if(!usable(clock)){state.previous=null;state.engaged=false;return null;}
    const now=clock.time*1000,prev=state.previous,epoch=state.epoch;
    state.previous=now;state.epoch=clock.epoch;
    const wasEngaged=state.engaged;state.engaged=!!engaged;
    if(prev===null||epoch!==clock.epoch||now<prev||now-prev>MAX_ADVANCE){
      // Seek, loop, pause, or long task stall: consume past cues, never catch up.
      return null;
    }
    if(!engaged||!wasEngaged||now===prev)return null;
    return events.find(event=>timeOf(event)>prev&&timeOf(event)<=now)??null;
  }
  function advance(state,clock,engaged){
    const next=cross(state,clock,engaged,attacks,v=>v[0]);
    return next?{time:next[0],text:next[1]}:null;
  }
  function advanceBeat(state,clock,engaged){
    return cross(state,clock,engaged,beats,v=>v);
  }
  function mouth(clock){
    if(!usable(clock))return 0;
    const t=clock.time*1000,span=vocals.find(([start,end])=>t>=start&&t<end);
    if(!span)return 0;
    const edge=Math.min(1,(t-span[0])/65,(span[1]-t)/65);
    return Math.max(.16,edge*(.58+.42*Math.abs(Math.sin(t*Math.PI/106))));
  }
  root.RushLyrics=Object.freeze({duration:DURATION,attacks,catalogAttacks,outroAttacks,vocals,beats,create,usable,advance,advanceBeat,mouth});
})(globalThis);
