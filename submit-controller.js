(function exposeSubmitController(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.XPointSubmit = api;
}(typeof globalThis !== 'undefined' ? globalThis : window, function createApi() {
  const idleButtonHtml = 'ثبت درخواست <span>✓</span>';
  const newRequestButtonHtml = 'ثبت درخواست جدید <span>↻</span>';

  function createSubmitController({
    form,
    submitButton,
    statusBox,
    validate,
    buildBody,
    fetchImpl,
    onSuccess,
    onReset
  }) {
    let submitting = false;
    let completed = false;

    function showIdleButton() {
      submitButton.disabled = false;
      submitButton.innerHTML = idleButtonHtml;
    }

    function resetForNewRequest() {
      completed = false;
      onReset();
      statusBox.className = 'status';
      statusBox.textContent = '';
      showIdleButton();
    }

    async function handleSubmit(event) {
      event.preventDefault();

      if (completed) {
        resetForNewRequest();
        return;
      }
      if (submitting || !validate()) return;

      submitting = true;
      submitButton.disabled = true;
      submitButton.textContent = 'در حال ارسال…';
      statusBox.className = 'status';
      statusBox.textContent = '';

      try {
        const response = await fetchImpl('/api/applications', { method: 'POST', body: buildBody(form) });
        let result = {};
        try {
          result = await response.json();
        } catch {
          result = {};
        }
        if (!response.ok) throw new Error(result.message || 'ارسال درخواست انجام نشد. دوباره تلاش کنید.');

        const message = result.message || 'درخواست شما با موفقیت ثبت شد.';
        statusBox.className = 'status success';
        statusBox.textContent = result.requestId ? `${message} کد پیگیری: ${result.requestId}` : message;
        completed = true;
        onSuccess();
        submitButton.disabled = false;
        submitButton.innerHTML = newRequestButtonHtml;
      } catch (error) {
        completed = false;
        statusBox.className = 'status error';
        statusBox.textContent = error?.message || 'ارسال درخواست انجام نشد. دوباره تلاش کنید.';
        showIdleButton();
      } finally {
        submitting = false;
      }
    }

    return {
      handleSubmit,
      getState: () => ({ submitting, completed })
    };
  }

  return { createSubmitController };
}));
