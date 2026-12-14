// =========================================================
// 1. الحالة الافتراضية والبيانات المخزنة محلياً
// =========================================================
let currentLang = localStorage.getItem("att_lang") || "ar";

// بيانات تجريبية افتراضية عند فتح النظام لأول مرة
let employees = JSON.parse(localStorage.getItem("att_employees")) || [
  { id: "EMP-101", name: "أحمد العروي", role: "مطور واجهات أمامية" },
  { id: "EMP-102", name: "سارة المنصوري", role: "مصممة UI/UX" },
  { id: "EMP-103", name: "يوسف العلمي", role: "محلل بيانات" }
];

// سجل الحضور: { "2026-12": { "EMP-101": { 1: "Pre", 2: "Aps" } } }
let attendanceRecords = JSON.parse(localStorage.getItem("att_records")) || {};

const monthsAr = [
  "يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو",
  "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"
];

const monthsEn = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

const daysAr = ["أحد", "إثنين", "ثلاثاء", "أربعاء", "خميس", "جمعة", "سبت"];
const daysEn = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

// العناصر الأساسية في الصفحة
const monthSelect = document.getElementById("monthSelect");
const yearSelect = document.getElementById("yearSelect");
const tableHead = document.getElementById("tableHead");
const tableBody = document.getElementById("tableBody");
const employeeModal = document.getElementById("employeeModal");
const employeeForm = document.getElementById("employeeForm");

// =========================================================
// 2. تهيئة القوائم عند تشغيل الصفحة
// =========================================================
function init() {
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();

  // تعبئة السنوات
  for (let y = currentYear - 2; y <= currentYear + 2; y++) {
    const opt = document.createElement("option");
    opt.value = y;
    opt.textContent = y;
    if (y === currentYear) opt.selected = true;
    yearSelect.appendChild(opt);
  }

  populateMonths(currentMonth);

  monthSelect.addEventListener("change", renderTable);
  yearSelect.addEventListener("change", renderTable);

  applyLanguage();
  renderTable();
}

function populateMonths(selectedMonth) {
  monthSelect.innerHTML = "";
  const list = currentLang === "ar" ? monthsAr : monthsEn;
  list.forEach((m, index) => {
    const opt = document.createElement("option");
    opt.value = index;
    opt.textContent = `${index + 1} - ${m}`;
    if (index === selectedMonth) opt.selected = true;
    monthSelect.appendChild(opt);
  });
}

// =========================================================
// 3. تبديل اللغة (عربي / إنجليزي)
// =========================================================
function toggleLanguage() {
  currentLang = currentLang === "ar" ? "en" : "ar";
  localStorage.setItem("att_lang", currentLang);
  const selectedMonth = parseInt(monthSelect.value);
  populateMonths(selectedMonth);
  applyLanguage();
  renderTable();
}

function applyLanguage() {
  const htmlRoot = document.getElementById("htmlRoot");
  const langBtn = document.getElementById("langBtn");

  htmlRoot.lang = currentLang;
  htmlRoot.dir = currentLang === "ar" ? "rtl" : "ltr";
  langBtn.textContent = currentLang === "ar" ? "🌐 English" : "🌐 العربية";

  document.querySelectorAll("[data-ar]").forEach((el) => {
    el.textContent = el.getAttribute(`data-${currentLang}`);
  });
}

// =========================================================
// 4. بناء الجدول الشهري وحساب الإحصائيات
// =========================================================
function renderTable() {
  const year = parseInt(yearSelect.value);
  const month = parseInt(monthSelect.value);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const monthKey = `${year}-${month + 1}`;

  if (!attendanceRecords[monthKey]) {
    attendanceRecords[monthKey] = {};
  }

  // --- بناء رأس الجدول ---
  let headHtml = `<tr>
    <th>${currentLang === "ar" ? "الرقم الوظيفي" : "ID"}</th>
    <th>${currentLang === "ar" ? "الاسم الكامل" : "Full Name"}</th>
    <th>${currentLang === "ar" ? "الوظيفة" : "Job Title"}</th>`;

  for (let d = 1; d <= daysInMonth; d++) {
    const dateObj = new Date(year, month, d);
    const dayOfWeek = dateObj.getDay(); // 0 = الأحد
    const dayName = currentLang === "ar" ? daysAr[dayOfWeek] : daysEn[dayOfWeek];
    const isSun = dayOfWeek === 0 ? "status-sun" : "";
    headHtml += `<th class="${isSun}">${d}<br><small>${dayName}</small></th>`;
  }

  headHtml += `
    <th>${currentLang === "ar" ? "حضور" : "Pre"}</th>
    <th>${currentLang === "ar" ? "غياب" : "Aps"}</th>
    <th>${currentLang === "ar" ? "إجراءات" : "Actions"}</th>
  </tr>`;
  tableHead.innerHTML = headHtml;

  // --- بناء صفوف الموظفين ---
  let bodyHtml = "";
  let grandTotalPresent = 0;
  let grandTotalAbsent = 0;

  employees.forEach((emp, empIndex) => {
    if (!attendanceRecords[monthKey][emp.id]) {
      attendanceRecords[monthKey][emp.id] = {};
    }

    let empPresent = 0;
    let empAbsent = 0;

    let rowHtml = `<tr>
      <td><strong>${emp.id}</strong></td>
      <td>${emp.name}</td>
      <td>${emp.role}</td>`;

    for (let d = 1; d <= daysInMonth; d++) {
      const dateObj = new Date(year, month, d);
      const isSunday = dateObj.getDay() === 0;

      if (isSunday) {
        rowHtml += `<td class="day-cell status-sun" title="${currentLang === "ar" ? "عطلة الأحد" : "Sunday Off"}">Sun</td>`;
      } else {
        // الحالة الافتراضية لأيام العمل هي Pre (حاضر)
        let status = attendanceRecords[monthKey][emp.id][d] || "Pre";
        attendanceRecords[monthKey][emp.id][d] = status;

        if (status === "Pre") {
          empPresent++;
          grandTotalPresent++;
        } else {
          empAbsent++;
          grandTotalAbsent++;
        }

        const statusClass = status === "Pre" ? "status-pre" : "status-aps";
        rowHtml += `<td class="day-cell ${statusClass}" onclick="toggleDayStatus('${monthKey}', '${emp.id}', ${d})">${status}</td>`;
      }
    }

    rowHtml += `
      <td style="color:#10b981; font-weight:bold;">${empPresent}</td>
      <td style="color:#ef4444; font-weight:bold;">${empAbsent}</td>
      <td>
        <button class="action-btn" onclick="openEmployeeModal(${empIndex})" title="تعديل">✏️</button>
        <button class="action-btn" onclick="deleteEmployee(${empIndex})" title="حذف">🗑️</button>
      </td>
    </tr>`;

    bodyHtml += rowHtml;
  });

  tableBody.innerHTML = bodyHtml;
  saveData();

  // تحديث بطاقات الإحصائيات
  document.getElementById("totalEmployees").textContent = employees.length;
  document.getElementById("totalPresent").textContent = grandTotalPresent;
  document.getElementById("totalAbsent").textContent = grandTotalAbsent;

  const totalWorkDays = grandTotalPresent + grandTotalAbsent;
  const rate = totalWorkDays > 0 ? Math.round((grandTotalPresent / totalWorkDays) * 100) : 0;
  document.getElementById("attendanceRate").textContent = `${rate}%`;
}

// =========================================================
// 5. تغيير حالة اليوم (Pre <-> Aps)
// =========================================================
function toggleDayStatus(monthKey, empId, day) {
  const current = attendanceRecords[monthKey][empId][day];
  attendanceRecords[monthKey][empId][day] = current === "Pre" ? "Aps" : "Pre";
  renderTable();
}

// =========================================================
// 6. إدارة الموظفين (إضافة / تعديل / حذف)
// =========================================================
function openEmployeeModal(index = -1) {
  document.getElementById("editIndex").value = index;
  const modalTitle = document.getElementById("modalTitle");

  if (index >= 0) {
    const emp = employees[index];
    document.getElementById("empId").value = emp.id;
    document.getElementById("empName").value = emp.name;
    document.getElementById("empRole").value = emp.role;
    modalTitle.textContent = currentLang === "ar" ? "تعديل بيانات الموظف" : "Edit Employee";
  } else {
    employeeForm.reset();
    modalTitle.textContent = currentLang === "ar" ? "إضافة موظف جديد" : "Add New Employee";
  }

  employeeModal.classList.add("active");
}

function closeEmployeeModal() {
  employeeModal.classList.remove("active");
}

employeeForm.addEventListener("submit", function (e) {
  e.preventDefault();
  const index = parseInt(document.getElementById("editIndex").value);
  const newEmp = {
    id: document.getElementById("empId").value.trim(),
    name: document.getElementById("empName").value.trim(),
    role: document.getElementById("empRole").value.trim()
  };

  if (index >= 0) {
    employees[index] = newEmp;
  } else {
    employees.push(newEmp);
  }

  closeEmployeeModal();
  renderTable();
});

function deleteEmployee(index) {
  const msg = currentLang === "ar"
    ? "هل أنت متأكد من حذف هذا الموظف؟"
    : "Are you sure you want to delete this employee?";
  if (confirm(msg)) {
    employees.splice(index, 1);
    renderTable();
  }
}

function saveData() {
  localStorage.setItem("att_employees", JSON.stringify(employees));
  localStorage.setItem("att_records", JSON.stringify(attendanceRecords));
}

// تشغيل التطبيق
init();
