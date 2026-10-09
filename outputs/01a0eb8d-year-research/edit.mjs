import fs from 'node:fs/promises';
import {FileBlob, SpreadsheetFile} from '@oai/artifact-tool';
const dir = 'C:/Users/jayak/OneDrive/Pictures/Battery/outputs/01a0eb8d-year-research';
const wb = await SpreadsheetFile.importXlsx(await FileBlob.load('C:/Users/jayak/Downloads/Untitled spreadsheet.xlsx'));
const sheet = wb.worksheets.getItem('fitment list');
if (process.argv.includes('--preview')) {
  console.log((await wb.inspect({kind:'table',range:"'fitment list'!K38:P55",include:'values,formulas',tableMaxRows:18,tableMaxCols:6,maxChars:3000})).ndjson);
  const png = await wb.render({sheetName:'fitment list',range:'K38:P59',scale:1.5,format:'png'});
  await fs.writeFile(`${dir}/before.png`, new Uint8Array(await png.arrayBuffer()));
} else {
  const groups = JSON.parse(await fs.readFile(`${dir}/years.json`,'utf8'));
  const changes = [];
  for (const g of groups) {
    for (let r=g.start;r<=g.end;r++) {
      const before = sheet.getRange(`N${r}:O${r}`).values[0];
      if (before.some(v=>v!==null && v!=='' && v!==undefined)) throw Error(`Nonblank target at ${r}`);
      sheet.getRange(`N${r}:O${r}`).values = [[g.from,g.to]];
      changes.push({row:r,from:g.from,to:g.to});
    }
  }
  wb.recalculate();
  console.log((await wb.inspect({kind:'table',range:"'fitment list'!K160:O184",include:'values,formulas',tableMaxRows:25,tableMaxCols:5,maxChars:4500})).ndjson);
  console.log((await wb.inspect({kind:'match',searchTerm:'#REF!|#DIV/0!|#VALUE!|#NAME\\?|#N/A|#NUM!|#NULL!|#SPILL!|#CALC!',options:{useRegex:true,maxResults:20},summary:'final error scan'})).ndjson);
  for (const [label,range] of [['after','K38:P59'],['middle','K100:O123'],['end','K160:O184']]) {
    const png = await wb.render({sheetName:'fitment list',range,scale:1.5,format:'png'});
    await fs.writeFile(`${dir}/${label}.png`,new Uint8Array(await png.arrayBuffer()));
  }
  const output = await SpreadsheetFile.exportXlsx(wb);
  await output.save(`${dir}/Completed model years.xlsx`);
  await fs.writeFile(`${dir}/changes.json`,JSON.stringify(changes,null,2));
  console.log(JSON.stringify({rows:changes.length,cells:changes.length*2,output:`${dir}/Completed model years.xlsx`}));
}
