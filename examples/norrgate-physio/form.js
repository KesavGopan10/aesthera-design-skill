// Sends the booking form without leaving the page, and says plainly what happened.
// With scripts switched off, the browser sends the form to the same address by itself.
(function () {
  const form = document.getElementById('booking');
  const button = form.querySelector('button');
  const failed = document.getElementById('failed');
  const sent = document.getElementById('sent');
  const words = button.textContent;
  const number = document.querySelector('.number');
  let busy = false;

  form.noValidate = true; // the messages below are clearer than the browser's own

  function problem(id, text) {
    const input = document.getElementById(id);
    document.getElementById(id + '-error').textContent = text;
    if (text) input.setAttribute('aria-invalid', 'true');
    else input.removeAttribute('aria-invalid');
    return text ? input : null;
  }

  function check() {
    const name = form.elements.name.value.trim();
    const phone = form.elements.phone.value.trim();
    const email = form.elements.email.value.trim();
    const digits = phone.replace(/\D/g, '').length;

    let phoneText = '';
    if (!phone && !email) phoneText = 'Please give us a phone number or an email address, so that we can reply.';
    else if (phone && digits < 10) phoneText = 'This number looks too short. Please check it.';

    const emailText = email && !/^\S+@\S+\.\S+$/.test(email)
      ? 'This does not look like a full email address, such as name@example.com.' : '';

    return [
      problem('name', name ? '' : 'Please tell us your name.'),
      problem('phone', phoneText),
      problem('email', emailText)
    ].find(Boolean);
  }

  function showFailed(why) {
    failed.replaceChildren();
    const first = document.createElement('p');
    const second = document.createElement('p');
    const link = document.createElement('a');
    first.textContent = why;
    link.href = number.getAttribute('href');
    link.textContent = number.textContent;
    link.className = 'keep';
    second.append('What you wrote is still here. You can try again, or ring us on ', link, '.');
    failed.append(first, second);
  }

  function wait(on) {
    busy = on;
    button.textContent = on ? 'Sending' : words;
    if (on) button.setAttribute('aria-disabled', 'true');
    else button.removeAttribute('aria-disabled');
  }

  // Once a message has appeared, it goes away as soon as the answer is right.
  form.addEventListener('input', function () {
    if (form.querySelector('[aria-invalid]')) check();
  });

  form.addEventListener('submit', async function (event) {
    event.preventDefault();
    if (busy) return;
    failed.replaceChildren();

    const wrong = check();
    if (wrong) { wrong.focus(); return; }

    const address = form.getAttribute('action');
    if (!address) { showFailed('Your message was not sent: this form is not connected yet.'); return; }

    wait(true);
    try {
      const reply = await fetch(address, {
        method: 'POST',
        body: new FormData(form),
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(20000)
      });
      if (!reply.ok) throw new Error('status ' + reply.status);
      document.getElementById('form-part').hidden = true;
      sent.hidden = false;
      sent.focus();
    } catch (error) {
      showFailed('Sorry, your message was not sent.');
    }
    wait(false);
  });
})();
