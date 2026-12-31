// Free book signup form, shared by the homepage and /book.html.
(function () {
  var form = document.getElementById('signup-form');
  if (!form) return;
  var errorsEl = form.querySelector('[data-element="errors"]');
  var submitBtn = form.querySelector('[data-element="submit"]');
  var submitLabel = submitBtn.textContent;
  var genericError = "Something went wrong. Please try again, or email hello@teracopia.com and I'll send it to you directly.";
  var newSignupMessage = "You're in! Your book is ready to download now, and a copy is on its way to your inbox (check your spam folder, just in case).";
  var alreadySignedUpMessage = "Looks like you're already on the list! The full book is free now, so go ahead and download your copy here.";

  function showErrors(messages) {
    errorsEl.innerHTML = '';
    messages.forEach(function (msg) {
      var li = document.createElement('li');
      li.textContent = msg;
      errorsEl.appendChild(li);
    });
    submitBtn.disabled = false;
    submitBtn.textContent = submitLabel;
  }

  // Checked before submitting, so it reflects whether this email was
  // already on the list BEFORE this submission (not after) — used only to
  // pick which confirmation message to show. Never blocks the real signup:
  // any failure here (network error, endpoint down, etc.) just falls back
  // to treating them as a new signup.
  function checkAlreadySubscribed(email) {
    if (!email) return Promise.resolve(false);
    return fetch('/check-subscriber?email=' + encodeURIComponent(email))
      .then(function (res) { return res.ok ? res.json() : {}; })
      .then(function (data) { return !!(data && data.alreadySubscribed); })
      .catch(function () { return false; });
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    errorsEl.innerHTML = '';
    submitBtn.disabled = true;
    submitBtn.textContent = 'Sending...';

    var emailInput = form.querySelector('input[name="fields[email]"]');
    var email = emailInput ? emailInput.value : '';

    var nameInput = form.querySelector('input[name="fields[name]"]');
    var honeypotInput = form.querySelector('input[name="website"]');

    var utm = null;
    try { utm = JSON.parse(localStorage.getItem('teracopia_utm') || 'null'); } catch (e) {}

    checkAlreadySubscribed(email).then(function (alreadySubscribed) {
      return fetch('/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: nameInput ? nameInput.value : '',
          email: email,
          website: honeypotInput ? honeypotInput.value : '',
          utm_source: utm ? utm.source : '',
          utm_medium: utm ? utm.medium : '',
          utm_campaign: utm ? utm.campaign : ''
        })
      })
        .then(function (res) { return res.json().catch(function () { return {}; }); })
        .then(function (data) {
          if (data && data.success) {
            var message = alreadySubscribed ? alreadySignedUpMessage : newSignupMessage;
            var box = document.createElement('div');
            box.setAttribute('data-element', 'success');
            box.setAttribute('role', 'status');
            var text = document.createElement('p');
            text.style.margin = '0 0 20px';
            text.textContent = message;
            var link = document.createElement('a');
            link.className = 'btn btn-primary';
            link.href = '/download/free-book';
            link.textContent = 'Download the\u00A0Book';
            box.appendChild(text);
            box.appendChild(link);
            form.replaceWith(box);
          } else {
            showErrors([(data && data.message) ? data.message : genericError]);
          }
        });
    }).catch(function () { showErrors([genericError]); });
  });
})();
