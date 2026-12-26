// Page behaviour that doesn't need 3D. The scene is loaded after the text is on screen.
const $ = id => document.getElementById(id);
const name = $('signname');
let scene;

for (const a of document.querySelectorAll('[data-need]'))
  a.addEventListener('click', () => { $('qneed').value = a.dataset.need; });

$('quote').addEventListener('submit', async e => {
  e.preventDefault();
  const form = e.target, status = $('qstatus'), button = form.querySelector('button');
  if (!/(^|\.)bosatek\.com$/.test(location.hostname)) { status.textContent = 'This is a preview, so nothing was sent.'; return; }
  const data = new FormData(form), contact = data.get('contact');
  if (contact.includes('@')) data.set('_replyto', contact); // lets you hit Reply in your inbox
  button.disabled = true; status.textContent = 'Sending your message.';
  try {
    const res = await fetch(form.action, { method: 'POST', body: data, headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error(res.status);
    form.reset(); status.textContent = "Message sent. We'll get back to you soon.";
  } catch {
    status.textContent = "Your message didn't go through. Text (515) 468-2767 or email hello@bosatek.com instead.";
  }
  button.disabled = false;
});

if (name) {
  function setName() {
    const typed = name.value.trim();
    for (const el of document.querySelectorAll('.bizname')) {
      el.dataset.empty ??= el.textContent;
      el.textContent = typed || el.dataset.empty;
    }
    if (!$('qbiz').dataset.touched) $('qbiz').value = typed;
    scene?.setName(typed || 'Your business');
  }
  name.addEventListener('input', setName);
  $('qbiz').addEventListener('input', () => { $('qbiz').dataset.touched = 1; });
  $('signform').addEventListener('submit', e => {
    e.preventDefault();
    name.blur(); // closes the phone keyboard so the build is visible
    scrollTo({ top: $('story').offsetTop + $('s1').offsetTop + innerHeight * 0.12 });
  });

  function useStills() {
    document.documentElement.classList.add('still');
    for (let i = 1; i <= 6; i++) {
      const img = new Image(780, 780);
      img.loading = 'lazy'; img.alt = ''; img.src = `stills/${i}.webp`;
      $('s' + i).prepend(img);
    }
  }

  if (navigator.connection?.saveData) useStills();
  else import('./scene.js?2')
    .then(async m => { scene = await m.start(); setName(); })
    .catch(err => { console.warn('3D unavailable, using still pictures', err); useStills(); });
}
