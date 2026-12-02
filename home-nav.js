(function () {
  var navGuest = document.getElementById('ca-nav-guest');
  var navUser = document.getElementById('ca-nav-user');
  var navUsername = document.getElementById('ca-nav-username');
  var accountPanel = document.getElementById('account-panel');
  var guestView = document.getElementById('guest-auth-view');
  var accountUsername = document.getElementById('account-username');

  function syncNav() {
    var loggedIn = accountPanel && !accountPanel.hidden;
    if (navGuest) navGuest.hidden = loggedIn;
    if (navUser) navUser.hidden = !loggedIn;
    if (loggedIn && navUsername && accountUsername) {
      navUsername.textContent = accountUsername.textContent || '';
    }
  }

  // Observe the account panel's hidden attribute
  if (accountPanel) {
    var observer = new MutationObserver(syncNav);
    observer.observe(accountPanel, { attributes: true, attributeFilter: ['hidden', 'style'] });
  }

  syncNav();
})();

document.addEventListener('DOMContentLoaded', function () {
  var authPanel = document.getElementById('auth-panel');
  var authForm = document.getElementById('auth-form');
  var authToggle = document.getElementById('auth-toggle');
  var loginLink = document.getElementById('ca-nav-login-link');
  var registerLink = document.getElementById('ca-nav-register-link');
  if (!authPanel || !authForm) { return; }

  function isRegisterModeActive() {
    return Boolean(authToggle && authToggle.textContent.indexOf('Already registered') !== -1);
  }
  function focusUsername() {
    var usernameInput = authForm.elements.username;
    if (usernameInput) { usernameInput.focus(); }
  }
  function goToAuthPanel(wantRegister) {
    if (wantRegister && authToggle && !isRegisterModeActive()) {
      authToggle.click();
    } else if (!wantRegister && authToggle && isRegisterModeActive()) {
      authToggle.click();
    }
    authPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
    focusUsername();
  }

  if (loginLink) {
    loginLink.addEventListener('click', function (e) {
      e.preventDefault();
      goToAuthPanel(false);
    });
  }
  if (registerLink) {
    registerLink.addEventListener('click', function (e) {
      e.preventDefault();
      goToAuthPanel(true);
    });
  }

  // Arriving here from another page's nav (index.html?authMode=register#auth-panel).
  var wantsRegister = false;
  try {
    wantsRegister = new URLSearchParams(window.location.search).get('authMode') === 'register';
  } catch (e) { wantsRegister = false; }
  if (wantsRegister || window.location.hash === '#auth-panel') {
    goToAuthPanel(wantsRegister);
  }
});
