// CBSE's nine point scale for school-based marks. Source: CBSE Circular 40 of 29 September 2009, paragraph 2.3
// (https://www.cbse.gov.in/circulars/cir40-2009.pdf, checkedOn: 2027-01-01). E1 and E2 carry no grade point.
// The way from a CGPA to an indicative percentage is in Circular 24 of 28 May 2010
// (https://www.cbse.gov.in/circulars/cir24-2010.pdf, checkedOn: 2027-01-01).
export const NINE_POINT: { grade: string; from: number; point: number | null }[] = [
  { grade: 'A1', from: 91, point: 10 },
  { grade: 'A2', from: 81, point: 9 },
  { grade: 'B1', from: 71, point: 8 },
  { grade: 'B2', from: 61, point: 7 },
  { grade: 'C1', from: 51, point: 6 },
  { grade: 'C2', from: 41, point: 5 },
  { grade: 'D', from: 33, point: 4 },
  { grade: 'E1', from: 21, point: null },
  { grade: 'E2', from: 0, point: null },
];
export const CBSE_SOURCES = [
  { label: 'CBSE Circular 40 of 2009: the nine point scale', href: 'https://www.cbse.gov.in/circulars/cir40-2009.pdf' },
  { label: 'CBSE Circular 24 of 2010: 9.5 times the CGPA', href: 'https://www.cbse.gov.in/circulars/cir24-2010.pdf' },
  { label: 'CBSE: how board grades are given by rank', href: 'https://www.cbse.gov.in/cbsenew/correction/grading.pdf' },
];
