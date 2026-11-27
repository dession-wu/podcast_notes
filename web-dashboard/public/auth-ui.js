document.querySelectorAll('[data-password-toggle]').forEach(button => {
  button.addEventListener('click', () => {
    const input = document.getElementById(button.dataset.passwordToggle);
    const show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    button.textContent = show ? '隐藏密码' : '显示密码';
    button.setAttribute('aria-pressed', String(show));
  });
});
document.querySelectorAll('form[data-auth-form]').forEach(form => {
  form.addEventListener('submit', event => {
    const password = form.querySelector('[name=password]');
    const confirmation = form.querySelector('[name=confirmation]');
    if (confirmation && password.value !== confirmation.value) {
      event.preventDefault();
      confirmation.setCustomValidity('两次输入的密码不一致。');
      confirmation.reportValidity();
      return;
    }
    if (form.dataset.busy) { event.preventDefault(); return; }
    form.dataset.busy = 'true';
    const button = form.querySelector('[type=submit]');
    button.disabled = true; button.setAttribute('aria-busy', 'true'); button.textContent = '正在处理…';
  });
  form.querySelector('[name=confirmation]')?.addEventListener('input', event => event.target.setCustomValidity(''));
  form.querySelector('[name=password]')?.addEventListener('input', () => form.querySelector('[name=confirmation]')?.setCustomValidity(''));
});
window.addEventListener('pageshow', () => {
  document.querySelectorAll('form[data-auth-form]').forEach(form => {
    delete form.dataset.busy;
    const button = form.querySelector('[type=submit]');
    button.disabled = false; button.removeAttribute('aria-busy'); button.textContent = button.dataset.label;
  });
});
