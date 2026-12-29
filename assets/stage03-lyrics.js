/* Stage 3 pre-aligned performance data from the user's existing audio.
 * Source asset: assets/stage03-bgm.ogg (Git blob 8968b4008c11053513846d264c011eb64439c254).
 * Times are milliseconds relative to the existing 263.56-second track.
 * The runtime never calls a speech recognition or music API. */
(function(root){
  "use strict";
  const DURATION=263560, MAX_ADVANCE=450, MIN_INTERVAL=1400, MAX_ACTIVE=2;
  const attacks=Object.freeze([[13874,"小さな頃"],[17299,"日曜日"],[20082,"朝日が"],[23832,"お手洗い"],[26920,"耳をすませば"],[29973,"聞こえてきた"],[33306,"誰かが僕を"],[34920,"呼ぶような"],[39521,"便器の中を"],[43254,"のぞき込むと"],[46906,"小さな"],[48492,"命のかたち"],[53366,"あの日の僕は"],[59021,"君にも声が"],[62484,"あるということ"],[68649,"うんこの鳴き声"],[70931,"聞こえるかい"],[74474,"どこか懐かしい"],[77734,"優しい声"],[81416,"昨日食べた"],[84382,"あのごはんが"],[87554,"姿を変えて"],[90152,"旅に出る"],[93849,"ありがとう"],[95351,"さようなら"],[97119,"君のことは"],[98683,"忘れない"],[100565,"レバーをそっと"],[102841,"引きながら"],[104319,"僕は静かに"],[106495,"見送った"],[108349,"ウンコー"],[109944,"ウンコー"],[111548,"ウンコッコー"],[114823,"ウンコー"],[116425,"ウンコー"],[118027,"ウンコッコー"],[120860,"大人になって"],[122497,"忙しくなって"],[124126,"ゆっくり座る"],[126509,"なくなった"],[128756,"そんな朝には"],[130342,"人生の厳しさを"],[132366,"知りました"],[135541,"ダメなとき"],[137084,"力を抜いたら"],[138821,"うまくいく"],[141997,"ことさえも"],[143446,"君が僕に"],[145110,"教えてくれた"],[151269,"形も色も"],[152976,"違うけど"],[156116,"みんな誰かの"],[158048,"大切なうんこ"],[162474,"この広い空の"],[165603,"下で今日も"],[169460,"誰かがそっと"],[172776,"踏ん張っている"],[180345,"うんこの鳴き声"],[182615,"聞こえるかい"],[189330,"優しい声"],[192989,"どんなに辛い"],[196195,"昨日だって"],[198661,"水に流して"],[201199,"生きてゆこう"],[205303,"ありがとう"],[206887,"さようなら"],[208619,"また明日も"],[211865,"紙がないことに"],[214301,"気づいたのは"],[215819,"君を見送った"],[217604,"そのあとでした"]].map(Object.freeze));
  const vocals=Object.freeze([[13874,15646],[16295,16579],[17299,17379],[18008,18846],[20082,22834],[23832,23912],[24070,25430],[26920,28890],[29973,31916],[33306,34116],[34920,35265],[35459,36463],[36614,37067],[39493,39601],[40251,42133],[43254,45048],[45887,46773],[46906,48226],[48492,51011],[53366,54400],[55840,58256],[59021,59902],[60203,60976],[62484,62882],[63292,65353],[68649,73695],[74474,77236],[77734,80346],[81416,82804],[83102,83182],[83347,83716],[84382,85024],[85172,86647],[87554,89997],[90152,91582],[93849,96706],[97119,98580],[98683,100003],[100565,100645],[100874,102380],[102841,103899],[104319,104479],[104899,106283],[106495,107901],[108349,109393],[109944,110990],[111548,113018],[114823,115886],[116425,117502],[118027,119489],[120860,122362],[122497,123975],[124126,126091],[126509,127005],[127329,130155],[130342,133347],[133666,133746],[134321,135384],[135541,136453],[136869,138579],[138821,139722],[139940,141843],[141997,142387],[142905,143145],[143446,144756],[145110,147269],[150214,152685],[152976,154868],[156116,156795],[157494,160600],[162474,165336],[165603,166707],[166839,168415],[169460,171030],[172776,172856],[173033,175242],[180345,180425],[180568,182447],[182615,184144],[184751,184911],[186132,188650],[189330,191804],[192989,193229],[193803,195172],[196195,198187],[198661,200641],[201199,203204],[205303,208169],[208619,211264],[211865,213832],[214301,215562],[215819,217409],[217604,219492]].map(Object.freeze));
  function create(){return {previous:null,epoch:null,lastFire:-Infinity,engaged:false};}
  function usable(clock){return clock&&clock.state==="playing"&&Number.isFinite(clock.time)&&
    Number.isFinite(clock.duration)&&Math.abs(clock.duration*1000-DURATION)<250&&clock.time>=0;}
  function advance(state,clock,engaged,active=0){
    if(!usable(clock)){state.previous=null;state.engaged=false;return null;}
    const now=clock.time*1000,prev=state.previous,epoch=state.epoch;
    state.previous=now;state.epoch=clock.epoch;
    const wasEngaged=state.engaged;state.engaged=!!engaged;
    if(prev===null||epoch!==clock.epoch||now<prev||now-prev>MAX_ADVANCE){
      // Seek, loop, pause, or long task stall: consume past cues, never catch up.
      // A manual seek or loop starts a fresh timeline; a forward stall retains cooldown.
      if(prev===null||epoch!==clock.epoch||now<prev)state.lastFire=-Infinity;
      return null;
    }
    if(!engaged||!wasEngaged||now===prev||active>=MAX_ACTIVE||now-state.lastFire<MIN_INTERVAL)return null;
    const next=attacks.find(([t])=>t>prev&&t<=now);
    if(!next)return null;
    state.lastFire=now;return {time:next[0],text:next[1]};
  }
  function mouth(clock){
    if(!usable(clock))return 0;
    const t=clock.time*1000,span=vocals.find(([start,end])=>t>=start&&t<end);
    if(!span)return 0;
    const edge=Math.min(1,(t-span[0])/65,(span[1]-t)/65);
    return Math.max(.16,edge*(.58+.42*Math.abs(Math.sin(t*Math.PI/106))));
  }
  root.RushLyrics=Object.freeze({duration:DURATION,attacks,vocals,create,usable,advance,mouth});
})(globalThis);
