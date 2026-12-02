const form = document.querySelector('#career-form');
const panels = [...document.querySelectorAll('.panel')];
const steps = [...document.querySelectorAll('.step')];
const nextButton = document.querySelector('#next');
const prevButton = document.querySelector('#prev');
const submitButton = document.querySelector('#submit');
const statusBox = document.querySelector('#status');
const resumeInput = document.querySelector('#resume');
const fileLabel = document.querySelector('#file-label');
const dropzone = document.querySelector('#dropzone');
const experienceList = document.querySelector('#experience-list');
const experienceTemplate = document.querySelector('#experience-template');
const addExperienceButton = document.querySelector('#add-experience');
const salaryDisplayInput = document.querySelector('#expected-salary-display');
const salaryValueInput = document.querySelector('#expected-salary');
let currentStep = 0;

const jalaliMonthNames = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'];

function currentJalaliYear() {
  try {
    const parts = new Intl.DateTimeFormat('en-US-u-ca-persian', { year: 'numeric' }).formatToParts(new Date());
    return Number(parts.find((part) => part.type === 'year')?.value) || 1405;
  } catch {
    return 1405;
  }
}

function isJalaliLeapYear(year) {
  return [1, 5, 9, 13, 17, 22, 26, 30].includes(Number(year) % 33);
}

function jalaliDaysInMonth(year, month) {
  const numericMonth = Number(month);
  if (numericMonth <= 6) return 31;
  if (numericMonth <= 11) return 30;
  return isJalaliLeapYear(year) ? 30 : 29;
}

function fillSelect(select, values, placeholder) {
  select.innerHTML = `<option value="">${placeholder}</option>` + values.map(({ value, label }) => `<option value="${value}">${label}</option>`).join('');
}

function initJalaliDatePicker(root) {
  if (!root || root.dataset.ready === 'true') return;
  root.dataset.ready = 'true';

  const yearSelect = root.querySelector('.jalali-year');
  const monthSelect = root.querySelector('.jalali-month');
  const daySelect = root.querySelector('.jalali-day');
  const hiddenInput = root.querySelector('.jalali-value');
  const maxYear = Number(root.dataset.maxYear || currentJalaliYear());
  const minYear = Number(root.dataset.minYear || maxYear - 80);
  const required = root.dataset.required === 'true';

  fillSelect(yearSelect, Array.from({ length: maxYear - minYear + 1 }, (_, index) => {
    const value = maxYear - index;
    return { value, label: value };
  }), 'سال');
  fillSelect(monthSelect, jalaliMonthNames.map((label, index) => ({ value: index + 1, label })), 'ماه');
  fillSelect(daySelect, Array.from({ length: 31 }, (_, index) => ({ value: index + 1, label: index + 1 })), 'روز');

  if (required) [yearSelect, monthSelect, daySelect].forEach((select) => { select.required = true; });

  function syncDate() {
    const year = yearSelect.value;
    const month = monthSelect.value;
    const selectedDay = daySelect.value;
    const maxDays = month ? jalaliDaysInMonth(year || maxYear, month) : 31;
    const dayValue = Number(selectedDay) <= maxDays ? selectedDay : '';
    fillSelect(daySelect, Array.from({ length: maxDays }, (_, index) => ({ value: index + 1, label: index + 1 })), 'روز');
    daySelect.value = dayValue;

    const day = daySelect.value;
    const values = [year, month, day];
    const anySelected = values.some(Boolean);
    const complete = values.every(Boolean);
    const partialError = anySelected && !complete ? 'تاریخ را کامل انتخاب کنید.' : '';
    [yearSelect, monthSelect, daySelect].forEach((select) => select.setCustomValidity(partialError));
    hiddenInput.value = complete ? `${year}/${String(month).padStart(2, '0')}/${String(day).padStart(2, '0')}` : '';
  }

  [yearSelect, monthSelect, daySelect].forEach((select) => select.addEventListener('change', syncDate));
  syncDate();
}

function initJalaliDatePickers(scope = document) {
  scope.querySelectorAll('.jalali-date').forEach(initJalaliDatePicker);
}

function renumberExperiences() {
  const cards = [...experienceList.querySelectorAll('.experience-card')];
  cards.forEach((card, index) => {
    card.querySelector('.experience-index').textContent = String(index + 1).padStart(2, '0');
    card.querySelector('.remove-experience').hidden = cards.length === 1;
  });
}

function addExperience() {
  const fragment = experienceTemplate.content.cloneNode(true);
  const card = fragment.querySelector('.experience-card');
  card.querySelector('.remove-experience').addEventListener('click', () => {
    card.remove();
    renumberExperiences();
  });
  experienceList.appendChild(fragment);
  initJalaliDatePickers(card);
  renumberExperiences();
  return card;
}

function toEnglishDigits(value) {
  return String(value).replace(/[۰-۹]/g, (digit) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(digit));
}


function formatIntegerWithThousands(value) {
  const digits = toEnglishDigits(value).replace(/\D/g, '');
  if (!digits) return '';
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

function syncExpectedSalary() {
  const digits = toEnglishDigits(salaryDisplayInput.value).replace(/\D/g, '');
  salaryDisplayInput.value = formatIntegerWithThousands(digits);
  salaryValueInput.value = digits;
}

function render() {
  panels.forEach((panel, index) => panel.classList.toggle('active', index === currentStep));
  steps.forEach((step, index) => {
    step.classList.toggle('active', index === currentStep);
    step.classList.toggle('done', index < currentStep);
  });
  prevButton.hidden = false;
  prevButton.disabled = currentStep === 0;
  nextButton.hidden = currentStep === panels.length - 1;
  submitButton.hidden = currentStep !== panels.length - 1;
  if (currentStep === panels.length - 1) fillReview();
  statusBox.className = 'status';
  statusBox.textContent = '';
  document.querySelector('.form-card').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function fieldsInCurrentPanel() {
  return [...panels[currentStep].querySelectorAll('input, select, textarea')];
}

function validatePanel() {
  const fields = fieldsInCurrentPanel();
  let valid = true;
  const radioNames = new Set();
  fields.forEach((field) => {
    if (field.type === 'radio') {
      if (radioNames.has(field.name)) return;
      radioNames.add(field.name);
      const groupValid = !field.required || panels[currentStep].querySelector(`input[name="${field.name}"]:checked`);
      valid = Boolean(groupValid) && valid;
      return;
    }
    if (['nationalId', 'mobile'].includes(field.name)) field.value = toEnglishDigits(field.value);
    const fieldValid = field.checkValidity();
    field.classList.toggle('invalid', !fieldValid);
    valid = fieldValid && valid;
  });
  if (!valid) {
    statusBox.className = 'status error';
    statusBox.textContent = 'لطفاً فیلدهای ضروری این مرحله را کامل و صحیح وارد کنید.';
    fields.find((field) => !field.checkValidity())?.focus();
  }
  return valid;
}

function fillReview() {
  const data = new FormData(form);
  const items = [['نام و نام خانوادگی', data.get('fullName')], ['شماره موبایل', data.get('mobile')], ['موقعیت شغلی', data.get('desiredRole')], ['آخرین مدرک', data.get('degree')]];
  const review = document.querySelector('#review');
  const cards = items.map(([label, value]) => {
    const card = document.createElement('div');
    const title = document.createElement('b');
    const content = document.createElement('span');
    card.className = 'review-item';
    title.textContent = label;
    content.textContent = value || '—';
    card.append(title, content);
    return card;
  });
  review.replaceChildren(...cards);
}

nextButton.addEventListener('click', () => {
  if (validatePanel()) { currentStep += 1; render(); }
});
prevButton.addEventListener('click', () => { if (currentStep > 0) { currentStep -= 1; render(); } });
steps.forEach((step, index) => step.addEventListener('click', () => {
  if (index < currentStep || (index === currentStep + 1 && validatePanel())) { currentStep = index; render(); }
}));

['input', 'change'].forEach((name) => form.addEventListener(name, (event) => event.target.classList.remove('invalid')));
salaryDisplayInput.addEventListener('input', syncExpectedSalary);
syncExpectedSalary();
resumeInput.addEventListener('change', () => {
  const file = resumeInput.files[0];
  fileLabel.textContent = file ? file.name : 'فایل را انتخاب کنید یا اینجا بکشید';
});
addExperienceButton.addEventListener('click', () => {
  const card = addExperience();
  card.querySelector('input')?.focus();
});
['dragenter', 'dragover'].forEach((name) => dropzone.addEventListener(name, (event) => { event.preventDefault(); dropzone.classList.add('dragging'); }));
['dragleave', 'drop'].forEach((name) => dropzone.addEventListener(name, (event) => { event.preventDefault(); dropzone.classList.remove('dragging'); }));
dropzone.addEventListener('drop', (event) => {
  if (event.dataTransfer.files.length) {
    const transfer = new DataTransfer();
    transfer.items.add(event.dataTransfer.files[0]);
    resumeInput.files = transfer.files;
    resumeInput.dispatchEvent(new Event('change'));
  }
});

function lockSubmittedForm() {
  form.querySelectorAll('input, select, textarea, button').forEach((element) => { element.disabled = true; });
}

function resetApplicationForm() {
  form.reset();
  form.querySelectorAll('input, select, textarea, button').forEach((element) => { element.disabled = false; });
  experienceList.replaceChildren();
  addExperience();
  currentStep = 0;
  fileLabel.textContent = 'فایل را انتخاب کنید یا اینجا بکشید';
  syncExpectedSalary();
  render();
  form.querySelector('input:not([type="hidden"])')?.focus();
}

const submitController = window.XPointSubmit.createSubmitController({
  form,
  submitButton,
  statusBox,
  validate: validatePanel,
  buildBody: (targetForm) => new FormData(targetForm),
  fetchImpl: (path, options) => fetch(new URL(path, 'https://cv.apps.xpoint.ir'), {
    ...options,
    credentials: 'omit',
    redirect: 'error'
  }),
  onSuccess: lockSubmittedForm,
  onReset: resetApplicationForm
});

form.addEventListener('submit', submitController.handleSubmit);

initJalaliDatePickers();
addExperience();
render();
