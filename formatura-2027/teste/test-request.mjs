import {calculate,passengerPrice} from '../rules.mjs';
export async function testRequest(action, body, verifier, state){
  if(action==='login'){
    if(!/^[a-f0-9]{32}\.[a-f0-9]{64}$/.test(verifier))throw new Error('Abra o link de teste completo que a escola enviou.');
    const [salt, expected]=verifier.split('.');
    const display=String(body.nome??'').trim().replace(/\s+/g,' ');
    const normalized=display.normalize('NFD').replace(/\p{M}/gu,'').toUpperCase();
    const nascimento=String(body.nascimento??'');
    const actual=[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(salt+'|'+normalized+'|'+nascimento)))].map(x=>x.toString(16).padStart(2,'0')).join('');
    if(actual!==expected)throw new Error('Nome ou data não conferem com o cadastro de teste.');
    state.nome=display;
    return {aluno:{nome:display,nascimento},resposta:null};
  }
  if(action!=='salvar'||!state.nome)throw new Error('Entre primeiro com os dados de teste.');
  const {formatura,viagem,passageiros,pagamento}=body;
  const t=calculate(formatura,viagem,passageiros);
  return {resposta:{id:crypto.randomUUID(),aluno_nome:state.nome,formatura,viagem,passageiros:passageiros.map(p=>({nome:p.nome,valor:passengerPrice(p.nascimento)})),total_formatura:t.formatura,total_viagem:t.viagem,total:t.total,pagamento}};
}
