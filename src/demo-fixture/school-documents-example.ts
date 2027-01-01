// What the newer document tools open with, always tagged as an example: a fictional school, fictional students.

export const ID_CARD_EXAMPLE: string[][] = [
  ['Student Name', 'Class', 'Roll No', 'Adm No', 'DOB', 'Blood Group', 'Parent Phone'],
  ['Aarav Mehta', '5 A', '1', '1201', '23/04/2016', 'B+', '90000 00001'],
  ['Diya Nair', '5 A', '2', '1202', '14/09/2016', 'O+', '90000 00002'],
  ['Kabir Singh', '5 A', '3', '1203', '02/01/2016', 'A+', '90000 00003'],
  ['Meera Pillai', '5 A', '4', '1204', '02/11/2015', 'AB+', '90000 00004'],
  ['Rohan Das', '5 A', '5', '1205', '11/02/2016', 'O+', '90000 00005'],
  ['Sana Qureshi', '5 A', '6', '1206', '30/07/2016', 'B+', '90000 00006'],
  ['Tanvi Rao', '5 A', '7', '1207', '19/12/2015', 'A-', '90000 00007'],
  ['Vivaan Joshi', '5 A', '8', '1208', '09/03/2016', 'O-', '90000 00008'],
];

export const FEE_REMINDER_EXAMPLE = { student: 'Diya Nair', className: '5 A', amount: '4500', due: '2027-01-10', about: 'January' };

export const FEE_STRUCTURE_EXAMPLE = {
  columns: ['Class', 'Admission fee, once', 'Annual charges', 'Tuition fee a month'],
  rows: [
    ['Nursery to UKG', '3000', '4000', '1400'],
    ['Class 1 to 5', '4000', '5000', '1800'],
    ['Class 6 to 8', '4000', '5500', '2200'],
    ['Class 9 and 10', '5000', '6500', '2800'],
  ],
};

export const PERCENTAGE_EXAMPLE = {
  mode: 'total' as const,
  got: '412',
  outOf: '500',
  subjects: [
    { name: 'English', got: '84', outOf: '100' },
    { name: 'Hindi', got: '78', outOf: '100' },
    { name: 'Mathematics', got: '91', outOf: '100' },
    { name: 'Science', got: '82', outOf: '100' },
    { name: 'Social Science', got: '77', outOf: '100' },
  ],
  cgpa: '8.6',
  grades: ['A2', 'B1', 'A1', 'A2', 'B1'],
  scale: '',
};
