import {format, stateLabel, strings, timerLabel} from './translations.js?v=1.0.0-beta.4';

const colors=['aubergine','teal','black','white'];
const fallbackPictures=Object.fromEntries(colors.map((key,i)=>{
 const paint=['#784763','#1cc8be','#303642','#ecf2fa'][i];
 const art=body=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 230">
 <defs><linearGradient id="p" x2=".2" y2="1"><stop stop-color="#fff"/><stop offset=".25" stop-color="${paint}"/><stop offset=".65" stop-color="${paint}"/><stop offset="1" stop-color="#171922"/></linearGradient><linearGradient id="g" x2=".5" y2="1"><stop stop-color="#708592"/><stop offset=".72" stop-color="#111621"/></linearGradient></defs>${body}</svg>`);
 const wheels=[87,304].map(x=>`<circle cx="${x}" cy="171" r="36" fill="#101116" stroke="#363942" stroke-width="3"/><circle cx="${x}" cy="171" r="23" fill="none" stroke="#bfc6ce" stroke-width="4"/>${Array.from({length:5},(_,j)=>`<path d="M${x} 171l-4 -21h8z" transform="rotate(${j*72} ${x} 171)" fill="#bfc6ce"/>`).join('')}`).join('');
 return [key,[art(`<ellipse cx="198" cy="201" rx="183" ry="10" opacity=".4"/><path fill="url(#p)" d="M18 168L23 116Q24 104 94 87L147 43Q160 31 293 38L352 84L379 100L380 164L356 180H22Z"/><path fill="url(#g)" d="M108 87L157 45H221V87ZM230 45H285L339 85H230Z"/><path stroke="#b9c9d2" fill="none" d="M27 114L343 97M222 89V161M143 166H254"/><path stroke="#fff" stroke-width="7" d="M24 120L68 116"/><path stroke="#ff545c" stroke-width="7" d="M352 98L378 103"/>${wheels}`),
 art('<rect x="18" y="41" width="364" height="148" rx="63" fill="url(#p)"/><rect x="92" y="47" width="235" height="136" rx="35" fill="url(#g)"/><rect x="144" y="58" width="145" height="114" rx="19" fill="#191f27" stroke="#8e949a"/><path stroke="#eafaff" stroke-width="7" d="M40 65L27 90M40 165L27 140"/><path stroke="#ff5353" stroke-width="7" d="M362 63L375 92M362 167L375 138"/>')]];
}));
window.customCards=window.customCards||[];
window.customCards.push({type:'u5-climate-card',name:strings().cardName,description:strings().description});

const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
// Use the displayed translation, including the English fallback for unsupported languages.
function textDirection(language) {
 const locale = Intl.Locale && new Intl.Locale(language);
 return locale?.getTextInfo?.().direction ?? locale?.textInfo?.direction ??
   (['he', 'ar', 'fa', 'ur'].includes(language) ? 'rtl' : 'ltr');
}

const weekdays = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

class AiwaysU5 extends HTMLElement {
 static getStubConfig(hass){
  const found=Object.values(hass.states).filter(x=>x.attributes?.u5_prefix);
  return {prefix:found.length===1?found[0].attributes.u5_prefix:'fahrzeug_auswaehlen',controls:false};
 }
 constructor(){
  super();this.attachShadow({mode:'open'}); this.tab=0;this.chosen=[false,false];this.temp=22;this.minutes=10;this.seat=0;this.note='';
  this.shadowRoot.addEventListener('input',e=>{
    if(this.bat&&e.target.dataset.bat)this.bat[e.target.dataset.bat]=e.target.value;
  });
  this.shadowRoot.addEventListener('change',e=>{
   const el=e.target;if(this.tab!==4||!el.dataset?.index)return;
   const i=+el.dataset.index,p=this.plan;
   if(i>=5){
    if(el.type==='time'){if(!el.value){el.value=p[i].slice(1);return}p[i]=p[i][0]+el.value.slice(0,5)}
    else p[i]=Number(el.checked)+p[i].slice(1)
   }else if(!i)p[0]=Number(el.checked);
   else{p[i]=+el.value;if(i===3||i===4){const j=7-i;p[j]=p[i]?(p[j]||1):0;this.shadowRoot.querySelector('select[data-index="'+j+'"]').value=p[j]}}
   this.note='';
  });
  this.shadowRoot.addEventListener('click',e=>{
    const button=e.target.closest?.('button[data-a]');
    if(!button || button.disabled)return;
    e.stopPropagation();
    this.act(button.dataset.a).catch(err=>{
      console.error('Aiways U5',err);
      const msg=this.shadowRoot.querySelector('[role=status]');
      if(msg)msg.textContent=this.text.viewError+': '+err.message;
    });
  });
 }
 setConfig(c){if(!/^[a-z0-9_]+$/.test(c.prefix||''))throw Error(this.text.prefixError);
 if(this._entityPrefix!==c.prefix)this.bat=null;this.cfg=c;this._entityPrefix=c.prefix;this.key='adc-u5-'+this._entityPrefix;
 this.color=c.color||'aubergine';try{this.color=localStorage.getItem(this.key)||this.color}catch{}
 if(!colors.includes(this.color))this.color='aubergine';if(this.h)this.draw()}
 disconnectedCallback(){clearInterval(this.clock);this.prev=null}
 connectedCallback(){if(this.h&&this.cfg)this.draw()}
 getCardSize(){return 15}
 get text(){return strings(this.h)}
 set hass(h){this.h=h;if(this.cfg)this.draw()}
 _entityId(k){return this.cfg.entities?.[k]||(k==='tracker'?'device_tracker.'+this._entityPrefix:(/^(door_|hood$|trunk$|lock$|online$)/.test(k)?'binary_sensor.':'sensor.')+this._entityPrefix+'_'+k)}
 state(k){return this.h.states[this._entityId(k)]}
 val(k){const s=this.state(k);if(!s||['unknown','unavailable'].includes(s.state))return '—';
 const raw=String(s.state),label=stateLabel(this.text,k,raw);
 if(label!==raw)return esc(label);
 try{if(this.h.formatEntityState)return esc(this.h.formatEntityState(s))}catch{}
 return esc((s.state+' '+(s.attributes?.unit_of_measurement||'')).trim())}
 cmd(a){
  const t=this.text;
  const seat=t.seats[Number(this.chosen[0])+2*Number(this.chosen[1])];
  // The native confirmation dialog uses plain text, so isolate the value without HTML.
  const degrees=this.temp+' °C';
  const temperature=textDirection(t.locale)==='rtl'?'\u2066'+degrees+'\u2069':degrees;
  const heat=this.seat?format(t.heatSetting,{seat,level:this.seat}):t.seatHeat+' · '+t.off;
  return ({
  refresh:['status',{},t.refreshCommand],
  flash:['body_command',{command:'flash'},t.flashCommand],
  start:['precon_start',{temperature:this.temp,minutes:this.minutes,...(this.seat?{seat_driver:this.chosen[0],seat_passenger:this.chosen[1],seat_level:this.seat}:{})},t.startClimate+' · '+temperature+' · '+this.minutes+' '+t.minute+' · '+heat],
  stop:['precon_stop',{},t.stopClimate],

 })[a]}
 ready(){return ['bereit','Bereit'].includes(this.state('precon_status')?.state)}
 allowed(a){return (a!=='start'||(this.ready()&&(([1,2,3].includes(this.seat)&&this.chosen.some(x=>x===true))))) && this.cfg.controls===true && !!this.h.services?.adc?.[this.cmd(a)[0]] && !!this.state('vehicle_status')&&!this.busy}
 timerSensor(){return Object.values(this.h.states).find(x=>x.attributes?.u5_prefix===this._entityPrefix && Array.isArray(x.attributes.plan))}
 planRaw(){const t=this.timerSensor();return t&&t.state!=='unavailable'?JSON.stringify(t.attributes.plan):null}
 openTimer(){
  const raw=this.planRaw();this.timerRaw=raw;
  let p;try{p=JSON.parse(raw)}catch{}
  this.plan=Array.isArray(p)&&p.length===12&&p.slice(5).every(x=>/^[01]([01]\d|2[0-3]):[0-5]\d$/.test(x))?p:
    [0,this.temp,this.minutes,this.seat,Number(this.chosen[0])+2*Number(this.chosen[1]),...Array(7).fill('007:00')];
  this.tab=4;this.note='';this.draw()
 }
 timerPage(){
  const p=this.plan,t=this.text;
  const check=(i,label)=>'<input aria-label="'+label+'" type="checkbox" data-index="'+i+'" '+(Number(String(p[i])[0])?'checked':'')+'>';
  const select=(i,name,opts)=>'<label>'+name+'<select data-index="'+i+'">'+opts.map(([n,v])=>'<option value="'+n+'" '+(n===p[i]?'selected':'')+'>'+v+'</option>').join('')+'</select></label>';
  const list=(a,b,u)=>Array.from({length:b-a+1},(_,i)=>[a+i,(a+i)+u]);
  const missing=this.planRaw()==null||this.planRaw()==='unavailable';
  // Rotate only the visible rows. Plan slots 5–11 always mean Monday–Sunday.
  const first = Math.max(0, weekdays.indexOf(this.h.locale?.first_weekday));
  const rows = t.days.map((_, offset) => {
   const day = (first + offset) % 7;
   const name = t.days[day], index = day + 5;
   return '<div class="day"><span>'+name+'</span><input aria-label="'+name+' '+t.startTime+
    '" type="time" required step="60" data-index="'+index+'" value="'+p[index].slice(1)+'">'+
    check(index,name+' '+t.enabled)+'</div>';
  }).join('');
  return '<section class="week"><div class="master">'+t.enable+check(0,t.enable)+'</div><small>'+t.localTime+' · '+esc(timerLabel(t,this.timerSensor()?.state||'—'))+'</small>'+
   rows+
   '<div class="settings">'+select(1,t.temperature,list(16,32,' °C'))+select(2,t.duration,list(1,10,' '+t.minute))+select(4,t.seatHeat,t.seats.map((name,i)=>[i,name]))+select(3,t.level,[[0,t.off],...list(1,3,'')])+'</div>'+
   '<small>'+(missing?t.missing:this.cfg.controls!==true?t.disabledPlan:t.planHint)+'</small>'+
   '<div class="grid"><button data-a="tab:2">'+t.back+'</button><button class="active" data-a="saveplan" '+(missing||this.saving?'disabled':'')+'>'+t.save+'</button></div></section>'
 }
 async savePlan(){
  const t=this.text;
  if(this.saving)return;
  if(!this.planRaw())return;
  if(this.timerRaw!==this.planRaw()){this.note=t.planChanged;this.draw();return}
  const p=this.plan.slice();
  if(p[0]&&(![1,2,3].includes(p[3])||![1,2,3].includes(p[4]))){
   this.note=t.chooseSeat;this.draw();return
  }
  if(p[0]&&(!p.slice(5).some(d=>d.startsWith('1'))||this.cfg.controls!==true)){
   this.note=t.enableHint;this.draw();return
  }
  if(!window.confirm(p[0]?format(t.enableConfirm,{seat:t.seats[p[4]],level:p[3]}):t.disableConfirm))return;
  this.saving=true;
  const value=JSON.stringify(p);
  try{
   await this.h.callService('u5_climate','save_plan',{prefix:this._entityPrefix,plan:p,previous:JSON.parse(this.timerRaw)});
   this.timerRaw=value;this.note=p[0]?t.savedActive:t.savedOff
  }catch(e){this.note=t.saveFailed+': '+(e.message||e)}
  finally{this.saving=false;this.draw()}
 }
 async act(a){
  const t=this.text;
  if(a==='battery'){this.bat={...this.timerSensor()?.attributes?.battery};this.note='';this.draw();return}
  if(a==='cancelBattery'){this.bat=null;this.note='';this.draw();return}
  if(a==='saveBattery'){
    if(this.batBusy)return;
    const d={...this.bat};
    for(const k of ['critical','warning','recovery'])d[k]=Number(String(d[k]).replace(',','.'));
    if(!(0<d.critical && d.critical<d.warning && d.warning<d.recovery && d.recovery<=20)){
      this.note=t.thresholdError;this.draw();return
    }
    this.batBusy=true;
    try{
      await this.h.callService('u5_climate','save_battery',{prefix:this._entityPrefix,...d});
      this.bat=null;this.note=t.batterySaved;
    }catch(e){this.note=t.saveFailed+' · '+(e.message||e)}
    finally{this.batBusy=false;this.draw()}return
  }
  if(a==='timer'){this.openTimer();return}
  if(a==='saveplan'){await this.savePlan();return}
  const [op,n]=a.split(':');
  if(op==='tab'){this.bat=null;this.tab=+n;this.note=''}
  else if(op==='paint'){this.color=colors[+n];try{localStorage.setItem(this.key,this.color)}catch{this.note=t.storageError}}
  else if(op==='info'){this.dispatchEvent(new CustomEvent('hass-more-info',{detail:{entityId:this._entityId(n)},bubbles:true,composed:true}));return}
  else if(op==='temp')this.temp=Math.min(32,Math.max(16,this.temp+Number(n)));
  else if(op==='minutes')this.minutes=+n;
  else if(op==='seat')this.seat=+n;
  else if(this.cmd(a)&&this.allowed(a)){
   const [service,data,label]=this.cmd(a);
   if(!window.confirm('Aiways U5 · '+this._entityPrefix+'\n'+label+'?'))return;
   if(!this.allowed(a)){this.draw();return}
   const entry=this.timerSensor()?.attributes?.adc_entry;
   const source=this.h.entities?.['sensor.'+this._entityPrefix+'_precon_status']?.config_entry_id;
   if(!entry||(source&&entry!==source)){this.note=t.checkAdc;this.draw();return}
   if(entry)data.config_entry_id=entry;
   this.busy=true;this.note=t.sending;this.draw();
   try{
    if(a==='start'||a==='stop'){
     const time=Date.now();
     const reply=await this.h.callWS({type:'call_service',domain:'adc',service,service_data:data,return_response:true});
     this.request={time,id:reply?.response?.id,action:a,minutes:data.minutes};
     this.note=this.request.id?'':t.missingId;
    }else{
     await this.h.callService('adc',service,data);
     this.note=t.sent;
    }
   }
   catch(e){this.note=t.error+': '+(e.message||String(e))}
   finally{this.busy=false}
  }
  this.draw()
 }
 feedback(now=Date.now()){
  const st=this.state('precon_status'),r=this.state('precon_result'),at=r?.attributes||{},p=this.request;
  const running=st?.state==='laeuft';
  const match=!!p?.id&&at.id===p.id;
  const age=p?now-p.time:Infinity;
  const result=match?r.state:null;
  if(match&&['accepted','refused','failed','done'].includes(result))p.answered=true;
  const line=(text,color,spin=false,showsRunning=false)=>({text,color,spin,showsRunning});
  const red='#ff8989',green='#50e2ad',yellow='#ffce86',blue='#89c6ff';
  const reason=at.reason?' · '+at.reason:'';
  const t=this.text,params={action:p?.action==='stop'?t.stop:t.start};
  if(match&&age<900000){
   if(['failed','refused'].includes(result))return line(format(t[result],params)+reason+(running?' · '+t.running:''),red,running);
   if(result==='done')return line((at.reason==='time_up'?t.timeUp:format(t.done,params))+(Number(at.ran_s)>0?' · '+Number(at.ran_s)+' s':'')+(running?' · '+t.stillActive:''),blue);
  }
  if(p&&age<900000&&!p.answered&&(!running||p.action==='stop')){
   if(age>=30000||String(match&&at.reason).includes('no answer'))return line(format(t.noAnswer,params),red);
   return line(format(t.waiting,params),yellow);
  }
  if(running){
   if(p?.action==='stop'&&result==='accepted')return line(t.stopping,yellow,true);
   const start=Date.parse(st?.attributes?.since);
   const accepted=Number(at.ts_ms);
   const base=Number.isFinite(start)?start:accepted;
   if(match&&result==='accepted'&&p.action==='start'&&at.cmd==='precon.start'&&base>=p.time-30000&&base<=now+2000){
    const sec=Math.min(p.minutes*60,Math.ceil((base+p.minutes*60000-now)/1000));
    if(sec>0)return line(format(t.remaining,{time:Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')}),green,true,true);
   }
   return line(t.running,green,true,true);
  }
  if(match&&result==='accepted'&&age<900000)return line(format(t.accepted,params),yellow);
  if(this.tab===2&&at.cmd==='precon.start'&&r.state==='done'&&at.reason==='time_up')
   return line(t.lastRun+(Number(at.ran_s)>0?' · '+Number(at.ran_s)+' s':''),blue);
  return line('',green);
 }
 paintFeedback(){
  const el=this.shadowRoot.querySelector('#response');
  if(!el?.style)return;
  const f=this.feedback();
  const duplicate=this.shadowRoot.querySelector('#climateDuplicate');
  if(duplicate) duplicate.hidden=f.showsRunning;
  el.hidden=!f.text;
  el.style.color=f.color;
  el.querySelector('span').textContent=f.text;
  el.querySelector('ha-icon').style.display=f.spin?'inline-block':'none';
 }
 draw(){
 const t=this.text,tabs=t.tabs;
 const b=(a,l,on=false,disabled=false)=>'<button type="button" data-a="'+a+'" class="'+(on?'active':'')+'" '+(disabled?'disabled':'')+'>'+l+'</button>';
 const action=(a,l)=>b(a,l,false,!this.allowed(a));
 const voltage=String(this.state('12v_voltage')?.state??'').trim().replace(',','.');
 const low=voltage!==''&&Number.isFinite(Number(voltage))&&Number(voltage)<(this.timerSensor()?.attributes?.battery?.warning??12.5);
 const row=(k,l)=>b('info:'+k,'<span>'+l+'</span><strong'+(k==='last_update'||k==='tracker'?' style="direction:inherit"':'')+(k==='12v_voltage'&&low?' style="color:#ff5252"':'')+'>'+this.val(k)+'</strong>',false,!this.state(k));
 const img=(i=0)=>'<img alt="Aiways U5" data-img="'+i+'">';
 const pic=this.cfg.local_images===true?[0,1].map(i=>'/local/u5-bilder/'+this.color+'-'+i+'.webp'): [0,1].map(i=>'/u5_climate/images/'+this.color+'-'+i+'.webp?v=4');
 const v=k=>this.val(k);
 const measurement=k=>'<bdi dir="ltr">'+v(k)+'</bdi>';
 const warn=this.cfg.controls===true?t.permission:t.readOnly;
 let page='';
 if(this.tab===0){
 const raw=Number(this.state('hv_soc')?.state),pct=Number.isFinite(raw)?Math.min(100,Math.max(0,raw)):0;
 page='<div class="hero" style="--pct:'+pct+'%">'+img()+'<div class="stats"><div>'+measurement('hv_soc')+'<small>'+t.charge+'</small></div><div>'+measurement('range')+'<small>'+t.range+'</small></div></div><div class="odo">'+measurement('odometer')+'<small>'+t.odometer+'</small></div></div>'+
 '<div class="grid">'+action('flash',t.light)+b('tab:1',t.doors)+b('tab:2',t.tabs[2])+'</div><div class="list">'+row('tracker',t.location)+row('cabin_temp',t.inside)+row('12v_voltage',t.voltage)+row('last_update',t.lastUpdate)+'</div>'+action('refresh',t.refresh)+'<small>'+warn+'</small>';
 }else if(this.tab===1){
 const wheels=['fl','fr','rl','rr'],labels=t.positions;
 const number=k=>{
  const raw=String(this.state(k)?.state??'').trim().replace(',','.');
  return raw===''?NaN:Number(raw);
 };
 const tire=(w,i)=>{
  const k='tpms_'+w, unit=this.state(k)?.attributes?.unit_of_measurement?.toLowerCase()||'bar';
  const p=number(k)*({bar:1,kpa:.01,psi:.068947573,mpa:10}[unit]??NaN);
  const tone=!Number.isFinite(p)||p<0?'neutral':p<2.105||p>2.895?'bad':p>2.305&&p<2.695?'good':'warn';
  return b('info:'+k,'<span class="pressure '+tone+'">'+v(k)+'</span>',false,!this.state(k)).replace('<button ', '<button aria-label="'+labels[i]+' '+v(k)+'" ');
 };
 const status=(k,label)=>{
  const binary=this.state(k)?.state;
  const pct=k.startsWith('window_')||k==='sunroof';
  const x=pct?number(k):binary==='on'?1:binary==='off'?0:NaN;
  const tone=x===0?'good':x>0&&x<=(pct?100:1)?'bad':'neutral';
  return b('info:'+k,'<span>'+label+'</span><strong class="status '+tone+'">'+v(k)+'</strong>',false,!this.state(k));
 };
 page='<div class="tires" dir="ltr">'+img(1)+wheels.map(tire).join('')+'</div><div class="list">'+status('lock',t.lock)+wheels.map((w,i)=>status('door_'+w,t.door+' · '+labels[i])).join('')+status('hood',t.hood)+status('trunk',t.trunk)+wheels.map((w,i)=>status('window_'+w,t.window+' · '+labels[i])).join('')+status('sunroof',t.sunroof)+'</div>';
 }else if(this.tab===4){page=this.timerPage();
 }else if(this.tab===2){
 page='<div id="climate"></div>';
 }else{
 const saved=this.timerSensor()?.attributes?.battery;
 if(this.bat&&saved){
  const d=this.bat;
  const voltageInput=x=>typeof x==='number'?x.toLocaleString(t.locale,{maximumSignificantDigits:15}):x;
  const phones=Object.keys(this.h.services?.notify||{}).filter(x=>x.startsWith('mobile_app_')).sort();
  if(d.phone!=='off'&&!phones.includes(d.phone))phones.push(d.phone);
  page='<section class="week"><h3>'+t.batteryAlert+'</h3><div class="settings" style="grid-template-columns:100%"><label>'+t.recipient+'<select data-bat="phone">'+
  ['off',...phones].map(x=>'<option value="'+esc(x)+'" '+(d.phone===x?'selected':'')+'>'+(x==='off'?t.off:esc(x))+'</option>').join('')+'</select></label>'+
  [['warning',t.warning],['critical',t.critical],['recovery',t.recovery]].map(([k,label])=>'<label>'+label+' (V)<input style="display:block;width:100%;padding:10px;background:#1a202a;color:white;border:1px solid #48505c;border-radius:10px" inputmode="decimal" data-bat="'+k+'" value="'+esc(voltageInput(d[k]))+'"></label>').join('')+
  '</div><p>'+t.batteryHint+'</p><div class="grid">'+b('cancelBattery',t.cancel)+b('saveBattery',t.save,true)+'</div></section>';
 }else
 page=(saved?'<div class="grid" style="margin-bottom:10px">'+b('battery',t.batteryAlert+' · '+(saved.phone==='off'?t.off:t.on)+' ›')+'</div>':'')+'<small>'+t.vehicleColor+'</small>'+img()+'<div class="grid paints">'+t.colors.map((n,i)=>b('paint:'+i,'<i style="background:'+['#744e66','#58cece','#141519','#eee'][i]+'"></i>'+n,colors[i]===this.color)).join('')+'</div><div class="list">'+row('odometer',t.odometer)+row('12v_voltage',t.electrical)+row('hv_soh',t.health)+row('hv_pack_voltage',t.packVoltage)+row('hv_pack_current',t.packCurrent)+row('last_update',t.lastUpdate)+'</div><small>'+t.unknown+'</small>';
 }
 const response=(this.tab===0||this.tab===2)?'<div id="response" hidden><ha-icon icon="mdi:fan"></ha-icon><span></span></div>':'';
 const html='<ha-card dir="'+textDirection(t.locale)+'" lang="'+t.locale+'"><div class="content">'+(this.tab===2?'':'<header><small>AIWAYS U5 · 1.0 β4</small><h2>'+(tabs[this.tab]||t.timerTitle)+'</h2>'+(this.tab===0&&/^klimatisiert$/i.test(this.state('vehicle_status')?.state?.trim())?'<span id="climateDuplicate">'+v('vehicle_status')+'</span>':v('vehicle_status'))+'</header>')+response+page+'<p role="status">'+esc(this.note)+'</p></div><nav class="grid">'+tabs.map((t,i)=>b('tab:'+i,t,this.tab===i||(i===2&&this.tab===4))).join('')+'</nav></ha-card>';
 if(this.prev===html+this.color){this.refreshClimate?.();this.paintFeedback();return}
 clearInterval(this.clock);this.refreshClimate=null;this.prev=html+this.color;
 const scroll=this.lastTab===this.tab?this.shadowRoot.querySelector('.content')?.scrollTop:0;
 this.lastTab=this.tab;
 this.shadowRoot.innerHTML='<style>'+style+'</style>'+html;
 if(this.tab===2)mountClimate(this,this.shadowRoot.querySelector('#climate').attachShadow({mode:'open'}));
 this.shadowRoot.querySelectorAll('img').forEach(el=>{
   const index=Number(el.dataset.img);
   el.onerror=()=>{el.onerror=null;el.src=fallbackPictures[this.color][index]};
   el.src=pic[index];
 });
 if(response){this.paintFeedback();this.clock=setInterval(()=>this.paintFeedback(),1000);this.clock.unref?.()}
 if(scroll)this.shadowRoot.querySelector('.content').scrollTop=scroll;
 }
}
const style=`.week{color-scheme:dark}.master,.day{display:flex;align-items:center;gap:12px;justify-content:space-between}
.master{background:#123733;border-radius:12px;color:#67efda;padding:9px 12px;font-weight:bold;margin-top:8px}
.day{border-bottom:1px solid #2e3540;padding:3px 10px;min-height:36px;box-sizing:border-box;font-size:14px}
.day span{flex:1}.day:has(input:checked) span{color:#60ebd2}
nav button,.paints button{overflow-wrap:anywhere}
.week input[type=time],.week select[data-index="1"],input[data-bat],.pressure,.list strong{unicode-bidi:isolate;direction:ltr}
.week select,.week input[type=time]{background:linear-gradient(#303846,#1b2029);color:white;border:1px solid #444d5b;padding:6px;border-radius:9px;font:600 15px system-ui;box-shadow:0 2px 3px #0007;box-sizing:border-box}
.week input[type=time]{width:108px;text-align:center}
.week input[type=checkbox]{appearance:none;display:grid;width:43px;height:25px;border-radius:18px;background:#3a424e;margin:0;padding:3px;cursor:pointer;box-shadow:inset 0 2px 5px #0008}
.week input:checked{background:#009e8e}.week input[type=checkbox]:before{content:'';display:block;width:19px;height:19px;border-radius:100%;background:linear-gradient(white,#c3d0db);box-shadow:0 2px 3px #0007}.week input:checked:before{justify-self:end}
.settings input{box-sizing:border-box}.settings{display:grid;grid-template-columns:1fr 1fr;gap:9px;margin-top:10px}.settings label{font-size:12px;color:#abb8c6}.settings select{display:block;width:100%;margin-top:3px}

#response{font-size:13px;font-weight:600;line-height:20px;text-align:center;margin:2px 0}
#response ha-icon{--mdc-icon-size:17px;margin-inline-end:6px;vertical-align:middle;animation:rotateFan 1.8s linear infinite}
@keyframes rotateFan{to{transform:rotate(360deg)}}
@media(prefers-reduced-motion:reduce){#response ha-icon{animation:none}}

ha-card{display:block;background:#0f1116;color:#edf1f5;padding:18px 14px 12px;border-radius:22px;font:15px/1.35 system-ui;container-type:inline-size}
header{padding:0 6px;color:#2cdac4}h2{font-size:25px;color:white;margin:3px 0}small{display:block;font:12px/1.4 system-ui;color:#aab5c2;margin:10px 0 5px}header small{letter-spacing:2px;margin:0}
button{color:inherit;background:#191d25;border:1px solid #323844;font:600 14px system-ui;border-radius:15px;min-height:48px;padding:10px 4px;cursor:pointer;width:100%}button.active,button:hover:enabled{color:#40e0ca;background:#113934;border-color:#00bda6}button:disabled{opacity:.65;cursor:default}
.grid{display:flex;align-items:center;gap:6px;margin:12px 0}.grid>*{flex:1;min-width:0}nav button,.paints button{font-size:clamp(11px,3.3cqw,14px)}nav.grid{margin-bottom:0}i{display:block;width:25px;height:25px;border:1px solid #59616e;border-radius:50%;margin:0 auto 6px}
img{display:block;width:90%;max-height:210px;object-fit:contain;margin:14px auto}.hero{max-width:330px;margin:14px auto;aspect-ratio:1;border-radius:50%;background:radial-gradient(closest-side,#202632,#101217 96%,transparent 97%),conic-gradient(#15cbb5 var(--pct),#303641 0);display:flex;flex-direction:column;justify-content:center;align-items:center}
.hero{container-type:inline-size}
.hero img{transform:scale(1.15);transform-origin:50% 80%;filter:drop-shadow(0 5px 5px #0009);margin:0;width:78%;height:44%}
.hero .stats{font-size:6.3cqw}
.hero small{font-size:3.85cqw;line-height:1.25;margin:0}
.hero .odo{margin-top:2cqw;text-align:center;font-size:5.4cqw;font-weight:650;line-height:1.3;white-space:nowrap;font-variant-numeric:tabular-nums}
.stats{display:flex;width:80%;text-align:center;font-weight:650;font-size:clamp(16px,5cqw,22px)}.stats div{flex:1}.stats small{margin:0}.list{background:#181b22;border-radius:16px;margin:14px 0;padding:0 12px}.list button{display:flex;align-items:center;justify-content:space-between;gap:9px;background:transparent;border:0;border-bottom:1px solid #2e333c;border-radius:0;text-align:start;font-weight:400}.list button:last-child{border:0}strong{text-align:end;color:#5adccb;overflow-wrap:anywhere}
.good{--rgb:78,229,156}.warn{--rgb:255,193,84}.bad{--rgb:255,100,105}.neutral{--rgb:174,184,199}
.pressure,.status{color:rgb(var(--rgb))}
.tires{display:grid;grid-template-columns:1fr 32% 1fr;gap:6px;align-items:center}.tires img{grid-area:1/2/3/3;width:100%}.tires small{margin:0 0 4px}.tires button{color:#50dcca;border-radius:32px;background:linear-gradient(#303843,#151921)}em{text-align:center;font:600 22px system-ui}p{color:#ffce86;font-size:13px}@container(max-width:300px){.paints,nav.grid{display:grid;grid-template-columns:1fr 1fr}}
button,.tires button,.list button{
 background:linear-gradient(170deg,#353e4b,#242c37 44%,#191e28);
 border:1px solid #404957;
 box-shadow:inset 0 1px 0 #ffffff35,inset 0 -2px 3px #0004,0 3px 0 #090e15,0 6px 9px #0006;
 transition:transform .12s,box-shadow .12s;
 touch-action:manipulation
}
.grid{gap:7px}nav.grid{padding-bottom:4px}
.list{display:grid;gap:6px;padding:0;background:transparent}
.list button,.list button:last-child{padding:9px 13px;border:1px solid #363f4b;border-radius:12px;background:linear-gradient(174deg,#282f3a,#1a2029);box-shadow:inset 0 1px 0 #ffffff20,inset 0 -2px 2px #0003,0 2px 0 #080b10}
.paints i{box-shadow:inset 0 3px 4px #ffffff42,inset 0 -4px 5px #0005,0 1px 4px #0009}
button.active,button.active:hover:enabled{color:#65ffe7;background:linear-gradient(#0b2928,#154b45);border-color:#00bfa8;box-shadow:inset 0 3px 7px #0009,0 1px 0 #ffffff26;transform:translateY(2px)}
button:enabled:hover{border-color:#40e1ca}
button:active:enabled,.list button:active:enabled,.tires button:active:enabled{transform:translateY(3px);box-shadow:inset 0 3px 7px #0009}
button:disabled,.list button:disabled{box-shadow:inset 0 1px 2px #0006}
button:focus-visible{outline:2px solid white;outline-offset:2px}
@media(prefers-reduced-motion:reduce){button,.tires button,.list button{transition:none}}
ha-card{box-sizing:border-box;height:var(--u5-height,750px);display:flex;flex-direction:column;padding:12px 12px 10px}
.content::-webkit-scrollbar{display:none;width:0;height:0}
.content{flex:1 1 0;min-height:0;overflow:auto;scrollbar-width:none;padding:0 3px 5px}
header{display:grid;grid-template-columns:1fr auto;align-items:center;font-size:14px;column-gap:6px}
header small{grid-column:1/-1}
h2{font-size:22px;margin:2px 0}
.grid{margin:9px 0}
nav.grid{flex:none;margin:8px 0 0;padding:0 3px 4px}
button{min-height:43px;padding:7px 3px}
.hero{width:min(100%,287px);margin:8px auto}
.list{margin:10px 0;gap:5px}
.list button,.list button:last-child{min-height:42px;padding:6px 11px;font-size:13px}
.tires{margin:5px 0}
.tires button{display:grid;place-items:center;justify-self:center;width:88%;max-width:118px;min-height:38px;padding:4px 2px;text-align:center;font-size:13px;line-height:1.15}
.tires .pressure{font-variant-numeric:tabular-nums;white-space:nowrap}
.tires img{height:159.6px;max-height:159.6px;margin:2px auto}
.tires+.list{margin:4px 0 0;gap:2px}
.tires+.list button,.tires+.list button:last-child{min-height:34px;padding:4px 11px}
.content>small{margin:7px 0 2px}
.content>img{height:175px;margin:7px auto}
.paints button{padding:7px 1px}
.paints i{height:21px;width:21px;margin-bottom:4px}
p[role=status]{margin:5px 0 0;line-height:1.28;font-size:12px;overflow-wrap:anywhere}
p[role=status]:empty{display:none}
@container(max-width:350px){
 .list button,.list button:last-child{font-size:12px;padding-inline:7px}
 .hero{max-width:268px}
 .tires img{height:144px}
 .content>img{height:145px}
 nav.grid{display:flex;gap:4px}nav button{padding-inline:1px}
}
`;
if(!customElements.get('u5-climate-card'))customElements.define('u5-climate-card',AiwaysU5);

function mountClimate(card,root){
const t=card.text;
root.innerHTML="<style>\n*{box-sizing:border-box}body{margin:0;background:#080a0e;color:#f4f6fb;font:15px system-ui;display:grid;place-items:center;min-height:100svh;--a:#40e1ca;--mut:#abb5c4;color-scheme:dark}main,dialog{background:#101218;border:1px solid #252b34;width:min(100%,450px);border-radius:24px;padding:20px}header,.row,.pair{display:flex;align-items:center;justify-content:space-between;gap:10px}small,label{color:var(--mut);font-size:13px}header small{font-size:11px;letter-spacing:2px}h1{font-size:26px;margin:4px 0 0}#status{background:#11312f;color:var(--a);border-radius:25px;padding:7px 12px;font-size:13px}.temps{margin-top:16px;background:#1a1e26;border-radius:16px;padding:14px 0;display:flex}.temps div{flex:1;text-align:center}.temps div+div{border-inline-start:1px solid #353d49}b{font-size:20px;display:block;margin-top:3px}button{background:#1b2029;border:1px solid #353b46;border-radius:14px;min-height:46px;color:inherit;font:600 14px system-ui;cursor:pointer;touch-action:manipulation}button:disabled,input:disabled{opacity:.42;cursor:default}button:enabled:hover{border-color:var(--a)}button:focus-visible,svg:focus-visible,input:focus-visible{outline:2px solid white}button:active:enabled{transform:scale(.97)}\n.dial{position:relative;max-width:305px;margin:0 auto;background:radial-gradient(ellipse,#16333455,transparent 65%)}#ring{width:100%;display:block;touch-action:none;cursor:grab}#ring text{fill:var(--mut);font-size:12px;text-anchor:middle}.center{position:absolute;inset:37% 0 auto;text-align:center;pointer-events:none}.center output{font-size:46px;letter-spacing:-2px;display:block;font-weight:600}.adjust{position:absolute;bottom:1%;width:100%;display:flex;justify-content:center;gap:12px}.adjust button{font-size:23px;width:54px;border-radius:30px}\n#duration{width:100%;accent-color:var(--a);margin:10px 0 3px;height:24px}#time{color:var(--a);font-weight:bold}.limits{display:flex;justify-content:space-between;font-size:11px;color:var(--mut)}section{border-top:1px solid #282d36;margin-top:16px;padding-top:14px}.pair>*{flex:1}.seat{display:flex;justify-content:center;align-items:center;gap:8px;min-height:56px}.seat svg{width:27px;height:30px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round}.seat[aria-pressed=true],#levels button[aria-pressed=true]{color:var(--a);background:#103634;border-color:#00bfa8}.seat .heat{opacity:.25}.seat[aria-pressed=true] .heat{opacity:1;stroke:#ffb36b}#levels{margin-top:8px;gap:6px}#levels button{min-height:40px}.actions{margin-top:18px}.primary{background:var(--a);color:#082522;border:0;flex:1.6}#stop:enabled{color:#ff858b;border-color:#b54a54}footer{text-align:center;color:var(--mut);font-size:12px;margin-top:13px}dialog{color:inherit;width:min(92%,380px)}dialog::backdrop{background:#000a}h2{font-size:21px;margin:0}p{line-height:1.6;white-space:pre-line}#hint{font-size:13px;color:var(--a);text-align:center;margin:10px 0 0}#hint:empty{display:none}@media(max-width:390px){main{padding:14px}.dial{max-width:265px}.center output{font-size:38px}}\nbutton{background:linear-gradient(170deg,#353e4b 0%,#242c37 44%,#191e28 100%);border:1px solid #404957;box-shadow:inset 0 1px 0 #ffffff35,inset 0 -2px 3px #0004,0 3px 0 #090e15,0 6px 9px #0006;transition:transform .12s,box-shadow .12s}\nbutton.primary{background:linear-gradient(170deg,#8fffea,#37dec5 50%,#10af9b);border:1px solid #6bffe9;box-shadow:inset 0 2px 1px #ffffff61,0 3px 0 #08655d,0 6px 12px #0006}\n.seat[aria-pressed=true],#levels button[aria-pressed=true]{background:linear-gradient(#0b2928,#154b45);box-shadow:inset 0 3px 7px #0009,0 1px 0 #ffffff26;transform:translateY(2px);color:#65ffe7}\nbutton:active:enabled,button.primary:active:enabled{transform:translateY(3px);box-shadow:inset 0 3px 7px #0009}\nbutton:disabled{box-shadow:inset 0 1px 2px #0006}\n.adjust button{border-radius:50%;width:46px;background:radial-gradient(ellipse at 38% 0%,#495563,#252d39 57%,#151b23)}\n.temps{background:linear-gradient(165deg,#262d38,#171c24);box-shadow:inset 0 1px 0 #ffffff20,0 3px 7px #0005}\n#knob{filter:drop-shadow(0 3px 3px #000b)}\n#duration{appearance:none;background:transparent;cursor:pointer}\n#duration::-webkit-slider-runnable-track{height:9px;border-radius:8px;background:linear-gradient(to right,#23c8b3 var(--fill,100%),#242d39 0);box-shadow:inset 0 2px 4px #000c,0 1px 0 #ffffff33}\n#duration::-webkit-slider-thumb{appearance:none;margin-top:-7px;width:23px;height:23px;border-radius:50%;background:radial-gradient(circle at 36% 24%,white,#6af5df 30%,#128d82 85%);box-shadow:0 2px 5px #000c}\n#duration::-moz-range-track{height:8px;background:#303846}\n#duration::-moz-range-progress{height:8px;background:#23c8b3}\n#duration::-moz-range-thumb{background:#45dfc9;border-radius:50%;width:20px;height:20px}\n@media(prefers-reduced-motion:reduce){button{transition:none}}\n:host{display:block;--a:#40e1ca;--mut:#abb5c4;color-scheme:dark}main{padding:0;border:0;width:100%}#status{max-width:52%;text-align:center}button{min-width:0}footer{margin-bottom:8px}\nheader h1{font-size:22px;margin:1px 0 0}\n.temps{margin-top:8px;padding:6px 0}\n.temps b{font-size:18px;margin-top:1px}\n.dial{max-width:239px}\n.center output{font-size:34px}\n.adjust{bottom:0}\n.adjust button{min-height:40px;width:40px;font-size:20px}\nsection{margin-top:9px;padding-top:7px}\n#duration{display:block;margin:4px 0 0}\n.seat{min-height:44px}\n.seat svg{height:26px;width:24px}\n#levels{margin-top:5px}\n.actions{margin-top:11px}\n.actions button{min-height:43px}\n#hint,footer#notice{margin:7px 0 0;font-size:12px;line-height:1.3}\n.pair.actions{display:grid;grid-template-columns:1.45fr 1.1fr 1fr;gap:7px;align-items:stretch}\n.actions button{min-width:0;min-height:44px;padding:4px 2px;font-size:clamp(12px,3.55vw,14px);line-height:1.2;white-space:normal}\n#weekBtn{color:#62ebd3}</style>" + `
<style>.dial,.limits,#duration,output{direction:ltr}button{overflow-wrap:anywhere} .actions button{white-space:normal;line-height:1.15}</style><main><header><div><small>AIWAYS U5 · 1.0 β4</small><h1>${t.tabs[2]}</h1></div><div id="status">${t.ready}</div></header>
<div class="temps"><div><small>${t.inside}</small><b><span id="inside" dir="ltr"></span></b></div><div><small>${t.outside}</small><b><span id="outside" dir="ltr"></span></b></div></div>
<div class="dial"><svg id="ring" viewBox="0 0 300 257" role="slider" tabindex="0" aria-label="${t.target}" aria-valuemin="16" aria-valuemax="32">

<g id="ticks"></g><path d="M75.75 224.25 A105 105 0 1 1 224.25 224.25" fill="none" stroke="#29303b" stroke-width="10" stroke-linecap="round"/><g id="arc" fill="none" stroke-width="10"></g><circle id="knob" r="10" fill="white" stroke="#16bca8" stroke-width="4"/><text x="54" y="249">16°</text><text x="246" y="249">32°</text></svg>
<div class="center"><small>${t.target}</small><output id="temp"></output></div><div class="adjust"><button id="minus" aria-label="${t.decrease}">−</button><button id="plus" aria-label="${t.increase}">+</button></div></div>
<section><div class="row"><label for="duration">${t.duration}</label><output id="time"></output></div><input type="range" min="1" max="10" value="10" id="duration"><div class="limits"><span>1 ${t.minute}</span><span>10 ${t.minute}</span></div></section>
<section><div class="pair" dir="ltr"><button class="seat" id="driver">${t.seats[1]}</button><button class="seat" id="passenger">${t.seats[2]}</button></div><div class="row" style="margin-top:8px"><small>${t.sharedLevel}</small></div><div class="pair" id="levels"><button>${t.off}</button><button>1</button><button>2</button><button>3</button></div></section>
<div class="pair actions"><button class="primary" id="start">${t.startClimate}</button><button id="weekBtn">${t.timer}</button><button id="stop">${t.stop}</button></div><div id="hint" role="status"></div><footer id="notice"></footer></main>`;

const $=id=>root.getElementById(id),ring=$('ring'),seats=[$('driver'),$('passenger')],levels=[...$('levels').children];
let temp=card.temp,level=card.seat,chosen=card.chosen.slice(),until=false;
$('duration').value=card.minutes;
const palette=['#57a8ff','#41bef4','#24d8cf','#98df83','#ffda40','#ffb538','#ff9136','#ff7042','#ff5257','#ff4e54','#ff4a51','#ff464e','#ff424b','#ff3e48','#ff3a45','#ff3642','#ff323f'];
const tone=t=>palette[t-16];
const point=(i,r)=>{const a=(135+i*270/16)*Math.PI/180;return [150+r*Math.cos(a),150+r*Math.sin(a)]};
for(let i=0;i<=16;i++){const [x,y]=point(i,119),[u,v]=point(i,i%4?124:130);$('ticks').innerHTML+=`<line x1="${x}" y1="${y}" x2="${u}" y2="${v}" stroke="#23c8b3" stroke-width="2"/>`}
$('weekBtn').onclick=()=>card.openTimer();
function render(){
 $('weekBtn').textContent=String(card.planRaw()).startsWith('[1,')?t.timerOn:t.timer;

 card.temp=temp;card.seat=level;card.chosen=chosen.slice();card.minutes=Number($('duration').value);
 const state=card.state('precon_status')?.state;
 until=card.busy||state==='laeuft';
 for(const [id,key] of [['inside','cabin_temp'],['outside','outside_temp'],['status','precon_status']])$(id).innerHTML=card.val(key);
 $('notice').textContent=card.cfg.controls===true?(card.ready()?(level&&chosen.some(Boolean)?t.confirmFirst:t.startHint):t.blocked):t.readOnly;
 $('temp').textContent=temp+' °C';ring.setAttribute('aria-valuenow',temp);ring.setAttribute('aria-disabled',!!until);
 const [x,y]=point(temp-16,105);$('knob').setAttribute('cx',x);$('knob').setAttribute('cy',y);$('knob').setAttribute('stroke',tone(temp));
 $('arc').innerHTML=Array.from({length:temp-16},(_,i)=>{
 const [x,y]=point(i,105),[u,v]=point(i+1,105);
 return `<defs><linearGradient id="segment${i}" gradientUnits="userSpaceOnUse" x1="${x}" y1="${y}" x2="${u}" y2="${v}"><stop stop-color="${tone(i+16)}"/><stop offset="1" stop-color="${tone(i+17)}"/></linearGradient></defs><path d="M${x} ${y} A105 105 0 0 1 ${u} ${v}" stroke="url(#segment${i})" stroke-linecap="round"/>`;
 }).join('');
 $('duration').style.setProperty('--fill',(($('duration').value-1)*100/9)+'%');$('time').textContent=$('duration').value+' '+t.minute;
 seats.forEach((s,i)=>s.setAttribute('aria-pressed',chosen[i]));levels.forEach((s,i)=>s.setAttribute('aria-pressed',level===i));
 for(const b of [...seats,...levels,$('duration'),$('start')])b.disabled=!!until;
 $('minus').disabled=!!until||temp===16;$('plus').disabled=!!until||temp===32;$('start').disabled=!card.allowed('start');
 $('stop').disabled=!card.allowed('stop');

}
function setTemp(t){if(!until){temp=Math.max(16,Math.min(32,Math.round(t)));render()}}
$('minus').onclick=()=>setTemp(temp-1);$('plus').onclick=()=>setTemp(temp+1);$('duration').oninput=render;
ring.onkeydown=e=>{if(['ArrowUp','ArrowDown','ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();setTemp(temp+(['ArrowRight','ArrowUp'].includes(e.key)?1:-1))}};
function drag(e){const r=ring.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.width/2;if(Math.hypot(x,y)<r.width*.23)return;let d=(Math.atan2(y,x)*180/Math.PI+225)%360;if(d<=270)setTemp(16+16*d/270)}
ring.onpointerdown=e=>{ring.setPointerCapture(e.pointerId);drag(e)};ring.onpointermove=e=>{if(ring.hasPointerCapture(e.pointerId))drag(e)};
seats.forEach((s,i)=>{s.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 30 32" aria-hidden="true"><path d="M4 3 Q7 1 8 6 L11 18 Q12 21 15 21 H25 Q30 22 26 26 H13 Q7 26 6 21 L2 7 Q1 4 4 3 M9 30 H25"/><path class="heat" d="M15 17 C19 12 12 11 16 6 M21 17 C25 12 18 11 22 6 M27 17 C31 12 24 11 28 6"/></svg>');s.onclick=()=>{chosen[i]=!chosen[i];level=chosen.some(Boolean)?level||1:0;render()}});
levels.forEach((s,i)=>s.onclick=()=>{level=i;if(!i)chosen=[false,false];else if(!chosen.some(Boolean))chosen[0]=true;render()});

for(const id of ['start','stop'])$(id).onclick=()=>card.act(id);
card.refreshClimate=render;
render();
}
