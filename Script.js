let selectedStudent = {};
let selectedTeacher = {};
let student_label_arr = [
  "showAcademicReportsHeading_lbl",
  "showAttendanceReportsHeading_lbl",
  "computerExamHeading_lbl",
  "showExamSyllabusHeading_lbl",
  "studentLeavesHeading_lbl",
];

document.querySelectorAll(".accordion-header").forEach((header) => {
  header.addEventListener("click", () => {
    const content = header.nextElementSibling;

    content.classList.toggle("show");

    header.classList.toggle("active");
  });
});

document.getElementById("passworTxtBox").addEventListener("input", function () {
  let password_input = this.value;
  let error_div = document.getElementById("passworTxtBoxError");
  error_div.innerHTML = "";
  const numPattern = /^[0-9]+$/;
  let submitButton = document.getElementById("submitPassBtn");

  submitButton.disabled = true;

  if (password_input.length < 8) {
    return;
  }

  submitButton.disabled = false;
});

async function openLoginScreen() {
  document.getElementById("passworTxtBox").value = "";
  document.getElementById("passworTxtBoxError").innerHTML = "";
  document.getElementById("submitPassBtn").disabled = true;

  const loginData = await DB_GET(
    INDEX_DB.storeKey,
    INDEX_DB.dbName,
    INDEX_DB.storeName,
  );

  if (loginData) {
    if (loginData?.userType === "student") {
      selectedStudent = loginData;
    } else {
      selectedTeacher = loginData;
      selectedStudent = loginData;
    }

    proceedStdLogin(loginData);
  } else {
    SHOW_SPECIFIC_DIV("passwordPopup");
  }
}

function proceedStdLogin(selectedData) {
  console.log(selectedData);
  if (selectedData?.userType) {
    SHOW_SPECIFIC_DIV("userMenuPopup");
    if (selectedData.userType === "student") {
      document.getElementById("login-user-name-lbl_user").innerText =
        selectedData.studentOrgName;

      //Populating all info blocks
      for (i = 0; i < student_label_arr.length; i++) {
        document.getElementById(student_label_arr[i]).innerText =
          `${selectedData.studentOrgName}`;
      }
    } else {
      document.getElementById("login-user-name-lbl_user").innerText =
        `Teacher - ${selectedData.name}`;
    }

    const popup = document.getElementById("userMenuPopup");
    if (!popup) return;

    const userType = selectedData?.userType;

    const allButtons = popup.querySelectorAll("button");

    //  STUDENT → SHOW ALL
    if (userType === "student") {
      allButtons.forEach((btn) => {
        if (!btn.classList.contains("accordion-header")) {
          btn.style.display = "block";
        }
      });

      return;
    }

    // (Teacher/Admin)
    allButtons.forEach((btn) => {
      btn.style.display = "none";
    });

    // Show only specific buttons
    document.getElementById("logoutBtn").style.display = "block";

    if (
      userType === "teacher" &&
      selectedData?.role["UT Syllabus App Role"].toString().trim() === "Admin"
    ) {
      document.getElementById("stdYearlyAdmissionKitProcessBtn").style.display =
        "block";
    }
  } else {
    document.getElementById("passworTxtBox").value = "";
    document.getElementById("passworTxtBoxError").innerHTML = "";
    SHOW_SPECIFIC_DIV("passwordPopup");
  }
}

async function submitPass() {
  const now = new Date();

  let password = GetControlValue("passworTxtBox");
  let error_div = document.getElementById("passworTxtBoxError");
  error_div.innerHTML = "";

  if (password) {
    password = password.trim();
    inputPassword = password;
    const response = await CALL_API("CHECK_STUDENT_PASSWORD", {
      password: inputPassword,
    });

    if (response?.status == "success" && response.data) {
      await DB_SET(
        INDEX_DB.storeKey,
        response.data,
        INDEX_DB.dbName,
        INDEX_DB.storeName,
      );
      if (response?.data && response?.data?.userType === "student") {
        selectedStudent = response.data;
      } else {
        selectedTeacher = response.data;
      }

      proceedStdLogin(response.data);
    } else {
      error_div.innerHTML = "Please enter correct password!!";
      return;
    }
  } else {
    error_div.innerHTML = "Please enter correct password!!";
    return;
  }
}

// Header account menu: who is signed in, with Logout in a dropdown
const HOME_SCREENS = ["parentMenuPopup", "userMenuPopup"];
const LOGGED_OUT_SCREENS = [
  "mainMenuPopup",
  "passwordPopup",
  "parentMobilePopup",
  "parentOtpPopup",
];
let currentAppTile = null;

// Capture phase: some tiles open their screen synchronously, and the header has
// to know which tile it was by then
document.addEventListener(
  "click",
  function (event) {
    const tile = event.target.closest?.(
      "#parentMenuPopup .quick-link, #userMenuPopup .quick-link",
    );
    if (tile) currentAppTile = tile;
  },
  true,
);

function getHeaderUser() {
  if (selectedTeacher?.userType) {
    return { name: selectedTeacher.name, role: "Teacher" };
  }
  if (selectedStudent?.userType) {
    return { name: selectedStudent.studentOrgName, role: "Student" };
  }
  return { name: enteredMobileNumber, role: "Parent" };
}

function updateHeaderUser(screenId) {
  const menu = document.getElementById("headerUserMenu");
  const { name, role } = getHeaderUser();

  closeHeaderUserMenu();
  menu.hidden = !HOME_SCREENS.includes(screenId) || !name;

  document.getElementById("headerUserName").textContent = name;
  document.getElementById("headerUserName").title = name;
  document.getElementById("headerUserRole").textContent = role;
  document.getElementById("headerUserInfoName").textContent = name;
  document.getElementById("headerUserInfoRole").textContent = role;

  updateAppContext(screenId);
}

// Inside an app the header names it and offers a way back. Tracking the tile
// rather than the screen also covers the grid screen several tiles share.
function updateAppContext(screenId) {
  if (HOME_SCREENS.includes(screenId) || LOGGED_OUT_SCREENS.includes(screenId)) {
    currentAppTile = null;
  }

  const appName =
    currentAppTile?.querySelector(".quick-link__name").textContent ?? "";
  const brandTag = document.getElementById("headerBrandTag");

  document.getElementById("headerBackBtn").hidden = !currentAppTile;
  brandTag.textContent = appName || "Student's App";
  brandTag.title = appName;
}

// Screens with their own cleanup keep going through their existing back handler
function goBackToAppHome() {
  const openScreen = [...document.querySelectorAll(".popup")].find(
    (popup) => popup.style.display === "flex",
  );
  const homeScreenId = currentAppTile.closest(".popup").id;

  switch (openScreen?.id) {
    case "feeManagerContainer":
      feeManagerBackButton();
      break;
    case "StdYearlyAdmissionKitProcessContainer":
      backBtnYearlyAdminKit();
      break;
    case "studentLeavesContainer":
      resetLeaveForm();
      SHOW_SPECIFIC_DIV(homeScreenId);
      break;
    default:
      SHOW_SPECIFIC_DIV(homeScreenId);
  }
}

function closeHeaderUserMenu() {
  document.getElementById("headerUserMenu").classList.remove("is-open");
  document
    .getElementById("headerUserTrigger")
    .setAttribute("aria-expanded", "false");
}

function toggleHeaderUserMenu() {
  const isOpen = document
    .getElementById("headerUserMenu")
    .classList.toggle("is-open");
  document
    .getElementById("headerUserTrigger")
    .setAttribute("aria-expanded", String(isOpen));
}

document.addEventListener("click", function (event) {
  if (!document.getElementById("headerUserMenu").contains(event.target)) {
    closeHeaderUserMenu();
  }
});

document.addEventListener("keydown", function (event) {
  const menu = document.getElementById("headerUserMenu");
  if (event.key === "Escape" && menu.classList.contains("is-open")) {
    closeHeaderUserMenu();
    document.getElementById("headerUserTrigger").focus();
  }
});

// Show / hide the login password; pass false to force it hidden
function togglePasswordVisibility(show) {
  const input = document.getElementById("passworTxtBox");
  const toggle = document.querySelector("#password-field .pw-toggle");
  const isManualToggle = show === undefined;
  if (isManualToggle) show = input.type === "password";
  input.type = show ? "text" : "password";
  toggle.classList.toggle("is-visible", show);
  toggle.setAttribute("aria-pressed", String(show));
  toggle.setAttribute("aria-label", show ? "Hide password" : "Show password");
  if (isManualToggle) input.focus();
}

async function onLogoutClick() {
  selectedStudent = {};
  selectedTeacher = {};
  stdFatherName = "";
  await DB_DELETE(INDEX_DB.storeKey, INDEX_DB.dbName, INDEX_DB.storeName);
  document.getElementById("passworTxtBox").value = "";
  document.getElementById("passworTxtBoxError").innerHTML = "";
  SHOW_SPECIFIC_DIV("mainMenuPopup");
}
