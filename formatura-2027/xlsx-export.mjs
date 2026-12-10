// OOXML real: textos são células inline, documentos mantêm zeros e nunca viram fórmulas.
const MIME='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const xml=value=>Array.from(String(value??'')).filter(c=>{const n=c.codePointAt(0);return n===9||n===10||n===13||(n>=32&&n<=0xd7ff)||(n>=0xe000&&n<=0xfffd)||(n>=0x10000&&n<=0x10ffff)}).join('').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const col=index=>{let s='';for(index++;index>0;index=Math.floor((index-1)/26))s=String.fromCharCode(65+(index-1)%26)+s;return s};
const decl='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const ns='http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const office='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const rels='http://schemas.openxmlformats.org/package/2006/relationships';
const textCell=(ref,value,style)=>`<c r="${ref}" s="${style}" t="inlineStr"><is><t xml:space="preserve">${xml(value)}</t></is></c>`;
function cell(ref,value,type,odd){
 const style=(odd?6:2)+(type==='money'?1:type==='date'?2:type==='number'?3:0);
 if(value==null||value==='')return textCell(ref,'',style);
 if(type==='date'){
  const s=String(value),d=new Date(s+'T00:00:00Z');
  if(/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(+d)&&d.toISOString().slice(0,10)===s)return `<c r="${ref}" s="${style}"><v>${Math.round(+d/86400000)+25569}</v></c>`;
  return textCell(ref,value,style);
 }
 if(type==='number'||type==='money'){
  const n=Number(value);if(!Number.isFinite(n))throw Error('Há um valor numérico inválido na exportação.');
  return `<c r="${ref}" s="${style}"><v>${n}</v></c>`;
 }
 return textCell(ref,value,style);
}
function zip(files){
 const enc=new TextEncoder(),table=Uint32Array.from({length:256},(_,n)=>{for(let b=0;b<8;b++)n=(n>>>1)^(n&1?0xedb88320:0);return n});
 const crc=buf=>{let n=0xffffffff;for(const b of buf)n=(n>>>8)^table[(n^b)&255];return(n^0xffffffff)>>>0};
 const header=(size,ints,shorts)=>{const b=new Uint8Array(size),v=new DataView(b.buffer);for(const [o,n]of ints)v.setUint32(o,n,true);for(const [o,n]of shorts)v.setUint16(o,n,true);return b};
 const local=[],central=[];let offset=0,size=0,count=0;
 for(const [path,content]of Object.entries(files)){
  const name=enc.encode(path),body=enc.encode(content),check=crc(body);
  local.push(header(30,[[0,0x04034b50],[14,check],[18,body.length],[22,body.length]],[[4,20],[6,2048],[12,33],[26,name.length]]),name,body);
  central.push(header(46,[[0,0x02014b50],[16,check],[20,body.length],[24,body.length],[42,offset]],[[4,20],[6,20],[8,2048],[14,33],[28,name.length]]),name);
  offset+=30+name.length+body.length;size+=46+name.length;count++;
 }
 return new Blob([...local,...central,header(22,[[0,0x06054b50],[12,size],[16,offset]],[[8,count],[10,count]])],{type:MIME});
}
export function makeWorkbook({sheetName,columns,rows}){
 if(!columns.length||columns.length>16384||rows.length>1048575)throw Error('Quantidade de linhas ou colunas inválida.');
 if(!sheetName||sheetName.length>31||/[\\/?*\[\]:]/.test(sheetName))throw Error('Nome de planilha inválido.');
 const last=col(columns.length-1),end=rows.length+1;
 const data=`<row r="1" ht="30" customHeight="1">${columns.map((c,i)=>textCell(col(i)+'1',c.label,1)).join('')}</row>`+rows.map((r,i)=>`<row r="${i+2}" ht="23" customHeight="1">${columns.map((c,j)=>cell(col(j)+(i+2),r[j],c.type,i%2===1)).join('')}</row>`).join('');
 const sheet=decl+`<worksheet xmlns="${ns}"><dimension ref="A1:${last}${end}"/><sheetViews><sheetView workbookViewId="0" showGridLines="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A2" sqref="A2"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="23"/><cols>${columns.map((c,i)=>`<col min="${i+1}" max="${i+1}" width="${c.width||22}" customWidth="1"/>`).join('')}</cols><sheetData>${data}</sheetData><autoFilter ref="A1:${last}${end}"/><pageMargins left="0.25" right="0.25" top="0.4" bottom="0.4" header="0.2" footer="0.2"/><pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/></worksheet>`;
 const xf=(font,fill,format=0,align='left')=>`<xf numFmtId="${format}" fontId="${font}" fillId="${fill}" borderId="0" xfId="0" applyFont="1" applyFill="1" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="${align}" vertical="center"/></xf>`;
 const styles=decl+`<styleSheet xmlns="${ns}"><numFmts count="2"><numFmt numFmtId="164" formatCode="&quot;R$&quot; #,##0.00"/><numFmt numFmtId="165" formatCode="dd/mm/yyyy"/></numFmts><fonts count="2"><font><sz val="11"/><color rgb="FF132B49"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFE7CB8D"/><name val="Calibri"/></font></fonts><fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF102F55"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFEDF3FA"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1">${xf(0,0)}</cellStyleXfs><cellXfs count="10">${xf(0,0)}${xf(1,2)}${xf(0,0)}${xf(0,0,164,'right')}${xf(0,0,165,'center')}${xf(0,0,0,'center')}${xf(0,3)}${xf(0,3,164,'right')}${xf(0,3,165,'center')}${xf(0,3,0,'center')}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
 return zip({
  '[Content_Types].xml':decl+`<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>`,
  '_rels/.rels':decl+`<Relationships xmlns="${rels}"><Relationship Id="rId1" Type="${office}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
  'xl/workbook.xml':decl+`<workbook xmlns="${ns}" xmlns:r="${office}"><bookViews><workbookView/></bookViews><sheets><sheet name="${xml(sheetName)}" sheetId="1" r:id="rId1"/></sheets></workbook>`,
  'xl/_rels/workbook.xml.rels':decl+`<Relationships xmlns="${rels}"><Relationship Id="rId1" Type="${office}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${office}/styles" Target="styles.xml"/></Relationships>`,
  'xl/styles.xml':styles,'xl/worksheets/sheet1.xml':sheet
 });
}
export function downloadWorkbook(filename,workbook){
 const url=URL.createObjectURL(workbook),a=document.createElement('a');a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
