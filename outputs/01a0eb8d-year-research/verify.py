import openpyxl,json,copy
from pathlib import Path
p=Path(r'C:\Users\jayak\OneDrive\Pictures\Battery\outputs\01a0eb8d-year-research')
a=openpyxl.load_workbook(r'C:\Users\jayak\Downloads\Untitled spreadsheet.xlsx')
b=openpyxl.load_workbook(p/'Completed model years.xlsx')
expected={f'{col}{x["row"]}':x['from' if col=='N' else 'to'] for x in json.loads((p/'changes.json').read_text()) for col in ['N','O']}
changes=[]; unexpected=[]; styles=[]
for sa,sb in zip(a,b):
 for row in sa:
  for ca in row:
   cb=sb[ca.coordinate]
   if ca.value != cb.value:
    changes.append(ca.coordinate)
    if ca.coordinate not in expected or ca.value is not None or cb.value!=expected.get(ca.coordinate): unexpected.append((ca.coordinate,ca.value,cb.value))
   attrs=['font','fill','border','alignment','number_format','protection']
   if any(copy.copy(getattr(ca,k))!=copy.copy(getattr(cb,k)) for k in attrs): styles.append(ca.coordinate)
 sa_dims={k:dict(v) for k,v in sa.column_dimensions.items()}
 sb_dims={k:dict(v) for k,v in sb.column_dimensions.items()}
 assert set(sa_dims)==set(sb_dims)
 for k,v in sa_dims.items():
  assert abs(float(v['width'])-float(sb_dims[k]['width']))<0.00001
  assert {n:x for n,x in v.items() if n!='width'}=={n:x for n,x in sb_dims[k].items() if n!='width'}
 assert str(sa.data_validations)==str(sb.data_validations)
 assert str(sa.merged_cells)==str(sb.merged_cells)
 assert len(sa.tables)==len(sb.tables) and len(sa._charts)==len(sb._charts)
 assert len(sa.conditional_formatting)==len(sb.conditional_formatting)
 assert sa.sheet_view.showGridLines==sb.sheet_view.showGridLines
print(json.dumps({'value_changes':len(changes),'unexpected':unexpected[:20],'style_changes':len(styles),'style_examples':styles[:20],'sheetnames_same':a.sheetnames==b.sheetnames,'freeze':[[x.freeze_panes for x in w] for w in [a,b]],'all_expected_changed':set(changes)==set(expected)}))
