export const money=v=>Number(v||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
export function validDate(s,today=new Date().toLocaleDateString('en-CA',{timeZone:'America/Sao_Paulo'})){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(s||''))return false;
 const d=new Date(s+'T12:00:00Z');return !Number.isNaN(+d)&&d.toISOString().slice(0,10)===s&&s>='1900-01-01'&&s<=today;
}
export const passengerPrice=dob=>dob>'2025-11-01'?250:600;
export const documentType=dob=>dob<='2015-10-01'?'RG':'CERTIDAO';
export function calculate(grad,travel,passengers){const formatura=grad?300:0;const viagem=travel?passengers.filter(p=>validDate(p.nascimento)).reduce((n,p)=>n+passengerPrice(p.nascimento),0):0;return {formatura,viagem,total:formatura+viagem,parcela:(formatura+viagem)/10}}
