let allQuestions = [];
let filteredQuestions = [];

const faqList = document.getElementById("faqList");
const searchInput = document.getElementById("searchInput");
const unitFilter = document.getElementById("unitFilter");
const marksFilter = document.getElementById("marksFilter");
const previousYearFilter = document.getElementById("previousYearFilter");
const jumpToQuestion = document.getElementById("jumpToQuestion");
const jumpBtn = document.getElementById("jumpBtn");
const clearFiltersBtn = document.getElementById("clearFiltersBtn");
const backToTopBtn = document.getElementById("backToTop");

const totalQuestionsEl = document.getElementById("totalQuestions");
const visibleQuestionsEl = document.getElementById("visibleQuestions");
const totalUnitsEl = document.getElementById("totalUnits");
const modeLabel = document.getElementById("modeLabel");

document.addEventListener("DOMContentLoaded", init);

async function init() {
  try {
    if (modeLabel) modeLabel.textContent = "Study";

    const response = await fetch("data.json");
    if (!response.ok) {
      throw new Error(`HTTP error! Status: ${response.status}`);
    }

    const data = await response.json();
    allQuestions = Array.isArray(data.questions) ? data.questions : [];

    populateUnitFilter(allQuestions);
    applyFilters();

    searchInput?.addEventListener("input", applyFilters);
    unitFilter?.addEventListener("change", applyFilters);
    marksFilter?.addEventListener("change", applyFilters);
    previousYearFilter?.addEventListener("change", applyFilters);
    jumpBtn?.addEventListener("click", goToQuestion);
    clearFiltersBtn?.addEventListener("click", clearFilters);
    backToTopBtn?.addEventListener("click", scrollToTop);
    window.addEventListener("scroll", handleScroll);

    jumpToQuestion?.addEventListener("keypress", (e) => {
      if (e.key === "Enter") {
        goToQuestion();
      }
    });
  } catch (error) {
    console.error("Error loading JSON:", error);
    faqList.innerHTML = `
      <div class="empty-state">
        <h3>Failed to load data.json</h3>
        <p>Please make sure <strong>data.json</strong> exists in the same folder and run the project using Live Server or localhost.</p>
      </div>
    `;
  }
}

function populateUnitFilter(data) {
  if (!unitFilter) return;

  const existingOptions = unitFilter.querySelectorAll("option");
  if (existingOptions.length <= 1) {
    const units = [...new Set(data.map(item => String(item.unitno)).filter(Boolean))]
      .sort((a, b) => Number(a) - Number(b));

    units.forEach(unit => {
      const option = document.createElement("option");
      option.value = unit;
      option.textContent = `Unit ${unit}`;
      unitFilter.appendChild(option);
    });
  }
}

function applyFilters() {
  const search = (searchInput?.value || "").trim().toLowerCase();
  const selectedUnit = unitFilter?.value || "all";
  const selectedMarks = marksFilter?.value || "all";
  const previousOnly = (previousYearFilter?.value || "all") === "previous";

  filteredQuestions = allQuestions.filter(item => {
    const matchesUnit =
      selectedUnit === "all" || String(item.unitno) === String(selectedUnit);

    const matchesMarks =
      selectedMarks === "all" || String(item.marks) === String(selectedMarks);

    const hasPreviousYear =
      item.previousYear !== undefined &&
      item.previousYear !== null &&
      String(item.previousYear).trim() !== "";

    const matchesPrevious = previousOnly ? hasPreviousYear : true;

    const searchableText = [
      item.queno,
      item.unitno,
      item.question,
      item.answer,
      item.correctOptionLabel,
      item.previousYear,
      item.marks,
      item.option1,
      item.option2,
      item.option3,
      item.option4,
      item.detailedSolution
    ]
      .join(" ")
      .toLowerCase();

    const matchesSearch = searchableText.includes(search);

    return matchesUnit && matchesMarks && matchesPrevious && matchesSearch;
  });

  filteredQuestions.sort((a, b) => Number(a.queno) - Number(b.queno));

  renderFAQs(filteredQuestions);
  updateStats();
}

function updateStats() {
  if (totalQuestionsEl) totalQuestionsEl.textContent = allQuestions.length;
  if (visibleQuestionsEl) visibleQuestionsEl.textContent = filteredQuestions.length;
  if (totalUnitsEl) {
    totalUnitsEl.textContent = new Set(allQuestions.map(item => item.unitno)).size;
  }
}

function renderFAQs(data) {
  if (!faqList) return;

  if (!data.length) {
    faqList.innerHTML = `
      <div class="empty-state">
        <h3>No matching questions found</h3>
        <p>Try changing the search text or filter values.</p>
      </div>
    `;
    return;
  }

faqList.innerHTML = data.map(item => {
    const correctOptionText = getCorrectOptionText(item);
    const optionsHTML = buildOptions(item);
    const hasOptions = optionsHTML.trim() !== "";

    return `
      <div class="faq-item" id="question-${safe(item.queno)}">
        <button class="faq-question" type="button">
          <div class="faq-left">
            <div class="meta-row">
              <span class="pill">Q No: ${safe(item.queno)}</span>
              <span class="pill">Unit: ${safe(item.unitno)}</span>
              <span class="pill">Marks: ${safe(item.marks || "-")}</span>
              <span class="pill">Prev Year: ${safe(item.previousYear || "N/A")}</span>
            </div>
            <div class="q-text">${safe(item.question || "Question not available")}</div>
          </div>
          <div class="faq-icon">+</div>
        </button>

        <div class="faq-answer">
          <div class="faq-answer-inner">
            ${hasOptions ? `
              <div class="glass-box">
                <div class="box-title">Options</div>
                <div class="options-grid">
                  ${optionsHTML}
                </div>
              </div>
            ` : ""}

            <div class="glass-box">
              <div class="box-title">Answer</div>
              <div class="answer-text">
                <strong>Source Answer:</strong> ${safe(item.answer || "Not available")}
              </div>
              ${correctOptionText ? `
                <div class="answer-sub">
                  <strong>Correct Option Text:</strong> ${safe(correctOptionText)}
                </div>
              ` : ""}
            </div>

            <div class="glass-box">
              <div class="box-title">Detailed Solution</div>
              <div class="solution-text">
                ${safe(item.detailedSolution || "Detailed solution not available in source data.")}
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  }).join("");

  attachFAQEvents();
}

function attachFAQEvents() {
  const faqItems = document.querySelectorAll(".faq-item");

  faqItems.forEach(item => {
    const questionBtn = item.querySelector(".faq-question");
    const answer = item.querySelector(".faq-answer");

    if (!questionBtn || !answer) return;

    questionBtn.addEventListener("click", () => {
      const isActive = item.classList.contains("active");

      item.classList.toggle("active");

      if (!isActive) {
        answer.style.maxHeight = answer.scrollHeight + "px";
      } else {
        answer.style.maxHeight = null;
      }
    });
  });
}

function goToQuestion() {
  const qno = (jumpToQuestion?.value || "").trim();
  if (!qno) return;

  const target = document.getElementById(`question-${qno}`);

  if (target) {
    target.scrollIntoView({
      behavior: "smooth",
      block: "center"
    });

    setTimeout(() => {
      if (!target.classList.contains("active")) {
        const btn = target.querySelector(".faq-question");
        if (btn) btn.click();
      }
    }, 350);
  } else {
    alert(`Question ${qno} not found in current filtered results.`);
  }
}

function clearFilters() {
  if (searchInput) searchInput.value = "";
  if (unitFilter) unitFilter.value = "all";
  if (marksFilter) marksFilter.value = "all";
  if (previousYearFilter) previousYearFilter.value = "all";
  if (jumpToQuestion) jumpToQuestion.value = "";
  applyFilters();
}

function handleScroll() {
  if (!backToTopBtn) return;

  if (window.scrollY > 300) {
    backToTopBtn.classList.add("show");
  } else {
    backToTopBtn.classList.remove("show");
  }
}

function scrollToTop() {
  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
}

function buildOptions(item) {
  const options = [
    { label: "A", text: item.option1 },
    { label: "B", text: item.option2 },
    { label: "C", text: item.option3 },
    { label: "D", text: item.option4 }
  ];

  return options
    .filter(opt => opt.text && String(opt.text).trim() !== "")
    .map(opt => `
      <div class="option ${String(item.correctOptionLabel || "").toUpperCase() === opt.label ? "correct" : ""}">
        <strong>${opt.label}.</strong> ${safe(opt.text)}
      </div>
    `)
    .join("");
}

function getCorrectOptionText(item) {
  const key = String(item.correctOptionLabel || "").toLowerCase();

  if (key === "a") return item.option1 || "";
  if (key === "b") return item.option2 || "";
  if (key === "c") return item.option3 || "";
  if (key === "d") return item.option4 || "";

  return "";
}

function safe(value) {
  if (value === null || value === undefined) return "";
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}