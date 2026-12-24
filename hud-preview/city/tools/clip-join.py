import json,glob,os
O='D:/Project-X13Lenovo/focus-rpg/public/assets/arctron/hero/warrior-42.json'
j={k:json.load(open(f'clip/{k}.json')) for k in ('walk','front','back','turn','idle','run','runf','runb','punch') if os.path.exists(f'clip/{k}.json')}
json.dump(j,open(O,'w'),separators=(',',':')); print(list(j))
