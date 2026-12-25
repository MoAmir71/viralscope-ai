const $=id=>document.getElementById(id);
let lastFrames=[],lastMeta=null;
const projects=()=>JSON.parse(localStorage.getItem('vs_projects')||'[]');
const saveProjects=p=>localStorage.setItem('vs_projects',JSON.stringify(p));
function renderProjects(){const p=projects();$('statProjects').textContent=p.length;
$('statAvg').textContent=p.length?Math.round(p.reduce((a,x)=>a+x.score,0)/p.length):'—';
$('statCredits').textContent=Math.max(0,3-p.length);
$('projectList').innerHTML=p.length?'<table><tr><th>Video</th><th>Duration</th><th>Score</th><th>Date</th></tr>'+p.map(x=>`<tr><td>${x.name}</td><td>${x.duration}s</td><td>${x.score}/100</td><td>${x.date}</td></tr>`).join('')+'</table>':'<p class="muted">No projects yet. Analyze your first video above.</p>';}
renderProjects();
$('clearProjects').onclick=()=>{localStorage.removeItem('vs_projects');renderProjects();};

const clamp=(v,a=0,b=100)=>Math.max(a,Math.min(b,Math.round(v)));

$('videoFile').onchange=async e=>{
 const file=e.target.files[0]; if(!file)return;
 const url=URL.createObjectURL(file),v=$('preview');v.src=url;v.style.display='block';
 $('progress').textContent='Loading metadata…';
 await new Promise(r=>v.onloadedmetadata=r);
 const dur=v.duration,W=v.videoWidth,H=v.videoHeight;
 const samples=Math.min(40,Math.max(8,Math.floor(dur*2)));
 const c=$('frameCanvas'),ctx=c.getContext('2d',{willReadFrequently:true});
 lastFrames=[];let prev=null;
 for(let i=0;i<samples;i++){
   const t=dur*(i+0.5)/samples; v.currentTime=t;
   await new Promise(r=>{v.onseeked=r;setTimeout(r,800);});
   ctx.drawImage(v,0,0,160,90);
   const d=ctx.getImageData(0,0,160,90).data;let bright=0,diff=0,hash=0;
   for(let p=0;p<d.length;p+=16){const g=(d[p]+d[p+1]+d[p+2])/3;bright+=g;hash=(hash*31+g)|0;
     if(prev)diff+=Math.abs(g-prev[p/16]);}
   const n=d.length/16;bright/=n;diff=prev?diff/n:0;
   prev=Float32Array.from({length:n},(_,k)=>{const p=k*16;return(d[p]+d[p+1]+d[p+2])/3;});
   lastFrames.push({t:+t.toFixed(2),bright:+bright.toFixed(1),motion:+diff.toFixed(2),hash});
   $('progress').textContent=`Extracting frames… ${i+1}/${samples}`;
 }
 // audio analysis (real decode where browser supports it)
 let audio={ok:false};
 try{const buf=await file.arrayBuffer();const ac=new(window.AudioContext||window.webkitAudioContext)();
  const ab=await ac.decodeAudioData(buf.slice(0));const ch=ab.getChannelData(0);
  let sum=0,silent=0;const step=Math.floor(ch.length/20000)||1;let cnt=0;
  for(let i=0;i<ch.length;i+=step){sum+=ch[i]*ch[i];if(Math.abs(ch[i])<0.01)silent++;cnt++;}
  audio={ok:true,rms:Math.sqrt(sum/cnt),silence:silent/cnt,rate:ab.sampleRate,channels:ab.numberOfChannels};
 }catch(err){audio={ok:false,err:String(err).slice(0,80)};}

 const cuts=lastFrames.filter((f,i)=>i>0&&f.motion>18);
 const avgMotion=lastFrames.reduce((a,f)=>a+f.motion,0)/lastFrames.length;
 const avgBright=lastFrames.reduce((a,f)=>a+f.bright,0)/lastFrames.length;
 const hookFrames=lastFrames.filter(f=>f.t<=3);
 const hookMotion=hookFrames.length?hookFrames.reduce((a,f)=>a+f.motion,0)/hookFrames.length:0;
 const weak=lastFrames.filter(f=>f.motion<1.5);
 const vertical=H>W;
 const hook=clamp(35+hookMotion*4+(vertical?10:0));
 const editing=clamp(30+Math.min(40,cuts.length*4)+Math.min(30,avgMotion*2));
 const visual=clamp(100-Math.abs(avgBright-120)*0.5+(vertical?8:0));
 const audioScore=audio.ok?clamp(90-audio.silence*90+(audio.rms>0.03?10:-20)):40;
 const story=clamp(40+Math.min(30,cuts.length*3)+(dur>=15&&dur<=60?20:5));
 const overall=clamp(hook*.3+editing*.2+visual*.15+audioScore*.15+story*.2);
 lastMeta={name:file.name,duration:+dur.toFixed(1),score:overall,date:new Date().toLocaleDateString()};
 const p=projects();p.unshift(lastMeta);saveProjects(p);renderProjects();
 $('progress').textContent='Analysis complete — measured from your file.';
 const recs=[];
 if(hookMotion<5)recs.push('First 3 seconds are visually static — open on the most dramatic frame, no intro.');
 if(cuts.length<3)recs.push('Few scene changes — add cuts every 2–4s to hold attention.');
 if(weak.length>samples*0.3)recs.push(`${weak.length} sampled moments look static — trim or add B-roll/zoom there.`);
 if(audio.ok&&audio.silence>0.25)recs.push('High silence ratio — tighten gaps, add music/SFX bed.');
 if(!vertical)recs.push('Not vertical — reframe to 9:16 for Reels/Shorts/TikTok.');
 if(avgBright<60)recs.push('Footage is dark — raise exposure/contrast.');
 if(!recs.length)recs.push('Strong basics — test 2 alternative hooks and compare.');
 while(recs.length<5)recs.push('Add on-screen text for the key number/fact in the first 5 seconds.','End on a loop-friendly final frame that connects to the opening.','Pin a question comment to drive replies.');
 $('report').innerHTML=`
 <p><b>${file.name}</b> · ${dur.toFixed(1)}s · ${W}×${H} ${vertical?'(vertical ✓)':'(not vertical)'} · ${(file.size/1048576).toFixed(1)} MB
 ${audio.ok?`· audio ${audio.rate}Hz ${audio.channels}ch, silence ${(audio.silence*100).toFixed(0)}%`:'· audio decode unavailable in this browser'}</p>
 <div>${[['Overall',overall],['Hook',hook],['Storytelling',story],['Visual',visual],['Editing',editing],['Audio',audioScore]].map(s=>`<span class="score"><b>${s[1]}</b>${s[0]}</span>`).join('')}</div>
 <h3>Timeline</h3><div class="timeline">${lastFrames.map(f=>`<i class="${f.t<=3?'hook':f.motion<1.5?'weak':''}" title="${f.t}s motion ${f.motion}"></i>`).join('')}</div>
 <p class="muted">Green = hook window · Red = possibly weak/static · Blue = normal. Scene cuts detected: ${cuts.length} at ${cuts.map(f=>f.t+'s').join(', ')||'—'}</p>
 <h3>Scene-by-scene</h3><table><tr><th>Time</th><th>Brightness</th><th>Motion</th><th>Note</th></tr>
 ${lastFrames.filter((_,i)=>i%2===0).map(f=>`<tr><td>${f.t}s</td><td>${f.bright}</td><td>${f.motion}</td><td>${f.motion>18?'Scene change':f.motion<1.5?'Static — drop-off risk':'OK'}</td></tr>`).join('')}</table>
 <h3>Recommendations</h3><ol>${recs.slice(0,10).map(r=>`<li>${r}</li>`).join('')}</ol>
 <p class="muted">Heuristic scores from measured signals only. Cloud AI scene understanding needs an API key (README).</p>`;
};

$('runOriginality').onclick=()=>{
 if(!lastFrames.length){$('origReport').innerHTML='<p class="muted">Analyze a video first.</p>';return;}
 const hashes=lastFrames.map(f=>f.hash);const uniq=new Set(hashes).size;
 const repeat=1-uniq/hashes.length;
 const staticRatio=lastFrames.filter(f=>f.motion<1.5).length/lastFrames.length;
 const risk=repeat>0.3||staticRatio>0.5?'High':repeat>0.12||staticRatio>0.3?'Medium':'Low';
 $('origReport').innerHTML=`<p><b>Risk: ${risk}</b> · repeated frames ${(repeat*100).toFixed(0)}% · static/slideshow-like ${(staticRatio*100).toFixed(0)}%</p>
 <p class="muted">Add original narration/commentary, vary footage, remove third-party watermarks/music. Advisory only — not copyright clearance.</p>`;};

$('csvFile').onchange=async e=>{
 const f=e.target.files[0];if(!f)return;const text=await f.text();
 const lines=text.trim().split(/\r?\n/);const head=lines[0].toLowerCase().split(',');
 const idx=n=>head.indexOf(n);
 const rows=lines.slice(1).map(l=>{const c=l.split(',');return{title:c[idx('title')]||'—',views:+c[idx('views')]||0,likes:+c[idx('likes')]||0,comments:+c[idx('comments')]||0,shares:+c[idx('shares')]||0};}).filter(r=>r.views>0);
 if(!rows.length){$('growthReport').innerHTML='<p class="muted">No valid rows. Need title,views,likes,comments,shares.</p>';return;}
 rows.sort((a,b)=>b.views-a.views);const max=rows[0].views;
 const eng=r=>((r.likes+r.comments+r.shares)/r.views*100).toFixed(1);
 $('growthReport').innerHTML=`<p><b>${rows.length} videos</b> · total views ${rows.reduce((a,r)=>a+r.views,0).toLocaleString()}</p>
 <table><tr><th>Video</th><th>Views</th><th>Engagement</th><th></th></tr>
 ${rows.slice(0,10).map(r=>`<tr><td>${r.title}</td><td>${r.views.toLocaleString()}</td><td>${eng(r)}%</td><td style="width:35%"><div class="bar" style="width:${r.views/max*100}%"></div></td></tr>`).join('')}</table>
 <p>Diagnosis: double down on “${rows[0].title}” style topics; weakest: “${rows[rows.length-1].title}”. Post consistently, reuse winning hooks with new angles.</p>
 <h3>7-day plan</h3><ol>${['Remake top topic, new hook','Answer top comment as video','Mechanism explainer','Story/incident payoff','Quiz/question post','Behind-the-scenes','Weekly review vs this CSV'].map(d=>`<li>${d}</li>`).join('')}</ol>`;};

$('genPack').onclick=()=>{
 const topic=$('topic').value.trim()||'your topic',lang=$('lang').value;
 const cap={English:`What really happens with ${topic}? Watch till the end 😱`,Hindi:`${topic} ke peeche ka sach kya hai? End tak dekho 😱`,Spanish:`¿Qué pasa realmente con ${topic}? Mira hasta el final 😱`}[lang];
 const packs=['Facebook Reels','Instagram Reels','YouTube Shorts','TikTok'].map(p=>`<h3>${p}</h3><p><b>Title:</b> ${topic} — The Truth Nobody Tells You<br><b>Caption:</b> ${cap}<br><b>Hook:</b> Stop scrolling — ${topic} in 3 seconds.<br><b>CTA:</b> Comment your guess 👇<br><b>Hashtags:</b> #viral #shorts #reels #trending #fyp</p>`).join('');
 $('packReport').innerHTML=packs+`<button class="btn" onclick="downloadPack()">Download package (.txt)</button>`;
 window._pack=packs.replace(/<[^>]+>/g,'\n');};
window.downloadPack=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([window._pack],{type:'text/plain'}));a.download='viralscope-package.txt';a.click();};

$('scoreTrend').onclick=()=>{
 const g=+$('trendGrowth').value,c=+$('trendComp').value,s=+$('trendSat').value,a=+$('trendAud').value;
 const score=clamp(g*4+a*4+(10-c)*1.2+(10-s)*0.8);
 $('trendReport').innerHTML=`<p><span class="score"><b>${score}</b>Opportunity</span></p>
 <p>“${$('trendName').value||'Trend'}”: growth ${g}/10, audience ${a}/10, competition ${c}/10, saturation ${s}/10.
 ${score>=65?'Strong opportunity — test 3 videos this week.':score>=45?'Moderate — test 1 video with a unique angle.':'Weak — skip or find a sharper niche angle.'}</p>
 <p class="muted">Score from your inputs only; live trend data needs a licensed provider/API (README).</p>`;};
