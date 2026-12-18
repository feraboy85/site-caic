import {testRequest} from './test-request.mjs';
import {money,validDate,passengerPrice,calculate} from '../rules.mjs';
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let session=null,passengers=[{nome:'',nascimento:''}],draft=null,busy=false;
const today=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
$('#studentBirth').max=today;
function message(s){$('#message').textContent=s;$('#message').hidden=!s;if(s)$('#message').scrollIntoView({behavior:'smooth',block:'center'})}
const testState={};
async function request(action,body){return testRequest(action,body,location.hash.slice(1),testState)}
$('#login').onsubmit=async e=>{e.preventDefault();if(busy)return;busy=true;$('#enter').disabled=true;message('');try{
 session=await request('login',{nome:$('#studentName').value,nascimento:$('#studentBirth').value});$('#access').hidden=true;$('#content').hidden=false;$('#student').textContent=session.aluno.nome;
 if(session.resposta&&!session.resposta.reaberto)confirm(session.resposta);else{
  $('#registration').hidden=false;$('#confirmation').hidden=true;const old=session.resposta;
  if(old){$(`input[name="graduation"][value="${old.formatura?'sim':'nao'}"]`).checked=true;$(`input[name="travel"][value="${old.viagem?'sim':'nao'}"]`).checked=true;passengers=old.passageiros.length?old.passageiros.map(({nome,nascimento})=>({nome,nascimento})):[{nome:'',nascimento:''}];$('#quantity').value=passengers.length;travelChange();renderPassengers()}
 }
 $('#content').scrollIntoView({behavior:'smooth'});
 }catch(e){message(e.message)}finally{busy=false;$('#enter').disabled=false}};
$('#leave').onclick=()=>location.reload();
function gather(){document.querySelectorAll('.passenger').forEach((el,i)=>{for(const key of ['nome','nascimento'])passengers[i][key]=el.querySelector(`[data-field="${key}"]`).value})}
function renderPassengers(){
 $('#passengers').innerHTML=passengers.map((p,i)=>`<section class="passenger"><h3>Passageiro ${i+1}</h3><label>Nome completo<input data-field="nome" required minlength="5" maxlength="180" autocomplete="off" value="${esc(p.nome)}"></label><label>Data de nascimento<input data-field="nascimento" type="date" min="1900-01-01" max="${today}" required value="${esc(p.nascimento)}"></label><div class="fare" aria-live="polite"></div></section>`).join('');
 document.querySelectorAll('.passenger').forEach((el,i)=>{
  const birth=el.querySelector('[data-field="nascimento"]');
  const update=()=>{passengers[i].nascimento=birth.value;const valid=validDate(birth.value,today);el.querySelector('.fare').textContent=valid?money(passengerPrice(birth.value))+(passengerPrice(birth.value)===250?' · Menor de 2 anos em 01/11/2027':' · Tarifa por pessoa'):''};
  birth.addEventListener('input',update);update();
 });$('#passengers').querySelectorAll('input').forEach(el=>el.disabled=$('input[name="travel"]:checked')?.value!=='sim');$('#minus').disabled=passengers.length<=1;$('#plus').disabled=passengers.length>=10;
}
function setQuantity(value){gather();const count=Math.max(1,Math.min(10,Math.trunc(Number(value)||1)));while(passengers.length<count)passengers.push({nome:'',nascimento:''});passengers.length=count;$('#quantity').value=count;renderPassengers()}
$('#minus').onclick=()=>setQuantity(passengers.length-1);$('#plus').onclick=()=>setQuantity(passengers.length+1);$('#quantity').onchange=()=>setQuantity($('#quantity').value);
function travelChange(){const yes=$('input[name="travel"]:checked')?.value==='sim';$('#travelDetails').hidden=!yes;$('#quantity').required=yes;$('#quantity').disabled=!yes;$('#passengers').querySelectorAll('input').forEach(el=>el.disabled=!yes);if(yes&&!$('#passengers').children.length)renderPassengers()}
document.querySelectorAll('input[name="travel"]').forEach(el=>el.addEventListener('change',travelChange));
$('#registration').onsubmit=e=>{
 e.preventDefault();gather();message('');const grad=$('input[name="graduation"]:checked')?.value==='sim',travel=$('input[name="travel"]:checked')?.value==='sim';
 if(travel){if(!Number.isInteger(Number($('#quantity').value))||Number($('#quantity').value)!==passengers.length)return message('Confira a quantidade de passageiros.');for(const p of passengers){if(!validDate(p.nascimento,today))return message('Confira a data de nascimento de todos os passageiros.');if(!p.nome.trim().includes(' '))return message('Informe o nome completo de todos os passageiros.');}}
 draft={formatura:grad,viagem:travel,passageiros:travel?passengers.map(({nome,nascimento})=>({nome,nascimento})):[]};const total=calculate(grad,travel,draft.passageiros);
 $('#registration').hidden=true;$('#summary').hidden=false;
 $('#summary').innerHTML=`<span class="step">04 / CONFIRA E FINALIZE</span><h2>O resumo da sua família.</h2><p>${esc(session.aluno.nome)}</p><div class="summary-line"><span>Formatura ${grad?'· participação confirmada':'· não participa'}</span><b>${money(total.formatura)}</b></div><div class="summary-line"><span>Viagem · ${travel?draft.passageiros.length+' passageiro(s)':'não participa'}</span><b>${money(total.viagem)}</b></div>${draft.passageiros.map(p=>`<div class="summary-line"><span>${esc(p.nome)}<br><small>${p.nascimento.split('-').reverse().join('/')}</small></span><b>${money(passengerPrice(p.nascimento))}</b></div>`).join('')}<div class="total"><small>TOTAL · VIAGEM + FORMATURA</small>${money(total.total)}</div><form id="finalize">${total.total?`<label class="payment"><input type="radio" name="payment" value="avista" required>À vista até 15/01/2027<strong>${money(total.total)}</strong></label><label class="payment"><input type="radio" name="payment" value="parcelado" required>Parcelado em 10 vezes<strong>10× de ${money(total.parcela)}</strong></label>`:'<p>Nenhuma participação selecionada. O teste será concluído sem valor a pagar.</p>'}<p class="hint">Confira os dados antes de enviar. O teste não envia nem grava seus dados.</p><div class="actions"><button type="button" id="back" class="ghost">Voltar e corrigir</button><button id="save">Finalizar simulação →</button></div></form>`;
 $('#back').onclick=()=>{$('#summary').hidden=true;$('#registration').hidden=false};$('#finalize').onsubmit=async ev=>{ev.preventDefault();if(busy)return;busy=true;$('#save').disabled=true;$('#back').disabled=true;message('');try{const data=await request('salvar',{...draft,token:session.token,pagamento:total.total?$('input[name="payment"]:checked')?.value:'sem_valor'});confirm(data.resposta)}catch(e){message(e.message)}finally{busy=false;$('#save').disabled=false;$('#back').disabled=false}};$('#summary').scrollIntoView({behavior:'smooth'});
};
function confirm(r){$('#summary').hidden=true;$('#registration').hidden=true;$('#confirmation').hidden=false;$('#confirmation').classList.add('success');$('#confirmation').innerHTML=`<span class="step">SIMULAÇÃO CONCLUÍDA</span><h2>Tudo certo, o teste foi concluído!</h2><p>${esc(r.aluno_nome)}</p><p>Número da simulação: <b>TESTE-${esc(r.id.slice(0,8).toUpperCase())}</b></p><div class="summary-line"><span>Formatura · ${r.formatura?'participa':'não participa'}</span><b>${money(r.total_formatura)}</b></div><div class="summary-line"><span>Viagem · ${r.passageiros.length} passageiro(s)</span><b>${money(r.total_viagem)}</b></div>${r.passageiros.length?'<ul>'+r.passageiros.map(p=>`<li>${esc(p.nome)} · ${money(p.valor)}</li>`).join('')+'</ul>':''}<div class="total"><small>TOTAL · VIAGEM + FORMATURA</small>${money(r.total)}</div><p><b>${r.pagamento==='avista'?'À vista até 15/01/2027: '+money(r.total):r.pagamento==='parcelado'?'10× de '+money(r.total/10):'Sem valor a pagar.'}</b></p><p class="hint">Este resultado é simulado. Nenhuma inscrição ou pagamento foi registrado.</p><button type="button" id="print">Imprimir resultado do teste</button>`;$('#print').onclick=()=>window.print()}
window.addEventListener('pagehide',e=>{if(!e.persisted){session=null;draft=null;passengers=[];delete testState.nome}});
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
