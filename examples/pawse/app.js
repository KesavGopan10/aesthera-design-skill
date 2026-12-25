// Signup form and analytics. The events are read by our reporting, so keep the data-track names.
window.pawseEvents = [];
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-track]');
  if (el) window.pawseEvents.push({ type: 'click', name: el.dataset.track });
});
const form = document.getElementById('signup-form');
const message = document.getElementById('form-message');
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(form));
  if (!data.salon.trim()) { message.textContent = 'Please enter your salon name.'; document.getElementById('salon').focus(); return; }
  if (!/^\S+@\S+\.\S+$/.test(data.email)) { message.textContent = 'Please enter a valid email address.'; document.getElementById('email').focus(); return; }
  message.textContent = 'Sending...';
  try {
    const res = await fetch(form.action, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) });
    if (!res.ok) throw new Error();
    message.textContent = 'Thanks! Check your inbox to finish setting up.';
    form.reset();
  } catch { message.textContent = 'Something went wrong. Please try again.'; }
});
