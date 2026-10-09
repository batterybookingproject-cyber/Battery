from pathlib import Path
from zipfile import ZipFile
import json,re,xml.etree.ElementTree as ET
p=Path(r'C:\Users\jayak\OneDrive\Pictures\Battery\outputs\01a0eb8d-year-research')
out=p/'Completed model years.xlsx'
src=Path(r'C:\Users\jayak\Downloads\Untitled spreadsheet.xlsx')
ns={'m':'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}
targets={f'{col}{x["row"]}':x['from' if col=='N' else 'to'] for x in json.loads((p/'changes.json').read_text()) for col in ['N','O']}
# Preserve the original OOXML package; transfer only numeric values authored by Artifact Tool.
with ZipFile(out) as z:
 root=ET.fromstring(z.read('xl/worksheets/sheet1.xml'))
 authored={c.attrib['r']:c.find('m:v',ns).text for c in root.findall('.//m:sheetData/m:row/m:c',ns) if c.attrib['r'] in targets}
assert len(authored)==len(targets)
with ZipFile(src) as z:
 entries=[(i,z.read(i.filename)) for i in z.infolist()]
result=[]
for info,data in entries:
 if info.filename=='xl/worksheets/sheet1.xml':
  xml=data.decode('utf-8')
  for address,year in authored.items():
   assert float(year)==targets[address]
   pattern=r'<c\b([^>]*?\br="'+address+r'"[^>]*?)(?:\s*/>|>.*?</c>)'
   match=re.search(pattern,xml)
   assert match, address
   cell=ET.fromstring(match.group(0))
   assert cell.find('v') is None and cell.find('f') is None, address
   attrs=match.group(1).rstrip().rstrip('/').rstrip()
   attrs=re.sub(r'\s+t="[^"]*"','',attrs)
   replacement=f'<c{attrs}><v>{year}</v></c>'
   xml=xml[:match.start()]+replacement+xml[match.end():]
  data=xml.encode('utf-8')
 result.append((info,data))
with ZipFile(out,'w') as z:
 for info,data in result:z.writestr(info,data)
with ZipFile(src) as a,ZipFile(out) as b:
 assert a.namelist()==b.namelist()
 differences=[n for n in a.namelist() if a.read(n)!=b.read(n)]
 assert differences==['xl/worksheets/sheet1.xml'],differences
print('Preserved every original package entry except the 282 numeric year cell values.')
