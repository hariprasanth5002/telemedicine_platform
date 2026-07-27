import pymongo
from datetime import datetime, date

client = pymongo.MongoClient('mongodb://localhost:27017/')
db = client['test']

dob = datetime(1995, 6, 15)
today = date.today()
age = today.year - 1995 - ((today.month, today.day) < (6, 15))

result = db['users'].update_one(
    {'email': 'patient@test.com'},
    {'$set': {'roleSpecificDetails.dateOfBirth': dob, 'roleSpecificDetails.age': age}}
)
print(f'Updated {result.modified_count} user(s). Test patient DOB=1995-06-15, Age={age}')

# Also update any other patients missing age
patients = db['users'].find({'role': 'PATIENT', 'roleSpecificDetails.dateOfBirth': {'$exists': True}})
count = 0
for p in patients:
    dob_val = p.get('roleSpecificDetails', {}).get('dateOfBirth')
    if dob_val:
        b = dob_val.date() if hasattr(dob_val, 'date') else dob_val
        calc_age = today.year - b.year - ((today.month, today.day) < (b.month, b.day))
        db['users'].update_one({'_id': p['_id']}, {'$set': {'roleSpecificDetails.age': calc_age}})
        count += 1

print(f'Age backfilled for {count} patient(s) total.')
