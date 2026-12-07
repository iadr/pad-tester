'use strict';
const $=id=>document.getElementById(id),P=PadProtocol,records=new Map(),ids=new WeakMap();let nextId=1,selected=null,demonstration=false,packet=0,padIndex='',rawText='Sin reportes.',lastPadSig='',lastDraw=0,busy=false;
const text=(id,v)=>{$(id).textContent=v},time=()=>new Date().toLocaleTimeString('es-CL',{hour12:false});
function say(msg){text('message',msg);}
function setWarning(){
 const limitations=[];if(!isSecureContext)limitations.push('Se requiere HTTPS o localhost.');if(!navigator.hid)limitations.push('WebHID no está disponible en este navegador. Abre PadScope en Chrome o Edge de escritorio para leer batería HID.');if(!navigator.getGamepads)limitations.push('Gamepad API no disponible.');
 $('browser-warning').hidden=!limitations.length;text('browser-warning',limitations.join(' '));$('connect').disabled=!navigator.hid||!isSecureContext;$('ble').disabled=!navigator.bluetooth||!isSecureContext;if(!navigator.bluetooth)$('ble').title='Web Bluetooth no disponible en este navegador';
}
function idFor(d){if(!ids.has(d))ids.set(d,String(nextId++));return ids.get(d);}
function deviceInfo(r){return r.type==='BLE'?'Bluetooth LE · Battery Service':P.hex(r.device.vendorId,4)+':'+P.hex(r.device.productId,4)+' · '+(P.family(r.device)==='unknown'?'HID genérico':P.family(r.device));}
function setBattery(r,parsed){r.battery=parsed;r.updated=Date.now();r.clock=time();}
function renderList(){
 const el=$('devices');el.replaceChildren();text('device-count',records.size);
 if(!records.size){const node=document.createElement('div');node.className='empty';node.innerHTML='<svg viewBox="0 0 48 48" fill="none"><path d="M14 14h20c6 0 8 9 10 15 2 7-4 10-8 6l-7-6H19l-7 6c-4 4-10 1-8-6 2-6 4-15 10-15Z" stroke="currentColor" stroke-width="2"/><path d="M14 18v10M9 23h10M32 18v4M36 25v4" stroke="currentColor" stroke-width="2"/></svg><strong>Sin dispositivos autorizados</strong><p>Los mandos conectados aparecerán aquí.</p>';el.append(node);}
 for(const [id,r] of records){
  const btn=document.createElement('button');btn.className='device'+(id===selected?' selected':'');btn.setAttribute('aria-pressed',id===selected);
  const desc=document.createElement('div'),name=document.createElement('strong'),meta=document.createElement('small'),level=document.createElement('b');name.textContent=r.name;meta.textContent=r.type==='demo'?'Datos simulados':deviceInfo(r);level.textContent=r.battery?Math.round(r.battery.percent)+'%':'—';desc.append(name,meta);btn.append(desc,level);btn.addEventListener('click',()=>{selected=id;renderAll();});el.append(btn);
 }
 $('refresh').disabled=!records.has(selected)||busy;$('disconnect').disabled=!records.has(selected)||busy;
}
function renderBattery(){
 const r=records.get(selected),b=r?.battery,age=r?.updated?Date.now()-r.updated:0,stale=age>15000&&r?.type!=='demo';
 $('live-label').className='pill'+(r?' active':'')+(r?.type==='demo'?' demo':'');$('live-label').innerHTML='<i></i> '+(r?.type==='demo'?'Demostración':r?'Conectado':'Sin conexión');
 $('charge-label').className='pill'+(b&&!stale?' active':'');text('charge-label',b?(stale?'Lectura antigua':b.status):'No disponible');
 $('percent').innerHTML=(b?Math.round(b.percent):'—')+'<small>%</small>';text('battery-caption',b?(r.type==='demo'?'Dato simulado · No es una lectura real':stale?'Última lectura; actualiza o activa el mando':r.name):r?'Esperando un reporte de batería compatible':'Esperando una lectura válida');
 for(const id of ['battery-fill','meter-fill']){$(id).style.width=(b?b.percent:0)+'%';$(id).classList.toggle('low',!!b&&b.percent<=25);}
 text('protocol',b?.protocol||'—');text('last',b?r.clock:'—');text('resolution',b?.resolution||'—');text('connection-title',r?r.name:'Conecta tu controlador');
 text('raw',r?.raw||'Sin reportes para el dispositivo seleccionado.');
}
function renderAll(){renderList();renderBattery();}
function removeDemo(){if(!demonstration)return;demonstration=false;records.delete('demo');if(selected==='demo')selected=records.keys().next().value||null;text('demo','Ver demostración');renderAll();}
function removeRecord(id){records.delete(id);if(selected===id)selected=records.keys().next().value||null;renderAll();}
function updateRaw(r,e){const t=Date.now();if(r.rawAt&&t-r.rawAt<250)return;r.rawAt=t;const a=new Uint8Array(e.data.buffer,e.data.byteOffset,e.data.byteLength);r.raw='Dispositivo: '+r.name+'\nVID:PID '+deviceInfo(r)+'\nReporte 0x'+P.hex(e.reportId)+' · '+a.length+' bytes (sin ID)\n'+Array.from(a,b=>P.hex(b)).join(' ')+'\nRecibido '+time()+'\n'+(r.probe||'');}
async function query(r){
 if(r.type==='demo'){setBattery(r,r.battery);return;}
 if(r.type==='BLE'){let v=await r.characteristic.readValue();readBLE(r,v);return;}
 const d=r.device,f=P.family(d);
 if(r.battery&&Date.now()-r.updated<1500)return;
 if(!d.opened)await d.open();
 // A device-info request (subcommand 0x02) returns a battery and connection byte.
 if(f==='8bitdo'&&[0x310b,0x6013].includes(d.productId)&&P.declared(d,'outputReports',0x81)&&P.declared(d,'inputReports',2)){
  const payload=new Uint8Array(63);payload.set([4,0x21,1,0,0,6]);
  await d.sendReport(0x81,payload);r.probe='Consulta de batería del receptor 2.4 GHz enviada (experimental).';
 }else if((f==='switch'||f==='8bitdo')&&P.declared(d,'outputReports',0x01)&&
 (f==='switch'||P.declared(d,'inputReports',0x21)||P.declared(d,'inputReports',0x30))){
  const payload=new Uint8Array(48);payload.set([packet++&15,0,1,0x40,0x40,0,1,0x40,0x40,2]);
  await d.sendReport(0x01,payload);r.probe='Consulta de información Nintendo 0x02 enviada.';
 }else if(f==='8bitdo'&&P.declared(d,'featureReports',0x06)){
  // SDL reads feature 06 to discover/enable enhanced reports on compatible firmware.
  const report=await d.receiveFeatureReport(0x06);r.enhanced=report.byteLength>0;r.probe='Consulta feature 0x06 realizada: '+report.byteLength+' bytes.';
 }else{r.probe='Escuchando reportes HID. Pulsa un botón del mando.';}
}
async function attach(d){
 if(P.family(d)==='8bitdo'&&[0x310b,0x6013].includes(d.productId)&&!P.declared(d,'outputReports',0x81))throw new Error('Selecciona la interfaz HID del fabricante, no la interfaz Xbox.');
 const id=idFor(d);if(records.has(id)){selected=id;return records.get(id);}
 if(!d.opened)await d.open();
 const r={device:d,type:'HID',name:d.productName||'Controlador HID',battery:null,raw:'Esperando reportes.',enhanced:false};
 r.listener=e=>{updateRaw(r,e);const decoded=P.decode({vendorId:d.vendorId,productId:d.productId,productName:d.productName,enhanced:r.enhanced},e.reportId,e.data);if(decoded){const changed=!r.battery||r.battery.percent!==decoded.percent||r.battery.status!==decoded.status;setBattery(r,decoded);if(changed){renderList();renderBattery();}}};
 d.addEventListener('inputreport',r.listener);records.set(id,r);selected=id;renderAll();try{await query(r);}catch(e){r.probe='Consulta no disponible: '+e.message;say('Mando autorizado. Esperando reportes espontáneos; pulsa un botón.');}return r;
}
async function chooseHID(){
 if(busy)return;busy=true;removeDemo();$('connect').disabled=true;say('Selecciona uno o más mandos en la ventana del navegador.');
 try{const devices=await navigator.hid.requestDevice({filters:[{vendorId:0x057e},{vendorId:0x2dc8},{vendorId:0x2dc9},{vendorId:0x054c},{usagePage:1,usage:5},{usagePage:1,usage:4}]});if(!devices.length){say('No seleccionaste ningún controlador.');return;}let n=0;for(const d of devices){try{await attach(d);n++;}catch(e){say('No se pudo abrir '+(d.productName||'el mando')+': '+e.message);}}if(n)say(n+' dispositivo(s) autorizado(s). Pulsa un botón si no aparece la batería.');}
 catch(e){say('No se pudo acceder a WebHID: '+e.message);}finally{busy=false;$('connect').disabled=!navigator.hid;renderAll();}
}
function readBLE(r,v){if(!v.byteLength)return;const p=v.getUint8(0);if(p>100)return;setBattery(r,{percent:p,status:'Estado de carga no informado',protocol:'Bluetooth LE BAS',resolution:'1% reportado'});r.raw='Bluetooth Battery Level (0x2A19): '+p+'%';renderAll();}
async function chooseBLE(){
 if(busy)return;busy=true;removeDemo();$('ble').disabled=true;
 try{const dev=await navigator.bluetooth.requestDevice({filters:[{services:['battery_service']},{namePrefix:'8BitDo'}],optionalServices:['battery_service']});const id=idFor(dev);if(records.has(id)){selected=id;return;}const gatt=await dev.gatt.connect();try{const service=await gatt.getPrimaryService('battery_service'),c=await service.getCharacteristic('battery_level');const r={type:'BLE',name:dev.name||'Dispositivo BLE',device:dev,characteristic:c,battery:null};r.listener=e=>readBLE(r,e.target.value);c.addEventListener('characteristicvaluechanged',r.listener);records.set(id,r);selected=id;dev.addEventListener('gattserverdisconnected',()=>{removeRecord(id);say('Bluetooth LE desconectado.');},{once:true});readBLE(r,await c.readValue());try{await c.startNotifications();}catch{}say('Servicio de batería Bluetooth LE conectado. Pulsa Actualizar para otra lectura.');}catch(e){if(gatt.connected)gatt.disconnect();removeRecord(id);throw e;}}
 catch(e){say('No se pudo leer el servicio Bluetooth LE. El mando puede no exponer Battery Service: '+e.message);}finally{busy=false;$('ble').disabled=!navigator.bluetooth;renderAll();}
}
async function disconnect(){
 const id=selected,r=records.get(id);if(!r)return;if(r.type==='demo'){removeDemo();say('Demostración finalizada.');return;}busy=true;renderList();try{
 if(r.type==='BLE'){r.characteristic.removeEventListener('characteristicvaluechanged',r.listener);if(r.device.gatt.connected)r.device.gatt.disconnect();}
 else{r.device.removeEventListener('inputreport',r.listener);if(r.device.opened)await r.device.close();}
 removeRecord(id);say('Dispositivo desconectado de PadScope.');}catch(e){say('No se pudo desconectar: '+e.message);}finally{busy=false;renderAll();}
}
async function refresh(){
 const r=records.get(selected);if(!r||busy)return;busy=true;renderList();try{await query(r);say(r.type==='demo'?'Demostración: lectura simulada.':'Consulta realizada. Esperando datos; pulsa un botón si es necesario.');}catch(e){say('Consulta no disponible: '+e.message+'. Prueba otro modo de conexión.');}finally{busy=false;renderAll();}
}
$('connect').onclick=chooseHID;$('ble').onclick=chooseBLE;$('disconnect').onclick=disconnect;$('refresh').onclick=refresh;
$('demo').onclick=()=>{if(demonstration){removeDemo();say('Demostración finalizada. Conecta un dispositivo real.');return;}demonstration=true;const r={name:'Switch Pro Controller (demo)',type:'demo',raw:'Simulación explícita: no se han recibido reportes HID.'};setBattery(r,{percent:75,status:'En batería',protocol:'Nintendo HID (simulado)',resolution:'25%'});records.set('demo',r);selected='demo';text('demo','Salir de demostración');say('Demostración activa. Los datos no corresponden a un mando físico.');renderAll();};
if(navigator.hid){navigator.hid.addEventListener('disconnect',e=>{const id=ids.get(e.device);if(id&&records.has(id)){removeRecord(id);say('Controlador HID desconectado.');}});}
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText($('raw').textContent);text('copy-msg','Diagnóstico copiado.');}catch{text('copy-msg','No se pudo acceder al portapapeles. Selecciona el texto manualmente.');}};
const standard=['A / Cross','B / Circle','X / Square','Y / Triangle','LB / L','RB / R','LT / ZL','RT / ZR','Select','Start','L3','R3','↑','↓','←','→','Home'];
function buildButtons(count,mapping){const el=$('buttons');el.replaceChildren();for(let i=0;i<count;i++){const c=document.createElement('div'),label=document.createElement('span'),num=document.createElement('small');c.className='button-cell';label.textContent=mapping==='standard'?(standard[i]||'B'+i):'B'+i;num.textContent='B'+i;c.append(label,num);el.append(c);}}
function padList(pads){const sig=pads.map(p=>p.index+':'+p.id).join('|');if(sig===lastPadSig)return;lastPadSig=sig;const s=$('gamepads');s.replaceChildren();if(!pads.length){const o=new Option('Sin mando detectado','');s.add(o);padIndex='';}else{for(const p of pads)s.add(new Option(p.id||'Mando '+p.index,p.index));if(!pads.some(p=>String(p.index)===padIndex))padIndex=String(pads[0].index);s.value=padIndex;}}
$('gamepads').onchange=e=>{padIndex=e.target.value;};$('reset').onclick=()=>{lastPadSig='!';buildButtons(17,'standard');lastDraw=0;};
function axis(v){return Math.max(-1,Math.min(1,Number.isFinite(v)?v:0));}
function frame(t){
 requestAnimationFrame(frame);if(t-lastDraw<33)return;lastDraw=t;let pads=[];try{pads=Array.from(navigator.getGamepads?.()||[]).filter(Boolean);}catch{}padList(pads);
 let p=pads.find(x=>String(x.index)===padIndex);if(!p&&demonstration){const a=t/1300;p={mapping:'standard',axes:[Math.cos(a)*.65,Math.sin(a)*.65,Math.cos(a*.7)*.35,Math.sin(a*.7)*.35],buttons:Array.from({length:17},(_,i)=>({pressed:i===Math.floor(t/500)%17,value:i===Math.floor(t/500)%17?1:i===6?(Math.sin(a)+1)/2:0}))};}
 const buttons=p?.buttons||[],axes=p?.axes||[],mapping=p?.mapping||'standard',count=p?buttons.length:17;
 if($('buttons').children.length!==count||$('buttons').dataset.mapping!==mapping){buildButtons(count,mapping);$('buttons').dataset.mapping=mapping;}
 let pressed=0;Array.from($('buttons').children).forEach((c,i)=>{const b=buttons[i],active=!!b&&(b.pressed||b.value>.5);c.classList.toggle('pressed',active);if(active)pressed++;});
 text('button-count',pressed+' / '+(p?count:0));text('axis-count',axes.length+' ejes');text('mapping',p?(demonstration&&!pads.length?'Demostración de entradas · simulada':('Gamepad API · '+(mapping==='standard'?'Mapeo estándar':'Mapeo genérico; ejes sin asignación garantizada'))):'Esperando Gamepad API · El orden depende del mapeo del sistema.');
 for(let i=0;i<2;i++){const x=axis(axes[i*2]),y=axis(axes[i*2+1]);$('stick'+i).style.left=(50+x*42)+'%';$('stick'+i).style.top=(50+y*42)+'%';text('coords'+i,'X '+x.toFixed(3)+' · Y '+y.toFixed(3));}
 for(const [id,i] of [['lt',6],['rt',7]])$(id).style.width=(Math.min(1,Math.max(0,buttons[i]?.value||0))*100)+'%';
 text('extra-axes',axes.length>4?Array.from(axes).slice(4).map((v,i)=>'E'+(i+4)+': '+axis(v).toFixed(3)).join(' · '):'');
}
setWarning();renderAll();requestAnimationFrame(frame);setInterval(renderBattery,1000);
