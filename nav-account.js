// Site nav account state: mirrors the login state into the top nav, and fills profile
// breadcrumbs. The account button itself is turned into a link to the Home account panel by
// nav.js, so there is no dropdown to open here; the hidden menu only holds the auth form that
// site.js reads.
(function () {
  var navGuest = document.getElementById('ca-nav-guest');
  var navUser = document.getElementById('ca-nav-user');
  var navUsername = document.getElementById('ca-nav-username');
  var accountPanel = document.getElementById('account-panel');
  var accountUsername = document.getElementById('account-username');

  function syncNav() {
    var loggedIn = accountPanel && !accountPanel.hidden;
    if (navGuest) navGuest.hidden = loggedIn;
    if (navUser) navUser.hidden = !loggedIn;
    if (loggedIn && navUsername && accountUsername) {
      navUsername.textContent = accountUsername.textContent || '';
    }
  }
  if (accountPanel) {
    new MutationObserver(syncNav).observe(accountPanel, { attributes: true, attributeFilter: ['hidden', 'style'] });
  }
  syncNav();

  // Profile pages show the viewed player's or clan's name in the breadcrumb.
  [
    { crumb: 'profile-crumb-current', source: 'profile-username', fallback: 'Player' },
    { crumb: 'clan-profile-crumb-current', source: 'clan-profile-name', fallback: 'Clan' },
  ].forEach(function (pair) {
    var crumb = document.getElementById(pair.crumb);
    var source = document.getElementById(pair.source);
    if (!crumb || !source) return;
    function syncCrumb() { crumb.textContent = source.textContent || pair.fallback; }
    syncCrumb();
    new MutationObserver(syncCrumb).observe(source, { childList: true, characterData: true, subtree: true });
  });

})();
