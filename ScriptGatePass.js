let enteredMobileNumber = "";
let parentOtpRequestId = "";
let parentChildrenData = {};
let parentGatePassData = {};
let parentOf = "";
let parent_label_arr = [
  "parent-feedback-input-lbl_user",
  "parent-feedback-menu-lbl_user",
  "parent-menu-lbl_user",
  "parent-existing-feedback-lbl_user",
];

document
  .getElementById("parentMobileBox")
  .addEventListener("input", function () {
    let mobileNumber = this.value;
    let error_div = document.getElementById("parentMobileBoxError");
    error_div.innerHTML = "";
    const numPattern = /^[0-9]+$/;
    let submitButton = document.getElementById("submitMobileNumberBtn");

    submitButton.disabled = true;

    if (!numPattern.test(mobileNumber)) {
      error_div.innerHTML = "Please enter only digits!";
      return false;
    } else if (mobileNumber.length != 10) {
      error_div.innerHTML = "Please enter a valid mobile number!!";
      return;
    }

    submitButton.disabled = false;
  });

// Enter submits the mobile number and the OTP
document
  .getElementById("parentMobileBox")
  .addEventListener("keydown", function (event) {
    const submitButton = document.getElementById("submitMobileNumberBtn");
    if (event.key === "Enter" && !submitButton.disabled) submitMobileNumber();
  });

// OTP: one box per digit; the hidden #parentOtpBox holds the joined code
const otpDigitBoxes = [...document.querySelectorAll("#parentOtpBoxes .otp-digit")];

function syncParentOtp() {
  const otp = otpDigitBoxes.map((box) => box.value).join("");
  document.getElementById("parentOtpBox").value = otp;
  otpDigitBoxes.forEach((box) => box.classList.toggle("is-filled", !!box.value));
  document.getElementById("parentOtpBoxes").classList.remove("has-error");
  document.getElementById("parentOtpError").innerText = "";
  return otp;
}

// Puts digits into the boxes from `start` on, then verifies once all are filled
function fillOtpDigits(digits, start = 0) {
  [...digits].forEach((digit, offset) => {
    const box = otpDigitBoxes[start + offset];
    if (box) box.value = digit;
  });
  const next = otpDigitBoxes[Math.min(start + digits.length, otpDigitBoxes.length - 1)];
  next.focus();
  if (syncParentOtp().length === otpDigitBoxes.length) verifyParentOtp();
}

function resetParentOtpBoxes() {
  otpDigitBoxes.forEach((box) => (box.value = ""));
  syncParentOtp();
}

otpDigitBoxes.forEach((box, index) => {
  box.addEventListener("input", function () {
    const digits = this.value.replace(/\D/g, "");
    this.value = "";
    if (digits) {
      fillOtpDigits(digits, index);
    } else {
      syncParentOtp();
    }
  });

  box.addEventListener("keydown", function (event) {
    if (event.key === "Backspace" && !this.value && index > 0) {
      otpDigitBoxes[index - 1].value = "";
      otpDigitBoxes[index - 1].focus();
      syncParentOtp();
      event.preventDefault();
    } else if (event.key === "ArrowLeft" && index > 0) {
      otpDigitBoxes[index - 1].focus();
    } else if (event.key === "ArrowRight" && index < otpDigitBoxes.length - 1) {
      otpDigitBoxes[index + 1].focus();
    } else if (event.key === "Enter") {
      verifyParentOtp();
    }
  });

  box.addEventListener("paste", function (event) {
    const digits = (event.clipboardData?.getData("text") ?? "").replace(/\D/g, "");
    if (!digits) return;
    event.preventDefault();
    fillOtpDigits(digits.slice(0, otpDigitBoxes.length - index), index);
  });

  box.addEventListener("focus", function () {
    this.select();
  });
});

// Event listener for student gate pass checkbox
document
  .getElementById("gpStudentList")
  .addEventListener("change", function (e) {
    const inputs = document.querySelectorAll("#gpStudentList input");
    const checked = document.querySelectorAll("#gpStudentList input:checked");
    let submitButton = document.getElementById("gpNextBtn");
    const textbox = document.getElementById("gpReason");
    let erroDiv = document.getElementById("gpReasonError");

    submitButton.disabled = true;

    let requiresText = Array.from(checked).some((input) =>
      input.id.includes("_required"),
    );

    if (requiresText) {
      textbox.style.display = "block";
      textbox.disabled = false;
      erroDiv.innerHTML = "";
      erroDiv.style.display = "block";
      erroDiv.disabled = false;

      textbox.oninput = function () {
        let val = this.value.trim();

        if (val.length < 10) {
          erroDiv.innerHTML = "Minimum 10 characters required";
          submitButton.disabled = true;
        } else {
          erroDiv.innerHTML = "";
          submitButton.disabled = false;
        }
      };
    } else {
      textbox.style.display = "none";
      textbox.disabled = true;
      textbox.value = "";
      erroDiv.innerHTML = "";
      erroDiv.style.display = "none";
      erroDiv.disabled = true;
      submitButton.disabled = checked.length === 0;
    }
  });

async function submitMobileNumber() {
  let mobileNumber = document.getElementById("parentMobileBox").value;
  let error_div = document.getElementById("parentMobileBoxError");
  error_div.innerHTML = "";

  mobileNumber = mobileNumber.trim();
  if (!/^\d{10}$/.test(mobileNumber)) {
    error_div.innerHTML = "Please enter a valid mobile number!!";
    return;
  }

  enteredMobileNumber = mobileNumber;
  const response = await CALL_API("CHECK_PARENT_MOBILE", {
    inputData: mobileNumber,
  });
  
  if (typeof response?.data === "string" && response.data.includes("ERR")) {
    SHOW_ERROR_POPUP(response.data.split("ERR: ")[1]);
    return;
  }

  const responseData = response?.data;
  const otpRequestData = responseData?.output ?? responseData;
  parentOtpRequestId =
    responseData?.requestId ??
    responseData?.request_id ??
    responseData?.["Request ID"] ??
    responseData?.output?.requestId ??
    responseData?.output?.request_id ??
    responseData?.output?.["Request ID"] ??
    "";

  if (
    response?.status === "success" &&
    (otpRequestData === "OTP_SENT" || otpRequestData?.status === "OTP_SENT") &&
    parentOtpRequestId
  ) {
    // The OTP is always sent on WhatsApp
    document.getElementById("parentOtpSentMessage").innerText =
      `A verification code has been sent to ${enteredMobileNumber} on WhatsApp.`;
    resetParentOtpBoxes();
    SHOW_SPECIFIC_DIV("parentOtpPopup");
    otpDigitBoxes[0].focus();
    return;
  }

  error_div.innerHTML = "Unable to send OTP. Please check the number and try again.";
}

async function verifyParentOtp() {
  const otpInput = document.getElementById("parentOtpBox");
  const errorDiv = document.getElementById("parentOtpError");
  const otp = otpInput.value.trim();
  errorDiv.innerText = "";

  if (!parentOtpRequestId) {
    errorDiv.innerText = "Please request a new verification code.";
    return;
  }
  if (!/^\d+$/.test(otp) || otp.length !== otpDigitBoxes.length) {
    errorDiv.innerText = `Please enter all ${otpDigitBoxes.length} digits.`;
    otpDigitBoxes.find((box) => !box.value)?.focus();
    return;
  }

  const response = await CALL_API("VERIFY_PARENT_OTP", {
    requestId: parentOtpRequestId,
    otp,
    mobile: enteredMobileNumber,
  });

  if (typeof response?.data === "string" && response.data.includes("ERR")) {
    showParentOtpError(response.data.split("ERR: ")[1]);
    return;
  }
  
  if (response?.status === "success" && response?.data?.status === "VERIFIED") {
    parentChildrenData = {
      ...response,
      data: {
        ...response.data,
        output: response.data.output ?? response.data,
      },
    };
    parentOtpRequestId = "";

    for (const labelId of parent_label_arr) {
      const label = document.getElementById(labelId);
      if (label) {
        label.innerText = `Logged in as : ${enteredMobileNumber}`;
      }
    }

    SHOW_SPECIFIC_DIV("parentMenuPopup");
    return;
  }

  showParentOtpError("Incorrect OTP. Please try again.");
}

// Marks the boxes red and clears them for another try
function showParentOtpError(message) {
  resetParentOtpBoxes();
  document.getElementById("parentOtpBoxes").classList.add("has-error");
  document.getElementById("parentOtpError").innerText = message;
  otpDigitBoxes[0].focus();
}

async function openStudentPassWindow() {
  parentGatePassData = await CALL_API("GET_CHILDREN_FOR_GATEPASS", {
    inputData: enteredMobileNumber,
  });

  if (parentGatePassData?.status == "success" && parentGatePassData.data) {
    if (
      typeof parentGatePassData.data === "string" &&
      parentGatePassData.data.includes("ERR")
    ) {
      SHOW_ERROR_POPUP(parentGatePassData.data.split("ERR: ")[1]);
      return;
    }

    if (parentGatePassData.data.infoMsg) {
      console.log(
        "Information from Parent Mobile Function:\n\n" +
          parentGatePassData.data.infoMsg,
      );
      SHOW_INFO_POPUP(parentGatePassData.data.infoMsg);
      SHOW_SPECIFIC_DIV("parentMenuPopup");
      return;
    }

    populateStudentListForGatePass(
      parentGatePassData.data.output,
      enteredMobileNumber,
    );
  } else {
    SHOW_ERROR_POPUP("Some problem in fetching Gate Pass Students!");
    return;
  }
}

function populateStudentListForGatePass(input_list, input_mobile) {
  let text_element = document.getElementById("gpReason");
  text_element.value = "";
  text_element.style.display = "none";
  let currentTime = new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

  document.getElementById("gpNextBtn").disabled = true;

  let curr_time_converted = timeToMinutes(currentTime);

  let parent_popup = document.getElementById("gatePassStudentPopup");

  if (input_list.length == 0) {
    SHOW_INFO_POPUP(`No student(s) FOUND linked with number: ${input_mobile}`);
    return;
  }

  //Populate dynamic list
  const container = document.getElementById("gpStudentList");
  container.innerHTML = ""; // clear previous

  input_list.forEach((student) => {
    let lastClassTime = student.split(" - ")[1].trim();
    const id = `${student.split(" - ")[0]}`;

    let option_element = document.createElement("div");
    option_element.className = "options";

    let input_element = document.createElement("input");
    input_element.className = "custom-checkbox";
    input_element.name = `studentName_${input_mobile}`;
    input_element.type = "checkbox";
    input_element.value = id;
    input_element.id = id;

    let label_element = document.createElement("label");
    label_element.innerHTML = id;
    label_element.className = "custom-label-radio-content-custom-box";

    if (lastClassTime == "23:59") {
      label_element.innerHTML +=
        " CANNOT be requested as NOT a current resident!";
      input_element.disabled = true;
      label_element.disabled = true;
      label_element.className =
        "custom-label-radio-content-custom-box-disabled";
    } else if (lastClassTime == "23:58") {
      console.log("Hosteler");
      label_element.classList.add("required");
      input_element.id += "_requiredHostel";
    } else if (
      curr_time_converted < timeToMinutes(lastClassTime) &&
      curr_time_converted > timeToMinutes("07:00")
    ) {
      label_element.classList.add("required");
      input_element.id += "_required";
    }

    option_element.appendChild(input_element);
    option_element.appendChild(label_element);

    container.append(option_element);
  });
  SHOW_SPECIFIC_DIV(parent_popup.id);
}

function resetGatePassForm() {
  // 🔹 Uncheck all checkboxes
  document
    .querySelectorAll('#gpStudentList input[type="checkbox"]')
    .forEach((cb) => (cb.checked = false));

  // 🔹 Disable submit button
  const submitBtn = document.getElementById("submitBtn");
  if (submitBtn) {
    submitBtn.disabled = true;
  }

  // 🔹 Hide & reset textbox
  const textbox = document.getElementById("gpReason");

  if (textbox) {
    textbox.value = "";
    textbox.style.display = "none";
    textbox.disabled = true;
  }

  // 🔹 Clear error (if any)
  const error = document.getElementById("gpReasonError");
  if (error) {
    error.innerText = "";
  }
}

async function submitNames() {
  const selected = document.querySelectorAll("#gpStudentList input:checked");
  let selectedCheckboxes = Array.from(selected).map((el) => el.id);

  const textbox = document.getElementById("gpReason");

  let value = "";

  if (textbox.style.display !== "none") {
    value = textbox.value.trim();
  }

  console.log(selectedCheckboxes);

  const outputData = await CALL_API("SUBMIT_STUDENT_NAMES_PASS", {
    studentList: selectedCheckboxes,
    reason: value,
    mobileNum: selected[0].name.split("_")[1],
  });

  if (outputData?.status == "success" && outputData.data) {
    if (
      typeof outputData.data === "string" &&
      outputData.data.includes("ERR")
    ) {
      SHOW_ERROR_POPUP(outputData.data.split("ERR: ")[1]);
      return;
    }

    if (outputData.data.infoMsg) {
      console.log(
        "Information from Parent Mobile Function:\n\n" +
          outputData.data.infoMsg,
      );
      SHOW_INFO_POPUP(outputData.data.infoMsg);
      SHOW_SPECIFIC_DIV("parentMenuPopup");
    }
  } else {
    SHOW_ERROR_POPUP("Internal error!");
    return;
  }
}

function showStudentPassword() {
  openVerifyDetailsWindow(
    ["Student Name", "Admission Number", "Password"],
    ["Student Details"],
    parentChildrenData.data.output,
    backToParentMenu,
    "",
    "",
    ["Ok"],
  );
  addPasswordCopyButtons();
}

// A copy button beside each password in the student password grid
function addPasswordCopyButtons() {
  const table = document.getElementById("verifyDetailsGridTable_0");
  if (!table) return;

  const passwordColumn = [...table.querySelectorAll("thead th")].findIndex(
    (th) => th.textContent.trim() === "Password",
  );
  if (passwordColumn < 0) return;

  table.querySelectorAll("tbody tr").forEach((row) => {
    const cell = row.children[passwordColumn];
    const password = cell?.textContent.trim();
    if (!password) return;

    const value = document.createElement("span");
    value.className = "copy-value__text";
    value.textContent = password;

    const button = document.createElement("button");
    button.type = "button";
    button.className = "copy-btn";
    button.title = "Copy password";
    button.setAttribute("aria-label", `Copy password ${password}`);
    button.innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="12" height="12" rx="2" /><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1" /></svg>' +
      '<span class="copy-btn__label">Copy</span>';
    button.addEventListener("click", () => copyTextToClipboard(password, button));

    const wrap = document.createElement("span");
    wrap.className = "copy-value";
    wrap.append(value, button);
    cell.replaceChildren(wrap);
  });
}

// The Clipboard API needs https or localhost; elsewhere fall back to execCommand
async function copyTextToClipboard(text, button) {
  let copied = false;
  try {
    await navigator.clipboard.writeText(text);
    copied = true;
  } catch {
    const helper = document.createElement("textarea");
    helper.value = text;
    helper.setAttribute("readonly", "");
    helper.style.cssText = "position:fixed;top:0;left:0;opacity:0";
    document.body.appendChild(helper);
    helper.select();
    copied = document.execCommand("copy");
    helper.remove();
  }

  if (!copied) {
    SHOW_ERROR_POPUP("Could not copy. Please select the password and copy it.");
    return;
  }

  const label = button.querySelector(".copy-btn__label");
  button.classList.add("is-copied");
  label.textContent = "Copied";
  clearTimeout(button.copyResetTimer);
  button.copyResetTimer = setTimeout(() => {
    button.classList.remove("is-copied");
    label.textContent = "Copy";
  }, 1500);
}
