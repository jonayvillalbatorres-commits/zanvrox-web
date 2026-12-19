// The 19 owner-approved portfolio images (_reference/zanvrox-portfolio-images).
// `original` is the delivered file, byte-for-byte (public/portfolio/*/original),
// shown in the enlarged view. `thumb`/`srcSet` are resized WebP copies made
// only to speed up the page; they are not edited.
const ERP = '/portfolio/erp';
const WF = '/portfolio/workforce';

const erpShot = (file, labelKey, { lead = false, width = 1586, height = 992 } = {}) => ({
  labelKey,
  lead,
  width,
  height,
  original: `${ERP}/original/${file}.png`,
  thumb: `${ERP}/${file}-1280.webp`,
  srcSet: `${ERP}/${file}-640.webp 640w, ${ERP}/${file}-1280.webp 1280w`,
});

const wfShot = (file, labelKey) => ({
  labelKey,
  width: 942,
  height: 2048,
  original: `${WF}/original/${file}.webp`,
  thumb: `${WF}/${file}-360.webp`,
  srcSet: `${WF}/${file}-360.webp 360w, ${WF}/original/${file}.webp 942w`,
});

export const WORKFORCE_SHOTS = Object.freeze([
  wfShot('01_Workforce', 'managerDashboard'),
  wfShot('02_Clock_In', 'clockIn'),
  wfShot('03_Shift_Scheduling', 'shiftScheduling'),
  wfShot('04_Employee_Management', 'employeeManagement'),
  wfShot('05_Time_Tracking', 'timeTracking'),
  wfShot('06_Timesheets', 'timesheets'),
  wfShot('07_Tasks', 'tasks'),
  wfShot('08_Checklists', 'checklists'),
  wfShot('09_Leave', 'leave'),
  wfShot('10_Team_Chat', 'teamChat'),
]);

// 07_workforce is the corrected Workforce dashboard delivered with the set.
export const ERP_SHOTS = Object.freeze([
  erpShot('09_marketing_hero', 'overview', { lead: true, width: 1672, height: 941 }),
  erpShot('01_dashboard', 'dashboard'),
  erpShot('02_work_graph_copilot', 'copilot'),
  erpShot('03_clients', 'clients'),
  erpShot('04_accounting', 'accounting'),
  erpShot('05_reports', 'reports'),
  erpShot('06_payroll', 'payroll'),
  erpShot('07_workforce', 'workforceDashboard', { width: 1672, height: 941 }),
  erpShot('08_tools', 'tools'),
]);
