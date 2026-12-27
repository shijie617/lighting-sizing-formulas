import {sconceProjection,roomLumens,foyerDrop} from './formulas.js';

const el = id => document.getElementById(id);
const fmt = n => n.toLocaleString('en-US',{maximumFractionDigits:2});
const diagrams = {
  corridor: '<path d="M70 12v126h275M70 48h36v35H70M106 48l8-6h40l9 41h-57zM163 92v37m-5-5 5 5 5-5m-10-27 5-5 5 5M70 28h93m-87-5-6 5 6 5m81-10 6 5-6 5"/><text x="93" y="18">Projection</text><text x="176" y="111">Leading edge</text>',
  room: '<path d="M25 129V15h320v114M25 129h320M80 15v19m105-19v19m105-19v19M60 34h40m65 0h40m65 0h40"/><path opacity=".25" fill="#ffda90" d="M60 34l-33 70h115l-42-70zM165 34l-39 70h118l-39-70zM270 34l-39 70h112l-33-70z"/><path stroke-dasharray="5 4" d="M25 104h320"/><text x="141" y="122">Work plane</text>',
  foyer: '<path d="M35 12h300M175 12v38M130 50h90l-11 22h-68zM35 139h57v-13h42v-13h200M237 15v54m-4-49 4-5 4 5m-8 44 4 5 4-5M237 78v31m-4-26 4-5 4 5m-8 21 4 5 4-5"/><text x="250" y="46">Drop</text><text x="250" y="99">Clearance</text><text x="148" y="132">Landing</text>'
};
const examples = {
  corridor:{
    title:'Wall projection',label:'ADA §307.2 · PROJECTION SCREEN',
    hint:el('hint').textContent,notes:el('notes').textContent+' The published metric limits use 685, 2,030 and 100 mm. Select the system used in your review.',
    link:[el('reference').href,el('reference').textContent],
    names:['Leading edge height','Projection'],defaults:[[60,4],[1524,101.6]],
    calculate([edge,projection],metric){
      const unit=metric?'mm':'in', [low,high,max]=metric?[685,2030,100]:[27,80,4];
      const result=sconceProjection(edge,projection,unit);
      if(result==='outside_band') return ['Outside height band','This screen applies above '+low+' and through '+fmt(high)+' '+unit+'. Check other requirements.'];
      const over=result==='exceeds_limit';
      return [over?'Exceeds limit':projection===max?'At the limit':'Within limit', 'Projection '+projection+' '+unit+' · Maximum '+max+' '+unit+' at this height.'];
    }
  },
  room:{
    title:'Initial light output',label:'ROOM LUMENS · LUMEN METHOD',
    hint:'Use matching floor area and target illuminance units. Enter utilization and maintenance as fractions greater than 0 and at most 1.',
    notes:'180 ft² at 20 foot-candles needs 3,600 lm at the work plane. With utilization 0.60 and maintenance 0.80, allow 7,500 lm initially. Replace these example factors with project data. Check glare and uniformity separately.',
    link:['https://ies.org/definitions/lumen-or-flux-method/','Read the IES lumen method ↗'],
    names:['Area','Target illuminance','Utilization','Maintenance'],defaults:[[180,20,0.6,0.8],[16.7225472,215.2782,0.6,0.8]],
    calculate([a,e,u,m]){
      const q=roomLumens(a,e,u,m);
      return [fmt(q)+' lm',fmt(a*e)+' lm at the work plane ÷ ('+u+' × '+m+')'];
    }
  },
  foyer:{
    title:'Suspension length',label:'LOBBY · MAXIMUM SUSPENSION',
    hint:'Measure the mounting point and the highest walking surface beneath the fixture from the same finished-floor datum.',
    notes:'A 240 in mount above a 36 in landing with 96 in clearance allows a total drop of 108 in. A 54 in body and 6 in of fittings leave 48 in for chain or rod. Confirm required clearance, support capacity and minimum assembled height with the installer.',
    link:['./formulas.js','Inspect the foyerDrop function ↗'],
    names:['Mount height','Walking surface','Required clearance','Fixture body','Fixed hardware'],defaults:[[240,36,96,54,6],[6096,914.4,2438.4,1371.6,152.4]],
    calculate(values,metric){
      const {drop,suspension}=foyerDrop(...values), unit=metric?' mm':' in';
      return [fmt(suspension)+unit,fmt(drop)+unit+' total drop less body and hardware.'+(suspension===0?' Check whether direct mounting is possible.':'')];
    }
  }
};
let mode='corridor',metric=0;
function update(){
  const values=[...el('fields').querySelectorAll('input')].map(input=>input.valueAsNumber);
  const output=document.querySelector('.output');
  try{
    if(values.some(n=>!Number.isFinite(n))) throw new Error('Fill in every measurement to see a result.');
    if(values.some(n=>n<0 || n>1e8)) throw new Error('Use nonnegative measurements up to 100,000,000.');
    const [answer,work]=examples[mode].calculate(values,metric);
    output.classList.remove('error');
    el('answer').textContent=answer;
    el('working').textContent=work;
  }catch(error){
    output.classList.add('error');
    el('answer').textContent='Check the inputs';
    el('working').textContent=error.message;
  }
}
function render(){
  const example=examples[mode];
  for(const key of ['title','hint','notes']) el(key).textContent=example[key];
  el('output-label').textContent=example.label;
  [el('reference').href,el('reference').textContent]=example.link;
  const units=mode==='room'?['ft² and foot-candles','m² and lux']:['Inches','Millimetres'];
  const suffixes=mode==='room'?(metric?['m²','lx']:['ft²','fc']):example.names.map(()=>metric?'mm':'in');
  el('fields').innerHTML='<label>Example units (loads preset)<select id="units">'+units.map((u,i)=>'<option value="'+i+'">'+u+'</option>').join('')+'</select></label>'+
    example.names.map((name,i)=>'<label>'+name+(suffixes[i]?' ('+suffixes[i]+')':'')+'<input type="number" step="any" min="0" required value="'+example.defaults[metric][i]+'"></label>').join('');
  el('units').value=metric;
  el('units').onchange=()=>{metric=+el('units').value;render();el('units').focus()};
  el('drawing').innerHTML='<svg viewBox="0 0 370 150" fill="none" stroke="#ffda90" stroke-width="1.5"><style>text{stroke:none;fill:#f6f4ed;font:13px system-ui}</style>'+diagrams[mode]+'</svg>';
  update();
}
el('fields').oninput=event=>{if(event.target.tagName==='INPUT')update()};
el('fields').onsubmit=event=>event.preventDefault();
el('reset').onclick=render;
document.querySelectorAll('nav button').forEach(button=>button.onclick=()=>{
  mode=button.dataset.mode;
  document.querySelectorAll('nav button').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
  render();
});
render();
