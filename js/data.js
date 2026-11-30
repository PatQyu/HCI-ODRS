/* =========================================================================
   PUP ODRS Redesign — reference data and demo seed
   All data here is sample data for the HCI course prototype.
   ========================================================================= */
'use strict';

const REGISTRARS = [
  { id: 'main', name: 'University Registrar – Sta. Mesa, Manila (Main)', short: 'Sta. Mesa (Main)',
    sub: "Bachelor's degree / traditional undergraduate programs", available: true },
  { id: 'ou', name: 'Open University', short: 'Open University',
    sub: 'Open University System programs', available: true },
  { id: 'law', name: 'College of Law', short: 'College of Law',
    sub: 'Juris Doctor and law programs', available: true },
  { id: 'itech', name: 'Institute of Technology', short: 'Institute of Technology',
    sub: 'Diploma and technology programs', available: false },
  { id: 'coed-gs', name: 'CoEd – Graduate School', short: 'CoEd Graduate School',
    sub: 'College of Education graduate programs', available: false },
  { id: 'gs', name: 'Graduate School', short: 'Graduate School',
    sub: "Master's and doctoral programs", available: false },
];

const DOC_CATEGORIES = [
  { id: 'tor', label: 'Transcript of Records' },
  { id: 'cert', label: 'Certifications' },
  { id: 'unclaimed', label: 'Unclaimed' },
  { id: 'cav', label: 'CAV (CHED/DFA/WES/CES)' },
];

/* Prices and processing times are sample values for the prototype. */
const DOCUMENTS = [
  { id: 'tor-orig', cat: 'tor', name: 'Transcript of Records – Original Copy',
    desc: 'For evaluation, reference or employment purposes.', days: 10, price: 150 },
  { id: 'tor-school', cat: 'tor', name: 'Transcript of Records – “Copy for [School]”',
    desc: 'For applying to another school. The school’s name is printed on the transcript as a remark.', days: 10, price: 150,
    extra: { key: 'school', label: 'Name of receiving school', placeholder: 'e.g. University of the Philippines Diliman' } },
  { id: 'tor-ctc', cat: 'tor', name: 'Certified True Copy of Transcript of Records',
    desc: 'Bring your original Transcript of Records when you claim.', days: 3, price: 100 },

  { id: 'cert-grades', cat: 'cert', name: 'Certificate of Grades (for cross-enrollees)', days: 5, price: 100 },
  { id: 'cert-transfer', cat: 'cert', name: 'Certificate of Transfer Credential (Honorable Dismissal)',
    desc: 'A letter of request to transfer is required.', days: 5, price: 150,
    extra: { key: 'school', label: 'School you are transferring to', placeholder: 'e.g. Technological University of the Philippines' } },
  { id: 'cert-units', cat: 'cert', name: 'Certification of Units Earned', days: 7, price: 100 },
  { id: 'cert-nstp', cat: 'cert', name: 'Certification for NSTP Serial Number', days: 7, price: 100 },
  { id: 'cert-emi', cat: 'cert', name: 'Certification of English as Medium of Instruction', days: 5, price: 100 },
  { id: 'cert-emi-au', cat: 'cert', name: 'Certification of English as Medium of Instruction – for Australia', days: 5, price: 100 },
  { id: 'cert-emi-jp', cat: 'cert', name: 'Certification of English as Medium of Instruction – for Japan', days: 5, price: 100 },
  { id: 'cert-enroll', cat: 'cert', name: 'Certification of Enrollment / Attendance', days: 3, price: 100 },
  { id: 'cert-gwa', cat: 'cert', name: 'Certification of General Weighted Average (GWA)', days: 7, price: 100 },
  { id: 'cert-so', cat: 'cert', name: 'Certification of Non-Issuance of Special Order (S.O.)', days: 7, price: 100 },
  { id: 'cert-subj', cat: 'cert', name: 'Certification of Subject Description',
    desc: 'Charged per subject — set the quantity to the number of subjects.', days: 7, price: 100, unit: 'per subject', maxQty: 60 },
  { id: 'cert-icg', cat: 'cert', name: 'Informative Copy of Grades / Certified Copy of Grades',
    desc: 'Not valid for transferring to another school.', days: 3, price: 100 },
  { id: 'cert-special', cat: 'cert', name: 'Special Certification (required by an agency or office)',
    desc: 'Describe the certification you need in the purpose field.', days: 7, price: 170 },

  { id: 'unclaimed', cat: 'unclaimed', name: 'Retrieval of Unclaimed Request',
    desc: 'For documents that were not claimed within 90 days of release.', days: 7, price: 100 },

  { id: 'cav-ched', cat: 'cav', name: 'CAV – CHED (Commission on Higher Education)',
    desc: 'Prepared by the Registrar in a sealed envelope. You forward it to CHED.', days: 7, price: 620 },
  { id: 'cav-dfa', cat: 'cav', name: 'CAV – DFA/Apostille, Red Ribbon (Undergraduate)',
    desc: 'TOR + Certificate of Non-S.O. + Certificate of English as Medium of Instruction, sealed for DFA authentication. Bring a photocopy of your TOR.', days: 7, price: 620 },
  { id: 'cav-wes', cat: 'cav', name: 'WES / ICES / IQAS Form',
    desc: 'Form only. Request the credentials to include (e.g. TOR) separately.', days: 7, price: 170 },
];
const DOC = Object.fromEntries(DOCUMENTS.map(d => [d.id, d]));
const STAMP_FEE = 30; // documentary stamp, per document copy

const PROGRAMS = [
  'Bachelor of Science in Accountancy',
  'Bachelor of Science in Architecture',
  'Bachelor of Science in Biology',
  'Bachelor of Science in Business Administration major in Financial Management',
  'Bachelor of Science in Business Administration major in Marketing Management',
  'Bachelor of Science in Civil Engineering',
  'Bachelor of Science in Computer Engineering',
  'Bachelor of Science in Computer Science',
  'Bachelor of Science in Economics',
  'Bachelor of Science in Electrical Engineering',
  'Bachelor of Science in Electronics Engineering',
  'Bachelor of Science in Entrepreneurship',
  'Bachelor of Science in Hospitality Management',
  'Bachelor of Science in Industrial Engineering',
  'Bachelor of Science in Information Technology',
  'Bachelor of Science in Mathematics',
  'Bachelor of Science in Mechanical Engineering',
  'Bachelor of Science in Nutrition and Dietetics',
  'Bachelor of Science in Psychology',
  'Bachelor of Science in Tourism Management',
  'Bachelor of Arts in Communication',
  'Bachelor of Arts in English Language Studies',
  'Bachelor of Arts in Journalism',
  'Bachelor of Arts in Political Science',
  'Bachelor of Elementary Education',
  'Bachelor of Secondary Education major in English',
  'Bachelor of Secondary Education major in Mathematics',
  'Bachelor of Public Administration',
];

const PURPOSES = [
  'Scholarship', 'Employment', 'Further studies (local)', 'Further studies (abroad)',
  'Board / licensure examination', 'Transfer to another school', 'Visa / immigration',
  'Personal copy / reference', 'Other',
];

/* Six stages shown in every progress tracker (H1: visibility of system status). */
const STAGES = ['payment', 'clearance', 'receiving', 'processing', 'ready', 'released'];
const STATUS = {
  payment:    { label: 'Awaiting payment', short: 'Payment', cls: 'b-gold', icon: 'card',
                desc: 'Pay online through Link.BizPortal or at the PUP Cashier. Processing starts once your payment is posted.' },
  clearance:  { label: 'For clearance', short: 'Clearance', cls: 'b-muted', icon: 'shield',
                desc: 'The system is checking your clearance with university offices. If an office flags a deficiency, settle it with that office.' },
  receiving:  { label: 'For receiving', short: 'Receiving', cls: 'b-warn', icon: 'inbox',
                desc: 'Your request is at the Receiving Window, waiting for any required documents you need to submit.' },
  processing: { label: 'Processing', short: 'Processing', cls: 'b-info', icon: 'clock',
                desc: 'Student Records staff are evaluating your records and preparing your documents.' },
  ready:      { label: 'Ready for pickup', short: 'Ready', cls: 'b-teal', icon: 'package',
                desc: 'Your documents are ready at the Releasing section. Bring your claiming voucher and a valid ID.' },
  released:   { label: 'Released', short: 'Released', cls: 'b-ok', icon: 'check',
                desc: 'You have claimed your documents. This request is complete.' },
  cancelled:  { label: 'Cancelled', short: 'Cancelled', cls: 'b-err', icon: 'x',
                desc: 'This request was cancelled and will not be processed.' },
};

const DEMO_EMAIL = 'juan.delacruz@example.com';
const DEMO_PASSWORD = 'Demo1234';

function seedAccounts() {
  return [{
    email: DEMO_EMAIL, password: DEMO_PASSWORD,
    mobile: '09171234567', phone: '',
    last: 'Dela Cruz', first: 'Juan', middle: 'Santos', noMiddle: false,
    dob: '2005-09-28',
    address: { street: '15 Eden St., Victoria Ville Subd.', brgy: 'Sta. Cruz', city: 'Antipolo City', province: 'Rizal', zip: '1870' },
    registrar: 'main', status: 'undergrad',
    program: 'Bachelor of Science in Computer Science',
    yearAdmitted: 2024, admittedAs: 'Freshman', yearGraduated: '',
    studentNo: '2024-00271-MN-0',
    hsName: 'Antipolo City National Science and Technology High School', hsYear: 2024,
    elemName: 'Antipolo Mindfield Academy', elemYear: 2018,
    photo: null,
    prefs: { emailNotif: true, smsNotif: false },
  }];
}

function seedRequests() {
  const o = DEMO_EMAIL;
  const prog = 'Bachelor of Science in Computer Science';
  const base = { owner: o, program: prog, docsFor: 'Undergraduate students', registrar: 'main' };
  const it = (id, qty = 1, extra = '') => ({ id, name: DOC[id].name, qty, price: DOC[id].price, days: DOC[id].days, extra });
  const clearanceOk = [
    { office: 'Library', ok: true }, { office: 'Accounting Office', ok: true },
    { office: 'Office of Student Services', ok: true }, { office: 'College / Department', ok: true },
  ];
  return [
    { ...base, id: '20261126-0450', filed: '2026-11-26T09:12:00', purpose: 'Employment', payMethod: 'linkbiz',
      items: [it('tor-orig'), it('cert-gwa')], paid: false, status: 'payment', release: '2026-12-11',
      clearance: [],
      thread: [
        { at: '2026-11-26T09:12:00', by: 'System', title: 'Request submitted', body: 'Waiting for payment. Pay online or print your payment voucher for the PUP Cashier.' },
      ] },
    { ...base, id: '20261124-0433', filed: '2026-11-24T14:03:00', purpose: 'Scholarship', payMethod: 'cashier',
      items: [it('cert-enroll'), it('cert-icg', 2)], paid: true, status: 'processing', release: '2026-12-03',
      clearance: clearanceOk,
      thread: [
        { at: '2026-11-27T10:21:00', by: 'Student Records – A. Bastona', title: 'Evaluation started', body: 'Your records are being evaluated for release.' },
        { at: '2026-11-25T08:40:00', by: 'System', title: 'Clearance cleared', body: 'All offices cleared your request.' },
        { at: '2026-11-24T16:55:00', by: 'Cashier', title: 'Payment posted', body: 'Payment of ₱380.00 received at the PUP Cashier.' },
        { at: '2026-11-24T14:03:00', by: 'System', title: 'Request submitted', body: 'Waiting for payment.' },
      ] },
    { ...base, id: '20261118-0412', filed: '2026-11-18T11:20:00', purpose: 'Scholarship', payMethod: 'linkbiz',
      items: [it('cert-grades')], paid: true, status: 'ready', release: '2026-11-27',
      clearance: clearanceOk,
      thread: [
        { at: '2026-11-27T10:33:00', by: 'Releasing – M. Rosales', title: 'Ready for release',
          body: 'Your requested document is now available. Claim it at the Releasing window, Tuesday to Friday 8:00 AM – 5:00 PM and Saturday 8:00 AM – 12:00 PM. Present your claiming voucher and a valid ID. A representative must bring an authorization letter and both IDs.' },
        { at: '2026-11-21T09:02:00', by: 'Student Records – A. Bastona', title: 'Evaluation started', body: 'Your records are being evaluated for release.' },
        { at: '2026-11-19T13:46:00', by: 'System', title: 'Clearance cleared', body: 'All offices cleared your request.' },
        { at: '2026-11-18T11:31:00', by: 'Link.BizPortal', title: 'Payment posted', body: 'Online payment of ₱130.00 received.' },
      ] },
    { ...base, id: '20260603-0232', filed: '2026-06-03T10:00:00', verified: '2026-06-05', purpose: 'Scholarship', payMethod: 'linkbiz',
      items: [it('cert-icg', 2)], paid: true, status: 'released', release: '2026-06-12', claimed: '2026-06-17',
      clearance: clearanceOk,
      thread: [
        { at: '2026-06-17T07:56:00', by: 'Releasing – C. Bastona', title: 'Credential claimed', body: 'Claimed by the requester.' },
        { at: '2026-06-08T10:53:00', by: 'Releasing – M. Rosales', title: 'Ready for release', body: 'Your requested documents are available for pickup.' },
        { at: '2026-06-05T13:46:00', by: 'System', title: 'Clearance cleared', body: 'All offices cleared your request.' },
      ] },
    { ...base, id: '20260223-0227', filed: '2026-02-23T08:15:00', verified: '2026-02-23', purpose: 'Scholarship', payMethod: 'cashier',
      items: [it('cert-enroll')], paid: true, status: 'released', release: '2026-02-26', claimed: '2026-03-02',
      clearance: clearanceOk,
      thread: [{ at: '2026-03-02T09:10:00', by: 'Releasing', title: 'Credential claimed', body: 'Claimed by the requester.' }] },
    { ...base, id: '20260212-0316', filed: '2026-02-12T15:40:00', purpose: 'Scholarship', payMethod: 'cashier',
      items: [it('cert-enroll')], paid: false, status: 'cancelled', cancelledBy: 'You', release: '2026-02-17',
      clearance: [],
      thread: [{ at: '2026-02-12T16:02:00', by: 'You', title: 'Request cancelled', body: 'Cancelled by the requester.' }] },
    { ...base, id: '20250814-0074', filed: '2025-08-14T09:30:00', verified: '2025-08-14', purpose: 'Scholarship', payMethod: 'cashier',
      items: [it('cert-icg')], paid: true, status: 'released', release: '2025-08-19', claimed: '2025-08-22',
      clearance: clearanceOk,
      thread: [{ at: '2025-08-22T10:00:00', by: 'Releasing', title: 'Credential claimed', body: 'Claimed by the requester.' }] },
  ];
}
