/*
 * Demo sign-in for the Sesame mockup.
 *
 * This is not real authentication. The demo credentials are in this file and
 * "signed in" is only a flag in browser storage. It exists so clicking through
 * the mockup feels like using the app.
 *
 * Demo account: ari (or ari@vhumanstudios.com) / opensesame26, filled in on the sign-in page
 */
(function () {
  var USERNAMES = ['ari', 'ari@vhumanstudios.com']; // username or work email
  var PASSWORD = 'opensesame26'; // 12 characters with a number, like the create-account rule
  var KEY = 'sesame-demo-signed-in';
  var PUBLIC_PAGES = ['index.html', 'register.html', 'forgot-password.html', 'logout.html'];

  var page = location.pathname.split('/').pop() || 'index.html';

  function isSignedIn() {
    return sessionStorage.getItem(KEY) === 'yes' || localStorage.getItem(KEY) === 'yes';
  }

  // "Keep me signed in" survives closing the browser; otherwise it lasts for the tab.
  function signIn(remember) {
    (remember ? localStorage : sessionStorage).setItem(KEY, 'yes');
  }

  function signOut() {
    sessionStorage.removeItem(KEY);
    localStorage.removeItem(KEY);
  }

  // After signing in, return to the page that sent you to sign-in, if it's an app page.
  function nextPage() {
    var next = new URLSearchParams(location.search).get('next') || '';
    var isAppPage = /^[a-z-]+\.html$/.test(next) && PUBLIC_PAGES.indexOf(next) === -1;
    return isAppPage ? next : 'dashboard.html';
  }

  function redirect(url) {
    document.documentElement.style.visibility = 'hidden'; // no flash of the page we're leaving
    location.replace(url);
  }

  if (page === 'logout.html') signOut();

  if (PUBLIC_PAGES.indexOf(page) === -1 && !isSignedIn()) {
    redirect('index.html?next=' + encodeURIComponent(page));
    return;
  }
  if (page === 'index.html' && isSignedIn()) {
    redirect(nextPage());
    return;
  }

  document.addEventListener('DOMContentLoaded', function () {
    if (page === 'index.html') wireSignIn();
    if (page === 'register.html') wireRegister();
  });

  function wireSignIn() {
    var form = document.getElementById('signin-form');
    var error = document.getElementById('signin-error');
    var password = form.elements.password;

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var username = form.elements.username.value.trim().toLowerCase();
      if (USERNAMES.indexOf(username) !== -1 && password.value === PASSWORD) {
        signIn(form.elements.remember.checked);
        location.replace(nextPage());
      } else {
        error.hidden = false;
        password.value = '';
        password.focus();
      }
    });

    document.getElementById('sso').addEventListener('click', function (event) {
      event.preventDefault();
      signIn(false);
      location.replace(nextPage());
    });
  }

  // Finishing account setup signs you straight in.
  function wireRegister() {
    document.getElementById('register-form').addEventListener('submit', function (event) {
      event.preventDefault();
      signIn(false);
      location.replace('dashboard.html');
    });
  }
})();
