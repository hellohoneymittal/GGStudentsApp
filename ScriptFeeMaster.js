const feeScreenshot = document.getElementById("feeScreenshot");
const feeUploadDrop = document.getElementById("feeUploadDrop");
const feeFileList = document.getElementById("feeFileList");
const feeFileSummary = document.getElementById("feeFileSummary");
const feeStudentList = document.getElementById("feeStudentList");
const FEE_ALLOWED_FILE_TYPES = ["image/png", "image/jpeg", "application/pdf"];
const FEE_MAX_FILES = 10;
const FEE_MAX_TOTAL_MB = 25;
let selectedFeeFiles = []; // { file, previewUrl }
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
  addFeeFiles(this.files);
  this.value = ""; // so removing a file and picking it again fires change
});

feeUploadDrop.addEventListener("dragover", function (event) {
  event.preventDefault();
  this.classList.add("is-dragover");
});

feeUploadDrop.addEventListener("dragleave", function () {
  this.classList.remove("is-dragover");
});

feeUploadDrop.addEventListener("drop", function (event) {
  event.preventDefault();
  this.classList.remove("is-dragover");
  addFeeFiles(event.dataTransfer.files);
});

function getFeeFilesTotalSize() {
  return selectedFeeFiles.reduce((sum, item) => sum + item.file.size, 0);
}

function formatFileSize(bytes) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function addFeeFiles(fileList) {
  const errors = [];
  const maxBytes = FEE_MAX_TOTAL_MB * 1024 * 1024;

  Array.from(fileList).forEach((file) => {
    const isDuplicate = selectedFeeFiles.some(
      (item) => item.file.name === file.name && item.file.size === file.size,
    );

    if (isDuplicate) return;

    if (!FEE_ALLOWED_FILE_TYPES.includes(file.type)) {
      errors.push(`${file.name}: only JPG, PNG or PDF files are allowed.`);
    } else if (selectedFeeFiles.length >= FEE_MAX_FILES) {
      errors.push(`${file.name}: you can upload up to ${FEE_MAX_FILES} files.`);
    } else if (getFeeFilesTotalSize() + file.size > maxBytes) {
      errors.push(`${file.name}: total size cannot exceed ${FEE_MAX_TOTAL_MB} MB.`);
    } else {
      selectedFeeFiles.push({ file, previewUrl: URL.createObjectURL(file) });
    }
  });

  renderFeeFileList();

  if (errors.length > 0) {
    SHOW_ERROR_POPUP(errors.join("\n"));
  }
}

function removeFeeFile(item) {
  URL.revokeObjectURL(item.previewUrl);
  selectedFeeFiles = selectedFeeFiles.filter((other) => other !== item);
  renderFeeFileList();
}

function renderFeeFileList() {
  feeFileList.innerHTML = "";

  const count = selectedFeeFiles.length;
  feeFileSummary.style.display = count > 1 ? "block" : "none";
  feeFileSummary.textContent = `${count} files · ${formatFileSize(getFeeFilesTotalSize())} · combined into one PDF when you submit`;

  selectedFeeFiles.forEach((item) => {
    const { file, previewUrl } = item;
    const row = document.createElement("div");
    row.className = "fee-file-item";

    // Thumbnail opens the full file in a new tab
    const thumb = document.createElement("a");
    thumb.className = "fee-file-item__thumb";
    thumb.href = previewUrl;
    thumb.target = "_blank";
    thumb.rel = "noopener";
    thumb.title = "Open file";

    if (file.type === "application/pdf") {
      thumb.classList.add("fee-file-item__thumb--pdf");
      thumb.textContent = "PDF";
    } else {
      const img = document.createElement("img");
      img.src = previewUrl;
      img.alt = "";
      thumb.appendChild(img);
    }

    const info = document.createElement("div");
    info.className = "fee-file-item__info";

    const name = document.createElement("div");
    name.className = "fee-file-item__name";
    name.textContent = file.name;
    name.title = file.name;

    const size = document.createElement("div");
    size.className = "fee-file-item__size";
    size.textContent = formatFileSize(file.size);

    info.appendChild(name);
    info.appendChild(size);

    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "fee-file-item__remove";
    remove.innerHTML = "&times;";
    remove.title = "Remove file";
    remove.setAttribute("aria-label", `Remove ${file.name}`);
    remove.addEventListener("click", () => removeFeeFile(item));

    row.appendChild(thumb);
    row.appendChild(info);
    row.appendChild(remove);
    feeFileList.appendChild(row);
  });
}

function readFileAsBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve(e.target.result.split(",")[1]);
    reader.onerror = () => reject(new Error(`Could not read ${file.name}`));
    reader.readAsDataURL(file);
  });
}

// The save API takes a single file, so several files go up as one PDF
async function mergeFeeFilesToPdfBase64(files) {
  const { PDFDocument } = PDFLib;
  const merged = await PDFDocument.create();
  const maxPageWidth = 595; // A4

  for (const file of files) {
    const bytes = await file.arrayBuffer();

    try {
      if (file.type === "application/pdf") {
        const source = await PDFDocument.load(bytes);
        const pages = await merged.copyPages(source, source.getPageIndices());
        pages.forEach((page) => merged.addPage(page));
      } else {
        const image =
          file.type === "image/png"
            ? await merged.embedPng(bytes)
            : await merged.embedJpg(bytes);
        const scale = Math.min(1, maxPageWidth / image.width);
        const width = image.width * scale;
        const height = image.height * scale;
        merged
          .addPage([width, height])
          .drawImage(image, { x: 0, y: 0, width, height });
      }
    } catch (ex) {
      console.log(ex);
      throw new Error(
        `${file.name} could not be added. It may be damaged or password protected. Please remove it and try again.`,
      );
    }
  }

  return merged.saveAsBase64();
}

async function buildFeeUploadPayload() {
  const files = selectedFeeFiles.map((item) => item.file);

  if (files.length === 1) {
    return {
      selectedFile64String: await readFileAsBase64(files[0]),
      selectedFileType: files[0].type,
      selectedFileName: files[0].name,
    };
  }

  return {
    selectedFile64String: await mergeFeeFilesToPdfBase64(files),
    selectedFileType: "application/pdf",
    selectedFileName: `Receipts_${files.length}_files.pdf`,
  };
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

  if (selectedFeeFiles.length === 0) {
    SHOW_ERROR_POPUP("Please upload the fee payment screenshot.");
    return;
  }

  let uploadPayload;
  try {
    IsLoading(true);
    uploadPayload = await buildFeeUploadPayload();
  } catch (ex) {
    SHOW_ERROR_POPUP(ex.message);
    return;
  } finally {
    IsLoading(false);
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
    ...uploadPayload,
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
  feeScreenshot.value = "";
  selectedFeeFiles.forEach((item) => URL.revokeObjectURL(item.previewUrl));
  selectedFeeFiles = [];
  renderFeeFileList();
}

//---------------------------------------------------------------

// Records saved before the pending-fee structure live in the old fee master
// sheet. Columns there: 0 Status, 1 Sewakarta Comment, 2 Date, 6 Student Names,
// 7 Month, 8 Year, 9 Amount, 10 Comment, 11 File Url, 12 File Name.
const LEGACY_FEE_COLUMNS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13];

// No popup on failure: without the old records the grid still shows the new ones
async function getLegacyFeeRecords() {
  try {
    const response = await API_HANDLER_WITHOUT_LOADING_AXIOS({
      apiType: "GET_FEE_MASTER_GRID_DATA",
      inputData: { mobileNo: enteredMobileNumber },
    });
    const sheets = response?.data;
    if (!sheets || typeof sheets !== "object" || Array.isArray(sheets)) return [];

    // The first row is the sheet's header
    return MERGE_SHEET_DATA(sheets, LEGACY_FEE_COLUMNS)
      .slice(1)
      .filter((row) => row.some((cell) => String(cell).trim() !== ""));
  } catch (err) {
    console.error("getLegacyFeeRecords error:", err);
    return [];
  }
}

// "2000" -> "2,000"; anything that is not a number stays as it is
function formatFeeAmount(amount) {
  const value = Number(String(amount ?? "").replace(/[₹,\s]/g, ""));
  return String(amount ?? "").trim() !== "" && !isNaN(value)
    ? value.toLocaleString("en-IN")
    : (amount ?? "");
}

// Brings an old-sheet row into the grid's column order
function toFeeGridRow(legacyRow) {
  const [status, adminComment, date, , , , studentNames, month, year, amount, comment, fileUrl, fileName] =
    legacyRow;
  const monthParts = getFeeMonthParts(year ? `${month} ${year}` : month);

  return [
    studentNames,
    monthParts.month || month,
    "",
    monthParts.year || year,
    formatFeeAmount(amount),
    status || "Submitted",
    date,
    fileUrl,
    fileUrl ? fileName || "View Receipt" : "",
    comment,
    adminComment,
  ];
}

function populateProcessedFeeGrid(studentList, legacyRecords = []) {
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
    "Admin Comment",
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
        formatFeeAmount(fee.amount),
        fee.status || "Submitted",
        fee.submittedDate || "",
        fee.fileUrl || "",
        fee.fileUrl ? "View Receipt" : "",
        fee.comment || "",
        fee.adminComment || fee.sewakartaComment || "",
      ]);
    });
  });

  legacyRecords.forEach((row) => tableData.push(toFeeGridRow(row)));

  fillDynamicTableRows(tableData, "fmTableTHead", "fmTableTBody", [], {
    enableSearch: true,
    enableSorting: true,
    searchPlaceholder: "Search past fee records...",
    statusColumns: ["Status"],
    isFileNameThere: true,
    isFileURLThere: true,
    enableRowCount: true,
    columnMap: {
      "Submitted Date": 6,
      "Student Name": 0,
      Month: 1,
      "Fee Type": 2,
      Amount: 4,
      Status: 5,
      "File Name": 8,
      Comment: 9,
      "Admin Comment": 10,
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

    // The old records load alongside the pending fees
    const legacyRecordsRequest = getLegacyFeeRecords();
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
    populateProcessedFeeGrid(students, await legacyRecordsRequest);

    SHOW_SPECIFIC_DIV("feeManagerContainer");

  } catch (err) {
    console.error("feeDepositEntryClick error:", err);
    SHOW_ERROR_POPUP(err.message || "Unable to load pending fee details.");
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