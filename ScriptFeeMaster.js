const feeScreenshot = document.getElementById("feeScreenshot");
const feePreviewContainer = document.getElementById("feePreviewContainer");
const feePreviewImage = document.getElementById("feePreviewImage");
const feeRemoveImage = document.getElementById("feeRemoveImage");
const feeStudentList = document.getElementById("feeStudentList");
let selectedFile64String = "";
let selectedfile = null;
let selectedFileType = "";
let selectedFileName = "";
let stdFatherName = "";
let students = [];

feeStudentList.addEventListener("change", function (event) {
  if (!event.target.classList.contains("fee-entry-checkbox")) return;
  updateFeeTotals();
});

feeStudentList.addEventListener("click", function (event) {
  const feeRow = event.target.closest(".fee-pending-table tbody tr");
  if (feeRow && !event.target.closest(".fee-entry-checkbox")) {
    const checkbox = feeRow.querySelector(".fee-entry-checkbox");
    if (checkbox) {
      checkbox.checked = !checkbox.checked;
      checkbox.dispatchEvent(new Event("change", { bubbles: true }));
    }
    return;
  }

  const toggle = event.target.closest(".fee-student-toggle");
  if (!toggle) return;

  const pendingList = document.getElementById(toggle.getAttribute("aria-controls"));
  const isExpanded = toggle.getAttribute("aria-expanded") === "true";
  toggle.setAttribute("aria-expanded", String(!isExpanded));
  pendingList.hidden = isExpanded;

  document.getElementById("feePendingHint").hidden =
    document.querySelectorAll(".fee-pending-list:not([hidden])").length > 0;
});

function getFeeMonthParts(value) {
  const monthMatch = String(value ?? "").match(
    /\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+(?:\d{1,2}\s+)?(\d{4})\b/i,
  );

  if (monthMatch) {
    const month = monthMatch[1][0].toUpperCase() + monthMatch[1].slice(1, 3).toLowerCase();
    return { month: `${month} ${monthMatch[2]}`, year: monthMatch[2] };
  }

  const parsedDate = new Date(value);
  if (!Number.isNaN(parsedDate.getTime())) {
    const month = parsedDate.toLocaleString("en-US", {
      month: "short",
      timeZone: "UTC",
    });
    const year = String(parsedDate.getUTCFullYear());
    return { month: `${month} ${year}`, year };
  }

  return { month: String(value ?? ""), year: "" };
}

function renderStudentPendingFees(student) {
  const pendingFees = Array.isArray(student.pendingFees)
    ? student.pendingFees
    : [];

  if (pendingFees.length === 0) {
    return `<div class="fee-pending-empty">No pending fees found.</div>`;
  }

  return `
    <div class="fee-pending-heading">Pending fee items</div>
    <div class="fee-pending-table-wrap">
      <table class="fee-pending-table">
        <thead>
          <tr>
            <th scope="col">Select</th>
            <th scope="col">Month</th>
            <th scope="col">Fee Type</th>
            <th scope="col">Amount</th>
          </tr>
        </thead>
        <tbody>
          ${pendingFees
            .map(
              (fee, index) => {
                const admissionNo = fee.admissionNo || student.admissionNo;
                const monthParts = getFeeMonthParts(fee.month);
                const amount = Number(fee.amount) || 0;

                return `
                <tr>
                  <td>
                    <input
                      type="checkbox"
                      class="fee-entry-checkbox"
                      aria-label="Select ${escapeHtml(monthParts.month)} ${escapeHtml(fee.feeType)} fee"
                      data-admission-no="${escapeHtml(admissionNo)}"
                      data-month="${escapeHtml(monthParts.month)}"
                      data-year="${escapeHtml(monthParts.year)}"
                      data-fee-type="${escapeHtml(fee.feeType)}"
                      data-amount="${amount}"
                      id="feeEntry${admissionNo}${index}"
                    />
                  </td>
                  <td>${escapeHtml(monthParts.month)}</td>
                  <td>${escapeHtml(fee.feeType)}</td>
                  <td>${amount.toLocaleString("en-IN")}</td>
                </tr>
              `;
              },
            )
            .join("")}
        </tbody>
      </table>
    </div>
  `;
}

function updateFeeTotals() {
  const totalsByStudent = new Map();
  let totalAmount = 0;

  document.querySelectorAll(".fee-entry-checkbox:checked").forEach((checkbox) => {
    const admissionNo = checkbox.dataset.admissionNo;
    const amount = Number(checkbox.dataset.amount);
    totalsByStudent.set(
      admissionNo,
      (totalsByStudent.get(admissionNo) ?? 0) + amount,
    );
    totalAmount += amount;
  });

  document.querySelectorAll(".fee-student-total").forEach((total) => {
    const amount = totalsByStudent.get(total.dataset.admissionNo) ?? 0;
    total.textContent = amount.toLocaleString("en-IN");
  });

  document.getElementById("feeTotalAmount").textContent =
    totalAmount.toLocaleString("en-IN");
}

feeScreenshot.addEventListener("change", function () {
  const file = this.files[0];

  if (!file) {
    selectedfile = null;
    selectedFile64String = "";
    feePreviewContainer.style.display = "none";
    return;
  }

  selectedfile = file;

  const reader = new FileReader();

  reader.onload = function (e) {
    const fullBase64 = e.target.result;

    selectedFile64String = fullBase64.split(",")[1];

    selectedFileType = file.type;
    selectedFileName = file.name;

    if (file.type === "application/pdf") {
      feePreviewImage.style.display = "none";

      feePreviewContainer.innerHTML = `
            <div class="fee-pdf-preview">
                📄 <strong>${file.name}</strong>
            </div>
        `;
    } else {
      feePreviewContainer.innerHTML = `
            <img id="feePreviewImage" class="fee-preview-image" src="${fullBase64}">
            <button type="button" id="feeRemoveImage" class="fee-remove-btn">✕</button>
        `;

      document
        .getElementById("feeRemoveImage")
        .addEventListener("click", removeFeeAttachment);
    }

    feePreviewContainer.style.display = "block";
  };

  reader.readAsDataURL(file);
});

function removeFeeAttachment() {
  feeScreenshot.value = "";

  selectedfile = null;
  selectedFile64String = "";
  selectedFileType = "";
  selectedFileName = "";

  feePreviewImage.src = "";
  feePreviewImage.style.display = "";

  feePreviewContainer.innerHTML = "";
  feePreviewContainer.style.display = "none";
}


async function feeManagerSubmitButton() {
  const comment = document.getElementById("feeComment").value.trim();
  const studentByAdmissionNo = new Map(
    students.map((student) => [String(student.admissionNo), student]),
  );
  const selectedFees = Array.from(
    document.querySelectorAll(".fee-entry-checkbox:checked"),
  ).map((checkbox) => {
    const admissionNo = checkbox.dataset.admissionNo;
    const student = studentByAdmissionNo.get(admissionNo);

    return {
      admissionNo,
      studentName: student?.name ?? "",
      month: checkbox.dataset.month,
      year: checkbox.dataset.year,
      feeType: checkbox.dataset.feeType,
      amount: Number(checkbox.dataset.amount),
    };
  });

  // Validation

  if (selectedFees.length === 0) {
    SHOW_ERROR_POPUP("Please select at least one pending fee item.");
    return;
  }

  if (!selectedfile || !selectedFile64String) {
    SHOW_ERROR_POPUP("Please upload the fee payment screenshot.");
    return;
  }

  // Prepare Student List
  const selectedAdmissionNos = new Set(
    selectedFees.map((fee) => fee.admissionNo),
  );
  const studentDisplay = [...selectedAdmissionNos]
    .map((admissionNo) => studentByAdmissionNo.get(String(admissionNo)))
    .filter(Boolean)
    .map((student) => `${student.name} (${student.admissionNo})`)
    .join(", ");
  const months = [...new Set(selectedFees.map((fee) => fee.month))];
  const years = [...new Set(selectedFees.map((fee) => fee.year))];
  const totalAmount = selectedFees.reduce((total, fee) => total + fee.amount, 0);

  const payload = {
    loginMobileNo: enteredMobileNumber,
    students: studentDisplay,
    fatherName: stdFatherName,
    month: months.join(", "),
    year: years.join(", "),
    amount: totalAmount,
    totalAmount,
    fees: selectedFees,
    comment: comment,
    selectedFile64String: selectedFile64String,
    selectedFileType: selectedfile?.type ?? "",
    selectedFileName: selectedfile?.name ?? "",
  };

  console.log(payload);

  const response = await CALL_API_WRITE("SAVE_FEE_DEPOSIT_DATA", payload);
  if (
    response?.status === true ||
    response?.status === "success" ||
    response?.success === true
  ) {
    resetFee();
    SHOW_SUCCESS_POPUP("Data successfully saved.");
    await feeDepositEntryClick();
  } else {
    SHOW_ERROR_POPUP(response?.error);
  }
}

function feeManagerBackButton() {
  SHOW_SPECIFIC_DIV("parentMenuPopup");
  resetFee();
}

function resetFee() {
  document.querySelectorAll(".fee-pending-list").forEach((list) => {
    list.hidden = true;
  });
  document.querySelectorAll(".fee-student-toggle").forEach((toggle) => {
    toggle.setAttribute("aria-expanded", "false");
  });
  document.getElementById("feePendingHint").hidden = false;
  document.querySelectorAll(".fee-entry-checkbox").forEach((checkbox) => {
    checkbox.checked = false;
  });
  updateFeeTotals();

  // Reset Comment
  document.getElementById("feeComment").value = "";

  // Reset Screenshot
  document.getElementById("feeScreenshot").value = "";

  selectedfile = null;
  selectedFile64String = "";
  selectedFileType = "";
  selectedFileName = "";

  feePreviewImage.src = "";
  feePreviewContainer.innerHTML = "";
  feePreviewContainer.style.display = "none";
}

//---------------------------------------------------------------

function populateProcessedFeeGrid(studentList) {
  const tableData = [[
    "Student Name",
    "Month",
    "Fee Type",
    "Year",
    "Amount",
    "Status",
    "Submitted Date",
    "File URL",
    "File Name",
    "Comment",
  ]];

  studentList.forEach((student) => {
    (student.processedFees || []).forEach((fee) => {
      const monthParts = getFeeMonthParts(fee.month);
      const admissionNo = fee.admissionNo || student.admissionNo;

      tableData.push([
        `${fee.name || student.name} (${admissionNo})`,
        monthParts.month,
        fee.feeType || "",
        monthParts.year,
        Number(fee.amount) || 0,
        fee.status || "Submitted",
        fee.submittedDate || "",
        fee.fileUrl || "",
        fee.fileUrl ? "View Receipt" : "",
        fee.comment || "",
      ]);
    });
  });

  fillDynamicTableRows(tableData, "fmTableTHead", "fmTableTBody", [], {
    enableSearch: true,
    enableSorting: true,
    searchPlaceholder: "Search past fee records...",
    isFileNameThere: true,
    isFileURLThere: true,
    enableRowCount: true,
    columnMap: {
      "File Name": 8,
      Status: 5,
      Amount: 4,
      Comment: 9,
      "Student Name": 0,
      Month: 1,
      "Fee Type": 2,
      "Submitted Date": 6,
      "File URL": 7,
    },
  });
}




async function feeDepositEntryClick() {
  try {
    const studentDetails =
      parentChildrenData?.data?.output?.["Student Details"] || {};

    const payload = {
      mobile: enteredMobileNumber,
      studentDetails: studentDetails
    };

    const response = await CALL_API("GET_STD_INFO_FOR_FEE", payload);
    const responseData = response?.data;
    if (
      response?.status !== "success" ||
      responseData?.success !== true ||
      !Array.isArray(responseData?.data)
    ) {
      throw new Error(
        responseData?.message || response?.message || "Unable to fetch pending fees.",
      );
    }

    students = responseData.data;

    stdFatherName = responseData?.fatherName || response?.fatherName || "";

    feeStudentList.innerHTML = students.map(student => `
      <div class="fee-student-item">
        <button
          type="button"
          class="fee-student-toggle"
          aria-expanded="false"
          aria-controls="feePendingList${student.admissionNo}"
        >
          <span class="fee-chevron" aria-hidden="true"></span>
          <span class="fee-student-label">
            ${escapeHtml(student.name)} (${escapeHtml(student.admissionNo)})
          </span>
          <span
            class="fee-student-total"
            data-admission-no="${escapeHtml(student.admissionNo)}"
          >0</span>
        </button>

        <div
          class="fee-pending-list"
          id="feePendingList${student.admissionNo}"
          hidden
        >
          ${renderStudentPendingFees(student)}
        </div>
      </div>
    `).join("");
    updateFeeTotals();
    populateProcessedFeeGrid(students);

    SHOW_SPECIFIC_DIV("feeManagerContainer");

  } catch (err) {
    console.error("feeDepositEntryClick error:", err);
    alert(err.message || "Unable to load pending fee details.");
  }
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}