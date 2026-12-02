(function() {
    function hideGuide() {
        var guide = document.getElementById('academy-starter-guide');
        if (guide) {
            guide.classList.add('dismissed');
            guide.setAttribute('hidden', '');
            guide.style.setProperty('display', 'none', 'important');
        }
        try { localStorage.setItem('naruto_academy_guide_dismissed', 'true'); } catch (e) {}
    }
    window.dismissAcademyGuide = hideGuide;

    // A broken avatar falls back to the default picture; a broken border frame is hidden.
    var avatar = document.getElementById('player-avatar-img');
    if (avatar) avatar.addEventListener('error', function onAvatarError() {
        avatar.removeEventListener('error', onAvatarError);
        avatar.src = 'found-remaster.png';
    });
    var border = document.getElementById('player-avatar-border-overlay');
    if (border) border.addEventListener('error', function () { border.style.display = 'none'; });
    document.addEventListener('DOMContentLoaded', function() {
        var btn = document.querySelector('.academy-guide-dismiss-btn');
        if (btn) btn.addEventListener('click', hideGuide);
        try {
            var dismissed = localStorage.getItem('naruto_academy_guide_dismissed');
            var guide = document.getElementById('academy-starter-guide');
            if (dismissed && guide) {
                guide.classList.add('dismissed');
                guide.setAttribute('hidden', '');
                guide.style.setProperty('display', 'none', 'important');
            } else if (guide) {
                guide.classList.remove('dismissed');
                guide.removeAttribute('hidden');
                guide.style.setProperty('display', 'flex', 'important');
            }
        } catch (e) {}
    });
})();
