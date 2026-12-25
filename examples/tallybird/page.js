// Two small jobs. The page is complete without this file.

// 1. Price per client
const slider = document.querySelector('.slider');
const clients = document.querySelector('#clients');
const cost = document.querySelector('#cost output');

// £1.45, or 73p when it is under a pound; "about" when it does not divide exactly
function share(n) {
  const pence = 2900 / n;
  const whole = Math.round(pence);
  const sum = whole < 100 ? `${whole}p` : `£${(whole / 100).toFixed(2)}`;
  return pence === whole ? sum : `about ${sum}`;
}

function showCost() {
  const n = Number(clients.value);
  cost.textContent = n <= 3
    ? `With ${n} client${n === 1 ? '' : 's'}, it is free.`
    : `With ${n} clients, that is ${share(n)} for each one.`;
}
slider.hidden = false;
clients.addEventListener('input', showCost);
showCost();

// 2. Until the form has a sign-up address, say so instead of losing the visitor's email
const form = document.querySelector('form[data-unconnected]');
form?.addEventListener('submit', (event) => {
  event.preventDefault();
  form.querySelector('.status').textContent =
    'This form is not connected yet, so nothing was sent. Its sign-up address goes in index.html.';
});
