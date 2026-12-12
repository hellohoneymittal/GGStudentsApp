//api constant

const APPLICATION_URL =
  "https://script.google.com/macros/s/AKfycbwOpB67YG9BIFtxFvKSAbtJqWYck3FRkLvpxjgH1ONP9IPD0gq1GI1rRzBkPFNY3RRq/exec";
const IMAGE_CONSTANT = {
  clickHere: "https://i.postimg.cc/g0LSdBpL/Click-Here.jpg",
  addUserIcon: "https://imghost.net/ib/E5PegaLvH4xfUED_1729512954.png",
  confirmationIcon: "https://i.ibb.co/BsvQsfb/Confirmation-icon.png",
  deleteIcon: "https://i.postimg.cc/cJZRzYzT/delete-Icon.png",
};
const API_TYPE_CONSTANT = {
  GET_TEACHER_CLASS_SUBJECTS_AND_STUDENTS_BY_PASSWORD:
    "GET_TEACHER_CLASS_SUBJECTS_AND_STUDENTS_BY_PASSWORD",
  SAVE_GG_STUDENT_JAPA_DATA: "SAVE_GG_STUDENT_JAPA_DATA",
  SAVE_ATTENDANCE: "SAVE_ATTENDANCE",
  GET_TEACHER_PENDING_EXAMS: "GET_TEACHER_PENDING_EXAMS",
  GET_TEACHER_BY_PASSWORD: "GET_TEACHER_BY_PASSWORD",
  SUBMIT_EXAM_MARKS: "SUBMIT_EXAM_MARKS",
  GET_CLASS_STUDENTS_MAP: "GET_CLASS_STUDENTS_MAP",
  CHECK_PARENT_MOBILE: "CHECK_PARENT_MOBILE",
  CHECK_PARENT_MOBILE_FUN: "CHECK_PARENT_MOBILE_FUN",
  VERIFY_PARENT_OTP_FUN: "VERIFY_PARENT_OTP_FUN",
  SUBMIT_STUDENT_NAMES_PASS: "SUBMIT_STUDENT_NAMES_PASS",
  SUBMIT_PARENT_FEEDBACK: "SUBMIT_PARENT_FEEDBACK",
  GET_PARENT_FEEDBACKS: "GET_PARENT_FEEDBACKS",
  GET_PTM_REPORTS: "GET_PTM_REPORTS",
  GET_CLASS_TIMETABLE: "GET_CLASS_TIMETABLE",
  GET_DATESHEET: "GET_DATESHEET",
  GET_STUDENT_ATTENDANCE: "GET_STUDENT_ATTENDANCE",
  SUBMIT_STUDENT_LEAVES: "SUBMIT_STUDENT_LEAVES",
};
const DATE_FORMAT_CONSTANT = {
  grid: "DD MMM YYYY",
  database: "yyyy-MM-dd",
  gridWithDate: "DD MMM YYYY hh:mm A",
};

const PASSWORD_ERROR_STR = "Please enter a correct password";
const DATE_UTC = new Date().toISOString();

const CONTROL_TYPE_CONSTAINT = {
  input: "input",
  button: "button",
  checkbox: "checkbox",
};

//page constant
const PASSWORD_CONTAINER = "passwordContainer";
const HM_CONTANER = "homeContainer";
const DM_CONTAINER = "donorMasterContainer";

const bheeshmUserNameLSKey = "bheeshmUserName";
const bheeshmUserFacilitatorLSKey = "bheeshmUserFacilitator";

const POPUP_CONSTANT = {
  error: "errorPopup",
  success: "successPopup",
};

const ICON_CONSTANT = {
  downloadIcon: "https://cdn-thumbs.imagevenue.com/85/09/8b/ME196HF8_t.png",
};

const ROLE_CONSTANT = {
  admin: "Admin",
  superAdmin: "Super Admin",
};

const ERROR_MESSAGE_CONSTANT = {
  general: "Something Went Wrong",
};

function getFormattedDateForDownload() {
  const today = new Date();
  const day = today.getDate();
  const monthNames = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];
  const month = monthNames[today.getMonth()];
  return `${day}${daySuffix(day)}${month}`;
}

const ExcelDate = getFormattedDateForDownload();

const VALIDATION_CONSTANT = {
  numberWithDecimal: "^d*.?d*$",
};

const INDEX_DB = {
  storeKey: "stdLogin",
  dbName: "StdAppDB",
  storeName: "loginStore",
};

const ALL_CLASS_NAME =
  "Pre Nursery, Nursery, KG, UKG, I, II, III, IV, V, VI, VII, VIII, IX, X, XI, XII";
