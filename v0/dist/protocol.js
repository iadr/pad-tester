(function(root){
'use strict';
const hex=(n,w=2)=>n.toString(16).toUpperCase().padStart(w,'0');
function family(d){
 const v=d.vendorId,p=d.productId,n=d.productName||'';
 if(v===0x057e&&[0x2006,0x2007,0x2009,0x200e].includes(p))return 'switch';
 if([0x2dc8,0x2dc9].includes(v)||/8bitdo/i.test(n))return '8bitdo';
 if(v===0x054c&&[0x0ce6,0x0df2].includes(p))return 'dualsense';
 if(v===0x054c&&[0x05c4,0x09cc,0x0ba0].includes(p))return 'ds4';
 return 'unknown';
}
function result(percent,status,protocol,resolution){return {percent,status,protocol,resolution};}
function decode(d,id,data){
 const f=family(d),len=data.byteLength,b=i=>data.getUint8(i);
 // HIDInputReportEvent.data excludes the report ID. Raw report byte two is payload byte one.
 if((f==='switch'||f==='8bitdo')&&[0x21,0x30,0x31].includes(id)&&len>=11){
  const power=b(1),level=(power&0xe0)>>4,charging=!!(power&0x10);
  if(level>8)return null;
  return result(level*12.5,charging?(level===8?'Carga completa':'Cargando'):'En batería','Nintendo HID','25%');
 }
 // Enhanced 8BitDo report; older and wired-only report formats have no battery field.
 // Require a full enhanced packet and a documented model or a successful feature probe.
 if(f==='8bitdo'&&[0x310b,0x6013].includes(d.productId)&&id===2&&len>=63&&[4,4,0,0x21,1].every((v,i)=>b(i)===v)){
  const p=b(17);if(p<1||p>100)return null;return result(p,'Estado de carga no informado','8BitDo receptor 2.4 GHz','1% reportado');
 }
 if(f==='8bitdo'&&[0x01,0x04].includes(id)&&len>=33&&!/ultimate\s*2c|wired/i.test(d.productName||'')&&
 (d.enhanced===true||/pro\s*[23]|sn30\s*pro|sf30\s*pro|ultimate\s*[23](?!c)/i.test(d.productName||'')||[0x6006,0x6009,0x6012].includes(d.productId))){
  const power=b(13),p=power&0x7f;if(p>100)return null;
  return result(p,p===100?'Carga completa':power&0x80?'Cargando':'En batería','8BitDo HID mejorado','1% reportado');
 }
 if(f==='dualsense'&&((id===1&&len>=63)||(id===0x31&&len>=77))){
  const x=b(id===1?52:53),p=x&15,s=x>>4;if(s>2||p>10)return null;
  return result(s===2?100:p*10,s===2?'Carga completa':s===1?'Cargando':'En batería','DualSense HID','10% aprox.');
 }
 if(f==='ds4'&&((id===1&&len>=63)||(id===0x11&&len>=77))){
  const x=b(id===1?29:31),p=x&15,c=!!(x&16);
  if(c&&p===11)return result(100,'Carga completa','DualShock 4 HID','10% aprox.');
  if(p>10)return null;
  return result(Math.min(100,p*10),c?'Cargando / USB':'En batería','DualShock 4 HID','10% aprox.');
 }
 return null;
}
function declared(d,type,id){
 const visit=c=> (c[type]||[]).some(r=>r.reportId===id)||(c.children||[]).some(visit);
 return (d.collections||[]).some(visit);
}
const api={hex,family,decode,declared};if(typeof module!=='undefined')module.exports=api;else root.PadProtocol=api;
})(globalThis);
