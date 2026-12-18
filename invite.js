const $=id=>document.getElementById(id),token=new URLSearchParams(location.search).get('token');let guest,storyFile, busy=false;
let switching=false;
function show(id){
 const ids=['cover','invite','rsvp','result'],next=$(id),old=ids.map($).find(el=>!el.hidden);
 if(old===next||switching)return;
 if(!old){ids.forEach(k=>$(k).hidden=k!==id);window.scrollTo(0,0);return;}
 switching=true;
 const kind=old.id==='cover'&&id==='invite'?0:old.id==='rsvp'&&id==='result'?2:1;
 const duration=[2000,1000,600][kind],rect=old.getBoundingClientRect();
 const original=old.getAttribute('style'),nextOriginal=next.getAttribute('style');
 const exits=['translateY(32px) scale(.85)','translateY(-16px)','scale(1.07)'];
 const enters=['translateY(-25px) scale(1.12)','translateY(16px)','scale(.96)'];
 function paint(el,opacity,transform,blur){el.style.opacity=opacity;el.style.transform=transform;el.style.webkitTransform=transform;el.style.filter='blur('+blur+'px)';el.style.webkitFilter='blur('+blur+'px)';}
 Object.assign(old.style,{position:'fixed',top:rect.top+'px',left:rect.left+'px',width:rect.width+'px',margin:'0',zIndex:'5',pointerEvents:'none',transition:'none',webkitTransition:'none'});
 Object.assign(next.style,{pointerEvents:'none',transition:'none',webkitTransition:'none'});
 paint(old,1,'translateZ(0)',0);paint(next,0,enters[kind],kind===0?12:0);
 old.inert=true;next.hidden=false;next.inert=true;window.scrollTo(0,0);
 let finished=false;
 function restore(el,value){if(value===null)el.removeAttribute('style');else el.setAttribute('style',value);}
 function finish(){if(finished)return;finished=true;old.hidden=true;restore(old,original);restore(next,nextOriginal);old.inert=false;next.inert=false;switching=false;}
 void next.offsetWidth;
 requestAnimationFrame(()=>requestAnimationFrame(()=>{
 if(finished)return;
 const transition='opacity '+duration+'ms cubic-bezier(.4,0,.2,1), transform '+duration+'ms cubic-bezier(.4,0,.2,1), filter '+duration+'ms cubic-bezier(.4,0,.2,1)';
 const webkitTransition=transition.replace('transform','-webkit-transform').replace('filter','-webkit-filter');
 for(const el of [old,next]){el.style.webkitTransition=webkitTransition;el.style.transition=transition;}
 paint(old,0,exits[kind],kind===0?10:0);paint(next,1,'translateZ(0)',0);
 setTimeout(finish,duration+80);
 }));
 setTimeout(finish,duration+1500);
}

function status(t){$('status').textContent=t}
function apply(g){guest=g;document.querySelectorAll('.guest').forEach(x=>x.textContent=g.name);$('number').textContent='NO. '+String(g.guest_number).padStart(3,'0')}
function result(){const yes=guest.rsvp==='accepted';$('message').textContent=yes?'YOU’RE ON THE LIST.':'UNTIL NEXT TIME.';$('sub').textContent=yes?'NEW YEAR WITH FRIENDS.':'THANK YOU FOR YOUR RESPONSE.';$('ticket').hidden=!yes;$('sharing').hidden=!yes;$('storypanel').hidden=true;show('result');if(yes)prepareStory()}
async function respond(rsvp){if(busy||switching)return;busy=true;$('yes').disabled=$('no').disabled=true;try{const rows=await api('/rest/v1/rpc/submit_rsvp',{method:'POST',body:{p_token:token,p_rsvp:rsvp}});if(!rows?.length)throw Error('유효하지 않은 초대장');apply(rows[0]);status('');result()}catch(e){status('응답 저장 실패. 다시 시도해 주세요.')}finally{busy=false;$('yes').disabled=$('no').disabled=false}}
$('open').onclick=()=>{if($('env').classList.contains('opening'))return;$('env').classList.add('opening');show('invite')};$('toRsvp').onclick=()=>show('rsvp');$('yes').onclick=()=>respond('accepted');$('no').onclick=()=>respond('declined');$('back').onclick=()=>show('invite');
function tick(){let t=Math.max(0,Math.floor((Date.parse('2027-01-01T00:00:00+09:00')-Date.now())/1000));$('count').textContent=[Math.floor(t/86400),Math.floor(t/3600)%24,Math.floor(t/60)%60,t%60].map(x=>String(x).padStart(2,'0')).join(' : ')}tick();setInterval(tick,1000);
async function prepareStory(){storyFile=null;$('save').disabled=true;try{const im=new Image();im.src='story.png';await im.decode();const c=document.createElement('canvas');c.width=1080;c.height=1920;const x=c.getContext('2d');x.drawImage(im,0,0);x.fillStyle='#131313';x.fillRect(690,430,105,27);x.fillRect(284,962,505,38);x.fillStyle='#aaa';x.font='16px Arial';x.textAlign='right';x.fillText('GUEST / '+String(guest.guest_number).padStart(3,'0'),792,451);x.fillStyle='#eee';x.font='bold 32px Arial, sans-serif';x.textAlign='left';x.fillText(guest.name,288,991,500);const blob=await new Promise(r=>c.toBlob(r,'image/png'));storyFile=new File([blob],'ECDYSIS-'+String(guest.guest_number).padStart(3,'0')+'.png',{type:'image/png'});$('storyimg').src=c.toDataURL('image/png');$('save').disabled=false}catch(e){status('이미지 생성 실패. 새로고침 후 다시 시도해 주세요.')}}
$('save').onclick=async()=>{if(!storyFile)return;$('storypanel').hidden=false;try{if(navigator.canShare?.({files:[storyFile]})){await navigator.share({files:[storyFile]});return}}catch(e){if(e.name==='AbortError')return}const a=document.createElement('a');a.href=URL.createObjectURL(storyFile);a.download=storyFile.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)};
const guestReady=(async()=>{try{if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(token||''))throw Error('invalid');const rows=await api('/rest/v1/rpc/get_invitation',{method:'POST',body:{p_token:token}});if(!rows?.length)throw Error('invalid');apply(rows[0]);status('');return true}catch(e){status('초대 링크를 확인해 주세요. 연결 오류라면 새로고침해 주세요.');return false}})();

const soundtrack=$('entrySound');
soundtrack.addEventListener('ended',()=>{soundtrack.src='background.mp3';soundtrack.loop=true;soundtrack.play().catch(()=>{})});
$('enterExperience').onclick=async()=>{const btn=$('enterExperience');if(btn.disabled)return;btn.disabled=true;soundtrack.play().catch(()=>{});const boot=$('boot');boot.hidden=false;boot.classList.add('running');$('entry').classList.add('leaving');setTimeout(()=>$('entry').hidden=true,320);const fill=boot.querySelector('.fill');const paint=pct=>{const v='scaleX('+pct/100+')';fill.style.webkitTransform=v;fill.style.transform=v};const progress=new Promise(resolve=>{const start=performance.now();const points=[[0,0],[350,48],[650,48],[1400,73],[1800,100]];function frame(now){const t=Math.min(1800,now-start);let i=1;while(i<points.length-1&&t>points[i][0])i++;const [a,x]=points[i-1], [b,y]=points[i];const pct=x+(y-x)*Math.max(0,(t-a)/(b-a));paint(pct);if(t<1800)requestAnimationFrame(frame);else{paint(100);requestAnimationFrame(()=>requestAnimationFrame(resolve))}}paint(0);requestAnimationFrame(frame)});const [valid]=await Promise.all([guestReady,progress]);if(valid){show('cover')}else{soundtrack.pause()}boot.classList.add('done');setTimeout(()=>boot.hidden=true,600)};
