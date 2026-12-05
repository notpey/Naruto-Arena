document.addEventListener('DOMContentLoaded', async () => {
    const protectedPage = /\/(selection|ingame)\.html$/.test(location.pathname);
    const verifiedUser = protectedPage ? await window.ArenaSession.ready : null;
    if (protectedPage && !verifiedUser) return;
    initBugReporter();
    const pageName = window.location.pathname.split('/').pop().toLowerCase();
    const shouldUseCustomCursor = pageName === 'ingame.html' || pageName === 'selection.html';
    const shouldUseGameClickSound = shouldUseCustomCursor;
    if (shouldUseCustomCursor) {
        document.body.classList.add('custom-game-cursor');
        const setPressedCursor = () => document.body.classList.add('cursor-clicking');
        const clearPressedCursor = () => document.body.classList.remove('cursor-clicking');
        document.addEventListener('mousedown', setPressedCursor);
        document.addEventListener('mouseup', clearPressedCursor);
        document.addEventListener('mouseleave', clearPressedCursor);
        window.addEventListener('blur', clearPressedCursor);
    }
    const SOUND_SETTINGS_STORAGE_KEY = 'narutoSoundSettings';
    const soundVolumeInput =
        document.querySelector('.sound-volume') || document.querySelector('.ingame-sound-volume');
    const soundToggleButton = document.getElementById('ingame-sound-toggle');
    const soundManager = (() => {
        // Three channels: `volume` is master; `music` and `effects` are each a share of master.
        const defaultSettings = {
            volume: 0.7,
            music: 0.5,
            effects: 1,
        };
        const CHANNELS = ['volume', 'music', 'effects'];
        const clampVolume = (value, fallback = defaultSettings.volume) => {
            const numeric = Number(value);
            if (!Number.isFinite(numeric)) return fallback;
            return Math.min(1, Math.max(0, numeric));
        };
        const readSettings = () => {
            try {
                const raw = window.ArenaSession.storage.getItem(SOUND_SETTINGS_STORAGE_KEY);
                if (!raw) return { ...defaultSettings };
                const parsed = JSON.parse(raw);
                return Object.fromEntries(CHANNELS.map((channel) =>
                    [channel, clampVolume(parsed?.[channel], defaultSettings[channel])]));
            } catch (error) {
                return { ...defaultSettings };
            }
        };
        let settings = readSettings();
        let lastAudibleVolume = settings.volume > 0 ? settings.volume : defaultSettings.volume;
        const lastAudible = Object.fromEntries(CHANNELS.map((channel) =>
            [channel, settings[channel] > 0 ? settings[channel] : defaultSettings[channel]]));
        const changeListeners = [];
        const notifyChange = () => {
            changeListeners.forEach((listener) => {
                try {
                    listener({ ...settings });
                } catch (error) {
                    // A broken listener must not stop sound.
                }
            });
        };
        const syncUi = () => {
            if (soundVolumeInput) {
                soundVolumeInput.value = String(Math.round(settings.volume * 100));
            }
            if (soundToggleButton) {
                const muted = settings.volume === 0;
                soundToggleButton.dataset.muted = String(muted);
                soundToggleButton.setAttribute('aria-pressed', String(muted));
                soundToggleButton.setAttribute('aria-label', muted ? 'Unmute sound' : 'Mute sound');
                soundToggleButton.title = muted ? 'Unmute sound' : 'Mute sound';
            }
        };
        const persist = () => {
            try {
                window.ArenaSession.storage.setItem(SOUND_SETTINGS_STORAGE_KEY, JSON.stringify(settings));
            } catch (error) {
                // Ignore storage failures.
            }
        };
        syncUi();
        if (soundVolumeInput) {
            soundVolumeInput.addEventListener('input', (event) => {
                settings = {
                    ...settings,
                    volume: clampVolume((event.target?.value || 0) / 100),
                };
                if (settings.volume > 0) lastAudibleVolume = settings.volume;
                persist();
                syncUi();
                notifyChange();
            });
        }
        soundToggleButton?.addEventListener('click', () => {
            if (settings.volume > 0) {
                lastAudibleVolume = settings.volume;
                settings = { ...settings, volume: 0 };
            } else {
                settings = { ...settings, volume: lastAudibleVolume };
            }
            persist();
            syncUi();
            notifyChange();
        });
        // For settings screens: read, set or mute a channel; everything persists here, in one place.
        const setChannel = (channel, value) => {
            if (!CHANNELS.includes(channel)) return;
            settings = { ...settings, [channel]: clampVolume(value, defaultSettings[channel]) };
            if (settings[channel] > 0) lastAudible[channel] = settings[channel];
            if (channel === 'volume' && settings.volume > 0) lastAudibleVolume = settings.volume;
            persist();
            syncUi();
            notifyChange();
        };
        window.ArenaSound = {
            getSettings: () => ({ ...settings }),
            setChannel,
            toggleMute: (channel) => {
                if (!CHANNELS.includes(channel)) return;
                if (settings[channel] > 0) {
                    lastAudible[channel] = settings[channel];
                    setChannel(channel, 0);
                } else {
                    setChannel(channel, channel === 'volume' ? lastAudibleVolume : lastAudible[channel]);
                }
            },
            onChange: (listener) => {
                if (typeof listener === 'function') changeListeners.push(listener);
            },
        };
        // Page scripts load before this point (it waits on the session), so tell them it's ready.
        document.dispatchEvent(new CustomEvent('arena:sound-ready'));

        // Background music: the Naruto main theme, streamed from archive.org (not stored here).
        // It follows the volume slider and mute button at a softer level than sound effects,
        // starts on the first click or key press (browsers block sound before that), and
        // resumes where it left off when moving between the hub and a battle.
        const MUSIC_SRC = 'https://archive.org/download/tvtunes_8670/Naruto%20-%20Main%20Theme.mp3';
        // Music sits under effects: at the default 50% music level it plays at 0.35 of master.
        const MUSIC_VOLUME_SCALE = 0.7;
        const MUSIC_POSITION_KEY = 'narutoMusicPosition';
        let music = null;
        let musicUnlocked = false;
        const saveMusicPosition = () => {
            if (!music || !Number.isFinite(music.currentTime)) return;
            try {
                window.sessionStorage.setItem(MUSIC_POSITION_KEY, String(music.currentTime));
            } catch (error) {
                // Ignore storage failures.
            }
        };
        const ensureMusic = () => {
            if (music) return music;
            music = new Audio();
            music.loop = true;
            music.preload = 'none';
            music.src = MUSIC_SRC;
            try {
                const saved = Number(window.sessionStorage.getItem(MUSIC_POSITION_KEY));
                if (Number.isFinite(saved) && saved > 0) {
                    music.addEventListener('loadedmetadata', () => {
                        if (Number.isFinite(music.duration) && saved < music.duration) music.currentTime = saved;
                    }, { once: true });
                }
            } catch (error) {
                // Ignore storage failures.
            }
            return music;
        };
        const syncMusic = () => {
            if (!musicUnlocked) return;
            const volume = clampVolume(settings.volume) * clampVolume(settings.music, 0) * MUSIC_VOLUME_SCALE;
            if (volume <= 0) {
                if (music && !music.paused) {
                    saveMusicPosition();
                    music.pause();
                }
                return;
            }
            const track = ensureMusic();
            track.volume = volume;
            if (track.paused) {
                const playback = track.play();
                if (playback && typeof playback.catch === 'function') {
                    // Blocked until the player interacts with this page: wait for a click or key.
                    playback.catch(() => {
                        musicUnlocked = false;
                        armMusicUnlock();
                    });
                }
            }
        };
        const unlockMusic = () => {
            if (musicUnlocked) return;
            musicUnlocked = true;
            window.removeEventListener('pointerdown', unlockMusic, true);
            window.removeEventListener('keydown', unlockMusic, true);
            syncMusic();
        };
        const armMusicUnlock = () => {
            window.addEventListener('pointerdown', unlockMusic, true);
            window.addEventListener('keydown', unlockMusic, true);
        };
        armMusicUnlock();
        // Music already playing in this tab (hub -> battle): try to continue without a click.
        try {
            if (window.sessionStorage.getItem(MUSIC_POSITION_KEY) !== null) unlockMusic();
        } catch (error) {
            // Ignore storage failures.
        }
        changeListeners.push(syncMusic);
        window.addEventListener('pagehide', saveMusicPosition);
        setInterval(saveMusicPosition, 5000);

        return {
            play(audio) {
                const effectsVolume = clampVolume(settings.volume) * clampVolume(settings.effects, 0);
                if (!audio || effectsVolume <= 0) return;
                try {
                    audio.volume = effectsVolume;
                    audio.currentTime = 0;
                    const playback = audio.play();
                    if (playback && typeof playback.catch === 'function') {
                        playback.catch(() => {});
                    }
                } catch (error) {
                    // Ignore playback errors from the browser.
                }
            },
        };
    })();
    const escapeHtml = (str) => {
        if (typeof str !== 'string') return '';
        return str
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    };
    window.escapeHtml = escapeHtml;

    // Global Toast Notification System
    let toastContainer = null;
    const showGameToast = (message, type = 'info', duration = 3200) => {
        if (!message) return;
        if (!toastContainer) {
            toastContainer = document.querySelector('.game-toast-container');
            if (!toastContainer) {
                toastContainer = document.createElement('div');
                toastContainer.className = 'game-toast-container';
                document.body.appendChild(toastContainer);
            }
        }
        const icons = {
            error: '❌',
            warning: '⚡',
            success: '🍃',
            info: '📜',
        };
        const toast = document.createElement('div');
        toast.className = `game-toast ${type}`;
        toast.innerHTML = `<span class="game-toast-icon">${icons[type] || '📜'}</span><span class="game-toast-msg">${escapeHtml(String(message))}</span>`;
        toastContainer.appendChild(toast);

        // Enforce maximum 3 toasts concurrent
        while (toastContainer.children.length > 3) {
            toastContainer.removeChild(toastContainer.firstChild);
        }

        setTimeout(() => {
            toast.classList.add('removing');
            setTimeout(() => {
                if (toast.parentElement) toast.remove();
            }, 200);
        }, duration);
    };
    window.showGameToast = showGameToast;

    // Audio SFX & Modals
    const scrollOpenSound = new Audio('sounds/scroll_open.mp3');
    const scrollCloseSound = new Audio('sounds/scroll_close.mp3');
    const playModalOpenSound = () => soundManager.play(scrollOpenSound);
    const playModalCloseSound = () => soundManager.play(scrollCloseSound);
    window.playModalOpenSound = playModalOpenSound;
    window.playModalCloseSound = playModalCloseSound;

    if (shouldUseGameClickSound) {
        const clickSound = new Audio('sounds/click.mp3');
        document.addEventListener('click', (event) => {
            if (!(event.target instanceof Element)) return;
            if (event.target.closest('.sound-controller, .ingame-sound-controller, .settings-slider')) {
                return;
            }
            if (event.target.closest('button, a, .slot-item, .selected-character-slot, .skill-image, .character-card, .tab, .selection-hub-tab, .settings-hub-card-btn, [data-hub-view], [data-settings-trigger]')) {
                soundManager.play(clickSound);
            }
        });
    }

    // Global Keyboard Navigation & Accessibility
    document.addEventListener('keydown', (event) => {
        if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) {
            if (event.key === 'Escape') {
                document.activeElement.blur();
            }
            return;
        }

        // 1. Escape key: dismiss topmost active overlay or cancel skill targeting
        if (event.key === 'Escape') {
            const naBugOverlay = document.getElementById('na-bug-overlay');
            if (naBugOverlay && naBugOverlay.classList.contains('active')) {
                naBugOverlay.classList.remove('active');
                return;
            }
            const unlockModal = document.getElementById('character-unlock-modal');
            if (unlockModal && !unlockModal.classList.contains('hidden')) {
                unlockModal.classList.add('hidden');
                playModalCloseSound();
                return;
            }
            const settingsModal = document.getElementById('settings-modal');
            if (settingsModal && !settingsModal.classList.contains('hidden')) {
                settingsModal.classList.add('hidden');
                playModalCloseSound();
                return;
            }
            const privateBackdrop = document.querySelector('.private-match-backdrop');
            if (privateBackdrop && !privateBackdrop.classList.contains('hidden')) {
                privateBackdrop.classList.add('hidden');
                return;
            }
            const surrenderConfirm = document.querySelector('.surrender-confirm');
            if (surrenderConfirm && surrenderConfirm.style.visibility === 'visible') {
                surrenderConfirm.style.visibility = 'hidden';
                return;
            }
            const endTurnModal = document.querySelector('.ChakraChooseEndTurn');
            if (endTurnModal && endTurnModal.style.visibility === 'visible') {
                endTurnModal.style.visibility = 'hidden';
                const backdrop = document.querySelector('.game-modal-backdrop');
                if (backdrop) backdrop.classList.remove('visible');
                return;
            }
            const exchangeModal = document.querySelector('.exchange_chakra');
            if (exchangeModal && exchangeModal.style.visibility === 'visible') {
                exchangeModal.style.visibility = 'hidden';
                const backdrop = document.querySelector('.game-modal-backdrop');
                if (backdrop) backdrop.classList.remove('visible');
                return;
            }
            // Cancel targeting if active
            const targetingSkills = document.querySelectorAll('.skillimage.targeting-skill');
            if (targetingSkills.length > 0) {
                targetingSkills.forEach((el) => el.classList.remove('targeting-skill'));
                document.querySelectorAll('.target-overlay').forEach((el) => el.remove());
            }
        }

        // 2. Space / Enter in battle: End Turn
        if (event.key === 'Enter' || event.key === ' ') {
            const endTurnModal = document.querySelector('.ChakraChooseEndTurn');
            if (endTurnModal && endTurnModal.style.visibility === 'visible') {
                const okBtn = document.querySelector('.ok-buttonendturn');
                if (okBtn && !okBtn.disabled) {
                    event.preventDefault();
                    okBtn.click();
                }
                return;
            }
            const readySection = document.querySelector('.ready-section');
            if (readySection && readySection.style.visibility !== 'hidden' && readySection.offsetParent !== null) {
                event.preventDefault();
                readySection.click();
            }
        }

        // 3. Hotkeys 1-4 for skill selection on hovered or first shinobi
        if (['1', '2', '3', '4'].includes(event.key)) {
            const skillIdx = Number.parseInt(event.key, 10) - 1;
            const hoveredCard =
                document.querySelector('.player-characters .character-card:hover') ||
                document.querySelector('.player-characters .character-card');
            if (hoveredCard) {
                const skillImgs = hoveredCard.querySelectorAll('.skillscrollingame .skillimage');
                if (skillImgs[skillIdx]) {
                    skillImgs[skillIdx].click();
                }
            }
        }
    });

    // Mobile touch tooltip inspector handler for skill tooltips and status icons
    document.addEventListener('touchend', (event) => {
        if (!(event.target instanceof Element)) return;
        const tooltipContainer = event.target.closest('.skilltooltips');
        if (tooltipContainer) {
            const wasActive = tooltipContainer.classList.contains('touch-active');
            document.querySelectorAll('.skilltooltips.touch-active').forEach((el) => el.classList.remove('touch-active'));
            if (!wasActive) {
                tooltipContainer.classList.add('touch-active');
            }
        } else if (!event.target.closest('.status-tooltip-content, .global-status-tooltip')) {
            document.querySelectorAll('.skilltooltips.touch-active').forEach((el) => el.classList.remove('touch-active'));
        }
    });

    const API_BASE_URL =
        window.NARUTO_API_BASE_URL ||
        `${window.location.protocol}//${window.location.hostname}${
            window.location.port ? `:${window.location.port}` : ''
        }`;
    const initialMatchStatusPromise = pageName === 'selection.html'
        ? window.ArenaSession.fetch(`${API_BASE_URL}/api/match/status`, { credentials: 'include' })
            .then((response) => response.ok ? response.json() : null)
            .catch((error) => {
                console.warn('Failed to check active match.', error);
                return null;
            })
        : null;
    const REMASTER_ASSETS = {
        characterFallback: 'deadcharacter-remaster.png?v=2',
        skillFallback: 'skillqqueue-remaster.png?v=2',
        sharingan: 'sharingan-remaster.png?v=2',
        found: 'found-remaster.png',
        win: 'battle-victory.png?v=1',
        lose: 'battle-defeat.png?v=1',
        surrender: 'battle-surrender.png?v=1',
        render: 'render-remaster.png?v=2',
    };
    const attachImageFallback = (img, fallbackSrc) => {
        if (!(img instanceof HTMLImageElement) || !fallbackSrc || img.dataset.fallbackBound === 'true') {
            return;
        }
        img.dataset.fallbackBound = 'true';
        img.dataset.fallbackSrc = fallbackSrc;
        img.addEventListener('error', () => {
            if (img.dataset.fallbackApplied === 'true') return;
            img.dataset.fallbackApplied = 'true';
            img.src = img.dataset.fallbackSrc || fallbackSrc;
        });
    };
    const setImageSrcWithFallback = (img, src, fallbackSrc) => {
        if (!(img instanceof HTMLImageElement)) return;
        attachImageFallback(img, fallbackSrc);
        delete img.dataset.fallbackApplied;
        img.src = window.localCharacterImage(src) || fallbackSrc || '';
    };
    const attachGameImageFallbacks = () => {
        document
            .querySelectorAll(
                '.slot-image, .selected-slot-image, .character-portrait, .player-avatar, .battle-end-portrait'
            )
            .forEach((img) => attachImageFallback(img, REMASTER_ASSETS.characterFallback));
        document
            .querySelectorAll('.skill-image, .skill-detail-image, .skillimage, .skillqueue')
            .forEach((img) => attachImageFallback(img, REMASTER_ASSETS.skillFallback));
        document
            .querySelectorAll('.sharingan')
            .forEach((img) => attachImageFallback(img, REMASTER_ASSETS.sharingan));
        document
            .querySelectorAll('.surrender-confirm-preview-image')
            .forEach((img) => attachImageFallback(img, REMASTER_ASSETS.surrender));
        document
            .querySelectorAll('.render')
            .forEach((img) => attachImageFallback(img, REMASTER_ASSETS.render));
    };
    const getStaticCharacterRoster = () => {
        if (typeof characters !== 'undefined' && Array.isArray(characters)) {
            return characters;
        }
        if (Array.isArray(window.characters)) {
            return window.characters;
        }
        return [];
    };
    // Pages that do not bundle characters.js fetch it only when the live roster is unavailable.
    const loadBundledCharacterRoster = () => new Promise((resolve) => {
        if (getStaticCharacterRoster().length > 0) {
            resolve(getStaticCharacterRoster());
            return;
        }
        const script = document.createElement('script');
        script.src = 'characters.js?v=44';
        script.onload = () => resolve(getStaticCharacterRoster());
        script.onerror = () => resolve([]);
        document.head.appendChild(script);
    });
    let loadedRosterRyoBalance = 0;
    // Character Mastery for team select, as the server worked it out ({ byCharacterId, unmastered }).
    let loadedRosterMastery = null;
    const loadCharacterRoster = async () => {
        try {
            // In battle, ask for the match's own roster: a match keeps the character data it
            // started with, so skills read the same as the server plays them after a balance change.
            const rosterMatchId = pageName === 'ingame.html'
                ? new URLSearchParams(window.location.search).get('matchId') : '';
            // Team select draws the player's equipped Black Market skins; a battle draws its match's skins.
            const rosterQuery = rosterMatchId ? `?matchId=${encodeURIComponent(rosterMatchId)}`
                : pageName === 'selection.html' ? '?skins=1' : '';
            const response = await window.ArenaSession.fetch(`${API_BASE_URL}/api/characters${rosterQuery}`, {
                credentials: 'include',
                cache: 'no-store',
            });
            const data = await response.json();
            if (!response.ok || !data?.ok || !Array.isArray(data.characters)) {
                throw new Error(data?.error || 'Unable to load character data.');
            }
            window.characters = data.characters;
            if (pageName === 'selection.html') {
                loadedRosterMastery = data.mastery && typeof data.mastery === 'object' ? data.mastery : null;
                loadedRosterRyoBalance = Math.max(0, Number(data.ryo) || 0);
                document.querySelectorAll('[data-ryo-balance]').forEach((el) => {
                    el.textContent = loadedRosterRyoBalance.toLocaleString('en-US');
                });
            }
            return data.characters;
        } catch (error) {
            console.warn('Using bundled character data because live character data could not be loaded.', error);
            const fallbackRoster = await loadBundledCharacterRoster();
            window.characters = fallbackRoster;
            return fallbackRoster;
        }
    };
    let pageCharacterRoster = getStaticCharacterRoster();
    let ingameRosterReady = Promise.resolve();
    if (pageName === 'ingame.html') {
        attachGameImageFallbacks();
        ingameRosterReady = loadCharacterRoster().then((liveRoster) => {
            if (Array.isArray(liveRoster) && liveRoster.length > 0) {
                pageCharacterRoster = liveRoster;
            }
        }).catch((err) => {
            console.warn('Background character roster update failed:', err);
        });
    }
    const loginForm = document.querySelector('.login-form');
    const loginButton = document.querySelector('.ok-button');
    const usernameInput = document.getElementById('username');
    const passwordInput = document.getElementById('password');
    const loginStatus = document.querySelector('.login-status');

    const setLoginStatus = (message, variant = 'info') => {
        if (!loginStatus) return;
        loginStatus.textContent = message;
        loginStatus.dataset.variant = variant;
    };

    const submitLogin = async (event) => {
        event.preventDefault();
        if (!usernameInput || !passwordInput || !loginButton) return;

        const username = usernameInput.value.trim();
        const password = passwordInput.value;
        if (!username || !password) {
            setLoginStatus('Enter a username and password.', 'error');
            return;
        }

        loginButton.disabled = true;
        setLoginStatus('Signing in...', 'info');
        try {
            const response = await window.ArenaSession.fetch(`${API_BASE_URL}/api/login`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                credentials: 'include',
                body: JSON.stringify({ username, password }),
            });

            const data = await response.json();
            if (!response.ok || !data.ok) {
                const message = data?.error || 'Invalid username or password.';
                throw new Error(message);
            }

            const session = await window.ArenaSession.fetch('/api/me');
            if (!session.ok) throw new Error('Sign-in could not be confirmed. Enable cookies for this site and try again.');
            setLoginStatus('Login successful. Redirecting...', 'success');
            window.ArenaSession.storage.setItem('narutoUser', JSON.stringify({ username: data.user?.username }));
            window.location.href = 'selection.html';
        } catch (error) {
            console.error('Login failed:', error);
            setLoginStatus(error.message || 'Login failed. Please try again.', 'error');
        } finally {
            loginButton.disabled = false;
        }
    };

    if (loginForm && loginButton) {
        loginForm.addEventListener('submit', submitLogin);
    }

    const slotList = document.querySelector('.slot-list');
    const nameEl = document.getElementById('character-name');
    const characterArcEl = document.getElementById('character-arc');
    const rosterSearchEl = document.getElementById('roster-search');
    const rosterArcFilterEl = document.getElementById('roster-arc-filter');
    const rosterLockFilterEl = document.getElementById('roster-lock-filter');
    const rosterSortEl = document.getElementById('roster-sort');
    const rosterResultCountEl = document.getElementById('roster-result-count');
    const rosterEmptyEl = document.getElementById('roster-empty');
    const rosterEmptyResetEl = document.getElementById('roster-empty-reset');
    const rosterCatalog = window.NarutoRosterCatalog;
    const portraitButtonEl = document.getElementById('character-portrait-button');
    const passiveEl = document.getElementById('character-passive');
    const passiveImageEl = document.getElementById('character-passive-image');
    const passiveNameEl = document.getElementById('character-passive-name');
    const skillDetailKindEl = document.getElementById('skill-detail-kind');
    const portraitEl = document.getElementById('character-portrait');
    const skillNameEl = document.getElementById('skill-name');
    const skillDescEl = document.getElementById('skill-description');
    const energyBarEl = document.getElementById('energy-bar');
    const classesEl = document.getElementById('skill-classes');
    const cooldownEl = document.getElementById('skill-cooldown');
    const cooldownWrapper = cooldownEl ? cooldownEl.parentElement : null;
    const skillDetailImageEl = document.getElementById('skill-detail-image');
    const skillDetailCardEl = document.querySelector('.skill-detail-card');
    const skillDetailMetaEl = document.querySelector('.skill-detail-meta');
    const skillViewer = document.querySelector('.skillviewer');
    const skillImagesContainer = document.querySelector('.skill-images');
    let skillImages = Array.from(document.querySelectorAll('.skill-image'));
    const selectedSlots = Array.from(document.querySelectorAll('.selected-character-slot'));
    const nextPageButton = document.querySelector('.nextpage');
    const lastPageButton = document.querySelector('.lastpage');
    const rosterSlotElements = [];
    const selectedAssignments = selectedSlots.map(() => null);
    const teamStorageKey = 'narutoSelectedTeam';
    const defaultProfileAvatar = 'found-remaster.png';
    const defaultLadderRankHat = 'hats/academy.png';
    let profileCache = verifiedUser;
    const publicProfileCacheByUsername = new Map();
    let selectionClickTimer = null;
    // Manual double-tap detection (used instead of the native `dblclick` event)
    // so selecting/removing a character works identically on touch devices,
    // where two taps don't reliably synthesize a browser `dblclick`.
    const DOUBLE_TAP_THRESHOLD_MS = 400;
    let lastRosterTapIndex = null;
    let lastRosterTapTime = 0;
    let lastSelectedSlotTapIndex = null;
    let lastSelectedSlotTapTime = 0;

    const normalizeLadderPresentation = (ladder = null) => {
        const source = ladder && typeof ladder === 'object' ? ladder : {};
        return {
            rank:
                typeof source.rank === 'string' && source.rank.trim()
                    ? source.rank.trim()
                    : 'Academy Student',
            level: Number.isFinite(Number(source.level)) ? Math.max(1, Number(source.level)) : 1,
            experiencePoints: Number.isFinite(Number(source.experiencePoints))
                ? Math.max(0, Number(source.experiencePoints))
                : 0,
            experienceIntoLevel: Number.isFinite(Number(source.experienceIntoLevel))
                ? Math.max(0, Number(source.experienceIntoLevel))
                : 0,
            experienceForNextLevel: Number.isFinite(Number(source.experienceForNextLevel))
                ? Math.max(0, Number(source.experienceForNextLevel))
                : 0,
            ladderRank: Number.isFinite(Number(source.ladderRank))
                ? Math.max(1, Number(source.ladderRank))
                : null,
            wins: Number.isFinite(Number(source.wins)) ? Math.max(0, Number(source.wins)) : 0,
            losses: Number.isFinite(Number(source.losses)) ? Math.max(0, Number(source.losses)) : 0,
            streak: Number.isFinite(Number(source.streak)) ? Number(source.streak) : 0,
            highestStreak: Number.isFinite(Number(source.highestStreak)) ? Number(source.highestStreak) : 0,
            rankHatUrl:
                typeof source.rankHatUrl === 'string' && source.rankHatUrl.trim()
                    ? source.rankHatUrl.trim()
                    : defaultLadderRankHat,
        };
    };

    const formatSignedNumber = (value) => {
        const amount = Number(value) || 0;
        return `${amount >= 0 ? '+' : ''}${amount}`;
    };

    const getVisibleSkillClasses = (classes = []) =>
        (Array.isArray(classes) ? classes : [])
            .map((entry) => {
                if (typeof entry === 'string' && entry.trim().toLowerCase() === 'energy') {
                    return 'Chakra';
                }
                return entry;
            })
            .filter((entry) => {
                const normalized = typeof entry === 'string' ? entry.trim().toLowerCase() : '';
                return normalized && normalized !== 'invisible';
            });

    const shouldUseWideRankHatOffset = (rankHatUrl = '') => {
        const normalized = typeof rankHatUrl === 'string' ? rankHatUrl.trim().toLowerCase() : '';
        return (
            normalized.endsWith('/anbu.png') ||
            normalized.endsWith('hats/anbu.png') ||
            normalized.endsWith('/jinch.png') ||
            normalized.endsWith('hats/jinch.png') ||
            normalized.endsWith('/kage.png') ||
            normalized.endsWith('hats/kage.png') ||
            normalized.endsWith('/hokage.png') ||
            normalized.endsWith('hats/hokage.png') ||
            normalized.endsWith('/chunin.png') ||
            normalized.endsWith('hats/chunin.png') ||
            normalized.endsWith('/jounin.png') ||
            normalized.endsWith('hats/jounin.png')
        );
    };

    const applyRankHatPresentation = (elements, ladder) => {
        const hatUrl = ladder?.rankHatUrl || defaultLadderRankHat;
        const hatName = (hatUrl.split('/').pop() || 'academy.png').replace(/\.png$/i, '').toLowerCase();
        const useWideOffset = shouldUseWideRankHatOffset(hatUrl);
        elements.forEach((element) => {
            if (!element) return;
            element.src = hatUrl;
            element.alt = `${ladder?.rank || 'Academy Student'} rank hat`;
            element.setAttribute('data-hat', hatName);
            element.className = `rank-hat rank-hat-${hatName}${useWideOffset ? ' rank-hat-offset-left' : ''}`;
        });
    };

    const readCachedUser = () => {
        const cachedUser = window.ArenaSession.storage.getItem('narutoUser');
        if (!cachedUser) return null;
        try {
            return JSON.parse(cachedUser);
        } catch (error) {
            console.warn('Unable to load stored user profile.', error);
            return null;
        }
    };

    const writeCachedUser = (user) => {
        if (!user?.username) return;
        window.ArenaSession.storage.setItem(
            'narutoUser',
            JSON.stringify({
                username: user.username,
                avatarUrl: user.profile?.avatarUrl || defaultProfileAvatar,
                clanAbbreviation: user.profile?.clan?.abbreviation || '',
                ladder: normalizeLadderPresentation(user.profile?.ladder),
                equippedTitle: user.profile?.equippedTitle || '',
                equippedBorder: user.profile?.equippedBorder || '',
            })
        );
    };

    // An equipped shop title replaces the level-based rank wherever the player is named in-game.
    const setRankLabel = (element, ladder, title) => {
        if (!element) return;
        element.textContent = title || ladder.rank;
        element.classList.toggle('is-equipped-title', Boolean(title));
    };

    // Shop borders are transparent frames drawn over the battle avatar.
    const applyBattleAvatarBorder = (avatarEl, borderUrl) => {
        if (!avatarEl) return;
        const hasBorder = typeof borderUrl === 'string' && /[./]/.test(borderUrl);
        let frame = avatarEl.parentElement?.classList.contains('battle-avatar-frame') ? avatarEl.parentElement : null;
        if (!frame) {
            if (!hasBorder) return;
            frame = document.createElement('span');
            frame.className = 'battle-avatar-frame';
            avatarEl.replaceWith(frame);
            frame.appendChild(avatarEl);
        }
        let overlay = frame.querySelector('.battle-avatar-border');
        if (!hasBorder) {
            overlay?.remove();
            return;
        }
        if (!overlay) {
            overlay = document.createElement('img');
            overlay.className = 'battle-avatar-border';
            overlay.alt = '';
            overlay.setAttribute('aria-hidden', 'true');
            overlay.addEventListener('error', () => overlay.remove());
            frame.appendChild(overlay);
        }
        overlay.src = borderUrl;
    };

    const applyPlayerIdentity = (options = {}) => {
        const name = options.name || null;
        const avatarUrl = options.avatarUrl || defaultProfileAvatar;
        const clanAbbreviation = options.clanAbbreviation || 'None';
        const ladder = normalizeLadderPresentation(options.ladder);
        const title = typeof options.title === 'string' ? options.title.trim() : '';
        const nameElements = Array.from(
            document.querySelectorAll('.player-nameselection, .player-left .player-name')
        );
        const avatarElements = Array.from(
            document.querySelectorAll('.player-avatar, .player-avatar-left')
        );
        const statElements = Array.from(document.querySelectorAll('.player-infoselection .player-stat'));
        const playerStatusEl = document.querySelector('.player-left .player-status');
        const playerHatEls = Array.from(document.querySelectorAll('.player-characters .rank-hat'));
        const levelValueEl = document.querySelector('.player-level-value');
        const levelXpEl = document.querySelector('.player-level-xp');
        const levelBarFillEl = document.querySelector('.player-level-bar-fill');
        if (levelValueEl) {
            levelValueEl.textContent = ladder.level;
        }
        if (levelXpEl) {
            const nextLevelCost = ladder.experienceForNextLevel;
            levelXpEl.textContent = nextLevelCost
                ? `${ladder.experienceIntoLevel.toLocaleString()} / ${nextLevelCost.toLocaleString()} XP`
                : 'MAX LEVEL';
        }
        if (levelBarFillEl) {
            const nextLevelCost = ladder.experienceForNextLevel;
            const percent = nextLevelCost
                ? Math.min(100, Math.max(0, (ladder.experienceIntoLevel / nextLevelCost) * 100))
                : 100;
            levelBarFillEl.style.width = `${percent}%`;
        }
        nameElements.forEach((element) => {
            if (element && name) {
                element.textContent = name;
            }
        });
        avatarElements.forEach((element) => {
            if (element) {
                element.src = avatarUrl;
            }
        });
        statElements.forEach((element) => {
            if (!element) {
                return;
            }
            const currentText =
                typeof element.textContent === 'string' ? element.textContent.trim().toUpperCase() : '';
            if (currentText.startsWith('CLAN:')) {
                element.textContent = `CLAN: ${clanAbbreviation}`;
                return;
            }
            if (currentText.startsWith('LADDERRANK:')) {
                element.textContent = `LADDERRANK: ${ladder.ladderRank ? `#${ladder.ladderRank}` : 'Unranked'}`;
                return;
            }
            if (currentText.startsWith('RATIO:')) {
                element.textContent = `RATIO: ${ladder.wins} - ${ladder.losses} ( ${formatSignedNumber(ladder.streak)} )`;
                return;
            }
            if (!element.hasAttribute('data-player-rank')) {
                element.textContent = ladder.rank;
            }
        });
        setRankLabel(document.querySelector('[data-player-rank]'), ladder, title);
        setRankLabel(playerStatusEl, ladder, title);
        applyBattleAvatarBorder(document.querySelector('.player-avatar-left'), options.borderUrl);
        applyRankHatPresentation(playerHatEls, ladder);
    };

    const applyOpponentIdentity = (options = {}) => {
        const avatarUrl = options.avatarUrl || defaultProfileAvatar;
        const name = options.name || null;
        const ladder = normalizeLadderPresentation(options.ladder);
        const opponentAvatar = document.querySelector('.player-avatar-right');
        const opponentNameEl = document.querySelector('.player-right .player-name');
        const opponentStatusEl = document.querySelector('.player-right .player-status');
        const opponentHatEls = Array.from(document.querySelectorAll('.enemy-characters .rank-hat'));
        if (opponentAvatar) {
            opponentAvatar.src = avatarUrl;
        }
        if (opponentNameEl && name) {
            opponentNameEl.textContent = name;
        }
        setRankLabel(opponentStatusEl, ladder, typeof options.title === 'string' ? options.title.trim() : '');
        applyBattleAvatarBorder(opponentAvatar, options.borderUrl);
        applyRankHatPresentation(opponentHatEls, ladder);
    };

    const SELECTION_BACKGROUND_POOL = [
        'selectionbg_1.jpg',
        'selectionbg_2.jpg',
        'selectionbg-remaster.jpg?v=3',
    ];

    const INGAME_BACKGROUND_POOL = [
        'ingamebg_1.jpg',
        'ingamebg_2.jpg',
        'ingamebg_3.jpg',
        'ingamebg_4.jpg',
        'ingamebg_5.jpg',
    ];

    const applyCustomBackgrounds = (user) => {
        const selectionBackground = document.querySelector('.background');
        const ingameBackground = document.querySelector('.backgroundingame');
        const selectionUrl = user?.profile?.backgrounds?.selectionUrl || '';
        const ingameUrl = user?.profile?.backgrounds?.ingameUrl || '';
        if (selectionBackground) {
            if (selectionUrl) {
                selectionBackground.style.setProperty('--selection-stage-image', `url("${selectionUrl}")`);
            } else {
                if (!selectionBackground.dataset.poolBg) {
                    const randomBg = SELECTION_BACKGROUND_POOL[Math.floor(Math.random() * SELECTION_BACKGROUND_POOL.length)];
                    selectionBackground.dataset.poolBg = randomBg;
                }
                selectionBackground.style.setProperty('--selection-stage-image', `url("${selectionBackground.dataset.poolBg}")`);
            }
        }
        if (ingameBackground) {
            if (ingameUrl) {
                ingameBackground.style.backgroundImage = `url("${ingameUrl}")`;
            } else {
                if (!ingameBackground.dataset.poolBg) {
                    const randomBg = INGAME_BACKGROUND_POOL[Math.floor(Math.random() * INGAME_BACKGROUND_POOL.length)];
                    ingameBackground.dataset.poolBg = randomBg;
                }
                ingameBackground.style.backgroundImage = `url("${ingameBackground.dataset.poolBg}")`;
            }
        }
    };

    const fetchProfile = async () => {
        try {
            const response = await window.ArenaSession.fetch(`${API_BASE_URL}/api/me`, {
                credentials: 'include',
            });
            if (!response.ok) {
                throw new Error('Unauthorized');
            }
            const data = await response.json();
            if (data?.user?.username) {
                profileCache = data.user;
                writeCachedUser(data.user);
                return data.user;
            }
        } catch (error) {
            return null;
        }
        return null;
    };

    const hydratePlayerIdentity = async (initialUser = null) => {
        if (!initialUser?.username) {
            const cachedUser = readCachedUser();
            applyCustomBackgrounds(cachedUser);
            if (cachedUser?.username) {
                applyPlayerIdentity({
                    name: cachedUser.username,
                    avatarUrl: cachedUser.avatarUrl || defaultProfileAvatar,
                    clanAbbreviation: cachedUser.clanAbbreviation || 'None',
                    ladder: cachedUser.ladder,
                    title: cachedUser.equippedTitle || '',
                    borderUrl: cachedUser.equippedBorder || '',
                });
            } else {
                applyPlayerIdentity({
                    avatarUrl: defaultProfileAvatar,
                    clanAbbreviation: 'None',
                    ladder: null,
                });
            }
        }

        const apiUser = initialUser?.username ? initialUser : await fetchProfile();
        if (apiUser?.username) {
            profileCache = apiUser;
            writeCachedUser(apiUser);
            applyPlayerIdentity({
                name: apiUser.username,
                avatarUrl: apiUser.profile?.avatarUrl || defaultProfileAvatar,
                clanAbbreviation: apiUser.profile?.clan?.abbreviation || 'None',
                ladder: apiUser.profile?.ladder || null,
                title: apiUser.profile?.equippedTitle || '',
                borderUrl: apiUser.profile?.equippedBorder || '',
            });
            applyCustomBackgrounds(apiUser);
        }
    };

    const fetchPublicProfile = async (username) => {
        if (!username) return null;
        try {
            const response = await window.ArenaSession.fetch(
                `${API_BASE_URL}/api/users/${encodeURIComponent(username)}/profile`,
                {
                    credentials: 'include',
                }
            );
            if (!response.ok) {
                return null;
            }
            const data = await response.json();
            if (data?.user?.username) {
                publicProfileCacheByUsername.set(data.user.username.trim().toLowerCase(), data.user);
                return data.user;
            }
        } catch (error) {
            return null;
        }
        return null;
    };

    const isGameBotUsername = (username = '') =>
        typeof username === 'string' && username.trim().toLowerCase().startsWith('__game_bot__:');

    let latestOpponentProfileLadder = null;
    // Matchmaking bots carry a fake-player profile in the match state instead of an account.
    let latestBotOpponentProfile = null;

    const getPublicOpponentDisplayName = (opponent = null) => {
        const explicitName =
            typeof opponent?.displayName === 'string' && opponent.displayName.trim()
                ? opponent.displayName.trim()
                : '';
        if (explicitName) return explicitName.toLowerCase() === 'game bot' ? 'Rogue Ninja' : explicitName;
        const username = typeof opponent?.username === 'string' ? opponent.username.trim() : '';
        if (isGameBotUsername(username)) return 'Rogue Ninja';
        return username;
    };

    const hydrateOpponentIdentity = async (username, displayName = '') => {
        if (!username) {
            applyOpponentIdentity({
                avatarUrl: defaultProfileAvatar,
                ladder: null,
            });
            return;
        }
        if (isGameBotUsername(username)) {
            const fallbackName = displayName || getPublicOpponentDisplayName({ username });
            const botProfile = latestBotOpponentProfile || {};
            publicProfileCacheByUsername.set(username.trim().toLowerCase(), {
                username: fallbackName,
                profile: { ...botProfile, ladder: latestOpponentProfileLadder || botProfile.ladder || null },
            });
            applyOpponentIdentity({
                name: fallbackName,
                avatarUrl: botProfile.avatarUrl || defaultProfileAvatar,
                ladder: latestOpponentProfileLadder || null,
                title: botProfile.equippedTitle || '',
                borderUrl: botProfile.equippedBorder || '',
            });
            return null;
        }
        const user = await fetchPublicProfile(username);
        const fallbackName = displayName || getPublicOpponentDisplayName({ username });
        applyOpponentIdentity({
            name: user?.username || fallbackName,
            avatarUrl: user?.profile?.avatarUrl || defaultProfileAvatar,
            ladder: user?.profile?.ladder || null,
            title: user?.profile?.equippedTitle || '',
            borderUrl: user?.profile?.equippedBorder || '',
        });
        return user;
    };

    const matchIdFromUrl = new URLSearchParams(window.location.search).get('matchId');

    if (!slotList) {
        // The battle roster is shared by both sides and drawn with the viewer's look. A team card
        // is drawn with its own side's Black Market skin (match player/opponent .skins), which only
        // differs when both players field the same character.
        const drawCharacterForSide = (character, sideEntry) => {
            if (!character) return character;
            const view = sideEntry?.skins?.[character.characterId] || null;
            if ((view?.skinId || null) === (character.skin?.id || null)) return character;
            const base = {
                ...character,
                facePicture: character.baseFacePicture || character.facePicture,
                skin: null,
                skills: (Array.isArray(character.skills) ? character.skills : []).map((skill) =>
                    skill && skill.baseSkillimage ? { ...skill, skillimage: skill.baseSkillimage } : skill),
            };
            if (!view) return base;
            const images = view.skillImages || {};
            return {
                ...base,
                facePicture: view.facePicture || base.facePicture,
                skin: { id: view.skinId, name: view.name },
                skills: base.skills.map((skill) => (skill && images[skill.id]
                    ? { ...skill, baseSkillimage: skill.baseSkillimage || skill.skillimage, skillimage: images[skill.id] }
                    : skill)),
            };
        };
        let latestOpponentEntry = null;
        let latestPlayerEntry = null;
        const getRosterData = () => {
            if (Array.isArray(pageCharacterRoster) && pageCharacterRoster.length > 0) {
                return pageCharacterRoster;
            }
            if (Array.isArray(window.characters) && window.characters.length > 0) {
                return window.characters;
            }
            if (typeof characters !== 'undefined' && Array.isArray(characters) && characters.length > 0) {
                return characters;
            }
            return [];
        };
        let matchPoll = null;
        let matchPollInFlight = false;
        let currentPlayerUsername = null;
        let currentTurnUsername = null;
        let currentOpponentUsername = null;
        let currentOpponentDisplayName = null;
        let currentMatchMode = 'quick';
        let currentEliteEncounter = null;
        let currentTowerEncounter = null;
        // Tower battles return to the Tower; every other match returns to the selection hub.
        const getMatchExitUrl = () => (currentMatchMode === 'tower' ? 'tower.html' : 'selection.html');
        let currentPlayerTeamIndices = [];
        let currentOpponentTeamIndices = [];
        const startFirstSound = new Audio('sounds/start-first.mp3');
        const secondPlayerStartSound = new Audio('sounds/yahoe.mp3');
        const nextRoundSound = new Audio('sounds/next-round.mp3');
        const startRoundSound = new Audio('sounds/start-round.mp3');
        const lostSound = new Audio('sounds/lost.mp3');
        const winSound = new Audio('sounds/win.mp3');
        const applySkillSound = new Audio('sounds/apply-skill.mp3');
        const deathSound = new Audio('sounds/death-sound.mp3');
        let hasPlayedMatchEntrySound = false;
        let hasInitializedTurnState = false;
        const playerSkillImages = Array.from(
            document.querySelectorAll('.player-characters .skillscrollingame .skillimage')
        );
        const playerSkillScrolls = Array.from(
            document.querySelectorAll('.player-characters .skillscrollingame')
        );
        let playerCards = Array.from(document.querySelectorAll('.player-characters .character-card'));
        let enemyCards = Array.from(document.querySelectorAll('.enemy-characters .character-card'));
        let activeTargetOptions = null;
        const chakraDisplay = document.querySelector('.chakra-display');
        const exchangeLabel = document.querySelector('.exchange-label');
        const exchangeModalEl = document.querySelector('.exchange_chakra');
        const exchangeChoiceButtons = Array.from(
            exchangeModalEl?.querySelectorAll('.exchange_chakra_choice') || []
        );
        const exchangeOkButton = exchangeModalEl?.querySelector('.ok-buttonexchange');
        const exchangeCancelButton = exchangeModalEl?.querySelector('.cancel-buttonexchange');
        const exchangeChooseCountEl = exchangeModalEl?.querySelector('.chakrachoosered');
        const readyTextEl = document.querySelector('.ready-text');
        const readySectionEl = document.querySelector('.ready-section');
        let gameModalBackdropEl = null;
        let gameActionMessageEl = null;
        let gameActionMessageTimeout = null;
        const setModalBackdropVisible = (visible) => {
            if (!gameModalBackdropEl) {
                gameModalBackdropEl = document.createElement('div');
                gameModalBackdropEl.className = 'game-modal-backdrop';
                document.body.appendChild(gameModalBackdropEl);
            }
            gameModalBackdropEl.classList.toggle('visible', Boolean(visible));
        };
        const showGameActionMessage = (message, type = 'warning') => {
            const text = String(message || '').trim();
            if (!text) return;
            showGameToast(text, type);
            if (!gameActionMessageEl) {
                gameActionMessageEl = document.createElement('div');
                gameActionMessageEl.className = 'game-action-message';
                document.body.appendChild(gameActionMessageEl);
            }
            gameActionMessageEl.textContent = text;
            gameActionMessageEl.classList.add('visible');
            if (gameActionMessageTimeout) {
                window.clearTimeout(gameActionMessageTimeout);
            }
            gameActionMessageTimeout = window.setTimeout(() => {
                gameActionMessageEl?.classList.remove('visible');
            }, 2600);
        };
        const endTurnModalEl = document.querySelector('.ChakraChooseEndTurn');
        const skillOrderEl = endTurnModalEl?.querySelector('.skillorder');
        const endTurnOkButton = document.querySelector('.ok-buttonendturn');
        const endTurnCancelButton = document.querySelector('.cancel-buttonendturn');
        const surrenderConfirmEl = document.querySelector('.surrender-confirm');
        const surrenderConfirmOkButton = document.querySelector('.surrender-confirm-ok');
        const surrenderConfirmCancelButton = document.querySelector('.surrender-confirm-cancel');
        const surrenderTriggerButton = document.querySelector('.surrenderbutton');
        const surrenderTopButton = document.getElementById('ingame-top-surrender-btn');
        const battleEndOverlayEl = document.querySelector('.battle-end-overlay');
        const battleEndPortraitEl = battleEndOverlayEl?.querySelector('.battle-end-portrait');
        const battleEndTitleEl = battleEndOverlayEl?.querySelector('.battle-end-title');
        const battleEndMessageEl = battleEndOverlayEl?.querySelector('.battle-end-message');
        const battleEndContinueButton = battleEndOverlayEl?.querySelector('.battle-end-continue');
        const classChoicePopupEl = document.querySelector('.class-choice-popup');
        const classChoicePopupOptionsEl = classChoicePopupEl?.querySelector('.class-choice-popup-options');
        const classChoicePopupCancelButton = classChoicePopupEl?.querySelector('.class-choice-popup-cancel');
        const endTurnChooseCountEl = endTurnModalEl?.querySelector('.chakrachoosered');
        const timerBar = document.querySelector('.timer-bar');
        const TURN_DURATION_MS = 60_000;
        // In-game is remaster-only; read the CSS-declared width so future remaster
        // sizing tweaks do not require a script change.
        const TIMER_MAX_WIDTH = timerBar
            ? parseFloat(getComputedStyle(timerBar).width) || 273
            : 273;
        const EXCHANGE_CHAKRA_COST = 5;
        const READY_TEXT_PLAYER = 'PRESS WHEN READY';
        const READY_TEXT_OPPONENT = "OPPONENT'S TURN...";
        let lastTurnOwner = null;
        let turnExpiresAtMs = null;
        let turnTimerInterval = null;
        let autoEndRequested = false;
        let isEndingTurn = false;
        let pendingTurnState = null;
        let playerPoolState = {
            taijutsu: 0,
            ninjutsu: 0,
            bloodline: 0,
            genjutsu: 0,
        };
        let activeCastingSkill = null;
        const classChoiceBySkillKey = new Map();
        let pendingQueuePayload = null;
        const playerSkillMetaByKey = new Map();
        let queuedSkillKeySet = new Set();
        let draggingQueueActorSlot = null;
        let latestBoardState = null;
        let selectedPlayerSkill = null;
        let globalStatusTooltipEl = null;
        let globalStatusTooltipHideTimer = null;
        const INGAME_PERF_WARN_MS = 16;
        const isIngamePerfLoggingEnabled = () =>
            window.localStorage?.getItem('naPerf') === '1' || window.location.search.includes('perf=1');
        const measureIngameStep = (label, callback, warnMs = INGAME_PERF_WARN_MS) => {
            const start = performance.now();
            const result = callback();
            const elapsed = performance.now() - start;
            if (elapsed >= warnMs && isIngamePerfLoggingEnabled()) {
                console.warn(`[NA perf] ${label}: ${elapsed.toFixed(1)}ms`);
            }
            return result;
        };
        let statusRenderSignatureByCard = new WeakMap();
        const dynamicSkillSignatureByKey = new Map();
        let queuedTargetSignatureByCard = new WeakMap();
        let lastMatchStateSignature = '';
        let observedCombatEventIds = null;
        const cancelGlobalStatusTooltipHide = () => {
            if (globalStatusTooltipHideTimer) {
                clearTimeout(globalStatusTooltipHideTimer);
                globalStatusTooltipHideTimer = null;
            }
        };
        // Small delay before hiding: the tooltip is a floating element, not a
        // DOM child of the icon that triggers it, so a plain mouseleave on the
        // icon fires before the cursor can ever reach the tooltip box itself.
        // The delay gives the cursor time to land on the tooltip, which cancels
        // the pending hide via its own mouseenter below.
        const scheduleGlobalStatusTooltipHide = () => {
            cancelGlobalStatusTooltipHide();
            globalStatusTooltipHideTimer = setTimeout(() => {
                if (!globalStatusTooltipEl) return;
                globalStatusTooltipEl.style.display = 'none';
                globalStatusTooltipEl.innerHTML = '';
            }, 150);
        };
        let battleEndShown = false;
        let selectedExchangeType = 'taijutsu';
        const playIngameSound = (audio) => {
            soundManager.play(audio);
        };
        const chakraCountEls = chakraDisplay
            ? {
                  taijutsu: chakraDisplay.querySelector('[data-chakra="taijutsu"] .chakra-count'),
                  ninjutsu: chakraDisplay.querySelector('[data-chakra="ninjutsu"] .chakra-count'),
                  bloodline: chakraDisplay.querySelector('[data-chakra="bloodline"] .chakra-count'),
                  genjutsu: chakraDisplay.querySelector('[data-chakra="genjutsu"] .chakra-count'),
                  total: chakraDisplay.querySelector('[data-chakra-total] .chakra-count'),
              }
            : {};
        const buildAmountElementMap = (columnSelector) => {
            if (!endTurnModalEl) return {};
            const rows = Array.from(endTurnModalEl.querySelectorAll(`${columnSelector} .chakra-row`));
            const result = {};
            rows.forEach((row) => {
                const name = row.querySelector('.chakra-name')?.textContent?.trim().toLowerCase();
                const amountEl = row.querySelector('.chakra-amount');
                if (name && amountEl) {
                    result[name] = amountEl;
                }
            });
            return result;
        };
        const endTurnLeftAmountEls = buildAmountElementMap('.chakra-column');
        const endTurnRightAmountEls = buildAmountElementMap('.chakra-columnright');
        const endTurnLeftRowEls = (() => {
            if (!endTurnModalEl) return {};
            const rows = Array.from(endTurnModalEl.querySelectorAll('.chakra-column .chakra-row'));
            const result = {};
            rows.forEach((row) => {
                const name = row.querySelector('.chakra-name')?.textContent?.trim().toLowerCase();
                if (name) {
                    result[name] = row;
                }
            });
            return result;
        })();
        const skillInfo = {
            imgEl: document.querySelector('.skillviewimage'),
            nameEl: document.querySelector('.ingameskillname'),
            energyEl: document.querySelector('.energytext'),
            classesEl: document.querySelector('.ingameclasses'),
            cooldownEl: document.querySelector('.ingamecooldown'),
            classPickerWrapEl: document.querySelector('.ingameclasspicker'),
            classPickerEl: document.querySelector('.ingame-class-picker-field'),
            descEl: document.querySelector('.ingameskilldescription'),
            factsEl: document.querySelector('.skill-info-facts'),
            metaEl: document.querySelector('.skill-info-meta'),
            browseNavEl: document.querySelector('.skill-browse-nav'),
            browsePrevEl: document.querySelector('.skill-browse-prev'),
            browseNextEl: document.querySelector('.skill-browse-next'),
            browseLabelEl: document.querySelector('.skill-browse-label'),
        };
        const chakraTypes = ['taijutsu', 'ninjutsu', 'bloodline', 'genjutsu'];
        const emptyPool = () => ({
            taijutsu: 0,
            ninjutsu: 0,
            bloodline: 0,
            genjutsu: 0,
        });
        let exchangeSpendAssignments = emptyPool();
        const normalizePool = (pool = {}) => ({
            taijutsu: Number(pool.taijutsu) || 0,
            ninjutsu: Number(pool.ninjutsu) || 0,
            bloodline: Number(pool.bloodline) || 0,
            genjutsu: Number(pool.genjutsu) || 0,
        });
        const totalPool = (pool = {}) =>
            chakraTypes.reduce((sum, type) => sum + (Number(pool[type]) || 0), 0);
        const normalizePendingTurn = (pending = null) => ({
            queuedByActorSlot:
                pending && typeof pending.queuedByActorSlot === 'object' ? pending.queuedByActorSlot : {},
            queueOrder: Array.isArray(pending?.queueOrder)
                ? pending.queueOrder
                      .map((slot) => Number.parseInt(slot, 10))
                      .filter((slot) => Number.isInteger(slot) && slot >= 0)
                : [],
            unresolvedRandom: Number.isInteger(pending?.unresolvedRandom) ? pending.unresolvedRandom : 0,
            randomAssignments: {
                ...emptyPool(),
                ...(pending && typeof pending.randomAssignments === 'object'
                    ? pending.randomAssignments
                    : {}),
            },
            chakraExchanges: Array.isArray(pending?.chakraExchanges)
                ? pending.chakraExchanges
                      .map((exchange) => ({
                          gainType: typeof exchange?.gainType === 'string' ? exchange.gainType : '',
                          spendAssignments: normalizePool(exchange?.spendAssignments || {}),
                      }))
                      .filter((exchange) => chakraTypes.includes(exchange.gainType))
                : [],
        });
        const normalizeClassChoice = (value) =>
            typeof value === 'string' ? value.trim().toLowerCase() : '';
        const formatClassChoiceLabel = (value) => {
            const normalized = normalizeClassChoice(value);
            if (!normalized) return '';
            return normalized.charAt(0).toUpperCase() + normalized.slice(1);
        };
        const getClassChoiceOptions = (skill) =>
            Array.isArray(skill?.classChoiceOptions)
                ? skill.classChoiceOptions
                      .map((entry) => normalizeClassChoice(entry))
                      .filter(Boolean)
                : [];
        const getClassChoiceKey = (actorSlot, skillIdx) => {
            if (!Number.isInteger(actorSlot) || actorSlot < 0) return '';
            if (!Number.isInteger(skillIdx) || skillIdx < 0) return '';
            return `${actorSlot}:${skillIdx}`;
        };
        const getCurrentClassChoiceForCastingSkill = () => {
            if (!activeCastingSkill) return null;
            const options = Array.isArray(activeCastingSkill.classChoiceOptions)
                ? activeCastingSkill.classChoiceOptions
                : [];
            if (!options.length) return null;
            const pickerValue = normalizeClassChoice(skillInfo.classPickerEl?.value || '');
            if (pickerValue && options.includes(pickerValue)) {
                return pickerValue;
            }
            const key = getClassChoiceKey(activeCastingSkill.actorSlot, activeCastingSkill.skillIdx);
            const stored = normalizeClassChoice(classChoiceBySkillKey.get(key));
            if (stored && options.includes(stored)) {
                return stored;
            }
            return options[0];
        };

        const getActorUnitForSlot = (username, actorSlot) => {
            if (!username || !Number.isInteger(actorSlot) || actorSlot < 0) return null;
            const units = latestBoardState?.[username];
            if (!Array.isArray(units)) return null;
            return units[actorSlot] || null;
        };

        await hydratePlayerIdentity(verifiedUser);

        const getSkillReplacementMapFromUnit = (unit) => {
            const map = {};
            const statuses = Array.isArray(unit?.state?.statuses) ? unit.state.statuses : [];
            statuses.forEach((status) => {
                const remaining = Number(status?.remainingTurns) || 0;
                if (remaining <= 0) return;
                const byRemaining = status?.metadata?.skillReplacementsByRemainingTurns;
                const replacementsFromRemaining =
                    byRemaining && typeof byRemaining === 'object'
                        ? byRemaining[String(remaining)] || byRemaining[remaining]
                        : null;
                const replacements =
                    replacementsFromRemaining && typeof replacementsFromRemaining === 'object'
                        ? replacementsFromRemaining
                        : status?.metadata?.skillReplacements;
                if (!replacements || typeof replacements !== 'object') return;
                Object.entries(replacements).forEach(([fromId, toId]) => {
                    if (!fromId || !toId) return;
                    map[fromId] = toId;
                });
            });
            return map;
        };

        const getSkillTargetOverrideFromUnit = (unit, skillId) => {
            if (!skillId) return '';
            const statuses = Array.isArray(unit?.state?.statuses) ? unit.state.statuses : [];
            for (const status of statuses) {
                const remaining = Number(status?.remainingTurns) || 0;
                if (remaining <= 0) continue;
                const overrides = status?.metadata?.skillTargetOverrides;
                if (!overrides || typeof overrides !== 'object') continue;
                const override = typeof overrides[skillId] === 'string' ? overrides[skillId].trim() : '';
                if (override) return override;
            }
            return '';
        };

        const getEffectiveSkillForActorSlot = (actorSlot, baseSkillIdx) => {
            const meta = playerSkillMetaByKey.get(`${actorSlot}:${baseSkillIdx}`);
            const baseSkill = meta?.baseSkill || meta?.skill || null;
            if (!baseSkill) return null;
            const unit = getActorUnitForSlot(currentPlayerUsername, actorSlot);
            const replacementMap = getSkillReplacementMapFromUnit(unit);
            const rosterIndex = Number.isInteger(unit?.rosterIndex) ? unit.rosterIndex : null;
            const character = Number.isInteger(rosterIndex) ? getRosterData()?.[rosterIndex] : null;
            let resolvedSkill = baseSkill;
            const visited = new Set();
            while (resolvedSkill?.id && replacementMap[resolvedSkill.id] && !visited.has(resolvedSkill.id)) {
                visited.add(resolvedSkill.id);
                const replacementId = replacementMap[resolvedSkill.id];
                const replacementSkill = (Array.isArray(character?.skills) ? character.skills : []).find(
                    (skill) => skill?.id === replacementId
                ) || (getRosterData() || []).flatMap((entry) => entry?.skills || []).find(
                    (skill) => skill?.id === replacementId
                );
                if (!replacementSkill) break;
                resolvedSkill = replacementSkill;
            }
            const targetOverride = getSkillTargetOverrideFromUnit(unit, resolvedSkill?.id || '');
            const statuses = Array.isArray(unit?.state?.statuses) ? unit.state.statuses : [];
            const cooldownOverride = statuses.reduce((override, status) => {
                if ((Number(status?.remainingTurns) || 0) <= 0) return override;
                const value = status?.metadata?.skillCooldownOverridesBySkillId?.[resolvedSkill?.id];
                return Number.isFinite(value) && value >= 0 ? value : override;
            }, null);
            if (targetOverride || cooldownOverride !== null) {
                return { ...resolvedSkill,
                    ...(targetOverride ? { target: targetOverride } : {}),
                    ...(cooldownOverride !== null ? { cooldown: cooldownOverride } : {}),
                };
            }
            return resolvedSkill || baseSkill;
        };
        const getEnergyCost = (energy = []) => {
            const specific = emptyPool();
            let random = 0;
            (Array.isArray(energy) ? energy : []).forEach((entry) => {
                const normalized = typeof entry === 'string' ? entry.trim().toLowerCase() : '';
                if (normalized === 'random') {
                    random += 1;
                    return;
                }
                if (Object.prototype.hasOwnProperty.call(specific, normalized)) {
                    specific[normalized] += 1;
                }
            });
            return { specific, random };
        };

        const getStatusCostMetadata = (status) => {
            const metadata = status?.metadata || {};
            if (!status?.sourceSkillId || !status?.id) return metadata;
            const sourceSkill = (getRosterData() || [])
                .flatMap((character) => character?.skills || [])
                .find((skill) => skill?.id === status.sourceSkillId);
            const sourceEffect = sourceSkill?.effects?.find((effect) =>
                effect?.type === 'apply_status' && effect?.statusId === status.id
            );
            // Some cost modifiers are omitted from the client status payload.
            // Use the source skill for display, with server-returned values taking precedence.
            return { ...(sourceEffect?.metadata || {}), ...metadata };
        };

        const getActorCostReductions = (actorSlot) => {
            if (!Number.isInteger(actorSlot) || actorSlot < 0) {
                return { taijutsu: 0, ninjutsu: 0, bloodline: 0, genjutsu: 0, random: 0 };
            }
            const actorUnit = latestBoardState?.[currentPlayerUsername]?.[actorSlot];
            const statuses = Array.isArray(actorUnit?.state?.statuses) ? actorUnit.state.statuses : [];
            return statuses.reduce(
                (totals, status) => {
                    if ((Number(status?.remainingTurns) || 0) <= 0) return totals;
                    const metadata = getStatusCostMetadata(status);
                    const classScopedMap =
                        metadata.randomCostIncreaseForSkillClasses &&
                        typeof metadata.randomCostIncreaseForSkillClasses === 'object'
                            ? metadata.randomCostIncreaseForSkillClasses
                            : null;
                    return {
                        taijutsu: totals.taijutsu + (Number(metadata.taijutsuCostReduction) || 0),
                        ninjutsu: totals.ninjutsu + (Number(metadata.ninjutsuCostReduction) || 0),
                        bloodline: totals.bloodline + (Number(metadata.bloodlineCostReduction) || 0),
                        genjutsu: totals.genjutsu + (Number(metadata.genjutsuCostReduction) || 0),
                        taijutsuIncrease:
                            totals.taijutsuIncrease + (Number(metadata.taijutsuCostIncrease) || 0),
                        ninjutsuIncrease:
                            totals.ninjutsuIncrease + (Number(metadata.ninjutsuCostIncrease) || 0),
                        bloodlineIncrease:
                            totals.bloodlineIncrease + (Number(metadata.bloodlineCostIncrease) || 0),
                        genjutsuIncrease:
                            totals.genjutsuIncrease + (Number(metadata.genjutsuCostIncrease) || 0),
                        random: totals.random + (Number(metadata.randomCostReduction) || 0),
                        randomIncrease: totals.randomIncrease + (Number(metadata.randomCostIncrease) || 0),
                        nonMentalRandomIncrease:
                            totals.nonMentalRandomIncrease +
                            (Number(metadata.nonMentalRandomCostIncrease) || 0),
                        harmfulRandomIncrease:
                            totals.harmfulRandomIncrease +
                            Math.max(0, Number(metadata.randomCostIncreaseForHarmfulSkills) || 0),
                        classScopedRandomIncreaseMaps: classScopedMap
                            ? [...totals.classScopedRandomIncreaseMaps, classScopedMap]
                            : totals.classScopedRandomIncreaseMaps,
                        skillScopedRandomIncreaseMaps:
                            metadata.randomCostIncreaseForSkillIds &&
                            typeof metadata.randomCostIncreaseForSkillIds === 'object'
                                ? [...totals.skillScopedRandomIncreaseMaps, metadata.randomCostIncreaseForSkillIds]
                                : totals.skillScopedRandomIncreaseMaps,
                        skillScopedRandomReductionMaps:
                            metadata.randomCostReductionForSkillIds &&
                            typeof metadata.randomCostReductionForSkillIds === 'object'
                                ? [...totals.skillScopedRandomReductionMaps, metadata.randomCostReductionForSkillIds]
                                : totals.skillScopedRandomReductionMaps,
                    };
                },
                {
                    taijutsu: 0,
                    ninjutsu: 0,
                    bloodline: 0,
                    genjutsu: 0,
                    taijutsuIncrease: 0,
                    ninjutsuIncrease: 0,
                    bloodlineIncrease: 0,
                    genjutsuIncrease: 0,
                    random: 0,
                    randomIncrease: 0,
                    nonMentalRandomIncrease: 0,
                    harmfulRandomIncrease: 0,
                    classScopedRandomIncreaseMaps: [],
                    skillScopedRandomIncreaseMaps: [],
                    skillScopedRandomReductionMaps: [],
                }
            );
        };

        const getSkillCostOverrideEnergyList = (actorSlot, skill) => {
            if (!Number.isInteger(actorSlot) || actorSlot < 0 || !skill?.id) return null;
            const actorUnit = latestBoardState?.[currentPlayerUsername]?.[actorSlot];
            const statuses = Array.isArray(actorUnit?.state?.statuses) ? actorUnit.state.statuses : [];
            let resolvedOverride = null;
            statuses.forEach((status) => {
                const remaining = Number(status?.remainingTurns) || 0;
                if (remaining <= 0) return;
                const overrides = status?.metadata?.skillCostOverridesBySkillId;
                if (!overrides || typeof overrides !== 'object') return;
                const override = overrides[skill.id];
                if (!override || typeof override !== 'object') return;
                resolvedOverride = override;
            });
            return Array.isArray(resolvedOverride?.energy) ? resolvedOverride.energy : null;
        };

        const getEffectiveEnergyList = (energy = [], actorSlot = null, skill = null) => {
            const tierConfig = skill?.energyBySourceStatusMetadata;
            const actorUnit = Number.isInteger(actorSlot) && actorSlot >= 0
                ? latestBoardState?.[currentPlayerUsername]?.[actorSlot] : null;
            const tierStatus = tierConfig?.statusId && (actorUnit?.state?.statuses || []).find((status) =>
                status?.id === tierConfig.statusId && (Number(status?.remainingTurns) || 0) > 0
            );
            const tierValue = Math.max(0, Number(tierStatus?.metadata?.[tierConfig?.metadataKey]) || 0);
            const tier = Array.isArray(tierConfig?.tiers)
                ? [...tierConfig.tiers].sort((a, b) => Number(b?.min) - Number(a?.min))
                    .find((entry) => tierValue >= Math.max(0, Number(entry?.min) || 0))
                : null;
            const normalizedEnergy = (Array.isArray(tier?.energy) ? tier.energy : Array.isArray(energy) ? energy : []).filter((entry) => {
                const normalized = typeof entry === 'string' ? entry.trim().toLowerCase() : '';
                return normalized && normalized !== 'none' && normalized !== 'non';
            });
            const costOverrideEnergy = getSkillCostOverrideEnergyList(actorSlot, skill);
            if (costOverrideEnergy) {
                return costOverrideEnergy.filter((entry) => {
                    const normalized = typeof entry === 'string' ? entry.trim().toLowerCase() : '';
                    return normalized && normalized !== 'none' && normalized !== 'non';
                });
            }
            if (!Number.isInteger(actorSlot) || actorSlot < 0) {
                return normalizedEnergy;
            }
            const reductions = getActorCostReductions(actorSlot);
            const baseCost = getEnergyCost(normalizedEnergy);
            const specificReductions = {
                taijutsu: Math.max(0, reductions.taijutsu),
                ninjutsu: Math.max(0, reductions.ninjutsu),
                bloodline: Math.max(0, reductions.bloodline),
                genjutsu: Math.max(0, reductions.genjutsu),
            };
            const specificIncreases = {
                taijutsu: Math.max(0, reductions.taijutsuIncrease),
                ninjutsu: Math.max(0, reductions.ninjutsuIncrease),
                bloodline: Math.max(0, reductions.bloodlineIncrease),
                genjutsu: Math.max(0, reductions.genjutsuIncrease),
            };
            const skillClasses = Array.isArray(skill?.classes)
                ? skill.classes
                    .map((entry) => (typeof entry === 'string' ? entry.trim().toLowerCase() : ''))
                    .filter(Boolean)
                : [];
            const skillIsMental = skillClasses.includes('mental');
            const skillIsHarmful = (Array.isArray(skill?.effects) ? skill.effects : []).some((effect) => {
                if (['damage', 'health_steal_damage', 'execute_below_hp', 'destroy_destructible_defense'].includes(effect?.type)) return true;
                if (effect?.type === 'modify_cooldowns') {
                    return (Number(effect.amount) || 0) > 0 || Boolean(effect?.metadata?.harmful);
                }
                if (effect?.type !== 'apply_status') return false;
                const metadata = effect?.metadata || {};
                return Boolean(
                    metadata.harmful || metadata.cannotUseSkills || metadata.cannotUseHelpfulSkills ||
                    metadata.cannotUseHarmfulSkills || metadata.cannotUseNonMentalSkills ||
                    metadata.cannotUseNonStrategicSkills ||
                    metadata.useChosenSkillClassForCannotUseSkillClasses ||
                    (Array.isArray(metadata.cannotUseSkillClasses) && metadata.cannotUseSkillClasses.length > 0) ||
                    metadata.cannotReduceDamage || metadata.cannotBecomeInvulnerable || metadata.taunt
                );
            });
            const classScopedIncrease = (reductions.classScopedRandomIncreaseMaps || []).reduce(
                (sum, map) => {
                    let statusIncrease = 0;
                    Object.entries(map).forEach(([className, amount]) => {
                        const normalizedClass = String(className).toLowerCase() === 'energy'
                            ? 'chakra'
                            : String(className).toLowerCase();
                        if (!skillClasses.includes(normalizedClass)) return;
                        statusIncrease = Math.max(statusIncrease, Math.max(0, Number(amount) || 0));
                    });
                    return sum + statusIncrease;
                },
                0
            );
            const skillScopedIncrease = (reductions.skillScopedRandomIncreaseMaps || []).reduce(
                (sum, map) => sum + Math.max(0, Number(map?.[skill?.id]) || 0),
                0
            );
            // Display mirror of battleLogic getStunRandomCostIncrease: a stun this character turns into
            // extra cost (stunsBecomeRandomCost) adds its amount once to each skill it would lock.
            const isStrategicSkill = skillClasses.includes('strategic') || skillClasses.includes('mental');
            const stunCostIncrease = (latestBoardState?.[currentPlayerUsername]?.[actorSlot]?.state?.statuses || [])
                .reduce((most, status) => {
                    const locks = status?.metadata?.stunLocksAsCost;
                    if ((Number(status?.remainingTurns) || 0) <= 0 || !locks || typeof locks !== 'object') return most;
                    const covers = Boolean(locks.cannotUseSkills) ||
                        (skillIsHarmful && Boolean(locks.cannotUseHarmfulSkills)) ||
                        (!skillIsHarmful && Boolean(locks.cannotUseHelpfulSkills)) ||
                        ((locks.cannotUseNonMentalSkills || locks.cannotUseNonStrategicSkills) && !isStrategicSkill) ||
                        (Array.isArray(locks.cannotUseSkillClasses) ? locks.cannotUseSkillClasses : []).some((entry) => {
                            const name = String(entry).toLowerCase();
                            const normalized = name === 'energy' ? 'chakra' : name === 'mental' ? 'strategic' : name;
                            return skillClasses.some((cls) => (cls === 'energy' ? 'chakra' : cls === 'mental' ? 'strategic' : cls) === normalized);
                        });
                    return covers ? Math.max(most, Math.max(0, Number(status.metadata.stunRandomCostIncrease) || 0)) : most;
                }, 0);
            const randomIncrease =
                Math.max(0, reductions.randomIncrease) +
                (skillIsMental ? 0 : Math.max(0, reductions.nonMentalRandomIncrease)) +
                (skillIsHarmful ? reductions.harmfulRandomIncrease : 0) +
                classScopedIncrease + skillScopedIncrease + stunCostIncrease;
            const effective = [];
            chakraTypes.forEach((type) => {
                const amount = Math.max(0,
                    (baseCost.specific[type] || 0) - specificReductions[type] + specificIncreases[type]
                );
                for (let i = 0; i < amount; i += 1) {
                    effective.push(type.charAt(0).toUpperCase() + type.slice(1));
                }
            });
            const skillScopedReduction = (reductions.skillScopedRandomReductionMaps || []).reduce(
                (sum, map) => sum + Math.max(0, Number(map?.[skill?.id]) || 0),
                0
            );
            const effectiveRandom = Math.max(0,
                baseCost.random + randomIncrease - Math.max(0, reductions.random) - skillScopedReduction
            );
            for (let i = 0; i < effectiveRandom; i += 1) {
                effective.push('Random');
            }
            return applyTowerCostDiscountsToList(effective, actorUnit, skill);
        };

        // Display mirror of the server's Tower augment discounts (battleLogic
        // applyTowerCostDiscounts) so Tower costs read correctly; the server still decides.
        const applyTowerCostDiscountsToList = (list, actorUnit, skill) => {
            const discounts = (actorUnit?.state?.statuses || [])
                .filter((status) => (Number(status?.remainingTurns) || 0) > 0 && status?.metadata?.towerScroll &&
                    status.metadata.towerCostDiscount)
                .flatMap((status) => [].concat(status.metadata.towerCostDiscount));
            if (!discounts.length) return list;
            const next = list.slice();
            const classes = (skill?.classes || []).map((entry) => String(entry).toLowerCase());
            discounts.forEach((discount) => {
                if (!discount || discount.spent) return;
                if (Array.isArray(discount.skillClassesAny) && discount.skillClassesAny.length &&
                    !discount.skillClassesAny.some((entry) => classes.includes(String(entry).toLowerCase()))) return;
                if (Array.isArray(discount.excludeSkillIds) && discount.excludeSkillIds.includes(skill?.id)) return;
                if (Array.isArray(discount.skillIds) && !discount.skillIds.includes(skill?.id)) return;
                if (next.length < Math.max(2, Number(discount.minTotal) || 2)) return;
                const removeOne = (name) => {
                    const at = next.findIndex((entry) => String(entry).toLowerCase() === name);
                    if (at >= 0) next.splice(at, 1);
                    return at >= 0;
                };
                if (discount.chakraType) { removeOne(String(discount.chakraType).toLowerCase()); return; }
                if (removeOne('random')) return;
                if (discount.requireRandom || !discount.fallbackSpecific) return;
                const specific = next.find((entry) => String(entry).toLowerCase() !== 'random');
                if (specific) removeOne(String(specific).toLowerCase());
            });
            return next;
        };

        const setSkillInteractivity = (isPlayersTurn) => {
            playerSkillScrolls.forEach((scrollEl) => {
                scrollEl.classList.toggle('not-turn', !isPlayersTurn);
            });
            if (chakraDisplay) {
                chakraDisplay.style.visibility = isPlayersTurn ? 'visible' : 'hidden';
            }
            if (exchangeLabel) {
                exchangeLabel.style.visibility = isPlayersTurn ? 'visible' : 'hidden';
            }
            const battlefieldRenderContainer = document.getElementById('battlefield-render-container');
            if (battlefieldRenderContainer) {
                battlefieldRenderContainer.classList.toggle('hidden-turn', !isPlayersTurn);
            }
            if (!isPlayersTurn) {
                closeExchangeModal();
            }
            if (readyTextEl) {
                readyTextEl.textContent = isPlayersTurn ? READY_TEXT_PLAYER : READY_TEXT_OPPONENT;
            }
        };

        const canAffordSkill = (energy = [], pool = {}, actorSlot = null, skill = null) => {
            const normalizedPool = normalizePool(pool);
            const effectiveEnergy = getEffectiveEnergyList(energy, actorSlot, skill);
            const { specific, random } = getEnergyCost(effectiveEnergy);
            for (const type of chakraTypes) {
                if (normalizedPool[type] < specific[type]) {
                    return false;
                }
            }
            const leftover = {
                taijutsu: normalizedPool.taijutsu - specific.taijutsu,
                ninjutsu: normalizedPool.ninjutsu - specific.ninjutsu,
                bloodline: normalizedPool.bloodline - specific.bloodline,
                genjutsu: normalizedPool.genjutsu - specific.genjutsu,
            };
            return totalPool(leftover) >= random;
        };

        const getPendingReservationState = (excludedActorSlot = null) => {
            const pending = normalizePendingTurn(pendingTurnState);
            // playerPoolState comes straight from the server's chakraPools broadcast,
            // which already has every currently-queued skill's reservedSpecific (and
            // any assigned random chakra) subtracted at queue time. Do NOT subtract
            // those again here or already-spent chakra gets double-deducted, making
            // leftover chakra of a type disappear after just one skill uses it.
            const remainingPool = normalizePool(playerPoolState);
            const randomAssignments = normalizePool(pending.randomAssignments);
            let totalQueuedRandom = 0;
            let excludedQueuedRandom = 0;

            Object.values(pending.queuedByActorSlot || {}).forEach((queued) => {
                const queuedActorSlot = Number.parseInt(queued?.actorSlot, 10);
                const queuedRequiredRandom = Math.max(0, Number(queued?.requiredRandom) || 0);
                totalQueuedRandom += queuedRequiredRandom;
                if (Number.isInteger(excludedActorSlot) && queuedActorSlot === excludedActorSlot) {
                    excludedQueuedRandom += queuedRequiredRandom;
                }
            });

            const assignedRandomTotal = totalPool(randomAssignments);
            const queuedRandomExcludingActor = Math.max(0, totalQueuedRandom - excludedQueuedRandom);
            const reservedRandomTotal = Math.max(0, queuedRandomExcludingActor - assignedRandomTotal);

            return {
                remainingPool,
                reservedRandomTotal,
            };
        };

        const canAffordSkillWithPendingReservations = (energy = [], actorSlot = null, skill = null) => {
            const { remainingPool, reservedRandomTotal } = getPendingReservationState(actorSlot);
            const effectiveEnergy = getEffectiveEnergyList(energy, actorSlot, skill);
            const { specific, random } = getEnergyCost(effectiveEnergy);
            for (const type of chakraTypes) {
                if ((Number(remainingPool[type]) || 0) < specific[type]) {
                    return false;
                }
            }
            const leftover = {
                taijutsu: (Number(remainingPool.taijutsu) || 0) - specific.taijutsu,
                ninjutsu: (Number(remainingPool.ninjutsu) || 0) - specific.ninjutsu,
                bloodline: (Number(remainingPool.bloodline) || 0) - specific.bloodline,
                genjutsu: (Number(remainingPool.genjutsu) || 0) - specific.genjutsu,
            };
            return totalPool(leftover) >= reservedRandomTotal + random;
        };

        const getQueuedSkillForActorSlot = (actorSlot) => {
            const pending = normalizePendingTurn(pendingTurnState);
            return pending.queuedByActorSlot?.[String(actorSlot)] || null;
        };

        const clonePendingTurnState = (pending = pendingTurnState) =>
            JSON.parse(JSON.stringify(normalizePendingTurn(pending)));

        const applyOptimisticQueuedSkill = ({ actorSlot, skillIdx, skill, selection, classChoice = null }) => {
            const pending = clonePendingTurnState();
            const actorKey = String(actorSlot);
            const effectiveEnergy = getEffectiveEnergyList(skill?.energy || [], actorSlot, skill);
            const { specific, random } = getEnergyCost(effectiveEnergy);
            const nextPool = normalizePool(playerPoolState);

            const existing = pending.queuedByActorSlot?.[actorKey];
            if (existing) {
                chakraTypes.forEach((type) => {
                    nextPool[type] = (Number(nextPool[type]) || 0) + (Number(existing.reservedSpecific?.[type]) || 0);
                });
                pending.unresolvedRandom = Math.max(0, pending.unresolvedRandom - (Number(existing.requiredRandom) || 0));
            }

            chakraTypes.forEach((type) => {
                nextPool[type] = Math.max(0, (Number(nextPool[type]) || 0) - (Number(specific[type]) || 0));
            });
            pending.queuedByActorSlot = {
                ...(pending.queuedByActorSlot || {}),
                [actorKey]: {
                    actorSlot,
                    skillIndex: skillIdx,
                    targetSelection: selection,
                    ...(classChoice ? { classChoice } : {}),
                    reservedSpecific: { ...specific },
                    requiredRandom: random,
                },
            };
            pending.queueOrder = (Array.isArray(pending.queueOrder) ? pending.queueOrder : []).filter(
                (slot) => slot !== actorSlot
            );
            pending.queueOrder.push(actorSlot);
            pending.unresolvedRandom = Math.max(0, (Number(pending.unresolvedRandom) || 0) + random);
            pendingTurnState = pending;
            playerPoolState = nextPool;
            renderChakra(playerPoolState);
            applyQueuedSkillVisuals();
        };

        const applyOptimisticCancelQueuedSkill = (actorSlot) => {
            const pending = clonePendingTurnState();
            const actorKey = String(actorSlot);
            const existing = pending.queuedByActorSlot?.[actorKey];
            if (!existing) return;
            const nextPool = normalizePool(playerPoolState);
            chakraTypes.forEach((type) => {
                nextPool[type] = (Number(nextPool[type]) || 0) + (Number(existing.reservedSpecific?.[type]) || 0);
            });
            pending.unresolvedRandom = Math.max(0, pending.unresolvedRandom - (Number(existing.requiredRandom) || 0));
            delete pending.queuedByActorSlot[actorKey];
            pending.queueOrder = (Array.isArray(pending.queueOrder) ? pending.queueOrder : []).filter(
                (slot) => slot !== actorSlot
            );
            pendingTurnState = pending;
            playerPoolState = nextPool;
            renderChakra(playerPoolState);
            applyQueuedSkillVisuals();
        };

        const updateEndTurnButtons = () => {
            const pending = normalizePendingTurn(pendingTurnState);
            const hasUnresolvedRandom = pending.unresolvedRandom > 0;
            if (endTurnCancelButton) {
                endTurnCancelButton.style.opacity = '1';
            }
            if (endTurnOkButton) {
                endTurnOkButton.disabled = hasUnresolvedRandom;
                endTurnOkButton.style.opacity = hasUnresolvedRandom ? '0.4' : '1';
            }
        };

        const skillIsEnemyTargeting = (skill) => {
            const target = String(skill?.target || '').trim().toLowerCase();
            return target === 'single-enemy' || target === 'other-enemies' || target === 'all-enemy';
        };

        const getLiveStatuses = (unit) =>
            (Array.isArray(unit?.state?.statuses) ? unit.state.statuses : []).filter(
                (status) => Math.max(0, Number(status?.remainingTurns) || 0) > 0
            );

        const getNormalizedSkillClasses = (skill) =>
            (Array.isArray(skill?.classes) ? skill.classes : [])
                .map((entry) => (typeof entry === 'string' ? entry.trim().toLowerCase() : ''))
                .filter(Boolean);

        const hasLiveStatusMetadataFlag = (unit, flagName) =>
            getLiveStatuses(unit).some((status) => Boolean(status?.metadata?.[flagName]));

        const doesSkillIgnoreInvulnerability = (skill) => {
            if (!skill) return false;
            if (Boolean(skill.ignoreInvulnerability)) return true;
            if (Array.isArray(skill.effects)) {
                return skill.effects.some(
                    (effect) =>
                        Boolean(effect?.ignoreInvulnerability) ||
                        Boolean(effect?.metadata?.ignoreInvulnerability)
                );
            }
            return false;
        };

        // Mirrors the server: some skills ignore invulnerability once their user has enough stacks.
        const hasSkillInvulnerabilityStacks = (skill, actorUnit) => {
            const rule = skill?.ignoreInvulnerabilityAtStacks;
            if (!rule?.statusId || !rule?.metadataKey) return false;
            const status = getLiveStatuses(actorUnit).find((entry) => entry?.id === rule.statusId);
            return (Number(status?.metadata?.[rule.metadataKey]) || 0) >= Math.max(1, Number(rule.value) || 1);
        };

        const canActorIgnoreTargetInvulnerability = ({ actorUnit, skill, targetUnit }) => {
            if (doesSkillIgnoreInvulnerability(skill) || hasSkillInvulnerabilityStacks(skill, actorUnit) ||
                hasLiveStatusMetadataFlag(actorUnit, 'ignoreEnemyInvulnerability')) {
                return true;
            }
            // Hidden permanent passives (hideTooltip) never reach the client board, so read them
            // from the actor's canonical character definition instead.
            const actorDefinition =
                Number.isInteger(actorUnit?.rosterIndex) && Array.isArray(getRosterData())
                    ? getRosterData()[actorUnit.rosterIndex]
                    : null;
            if (
                actorUnit?.alive !== false &&
                (Array.isArray(actorDefinition?.startStatuses) ? actorDefinition.startStatuses : []).some(
                    (status) =>
                        Boolean(status?.metadata?.permanent) &&
                        Boolean(status?.metadata?.hideTooltip) &&
                        Boolean(status?.metadata?.ignoreEnemyInvulnerability)
                )
            ) {
                return true;
            }
            const skillId = typeof skill?.id === 'string' ? skill.id.trim() : '';
            if (
                skillId &&
                getLiveStatuses(actorUnit).some((status) => {
                    const skillIds = Array.isArray(status?.metadata?.ignoreInvulnerabilityForSkillIds)
                        ? status.metadata.ignoreInvulnerabilityForSkillIds
                        : [];
                    return skillIds.includes(skillId);
                })
            ) {
                return true;
            }
            const actorCharacter =
                Number.isInteger(actorUnit?.rosterIndex) && Array.isArray(getRosterData())
                    ? getRosterData()[actorUnit.rosterIndex]
                    : null;
            const actorCharacterId = actorCharacter?.id || actorCharacter?.characterId || null;
            return getLiveStatuses(targetUnit).some((status) => {
                const skillIds = Array.isArray(status?.metadata?.ignoreInvulnerabilityFromSourceSkillIdsAny)
                    ? status.metadata.ignoreInvulnerabilityFromSourceSkillIdsAny
                    : [];
                if (skillIds.includes(skill?.id)) return true;
                return (
                    actorCharacterId &&
                    status?.metadata?.ignoreInvulnerabilityFromSourceCharacterId === actorCharacterId
                );
            });
        };

        const isUnitInvulnerableForSkill = (unit, skill) => {
            const skillClasses = getNormalizedSkillClasses(skill);
            if (getLiveStatuses(unit).some((s) => Boolean(s?.metadata?.cannotBecomeInvulnerable))) {
                return false;
            }
            return getLiveStatuses(unit).some((status) => {
                const metadata = status?.metadata || {};
                if (metadata.invulnerableToAllSkills || metadata.invulnerableToAffliction) return true;
                if (metadata.invulnerableToNonStrategicSkills && !skillClasses.includes('strategic')) return true;
                if (metadata.invulnerable && !skillClasses.includes('affliction')) return true;
                if (metadata.invulnerableToNonAffliction && !skillClasses.includes('affliction')) return true;
                const blockedClasses = Array.isArray(metadata.invulnerableToSkillClasses)
                    ? metadata.invulnerableToSkillClasses
                    : [];
                return blockedClasses.some((entry) => skillClasses.includes(String(entry).toLowerCase()));
            });
        };

        const doesUnitSatisfySkillTargetCondition = (unit, skill) => {
            if (!unit || !skill) return true;
            const condition = skill.targetCondition;
            if (!condition || typeof condition !== 'object') return true;
            const statuses = Array.isArray(unit?.state?.statuses) ? unit.state.statuses : [];
            const hasStatusId = (statusId) =>
                statuses.some(
                    (status) => status?.id === statusId && Math.max(0, Number(status?.remainingTurns) || 0) > 0
                );

            if (condition?.statusId && !hasStatusId(condition.statusId)) return false;
            if (
                Array.isArray(condition?.statusIdsAny) &&
                condition.statusIdsAny.length > 0 &&
                !condition.statusIdsAny.some((statusId) => hasStatusId(statusId))
            ) {
                return false;
            }
            if (condition?.missingStatusId && hasStatusId(condition.missingStatusId)) return false;
            return true;
        };

        const filterTargetOptionsForCurrentBoard = (options, castingSkill = activeCastingSkill) => {
            if (!options || !Array.isArray(options.targets)) return options;
            if (!latestBoardState || typeof latestBoardState !== 'object') return options;
            const skill = castingSkill?.skill || null;
            const targets = options.targets.filter((target) => {
                const slot = Number.parseInt(target?.slot, 10);
                const unit = latestBoardState?.[target?.username]?.[slot];
                const hp = Number(unit?.hp);
                const dead = unit?.alive === false || (Number.isFinite(hp) && hp <= 0);
                if (!unit || dead) return false;
                if (!doesUnitSatisfySkillTargetCondition(unit, skill)) return false;
                // Invulnerability is not re-checked here: the server already applied it, including
                // effects hidden from this board (such as Zabuza's Silent Killing).
                return true;
            });
            return { ...options, targets };
        };

        const isActorEnemyTargetingStunned = (actorUnit) => {
            const statuses = Array.isArray(actorUnit?.state?.statuses) ? actorUnit.state.statuses : [];
            return statuses.some((status) => (Number(status?.remainingTurns) || 0) > 0 && status?.metadata?.cannotUseHarmfulSkills);
        };

        const isSkillBlockedByClassLock = (actorUnit, skill) => {
            const skillClasses = Array.isArray(skill?.classes)
                ? skill.classes
                    .map((entry) => (typeof entry === 'string' ? entry.trim().toLowerCase() : ''))
                    .filter(Boolean)
                : [];
            const statuses = Array.isArray(actorUnit?.state?.statuses) ? actorUnit.state.statuses : [];
            // There is no Mental class: a non-Mental or non-Strategic stun leaves only Strategic skills.
            const isStrategic = skillClasses.includes('strategic') || skillClasses.includes('mental');
            if (statuses.some((status) => (Number(status?.remainingTurns) || 0) > 0 &&
                (status?.metadata?.cannotUseNonMentalSkills || status?.metadata?.cannotUseNonStrategicSkills)) && !isStrategic) {
                return true;
            }
            if (!skillClasses.length) return false;
            const blockedClasses = new Set(
                statuses.flatMap((status) => {
                    if ((Number(status?.remainingTurns) || 0) <= 0) return [];
                    const blocked = status?.metadata?.cannotUseSkillClasses;
                    if (!Array.isArray(blocked)) return [];
                    return blocked
                        .map((entry) => (typeof entry === 'string' ? entry.trim().toLowerCase() : ''))
                        .filter(Boolean);
                })
            );
            if (!blockedClasses.size) return false;
            return skillClasses.some((entry) => blockedClasses.has(entry));
        };

        const isSkillBlockedByIndexLock = (actorUnit, skillIdx) => {
            const statuses = Array.isArray(actorUnit?.state?.statuses) ? actorUnit.state.statuses : [];
            return statuses.some((status) => {
                if ((Number(status?.remainingTurns) || 0) <= 0) return false;
                const blocked = status?.metadata?.cannotUseSkillIndices;
                if (!Array.isArray(blocked)) return false;
                return blocked.some((entry) => Number.parseInt(entry, 10) === Number.parseInt(skillIdx, 10));
            });
        };

        const isSkillBlockedByActorCondition = (actorUnit, skill) => {
            const condition = skill?.actorCondition;
            if (!condition || typeof condition !== 'object') return false;
            const statuses = Array.isArray(actorUnit?.state?.statuses) ? actorUnit.state.statuses : [];
            const hasStatusId = (statusId) =>
                statuses.some(
                    (status) =>
                        status?.id === statusId && Math.max(0, Number(status?.remainingTurns) || 0) > 0
                );
            if (condition?.statusId && !hasStatusId(condition.statusId)) return true;
            if (
                Array.isArray(condition?.statusIdsAny) &&
                condition.statusIdsAny.length > 0 &&
                !condition.statusIdsAny.some((statusId) => hasStatusId(statusId))
            ) {
                return true;
            }
            if (condition?.missingStatusId && hasStatusId(condition.missingStatusId)) return true;
            const currentHp = Math.max(0, Number(actorUnit?.hp) || 0);
            const hpAtMost = Number(condition?.sourceCurrentHpAtMost);
            if (Number.isFinite(hpAtMost) && currentHp > hpAtMost) return true;
            const hpAtLeast = Number(condition?.sourceCurrentHpAtLeast);
            if (Number.isFinite(hpAtLeast) && currentHp < hpAtLeast) return true;
            return false;
        };

        const getCooldownRemainingForMeta = (meta, actorUnit) => {
            const cooldowns = actorUnit?.state?.cooldowns || {};
            const effectiveSkill = getEffectiveSkillForActorSlot(meta.actorSlot, meta.skillIdx) || meta?.skill;
            const baseSkill = playerSkillMetaByKey.get(`${meta.actorSlot}:${meta.skillIdx}`)?.baseSkill;
            const skillId = effectiveSkill?.useBaseSkillCooldown && baseSkill?.id
                ? baseSkill.id
                : effectiveSkill?.id;
            if (!skillId) return 0;
            return Math.max(0, Number(cooldowns[skillId]) || 0);
        };
        const isActorStunned = (actorUnit) => {
            const statuses = Array.isArray(actorUnit?.state?.statuses) ? actorUnit.state.statuses : [];
            return statuses.some((status) => (Number(status?.remainingTurns) || 0) > 0 && status?.metadata?.cannotUseSkills);
        };

        const hasValidTargetsForSkill = (meta, actorUnit, effectiveSkill) => {
            if (!effectiveSkill || !latestBoardState) return true;
            const targetType = effectiveSkill.target;
            if (targetType === 'self') return true;

            const opponentUsername = currentOpponentUsername;
            const opponentUnits = opponentUsername && Array.isArray(latestBoardState[opponentUsername])
                ? latestBoardState[opponentUsername]
                : [];
            const playerUnits = currentPlayerUsername && Array.isArray(latestBoardState[currentPlayerUsername])
                ? latestBoardState[currentPlayerUsername]
                : [];

            const actorSlot = meta.actorSlot;

            const isValidUnitTarget = (unit, username, slot, enemyTargeting = false) => {
                if (!unit) return false;
                const hp = Number(unit.hp);
                const dead = unit.alive === false || (Number.isFinite(hp) && hp <= 0);
                if (dead) return false;
                if (!doesUnitSatisfySkillTargetCondition(unit, effectiveSkill)) return false;
                if (
                    enemyTargeting &&
                    username !== currentPlayerUsername &&
                    isUnitInvulnerableForSkill(unit, effectiveSkill) &&
                    !canActorIgnoreTargetInvulnerability({ actorUnit, skill: effectiveSkill, targetUnit: unit })
                ) {
                    return false;
                }
                return true;
            };

            if (targetType === 'single-enemy' || targetType === 'all-enemy') {
                return opponentUnits.some((unit, slot) => isValidUnitTarget(unit, opponentUsername, slot, true));
            }

            if (targetType === 'single-ally') {
                return playerUnits.some(
                    (unit, slot) => slot !== actorSlot && isValidUnitTarget(unit, currentPlayerUsername, slot, false)
                );
            }

            if (targetType === 'self-or-single-ally' || targetType === 'all-allies' || targetType === 'all-ally') {
                return playerUnits.some((unit, slot) => isValidUnitTarget(unit, currentPlayerUsername, slot, false));
            }

            if (targetType === 'single-character') {
                const allyValid = playerUnits.some(
                    (unit, slot) => slot !== actorSlot && isValidUnitTarget(unit, currentPlayerUsername, slot, false)
                );
                const enemyValid = opponentUnits.some((unit, slot) =>
                    isValidUnitTarget(unit, opponentUsername, slot, true)
                );
                return allyValid || enemyValid;
            }

            if (targetType === 'self-and-all-enemies') {
                return isValidUnitTarget(playerUnits[actorSlot], currentPlayerUsername, actorSlot, false) ||
                    opponentUnits.some((unit, slot) => isValidUnitTarget(unit, opponentUsername, slot, true));
            }

            if (targetType === 'self-or-single-enemy') {
                const selfValid = isValidUnitTarget(playerUnits[actorSlot], currentPlayerUsername, actorSlot, false);
                const enemyValid = opponentUnits.some((unit, slot) =>
                    isValidUnitTarget(unit, opponentUsername, slot, true)
                );
                return selfValid || enemyValid;
            }

            if (targetType === 'single-target' || targetType === 'all-characters' || targetType === 'all-target') {
                const allyValid = playerUnits.some((unit, slot) =>
                    isValidUnitTarget(unit, currentPlayerUsername, slot, false)
                );
                const enemyValid = opponentUnits.some((unit, slot) =>
                    isValidUnitTarget(unit, opponentUsername, slot, true)
                );
                return allyValid || enemyValid;
            }

            return true;
        };

        // Single source of truth for "can this skill button be used right now",
        // shared by the greyed-out rendering pass and the click handler so the two
        // can never disagree (previously the click handler used a looser
        // affordability check than the one driving the greyed-out visual state,
        // so a visually-disabled skill could still be clicked).
        const isSkillUsable = (meta, actorUnit) => {
            const actorHp = Number(actorUnit?.hp);
            const actorDead = actorUnit?.alive === false || (Number.isFinite(actorHp) && actorHp <= 0);
            if (actorDead) return false;
            const cooldownRemaining = getCooldownRemainingForMeta(meta, actorUnit);
            if (cooldownRemaining > 0 || isActorStunned(actorUnit)) return false;
            const effectiveSkill = getEffectiveSkillForActorSlot(meta.actorSlot, meta.skillIdx) || meta?.skill;
            if (isActorEnemyTargetingStunned(actorUnit) && skillIsEnemyTargeting(effectiveSkill)) return false;
            if (isSkillBlockedByClassLock(actorUnit, effectiveSkill)) return false;
            if (isSkillBlockedByIndexLock(actorUnit, meta.skillIdx)) return false;
            if (isSkillBlockedByActorCondition(actorUnit, effectiveSkill)) return false;
            // The server lists skills with no legal target this turn; fall back to local checks without it.
            const serverSkillsWithoutTargets = actorUnit?.state?.skillsWithoutTargets;
            if (Array.isArray(serverSkillsWithoutTargets)) {
                if (serverSkillsWithoutTargets.includes(meta.skillIdx)) return false;
            } else if (!hasValidTargetsForSkill(meta, actorUnit, effectiveSkill)) {
                return false;
            }
            const isPlayersTurn =
                currentPlayerUsername && currentTurnUsername && currentPlayerUsername === currentTurnUsername;
            if (!isPlayersTurn) return false;
            const queued = getQueuedSkillForActorSlot(meta.actorSlot);
            if (queued) {
                // The already-queued skill stays clickable so it can be cancelled;
                // every other skill for that actor is locked until it's cancelled.
                return queued.skillIndex === meta.skillIdx;
            }
            return canAffordSkillWithPendingReservations(effectiveSkill?.energy, meta.actorSlot, effectiveSkill);
        };

        const updateSkillAffordability = () => {
            const playerUnits = currentPlayerUsername && latestBoardState
                ? latestBoardState[currentPlayerUsername]
                : null;
            playerSkillMetaByKey.forEach((meta) => {
                const imgEl = meta?.imgEl;
                if (!imgEl) return;
                const actorUnit = Array.isArray(playerUnits) ? playerUnits[meta.actorSlot] : null;
                const usable = isSkillUsable(meta, actorUnit);
                imgEl.style.opacity = usable ? '1' : '0.4';
                // Deliberately no pointer-events blocking here: the skill stays
                // clickable to view its info at any time, even when it can't be
                // cast right now. onSkillClick is what gates the actual cast
                // attempt via the same isSkillUsable predicate.
            });
        };

        const getCooldownBadgeForImage = (imgEl) => {
            if (!imgEl) return null;
            const container = imgEl.closest('.skillscrollingame');
            if (!container) return null;
            const actorSlot = imgEl.dataset.actorSlot;
            const skillIdx = imgEl.dataset.skillIdx;
            const selector =
                `.skill-cooldown-badge[data-actor-slot="${actorSlot}"][data-skill-idx="${skillIdx}"]`;
            const existing = container.querySelector(selector);
            if (existing) return existing;
            const badge = document.createElement('div');
            badge.className = 'skill-cooldown-badge';
            badge.dataset.actorSlot = actorSlot || '';
            badge.dataset.skillIdx = skillIdx || '';
            container.appendChild(badge);
            return badge;
        };

        const renderSkillCooldownBadges = (data) => {
            const board = data?.board && typeof data.board === 'object' ? data.board : null;
            const playerUnits = currentPlayerUsername && board ? board[currentPlayerUsername] : null;
            playerSkillMetaByKey.forEach((meta) => {
                if (!meta?.imgEl) return;
                const badge = getCooldownBadgeForImage(meta.imgEl);
                if (!badge) return;
                const actorUnit = Array.isArray(playerUnits) ? playerUnits[meta.actorSlot] : null;
                const cooldownRemaining = getCooldownRemainingForMeta(meta, actorUnit);
                if (cooldownRemaining > 0) {
                    badge.textContent = String(cooldownRemaining);
                    badge.style.display = 'flex';
                    // Center over the icon's rendered box (inside its border).
                    const img = meta.imgEl;
                    if (img.offsetParent === badge.offsetParent && img.clientWidth > 0) {
                        badge.style.left = `${img.offsetLeft + img.clientLeft}px`;
                        badge.style.top = `${img.offsetTop + img.clientTop}px`;
                        badge.style.width = `${img.clientWidth}px`;
                        badge.style.height = `${img.clientHeight}px`;
                    }
                } else {
                    badge.textContent = '';
                    badge.style.display = 'none';
                }
            });
        };

        const applyQueuedSkillVisuals = () => {
            measureIngameStep('applyQueuedSkillVisuals', () => {
                const pending = normalizePendingTurn(pendingTurnState);
                const nextQueuedKeys = new Set();
                Object.values(pending.queuedByActorSlot || {}).forEach((queued) => {
                    const key = `${queued.actorSlot}:${queued.skillIndex}`;
                    nextQueuedKeys.add(key);
                    const meta = playerSkillMetaByKey.get(key);
                    if (!meta?.imgEl) return;
                    meta.imgEl.classList.add('selected-target');
                    if (!queuedSkillKeySet.has(key) || !meta.imgEl.style.transform) {
                        animateSkillToQueue(meta.imgEl);
                    }
                });
                queuedSkillKeySet.forEach((key) => {
                    if (nextQueuedKeys.has(key)) return;
                    const meta = playerSkillMetaByKey.get(key);
                    if (!meta?.imgEl) return;
                    meta.imgEl.classList.remove('selected-target');
                    meta.imgEl.style.transform = '';
                });
                queuedSkillKeySet = nextQueuedKeys;
                renderSkillOrderQueue();
                updateSkillAffordability();
                renderQueuedTargetTooltips();
                renderDynamicSkillIcons();
            });
        };

        const getOrderedQueuedEntries = () => {
            const pending = normalizePendingTurn(pendingTurnState);
            const bySlot = pending.queuedByActorSlot || {};
            const ordered = [];
            const used = new Set();
            pending.queueOrder.forEach((slot) => {
                const key = String(slot);
                const queued = bySlot[key];
                if (!queued) return;
                ordered.push(queued);
                used.add(key);
            });
            Object.entries(bySlot).forEach(([slotKey, queued]) => {
                if (used.has(slotKey)) return;
                ordered.push(queued);
            });
            return ordered;
        };

        const reorderQueuedSkills = async (actorSlots = []) => {
            if (!matchIdFromUrl) return;
            try {
                const response = await window.ArenaSession.fetch(
                    `${API_BASE_URL}/api/match/${encodeURIComponent(matchIdFromUrl)}/skill/reorder`,
                    {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        credentials: 'include',
                        body: JSON.stringify({ actorSlots }),
                    }
                );
                const data = await response.json();
                if (!response.ok || !data?.ok) {
                    throw new Error(data?.error || 'Unable to reorder queued skills.');
                }
                pendingTurnState = normalizePendingTurn(data.pendingTurn);
                applyQueuedSkillVisuals();
                syncTurnState(data.currentTurn, data.turnExpiresAt);
            } catch (error) {
                console.warn('Failed to reorder queued skills.', error);
            }
        };

        const renderSkillOrderQueue = () => {
            if (!skillOrderEl) return;
            const queuedEntries = getOrderedQueuedEntries();
            skillOrderEl.innerHTML = '';

            const playerUnits = currentPlayerUsername && latestBoardState?.[currentPlayerUsername];
            if (Array.isArray(playerUnits)) {
                playerUnits.forEach((unit, slot) => {
                    if (!unit || unit.alive === false) return;
                    const statuses = Array.isArray(unit.state?.statuses) ? unit.state.statuses : [];
                    statuses.forEach((status) => {
                        const ongoingClass = String(status?.metadata?.ongoingClass || '').trim().toLowerCase();
                        if ((ongoingClass === 'action' || ongoingClass === 'control') && (Number(status?.remainingTurns) || 0) > 0) {
                            const sourceSkillId = status?.sourceSkillId;
                            const skillObj = sourceSkillId ? findSkillById(sourceSkillId) : null;
                            const skillName = skillObj?.name || status?.metadata?.sourceSkillName || status.id || 'Ongoing Skill';
                            const badge = document.createElement('div');
                            badge.className = 'skillpreview ongoing-badge';
                            badge.title = `Ongoing ${ongoingClass.toUpperCase()}: ${skillName}`;
                            if (skillObj?.skillimage) {
                                badge.style.backgroundImage = `url('${skillObj.skillimage}')`;
                                badge.style.backgroundSize = 'cover';
                            } else {
                                badge.textContent = ongoingClass === 'control' ? 'CTRL' : 'ACT';
                                badge.style.backgroundColor = ongoingClass === 'control' ? '#9c27b0' : '#2196f3';
                                badge.style.color = '#fff';
                                badge.style.fontWeight = 'bold';
                                badge.style.fontSize = '10px';
                                badge.style.display = 'flex';
                                badge.style.alignItems = 'center';
                                badge.style.justifyContent = 'center';
                            }
                            skillOrderEl.appendChild(badge);
                        }
                    });
                });
            }

            let activePointerDrag = null;

            queuedEntries.forEach((queued, qIdx) => {
                const actorSlot = Number.parseInt(queued.actorSlot, 10);
                const skillIdx = Number.parseInt(queued.skillIndex, 10);
                const meta = playerSkillMetaByKey.get(`${actorSlot}:${skillIdx}`);
                const effectiveSkill = getEffectiveSkillForActorSlot(actorSlot, skillIdx) || meta?.skill;

                const itemWrapper = document.createElement('div');
                itemWrapper.className = 'skillorder-item';
                itemWrapper.dataset.actorSlot = String(actorSlot);
                itemWrapper.dataset.skillIndex = String(skillIdx);
                itemWrapper.dataset.queueIndex = String(qIdx);
                itemWrapper.title = `${qIdx + 1}. ${effectiveSkill?.name || 'Queued Skill'} (Tap to swap position, or drag to reorder)`;

                const orderBadge = document.createElement('span');
                orderBadge.className = 'skillorder-seq-badge';
                orderBadge.textContent = String(qIdx + 1);
                itemWrapper.appendChild(orderBadge);

                const preview = document.createElement('img');
                preview.className = 'skillpreview';
                preview.alt = effectiveSkill?.name || `Queued Skill ${skillIdx + 1}`;
                preview.src = effectiveSkill?.skillimage || '';
                preview.onerror = () => {
                    preview.style.display = 'none';
                    const fallback = document.createElement('div');
                    fallback.className = 'skillpreview skillpreview-text';
                    fallback.textContent = effectiveSkill?.name ? effectiveSkill.name.slice(0, 3).toUpperCase() : 'SKL';
                    fallback.title = effectiveSkill?.name || 'Queued Skill';
                    itemWrapper.appendChild(fallback);
                };
                itemWrapper.appendChild(preview);

                let dragMoved = false;

                itemWrapper.addEventListener('pointerdown', (e) => {
                    if (queuedEntries.length <= 1) return;
                    dragMoved = false;
                    try {
                        itemWrapper.setPointerCapture(e.pointerId);
                    } catch (_) {}

                    const rect = itemWrapper.getBoundingClientRect();
                    const ghost = itemWrapper.cloneNode(true);
                    ghost.className = 'skillorder-drag-ghost';
                    ghost.style.left = `${rect.left}px`;
                    ghost.style.top = `${rect.top}px`;
                    ghost.style.width = `${rect.width}px`;
                    ghost.style.height = `${rect.height}px`;
                    document.body.appendChild(ghost);

                    itemWrapper.classList.add('is-dragging-origin');

                    activePointerDrag = {
                        pointerId: e.pointerId,
                        actorSlot,
                        ghost,
                        startX: e.clientX,
                        startY: e.clientY,
                    };
                });

                itemWrapper.addEventListener('pointermove', (e) => {
                    if (!activePointerDrag || activePointerDrag.pointerId !== e.pointerId) return;
                    const dx = e.clientX - activePointerDrag.startX;
                    const dy = e.clientY - activePointerDrag.startY;
                    if (Math.abs(dx) > 5 || Math.abs(dy) > 5) {
                        dragMoved = true;
                    }
                    if (activePointerDrag.ghost) {
                        activePointerDrag.ghost.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(1.12)`;
                    }

                    document.querySelectorAll('.skillorder-item').forEach((el) => {
                        const r = el.getBoundingClientRect();
                        if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) {
                            if (Number.parseInt(el.dataset.actorSlot, 10) !== actorSlot) {
                                el.classList.add('drop-target-over');
                            } else {
                                el.classList.remove('drop-target-over');
                            }
                        } else {
                            el.classList.remove('drop-target-over');
                        }
                    });
                });

                const endDrag = (e) => {
                    if (!activePointerDrag || activePointerDrag.pointerId !== e.pointerId) return;
                    try {
                        itemWrapper.releasePointerCapture(e.pointerId);
                    } catch (_) {}

                    if (activePointerDrag.ghost) {
                        activePointerDrag.ghost.remove();
                    }
                    itemWrapper.classList.remove('is-dragging-origin');

                    let dropTargetSlot = null;
                    document.querySelectorAll('.skillorder-item').forEach((el) => {
                        const r = el.getBoundingClientRect();
                        if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) {
                            dropTargetSlot = Number.parseInt(el.dataset.actorSlot, 10);
                        }
                        el.classList.remove('drop-target-over');
                    });

                    activePointerDrag = null;

                    if (dragMoved && Number.isInteger(dropTargetSlot) && dropTargetSlot !== actorSlot) {
                        const currentOrder = getOrderedQueuedEntries().map((entry) =>
                            Number.parseInt(entry.actorSlot, 10)
                        );
                        const fromIdx = currentOrder.indexOf(actorSlot);
                        const toIdx = currentOrder.indexOf(dropTargetSlot);
                        if (fromIdx >= 0 && toIdx >= 0) {
                            const nextOrder = currentOrder.slice();
                            const [moved] = nextOrder.splice(fromIdx, 1);
                            nextOrder.splice(toIdx, 0, moved);
                            reorderQueuedSkills(nextOrder).catch((err) =>
                                console.warn('Queued reorder failed.', err)
                            );
                        }
                    } else if (!dragMoved) {
                        const currentOrder = getOrderedQueuedEntries().map((entry) =>
                            Number.parseInt(entry.actorSlot, 10)
                        );
                        if (currentOrder.length === 2) {
                            const nextOrder = [currentOrder[1], currentOrder[0]];
                            reorderQueuedSkills(nextOrder).catch((err) =>
                                console.warn('Queued reorder failed.', err)
                            );
                        } else if (currentOrder.length > 2) {
                            const fromIdx = currentOrder.indexOf(actorSlot);
                            if (fromIdx >= 0) {
                                const nextOrder = currentOrder.slice();
                                const [moved] = nextOrder.splice(fromIdx, 1);
                                nextOrder.unshift(moved);
                                reorderQueuedSkills(nextOrder).catch((err) =>
                                    console.warn('Queued reorder failed.', err)
                                );
                            }
                        }
                    }
                };

                itemWrapper.addEventListener('pointerup', endDrag);
                itemWrapper.addEventListener('pointercancel', endDrag);

                skillOrderEl.appendChild(itemWrapper);
            });
        };

        const clearTargetHighlights = () => {
            document.querySelectorAll('.target-overlay').forEach((el) => el.remove());
        };

        const clearTargetingSkillVisual = () => {
            document.querySelectorAll('.skillimage.targeting-skill').forEach((el) =>
                el.classList.remove('targeting-skill')
            );
        };

        const getCardByUsernameSlot = (username, slot) => {
            if (!Number.isInteger(slot) || slot < 0) return null;
            if (username === currentPlayerUsername) return playerCards[slot] || null;
            if (username === currentOpponentUsername) return enemyCards[slot] || null;
            return null;
        };

        const renderTargetHighlights = (options) => {
            clearTargetHighlights();
            const filteredOptions = filterTargetOptionsForCurrentBoard(options);
            if (options === activeTargetOptions) {
                activeTargetOptions = filteredOptions;
            }
            if (!filteredOptions || !Array.isArray(filteredOptions.targets)) return;
            filteredOptions.targets.forEach((target) => {
                const card = getCardByUsernameSlot(target.username, target.slot);
                if (!card) return;
                const face = card.querySelector('.character-face');
                if (!face) return;
                const overlay = document.createElement('div');
                overlay.className = 'target-overlay';
                face.parentElement?.appendChild(overlay);
            });
        };

        const animateSkillToQueue = (skillEl) => {
            const skillScroll = skillEl?.closest('.skillscrollingame');
            if (!skillScroll) return;
            const queueEl = skillScroll.querySelector('.skillqueue');
            if (!queueEl) return;
            // Reset before measuring
            skillEl.style.transform = '';
            const skillRect = skillEl.getBoundingClientRect();
            const queueRect = queueEl.getBoundingClientRect();
            const dx = queueRect.left - skillRect.left;
            const dy = queueRect.top - skillRect.top;
            skillEl.style.transform = `translate(${dx}px, ${dy}px)`;
        };

        const updateTimerBar = () => {
            if (!timerBar) return;
            if (!turnExpiresAtMs) {
                timerBar.style.width = `${TIMER_MAX_WIDTH}px`;
                return;
            }
            const remaining = Math.max(0, turnExpiresAtMs - Date.now());
            const ratio = remaining / TURN_DURATION_MS;
            const widthPx = Math.max(0, Math.round(TIMER_MAX_WIDTH * ratio));
            timerBar.style.width = `${widthPx}px`;
            if (remaining > 0 && remaining <= 10000) {
                timerBar.classList.add('timer-low-time');
            } else {
                timerBar.classList.remove('timer-low-time');
            }
            if (
                remaining <= 0 &&
                currentPlayerUsername &&
                currentTurnUsername === currentPlayerUsername &&
                normalizePendingTurn(pendingTurnState).unresolvedRandom === 0 &&
                !autoEndRequested
            ) {
                autoEndRequested = true;
                endTurnDueToTimeout();
            }
        };

        const startTimerLoop = () => {
            if (turnTimerInterval) return;
            turnTimerInterval = setInterval(updateTimerBar, 200);
        };

        const endTurnDueToTimeout = async () => {
            if (!matchIdFromUrl) return;
            try {
                await window.ArenaSession.fetch(`${API_BASE_URL}/api/match/${encodeURIComponent(matchIdFromUrl)}/turn/end`, {
                    method: 'POST',
                    credentials: 'include',
                });
            } catch (error) {
                console.warn('Failed to auto-end turn on timeout.', error);
            }
        };

        const syncTurnState = (turnOwner, turnExpiresAt) => {
            const parsedExpiry = turnExpiresAt ? new Date(turnExpiresAt).getTime() : null;
            const turnChanged = turnOwner && turnOwner !== lastTurnOwner;
            if (turnChanged) {
                lastTurnOwner = turnOwner;
                autoEndRequested = false;
            }
            if (parsedExpiry) {
                turnExpiresAtMs = parsedExpiry;
            } else if (turnChanged) {
                turnExpiresAtMs = Date.now() + TURN_DURATION_MS;
            }
            currentTurnUsername = turnOwner || null;
            const isPlayersTurn = currentPlayerUsername && currentTurnUsername
                ? currentPlayerUsername === currentTurnUsername
                : false;
            if (turnChanged && isPlayersTurn) {
                if (hasInitializedTurnState) {
                    playIngameSound(startRoundSound);
                }
                if (
                    typeof navigator !== 'undefined' &&
                    typeof navigator.vibrate === 'function' &&
                    (!navigator.userActivation || navigator.userActivation.hasBeenActive)
                ) {
                    try {
                        navigator.vibrate([100, 50, 100]);
                    } catch (e) {
                        // ignore vibration error
                    }
                }
            }
            if (turnOwner && !hasInitializedTurnState) {
                hasInitializedTurnState = true;
            }
            if (!currentPlayerUsername || !currentTurnUsername) {
                setSkillInteractivity(true);
                startTimerLoop();
                updateTimerBar();
                clearTargetHighlights();
                updateSkillAffordability();
                return;
            }
            setSkillInteractivity(isPlayersTurn);
            startTimerLoop();
            updateTimerBar();
            if (!isPlayersTurn) {
                const skillImgs = Array.from(
                    document.querySelectorAll('.player-characters .skillscrollingame .skillimage')
                );
                skillImgs.forEach((img) => {
                    img.classList.remove('selected-target');
                    img.style.transform = '';
                });
                queuedSkillKeySet.clear();
                clearTargetHighlights();
                activeTargetOptions = null;
                activeCastingSkill = null;
                closeEndTurnModal();
            }
            updateSkillAffordability();
        };

        try {
            const cachedUser = JSON.parse(window.ArenaSession.storage.getItem('narutoUser') || '{}');
            if (cachedUser?.username) {
                currentPlayerUsername = cachedUser.username;
            }
        } catch (error) {
            console.warn('Unable to parse cached user for ingame turn state.', error);
        }

        const renderChakra = (pool = {}) => {
            if (!chakraDisplay) return;
            const normalizedPool = normalizePool(pool);
            playerPoolState = normalizedPool;
            Object.entries(chakraCountEls || {}).forEach(([type, el]) => {
                if (!el) return;
                if (type === 'total') {
                    const totalAmount =
                        normalizedPool.taijutsu +
                        normalizedPool.ninjutsu +
                        normalizedPool.bloodline +
                        normalizedPool.genjutsu;
                    el.textContent = `x ${totalAmount}`;
                } else {
                    const amount = normalizedPool[type] || 0;
                    el.textContent = `x ${amount}`;
                }
            });
            updateSkillAffordability();
            if (exchangeModalEl && exchangeModalEl.style.visibility === 'visible') {
                renderExchangeModal(normalizedPool);
            }
        };

        const renderEndTurnModal = (pool = {}, pending = null) => {
            const normalizedPool = normalizePool(pool);
            const normalizedPending = normalizePendingTurn(pending);
            Object.entries(normalizedPool).forEach(([type, amount]) => {
                const leftEl = endTurnLeftAmountEls[type];
                if (leftEl) {
                    leftEl.textContent = String(amount);
                }
            });
            Object.entries(normalizedPending.randomAssignments).forEach(([type, amount]) => {
                const rightEl = endTurnRightAmountEls[type];
                if (rightEl) {
                    rightEl.textContent = String(amount);
                }
            });
            if (endTurnChooseCountEl) {
                endTurnChooseCountEl.textContent = String(normalizedPending.unresolvedRandom || 0);
            }
            updateEndTurnButtons();
        };

        const openEndTurnModal = async () => {
            if (!endTurnModalEl || !matchIdFromUrl) return;
            setModalBackdropVisible(true);
            try {
                const res = await window.ArenaSession.fetch(`${API_BASE_URL}/api/match/${encodeURIComponent(matchIdFromUrl)}`, {
                    credentials: 'include',
                });
                if (!res.ok) {
                    throw new Error('Unable to load match state.');
                }
                const data = await res.json();
                if (!data?.ok) {
                    throw new Error('Unable to load match state.');
                }
                if (data.player?.username) {
                    currentPlayerUsername = data.player.username;
                }
                const playerPool = data.chakraPools?.[currentPlayerUsername] || {};
                pendingTurnState = normalizePendingTurn(data.pendingTurn);
                renderEndTurnModal(playerPool, pendingTurnState);
            } catch (error) {
                renderEndTurnModal(emptyPool(), normalizePendingTurn());
                console.warn('Unable to load end turn chakra preview.', error);
            }
            endTurnModalEl.style.visibility = 'visible';
        };

        const closeEndTurnModal = () => {
            if (!endTurnModalEl) return;
            endTurnModalEl.style.visibility = 'hidden';
            setModalBackdropVisible(false);
        };

        const getExchangeTypeFromButton = (button) => {
            const label = button?.getAttribute('aria-label') || '';
            const normalized = label.trim().toLowerCase();
            if (normalized === 'taijutsu') return 'taijutsu';
            if (normalized === 'bloodline') return 'bloodline';
            if (normalized === 'ninjutsu') return 'ninjutsu';
            if (normalized === 'genjutsu') return 'genjutsu';
            return null;
        };

        const updateExchangeChoiceUi = () => {
            exchangeChoiceButtons.forEach((button) => {
                const type = getExchangeTypeFromButton(button);
                button.classList.toggle('selected', type === selectedExchangeType);
            });
        };

        const getExchangeAssignedTotal = () =>
            chakraTypes.reduce(
                (sum, type) => sum + Math.max(0, Number(exchangeSpendAssignments?.[type]) || 0),
                0
            );

        const adjustExchangeSpend = (chakraType, delta) => {
            if (!chakraTypes.includes(chakraType)) return;
            const current = Math.max(0, Number(exchangeSpendAssignments[chakraType]) || 0);
            const assignedTotal = getExchangeAssignedTotal();
            if (delta > 0) {
                if (assignedTotal >= EXCHANGE_CHAKRA_COST) return;
                const availableFromPool = Math.max(0, Number(playerPoolState[chakraType]) || 0);
                if (current >= availableFromPool) return;
                exchangeSpendAssignments[chakraType] = current + 1;
                return;
            }
            if (delta < 0 && current > 0) {
                exchangeSpendAssignments[chakraType] = current - 1;
            }
        };

        const renderExchangeModal = (pool = {}) => {
            if (!exchangeModalEl) return;
            const normalizedPool = normalizePool(pool);
            const columns = Array.from(exchangeModalEl.querySelectorAll('.exchange_chakra_column'));
            const leftRows = Array.from(columns[0]?.querySelectorAll('.exchange_chakra_row') || []);
            const rightRows = Array.from(columns[1]?.querySelectorAll('.exchange_chakra_row') || []);
            leftRows.forEach((row) => {
                const name = row.querySelector('.chakra-name')?.textContent?.trim().toLowerCase();
                const amountEl = row.querySelector('.chakra-amount');
                if (!name || !amountEl) return;
                const assigned = Math.max(0, Number(exchangeSpendAssignments[name]) || 0);
                amountEl.textContent = String(Math.max(0, (normalizedPool[name] || 0) - assigned));
            });
            rightRows.forEach((row) => {
                const name = row.querySelector('.chakra-name')?.textContent?.trim().toLowerCase();
                const amountEl = row.querySelector('.chakra-amount');
                if (!name || !amountEl) return;
                amountEl.textContent = String(Math.max(0, Number(exchangeSpendAssignments[name]) || 0));
            });
            if (exchangeChooseCountEl) {
                const remaining = Math.max(0, EXCHANGE_CHAKRA_COST - getExchangeAssignedTotal());
                exchangeChooseCountEl.textContent = String(remaining);
            }
            if (exchangeOkButton) {
                const ready = getExchangeAssignedTotal() === EXCHANGE_CHAKRA_COST;
                exchangeOkButton.disabled = !ready;
                exchangeOkButton.style.opacity = ready ? '1' : '0.45';
            }
            updateExchangeChoiceUi();
        };

        const openExchangeModal = () => {
            if (!exchangeModalEl || battleEndShown) return;
            if (!currentPlayerUsername || !currentTurnUsername) return;
            if (currentPlayerUsername !== currentTurnUsername) return;
            closeEndTurnModal();
            exchangeSpendAssignments = emptyPool();
            renderExchangeModal(playerPoolState);
            exchangeModalEl.style.visibility = 'visible';
            setModalBackdropVisible(true);
        };

        const closeExchangeModal = () => {
            if (!exchangeModalEl) return;
            exchangeSpendAssignments = emptyPool();
            renderExchangeModal(playerPoolState);
            exchangeModalEl.style.visibility = 'hidden';
            setModalBackdropVisible(false);
        };

        const openSurrenderConfirm = () => {
            if (!surrenderConfirmEl) return;
            const title = surrenderConfirmEl.querySelector('.surrender-confirm-title');
            if (title) {
                title.textContent = currentMatchMode === 'tower'
                    ? 'Surrender? This ends your Tower run.'
                    : 'Surrender this match?';
            }
            surrenderConfirmEl.style.visibility = 'visible';
            setModalBackdropVisible(true);
        };

        const closeSurrenderConfirm = () => {
            if (!surrenderConfirmEl) return;
            surrenderConfirmEl.style.visibility = 'hidden';
            setModalBackdropVisible(false);
        };

        if (surrenderTriggerButton) {
            surrenderTriggerButton.addEventListener('click', openSurrenderConfirm);
        }
        if (surrenderTopButton) {
            surrenderTopButton.addEventListener('click', openSurrenderConfirm);
        }
        if (surrenderConfirmCancelButton) {
            surrenderConfirmCancelButton.addEventListener('click', closeSurrenderConfirm);
        }
        if (surrenderConfirmOkButton) {
            surrenderConfirmOkButton.addEventListener('click', async () => {
                if (!matchIdFromUrl) {
                    closeSurrenderConfirm();
                    window.location.href = getMatchExitUrl();
                    return;
                }
                surrenderConfirmOkButton.disabled = true;
                surrenderConfirmOkButton.textContent = '...';
                try {
                    const response = await window.ArenaSession.fetch(`${API_BASE_URL}/api/match/${encodeURIComponent(matchIdFromUrl)}/surrender`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        credentials: 'include',
                    });
                    const data = await response.json();
                    closeSurrenderConfirm();
                    if (response.ok && data) {
                        stopMatchRealtime();
                        if (data.status === 'ended' || data.surrenderedBy || data.winner) {
                            showBattleEndOverlay({
                                outcomeText: data.winner === currentPlayerUsername ? 'YOUR OPPONENT SURRENDERED' : 'YOU SURRENDERED',
                                didWin: data.winner === currentPlayerUsername,
                                expDelta: data.ladderResult?.expDelta,
                                clanExpDelta: data.ladderResult?.clanExpDelta,
                                ryoDelta: data.ladderResult?.ryoDelta,
                                ryoParts: data.ladderResult?.ryoParts,
                                missionResult: data.ladderResult?.missionResult || data.missionResult,
                                masteryResult: data.masteryResult,
                            });
                        } else {
                            window.location.href = getMatchExitUrl();
                        }
                    } else {
                        window.location.href = getMatchExitUrl();
                    }
                } catch (err) {
                    console.error('Surrender request failed:', err);
                    closeSurrenderConfirm();
                    window.location.href = getMatchExitUrl();
                } finally {
                    surrenderConfirmOkButton.disabled = false;
                    surrenderConfirmOkButton.textContent = 'OK';
                }
            });
        }

        if (battleEndContinueButton) {
            battleEndContinueButton.addEventListener('click', () => {
                stopMatchRealtime();
                if (matchIdFromUrl) {
                    try {
                        window.ArenaSession.fetch(`${API_BASE_URL}/api/match/${encodeURIComponent(matchIdFromUrl)}/surrender`, {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            credentials: 'include',
                        }).catch(() => {});
                    } catch (_) {}
                }
                window.location.href = getMatchExitUrl();
            });
        }

        const stopMatchRealtime = () => {
            if (matchPoll) {
                clearInterval(matchPoll);
                matchPoll = null;
            }
            if (turnTimerInterval) {
                clearInterval(turnTimerInterval);
                turnTimerInterval = null;
            }
        };

        const getAliveCountFromUnits = (units) => {
            if (!Array.isArray(units)) return 0;
            return units.reduce((sum, unit) => {
                const hp = Number(unit?.hp);
                const isDead = unit?.alive === false || (Number.isFinite(hp) && hp <= 0);
                return sum + (isDead ? 0 : 1);
            }, 0);
        };

        const presentEliteEncounter = (encounter = {}, matchId = '') => {
            document.body.classList.add('is-elite-encounter');
            const storageKey = `eliteIntroShown:${matchId || 'current'}`;
            try {
                if (window.sessionStorage.getItem(storageKey)) return;
                window.sessionStorage.setItem(storageKey, '1');
            } catch (_) {
                // Storage is optional; the intro may simply show again after a reload.
            }
            const multiplier = Math.max(2, Number(encounter.rewardMultiplier) || 2);
            const bounty = Math.max(0, Number(encounter.bounty) || 0);
            const bountyText = bounty
                ? ` Bounty: ${bounty.toLocaleString()} Ryo, half again if none of your shinobi fall.`
                : '';
            const band = document.createElement('div');
            band.className = 'elite-encounter-band';
            band.setAttribute('role', 'status');
            band.innerHTML =
                '<span class="elite-seal" aria-hidden="true">精鋭</span>' +
                '<div class="elite-band-copy">' +
                '<span class="elite-band-kicker">Elite encounter</span>' +
                `<strong class="elite-band-name">${escapeHtml(encounter.bossName || 'Unknown shinobi')}</strong>` +
                `<span class="elite-band-stakes">Win for ${multiplier}× EXP, ryo and mission progress.${escapeHtml(bountyText)} Lose and nothing is taken.</span>` +
                '</div>';
            const dismiss = () => {
                band.classList.add('is-leaving');
                window.setTimeout(() => band.remove(), 450);
            };
            band.addEventListener('click', dismiss);
            document.body.appendChild(band);
            window.setTimeout(dismiss, 5200);
        };

        // Tower battles: an intro band once per match, then a small persistent panel with the
        // floor, the enemy affixes and, in the boss fight, the boss's telegraphed technique.
        let lastTowerEventText = '';
        const presentTowerEncounter = (encounter = {}, matchId = '') => {
            const kind = encounter.kind || 'battle';
            document.body.classList.add('is-tower-match', `is-tower-${kind}`);
            if (kind !== 'battle') document.body.classList.add('is-elite-encounter');
            const storageKey = `towerIntroShown:${matchId || 'current'}`;
            let showIntro = true;
            try {
                showIntro = !window.sessionStorage.getItem(storageKey);
                window.sessionStorage.setItem(storageKey, '1');
            } catch (_) {
                // Storage is optional; the intro may simply show again after a reload.
            }
            if (!showIntro) return;
            const kicker = kind === 'boss'
                ? (encounter.boss?.title || 'Tower boss')
                : `Tower · Floor ${encounter.floor} of ${encounter.totalFloors || 10}${kind === 'elite' ? ' · Elite' : ''}`;
            const stakes = kind === 'boss'
                ? (encounter.boss?.intro || '')
                : encounter.duel
                ? 'A duel. Lose and your champion is carried out of the arena, but the run goes on.'
                : (encounter.affixes || []).length
                    ? encounter.affixes.map((affix) => `${affix.name}: ${affix.description}`).join(' ')
                    : 'Win to claim a Forbidden Scroll. Lose and the run ends.';
            const band = document.createElement('div');
            band.className = 'elite-encounter-band tower-encounter-band';
            band.setAttribute('role', 'status');
            band.innerHTML =
                `<span class="elite-seal" aria-hidden="true">${kind === 'boss' ? '鬼' : kind === 'elite' ? '精鋭' : '塔'}</span>` +
                '<div class="elite-band-copy">' +
                `<span class="elite-band-kicker">${escapeHtml(kicker)}</span>` +
                `<strong class="elite-band-name">${escapeHtml(encounter.name || 'Unknown shinobi')}</strong>` +
                `<span class="elite-band-stakes">${escapeHtml(stakes)}</span>` +
                '</div>';
            const dismiss = () => {
                band.classList.add('is-leaving');
                window.setTimeout(() => band.remove(), 450);
            };
            band.addEventListener('click', dismiss);
            document.body.appendChild(band);
            window.setTimeout(dismiss, 5200);
        };

        const renderTowerPanel = (encounter) => {
            if (!encounter) return;
            let panel = document.querySelector('.tower-battle-panel');
            if (!panel) {
                panel = document.createElement('aside');
                panel.className = 'tower-battle-panel';
                panel.setAttribute('aria-label', 'Tower battle');
                // Mounted inside the battle stage so it scales with the board.
                (document.querySelector('.backgroundingame') || document.body).appendChild(panel);
            }
            const affixes = (encounter.affixes || [])
                .map((affix) => `<span class="tower-affix-chip" title="${escapeHtml(affix.description)}">${escapeHtml(affix.name)}</span>`)
                .join('');
            const boss = encounter.boss;
            const intent = boss?.intent;
            const intentHtml = boss
                ? `<div class="tower-intent${intent ? '' : ' is-empty'}">` +
                  '<span class="tower-intent-label">Next boss turn</span>' +
                  (intent
                      ? `<div class="tower-intent-row">${intent.skillImage
                          ? `<img class="tower-intent-icon" src="${escapeHtml(intent.skillImage)}" alt="">` : ''}` +
                        `<span class="tower-intent-text" title="${escapeHtml(intent.skillDescription || '')}">${escapeHtml(intent.text)}</span></div>` +
                        '<span class="tower-intent-hint">Stun the caster to interrupt it.</span>'
                      : '<span class="tower-intent-text">No technique prepared.</span>') +
                  '</div>'
                : '';
            const phase = boss
                ? (boss.phaseLabel || (boss.enraged ? 'Enraged' : boss.phase >= 2 ? 'Mirrors raised' : ''))
                : encounter.duel ? 'Duel' : '';
            panel.classList.toggle('is-boss', Boolean(boss));
            panel.innerHTML =
                `<div class="tower-panel-head"><span class="tower-panel-floor">Floor ${escapeHtml(String(encounter.floor))}/${escapeHtml(String(encounter.totalFloors || 10))}</span>` +
                `<span class="tower-panel-name">${escapeHtml(encounter.name || '')}</span>` +
                (phase ? `<span class="tower-panel-phase">${escapeHtml(phase)}</span>` : '') + '</div>' +
                (affixes ? `<div class="tower-affixes">${affixes}</div>` : '') +
                intentHtml;
            // A new telegraph flashes once so it is not missed between turns.
            const intentText = intent?.text || '';
            if (intentText && panel.dataset.intent !== intentText) {
                const intentEl = panel.querySelector('.tower-intent');
                if (panel.dataset.intent !== undefined) intentEl?.classList.add('is-fresh');
                panel.dataset.intent = intentText;
            }
            const eventText = boss?.lastEvent?.text || '';
            const eventKey = eventText ? `${boss.lastEvent.turn}:${eventText}` : '';
            if (eventKey && eventKey !== lastTowerEventText) {
                lastTowerEventText = eventKey;
                showGameToast(eventText, /Interrupted/.test(eventText) ? 'success' : 'warning', 5200);
            }
        };

        // Character Mastery earned this match, exactly as the server recorded it. Level-ups get one
        // line inside the summary, so there is nothing extra to dismiss before playing again.
        const renderBattleEndMastery = (result) => {
            const characters = Array.isArray(result?.characters) ? result.characters : [];
            if (!characters.length) return '';
            const levelUps = [];
            const rows = characters.map((entry) => {
                const current = entry?.current || {};
                const reached = Array.isArray(entry?.levelsReached) ? entry.levelsReached : [];
                const name = String(entry?.name || 'Character');
                const gained = Math.max(0, Number(entry?.gained) || 0);
                const progress = Math.max(0, Math.min(1, Number(current.progress) || 0));
                const xp = Math.max(0, Number(current.xp) || 0);
                if (reached.length) levelUps.push(`${name} has reached ${reached[reached.length - 1].label}.`);
                const goal = current.maxed || !current.next
                    ? `${xp.toLocaleString()} XP · Max level`
                    : `${xp.toLocaleString()} / ${Number(current.next.xp).toLocaleString()} XP`;
                return `<li class="battle-end-mastery-row${reached.length ? ' is-level-up' : ''}">` +
                    `<img class="battle-end-mastery-face" data-face="${escapeHtml(entry?.facePicture || '')}" alt="">` +
                    `<span class="battle-end-mastery-body">` +
                    `<span class="battle-end-mastery-line"><span class="battle-end-mastery-name">${escapeHtml(name)}</span>` +
                    `<span class="battle-end-mastery-gain">+${gained.toLocaleString()} XP</span></span>` +
                    `<span class="battle-end-mastery-bar" role="progressbar" aria-label="${escapeHtml(`${name} mastery progress`)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(progress * 100)}"><span style="width:${(progress * 100).toFixed(1)}%"></span></span>` +
                    `<span class="battle-end-mastery-line is-meta"><span>Mastery ${escapeHtml(current.numeral || '0')}${current.name ? ` — ${escapeHtml(current.name)}` : ''}</span><span>${escapeHtml(goal)}</span></span>` +
                    `</span></li>`;
            }).join('');
            const banner = levelUps.length
                ? `<div class="battle-end-mastery-levelup" role="status"><strong>Mastery level increased!</strong> ${levelUps.map(escapeHtml).join(' ')}</div>`
                : '';
            return `<section class="battle-end-mastery" aria-label="Character Mastery">` +
                `<div class="battle-end-mastery-head">Character Mastery</div>` +
                banner +
                `<ul class="battle-end-mastery-list">${rows}</ul></section>`;
        };

        const showBattleEndOverlay = ({
            didWin,
            opponentUsername,
            expDelta = null,
            clanExpDelta = null,
            ryoDelta = null,
            ryoParts = null,
            missionResult = null,
            masteryResult = null,
        }) => {
            if (!battleEndOverlayEl || battleEndShown) return;
            const opponent = (opponentUsername || currentOpponentUsername || 'UNKNOWN').trim();
            const isLadderMatch = currentMatchMode === 'ladder';
            const tower = currentMatchMode === 'tower' ? currentTowerEncounter : null;
            const isElite = Boolean(currentEliteEncounter);
            const eliteMultiplier = Math.max(2, Number(currentEliteEncounter?.rewardMultiplier) || 2);
            const normalizedExpDelta = Number.isFinite(Number(expDelta)) ? Number(expDelta) : 0;
            const normalizedClanExpDelta = Math.max(0, Number(clanExpDelta) || 0);
            const normalizedRyoDelta = Math.max(0, Number(ryoDelta) || 0);
            const unlockedCharacters = Array.isArray(missionResult?.unlockedCharacters)
                ? missionResult.unlockedCharacters
                : [];
            const unlockNames = unlockedCharacters
                .map((entry) => (typeof entry?.name === 'string' ? entry.name.trim() : ''))
                .filter(Boolean);
            const towerOutcome = tower?.outcome || null;
            const towerOutcomeText = towerOutcome
                ? (didWin ? towerOutcome.winText : towerOutcome.loseText)
                : tower
                ? didWin
                    ? tower.kind === 'boss'
                        ? `You defeated ${tower.name} and conquered the Tower.`
                        : `You cleared floor ${tower.floor} of the Tower. Return to claim your reward.`
                    : `${opponent} stopped your climb on floor ${tower.floor}. The run is over.`
                : '';
            const outcomeText = tower
                ? towerOutcomeText
                : isElite
                ? didWin
                    ? `You defeated ${opponent}, an elite encounter. Your rewards are doubled and the bounty is yours.`
                    : `${opponent} held its ground. An elite loss costs nothing: your EXP, record and streak are unchanged.`
                : didWin
                ? isLadderMatch
                    ? `You won a ladder battle against ${opponent}.`
                    : currentMatchMode === 'war'
                        ? `You won a clan war battle against ${opponent}.`
                    : currentMatchMode === 'private'
                        ? `You won a private game against ${opponent}.`
                        : currentMatchMode === 'training'
                            ? `You finished a training dummy battle against ${opponent}.`
                            : `You won a quick battle against ${opponent}.`
                : isLadderMatch
                    ? `You lost a ladder battle against ${opponent}.`
                    : currentMatchMode === 'war'
                        ? `You lost a clan war battle against ${opponent}.`
                    : currentMatchMode === 'private'
                        ? `You lost a private game against ${opponent}.`
                        : currentMatchMode === 'training'
                            ? `You lost a training dummy battle against ${opponent}.`
                            : `You lost a quick battle against ${opponent}.`;
            const rewardRows = [];
            const rewardLabel = (label) => (isElite && didWin ? `${label} ×${eliteMultiplier}` : label);
            if (isLadderMatch && !(isElite && !didWin)) {
                rewardRows.push({
                    label: rewardLabel('EXP'),
                    value:
                        normalizedExpDelta >= 0
                            ? `+${normalizedExpDelta.toLocaleString()}`
                            : normalizedExpDelta.toLocaleString(),
                });
            }
            if (normalizedClanExpDelta > 0) {
                rewardRows.push({
                    label: rewardLabel('Clan EXP'),
                    value: `+${normalizedClanExpDelta.toLocaleString()}`,
                });
            }
            // The server lists what the Ryo was paid for. The elite bounty gets rows of its own.
            const ryoLines = (Array.isArray(ryoParts) ? ryoParts : [])
                .map((part) => ({ label: String(part?.label || ''), ryo: Math.max(0, Number(part?.ryo) || 0) }))
                .filter((part) => part.label && part.ryo > 0);
            const bonusLabels = ['Elite bounty', 'Flawless victory'];
            const matchLines = ryoLines.filter((part) => !bonusLabels.includes(part.label));
            const bonusLines = ryoLines.filter((part) => bonusLabels.includes(part.label));
            const matchRyo = ryoLines.length
                ? matchLines.reduce((sum, part) => sum + part.ryo, 0)
                : normalizedRyoDelta;
            if (matchRyo > 0) {
                rewardRows.push({
                    label: rewardLabel('Ryo'),
                    value: `+${matchRyo.toLocaleString()}`,
                    detail: matchLines
                        .map((part) => `${part.label} +${part.ryo.toLocaleString()}`)
                        .join(' · '),
                });
            }
            bonusLines.forEach((part) => {
                rewardRows.push({ label: part.label, value: `+${part.ryo.toLocaleString()} Ryo`, bonus: true });
            });
            const rewardsHtml = rewardRows.length
                ? `<div class="battle-end-rewards">${rewardRows
                      .map(
                          (row) =>
                              `<div class="battle-end-reward-row${row.bonus ? ' is-bonus' : ''}"><span class="battle-end-reward-label">${escapeHtml(row.label)}</span><span class="battle-end-reward-value">${escapeHtml(row.value)}</span></div>` +
                              (row.detail ? `<div class="battle-end-reward-detail">${escapeHtml(row.detail)}</div>` : '')
                      )
                      .join('')}</div>`
                : '';
            const unlocksHtml = tower
                ? `<div class="battle-end-unlocks">${didWin || (tower.duel && tower.kind !== 'boss') ? 'Your run continues in the Tower.' : 'See your run summary in the Tower.'}</div>`
                : unlockNames.length
                ? `<div class="battle-end-unlocks">Unlocked: ${escapeHtml(unlockNames.join(', '))}</div>`
                : `<div class="battle-end-unlocks">No new character unlocks.</div>`;
            if (battleEndPortraitEl) {
                setImageSrcWithFallback(
                    battleEndPortraitEl,
                    didWin ? REMASTER_ASSETS.win : REMASTER_ASSETS.lose,
                    REMASTER_ASSETS.characterFallback
                );
                battleEndPortraitEl.alt = didWin ? 'Victory portrait' : 'Defeated portrait';
            }
            if (battleEndTitleEl) {
                battleEndTitleEl.textContent = towerOutcome
                    ? (didWin ? towerOutcome.winTitle : towerOutcome.loseTitle)
                    : tower
                    ? (didWin ? (tower.kind === 'boss' ? 'Tower conquered' : `Floor ${tower.floor} cleared`) : 'Run over')
                    : isElite
                    ? (didWin ? 'Elite defeated' : 'The elite stands')
                    : (didWin ? 'Victory' : 'Defeat');
            }
            if (battleEndMessageEl) {
                battleEndMessageEl.innerHTML =
                    `<div class="battle-end-summary">` +
                    (isElite ? '<span class="elite-seal elite-seal-stamp" aria-hidden="true">精鋭</span>' : '') +
                    `<div class="battle-end-outcome">${escapeHtml(outcomeText)}</div>` +
                    rewardsHtml +
                    renderBattleEndMastery(masteryResult) +
                    unlocksHtml +
                    `</div>`;
                battleEndMessageEl.querySelectorAll('.battle-end-mastery-face')
                    .forEach((image) => setImageSrcWithFallback(image, image.dataset.face, REMASTER_ASSETS.characterFallback));
            }
            battleEndOverlayEl.classList.toggle('is-victory', didWin);
            battleEndOverlayEl.classList.toggle('is-defeat', !didWin);
            battleEndOverlayEl.classList.toggle('is-elite', isElite);
            battleEndOverlayEl.classList.add('visible');
            battleEndOverlayEl.setAttribute('aria-hidden', 'false');
            battleEndContinueButton?.focus({ preventScroll: true });
            battleEndShown = true;
            playIngameSound(didWin ? winSound : lostSound);
            stopMatchRealtime();
            closeEndTurnModal();
            closeExchangeModal();
            closeSurrenderConfirm();
            clearTargetHighlights();
            activeTargetOptions = null;
            activeCastingSkill = null;
        };

        const MAX_HP = 100;
        const HEALTH_BAR_MAX_WIDTH = 75;
        const getHealthBarMaxWidth = (healthBar) => {
            const container = healthBar?.parentElement;
            const measuredWidth = container?.clientWidth;
            return measuredWidth > 0 ? measuredWidth : HEALTH_BAR_MAX_WIDTH;
        };
        const triggerHitFeedback = (card) => {
            const face = card.querySelector('.character-face');
            const healthBarContainer = card.querySelector('.health-bar-container');
            if (face) {
                face.classList.remove('hit-flash');
                void face.offsetWidth;
                face.classList.add('hit-flash');
                window.setTimeout(() => face.classList.remove('hit-flash'), 1100);
            }
            if (healthBarContainer) {
                healthBarContainer.classList.remove('health-drop-flash');
                void healthBarContainer.offsetWidth;
                healthBarContainer.classList.add('health-drop-flash');
                window.setTimeout(() => healthBarContainer.classList.remove('health-drop-flash'), 1100);
            }
        };

        const renderUnitHealth = (card, unit) => {
            if (!card) return;
            if (!unit) {
                // No combatant occupies this slot (e.g. an enemy team
                // smaller than the fixed 3-slot layout). Keep the box in place
                // (visibility, not display) so the real cards don't reflow.
                card.style.visibility = 'hidden';
                return;
            }
            card.style.visibility = '';
            const healthBar = card.querySelector('.health-bar');
            const healthText = card.querySelector('.health-text');
            if (!healthBar || !healthText) return;
            const maxHp = Math.max(1, Number(unit?.hpCap) || MAX_HP);
            const rawHp = Number(unit?.hp);
            const hp = Math.max(0, Math.min(maxHp, Number.isFinite(rawHp) ? rawHp : maxHp));
            const previousHp = card.dataset.lastKnownHp !== undefined ? Number(card.dataset.lastKnownHp) : hp;
            if (Number.isFinite(previousHp) && hp < previousHp) {
                triggerHitFeedback(card);
            }
            card.dataset.lastKnownHp = String(hp);
            const ratio = hp / maxHp;
            const width = Math.max(0, Math.round(getHealthBarMaxWidth(healthBar) * ratio));
            healthBar.style.width = `${width}px`;
            healthBar.classList.remove('hp-mid', 'hp-low');
            if (ratio <= 0.3) {
                healthBar.classList.add('hp-low');
            } else if (ratio <= 0.6) {
                healthBar.classList.add('hp-mid');
            }
            healthText.textContent = `${hp}/${maxHp}`;
            const face = card.querySelector('.character-face');
            const dead = unit?.alive === false || hp <= 0;
            if (face) {
                const aliveSrc = face.dataset.aliveSrc || face.src;
                if (!face.dataset.aliveSrc) {
                    face.dataset.aliveSrc = aliveSrc;
                }
                if (dead) {
                    card.dataset.wasDead = 'true';
                    if (face.dataset.deadApplied === 'true') {
                        setImageSrcWithFallback(face, REMASTER_ASSETS.characterFallback, REMASTER_ASSETS.characterFallback);
                        return;
                    }
                    if (face.dataset.deadTransitioning === 'true') {
                        return;
                    }
                    face.dataset.deadTransitioning = 'true';
                    face.classList.add('death-fade');
                    window.setTimeout(() => {
                        if (card.dataset.wasDead === 'true') {
                            setImageSrcWithFallback(face, REMASTER_ASSETS.characterFallback, REMASTER_ASSETS.characterFallback);
                            face.dataset.deadApplied = 'true';
                        }
                        delete face.dataset.deadTransitioning;
                        face.classList.remove('death-fade');
                    }, 650);
                    return;
                }
                card.dataset.wasDead = 'false';
                delete face.dataset.deadApplied;
                delete face.dataset.deadTransitioning;
                face.classList.remove('death-fade');
                const statuses = Array.isArray(unit?.state?.statuses) ? unit.state.statuses : [];
                const faceOverride = statuses
                    .find(
                        (status) =>
                            (Number(status?.remainingTurns) || 0) > 0 &&
                            typeof status?.metadata?.facePictureOverride === 'string' &&
                            status.metadata.facePictureOverride.trim()
                    )
                    ?.metadata?.facePictureOverride;
                setImageSrcWithFallback(face, faceOverride || face.dataset.aliveSrc, REMASTER_ASSETS.characterFallback);
            }
        };

        const renderBoardHealth = (data) => {
            if (!data || typeof data !== 'object') return;
            const board = data.board && typeof data.board === 'object' ? data.board : null;
            if (!board) return;
            const previousBoard = latestBoardState;
            const unitDiedBetweenStates = (previousUnit, nextUnit) => {
                const prevHp = Number(previousUnit?.hp);
                const nextHp = Number(nextUnit?.hp);
                const wasAlive =
                    previousUnit &&
                    previousUnit.alive !== false &&
                    (!Number.isFinite(prevHp) || prevHp > 0);
                const isDead =
                    nextUnit &&
                    (nextUnit.alive === false || (Number.isFinite(nextHp) && nextHp <= 0));
                return Boolean(wasAlive && isDead);
            };
            const detectAnyDeath = () => {
                if (!previousBoard || typeof previousBoard !== 'object') return false;
                return Object.keys(board).some((username) => {
                    const nextUnits = Array.isArray(board[username]) ? board[username] : [];
                    const prevUnits = Array.isArray(previousBoard[username]) ? previousBoard[username] : [];
                    return nextUnits.some((nextUnit, slot) =>
                        unitDiedBetweenStates(prevUnits[slot], nextUnit)
                    );
                });
            };
            latestBoardState = board;
            if (detectAnyDeath()) {
                playIngameSound(deathSound);
            }
            const playerUnits = currentPlayerUsername ? board[currentPlayerUsername] : null;
            const opponentUsername = data.opponent?.username || currentOpponentUsername;
            const opponentUnits = opponentUsername ? board[opponentUsername] : null;

            if (Array.isArray(playerCards) && Array.isArray(playerUnits)) {
                playerCards.forEach((card, slot) => renderUnitHealth(card, playerUnits[slot]));
            }
            if (Array.isArray(enemyCards) && Array.isArray(opponentUnits)) {
                enemyCards.forEach((card, slot) => renderUnitHealth(card, opponentUnits[slot]));
            }
            if (activeTargetOptions) {
                renderTargetHighlights(activeTargetOptions);
            }
        };

        window.refreshIngameHealthBars = () => {
            if (!latestBoardState || typeof latestBoardState !== 'object') return;
            const playerUnits = currentPlayerUsername ? latestBoardState[currentPlayerUsername] : null;
            const opponentUnits = currentOpponentUsername ? latestBoardState[currentOpponentUsername] : null;
            if (Array.isArray(playerCards) && Array.isArray(playerUnits)) {
                playerCards.forEach((card, slot) => renderUnitHealth(card, playerUnits[slot]));
            }
            if (Array.isArray(enemyCards) && Array.isArray(opponentUnits)) {
                enemyCards.forEach((card, slot) => renderUnitHealth(card, opponentUnits[slot]));
            }
        };

        const findSkillById = (skillId) => {
            if (!skillId || !Array.isArray(getRosterData())) return null;
            for (const character of getRosterData()) {
                const skills = Array.isArray(character?.skills) ? character.skills : [];
                const match = skills.find((skill) => skill?.id === skillId);
                if (match) return match;
            }
            return null;
        };

        const findTooltipTextByStatusId = (statusId) => {
            if (!statusId || !Array.isArray(getRosterData())) return null;
            for (const character of getRosterData()) {
                const skills = Array.isArray(character?.skills) ? character.skills : [];
                for (const skill of skills) {
                    const effects = Array.isArray(skill?.effects) ? skill.effects : [];
                    const effect = effects.find(
                        (entry) => entry?.type === 'apply_status' && entry?.statusId === statusId
                    );
                    const text = effect?.metadata?.tooltipText;
                    if (typeof text === 'string' && text.trim()) {
                        return text.trim();
                    }
                }
            }
            return null;
        };

        const findCurrentStatusCopy = (status, unit) => {
            const metadata = status?.metadata || {};
            if (metadata.passive) {
                const character = getRosterData()?.[unit?.rosterIndex];
                const passive = character?.passive;
                if (passive?.name === metadata.sourceSkillName) {
                    return {
                        text: passive.description || '',
                        template: passive.stackTooltipTextTemplate || '',
                    };
                }
            }
            const sourceSkill = findSkillById(status?.sourceSkillId);
            const effect = sourceSkill?.effects?.find((entry) =>
                entry?.type === 'apply_status' && entry?.statusId === status?.id
            );
            if (!effect) return null;
            return {
                text: effect.metadata?.tooltipText || '',
                template: effect.metadata?.tooltipTextTemplate || '',
            };
        };

        const escapeHtml = (value) =>
            String(value ?? '')
                .replaceAll('#&39;', "'")
                .replaceAll('&#39;', "'")
                .replaceAll('&apos;', "'")
                .replaceAll('&', '&amp;')
                .replaceAll('<', '&lt;')
                .replaceAll('>', '&gt;')
                .replaceAll('"', '&quot;');

        const ensureGlobalStatusTooltip = () => {
            if (globalStatusTooltipEl) return globalStatusTooltipEl;
            const tooltip = document.createElement('div');
            tooltip.className = 'global-status-tooltip';
            tooltip.style.display = 'none';
            tooltip.addEventListener('mouseenter', cancelGlobalStatusTooltipHide);
            tooltip.addEventListener('mouseleave', scheduleGlobalStatusTooltipHide);
            // Details on demand: the "More details" button (mouse or touch) or holding Shift.
            tooltip.addEventListener('click', (event) => {
                if (!event.target.closest('.status-tooltip-more')) return;
                event.preventDefault();
                event.stopPropagation();
                tooltip.classList.toggle('is-expanded');
            });
            const setShiftExpanded = (event) => {
                if (event.key !== 'Shift' || tooltip.style.display === 'none') return;
                tooltip.classList.toggle('is-expanded', event.type === 'keydown');
            };
            document.addEventListener('keydown', setShiftExpanded);
            document.addEventListener('keyup', setShiftExpanded);
            document.body.appendChild(tooltip);
            globalStatusTooltipEl = tooltip;
            return tooltip;
        };

        const positionGlobalStatusTooltip = (
            event,
            anchorEl = null,
            preferRightFromAnchor = false,
            preferLeftOfCursor = false
        ) => {
            const tooltip = ensureGlobalStatusTooltip();
            const offset = 12;
            const rect = tooltip.getBoundingClientRect();
            let left;
            let top;
            if (preferLeftOfCursor) {
                left = event.clientX - rect.width - offset;
                top = event.clientY + offset;
                if (left < 8) {
                    left = Math.min(window.innerWidth - rect.width - 8, event.clientX + offset);
                }
            } else if (anchorEl && preferRightFromAnchor) {
                const anchorRect = anchorEl.getBoundingClientRect();
                left = anchorRect.right + 8;
                top = anchorRect.top + 4;
                if (left + rect.width > window.innerWidth - 8) {
                    left = window.innerWidth - rect.width - 8;
                }
                if (left < 8) {
                    left = 8;
                }
            } else {
                left = event.clientX + offset;
                top = event.clientY + offset;
                if (left + rect.width > window.innerWidth - 8) {
                    left = Math.max(8, event.clientX - rect.width - offset);
                }
            }
            if (top + rect.height > window.innerHeight - 8) {
                const fallbackTop = anchorEl
                    ? anchorEl.getBoundingClientRect().bottom - rect.height - 4
                    : event.clientY - rect.height - offset;
                top = Math.max(8, fallbackTop);
            }
            tooltip.style.left = `${left}px`;
            tooltip.style.top = `${top}px`;
        };

        const renderStatusTooltipForCard = (card, unit, unitUsername = '') => {
            if (!card) return;
            const tooltipWrap = card.querySelector('.skilltooltips');
            const tooltipImgTemplate =
                tooltipWrap?.querySelector('.skilltooltipimage.status-icon-template') ||
                tooltipWrap?.querySelector('.skilltooltipimage');
            if (!tooltipWrap || !tooltipImgTemplate) return;
            const tentenWeaponStatusIconById = {
                tenten_weapon_last_shuriken: 'https://i.imgur.com/ZcuORyu.png',
                tenten_weapon_last_kunai: 'https://i.imgur.com/aibtrUO.png',
                tenten_weapon_last_sword: 'https://i.imgur.com/RchMcXa.png',
                tenten_weapon_last_hooked_sword: 'https://i.imgur.com/6j0UNBG.png',
                tenten_weapon_last_scythe: 'https://i.imgur.com/NXDITvE.png',
                tenten_weapon_last_mace: 'https://i.imgur.com/iRZ8SMk.png',
            };
            const resolveStatusIconSrc = (group, statusSkill) => {
                const statusesInGroup = Array.isArray(group?.statuses) ? group.statuses : [];
                for (const status of statusesInGroup) {
                    const statusIcon = status?.metadata?.statusIcon;
                    if (typeof statusIcon === 'string' && statusIcon) return statusIcon;
                    const mapped = tentenWeaponStatusIconById[status?.id];
                    if (mapped) return mapped;
                }
                return statusSkill?.skillimage || '';
            };
            if (!tooltipImgTemplate.classList.contains('status-icon-template')) {
                tooltipImgTemplate.classList.add('status-icon-template');
            }
            const unitHp = Number(unit?.hp);
            const dead = unit?.alive === false || (Number.isFinite(unitHp) && unitHp <= 0);
            if (dead) {
                tooltipWrap
                    .querySelectorAll('.skilltooltipimage.dynamic-status-icon')
                    .forEach((node) => node.remove());
                tooltipWrap.style.visibility = 'hidden';
                tooltipWrap.classList.remove('has-status');
                tooltipImgTemplate.removeAttribute('title');
                tooltipImgTemplate.style.display = 'none';
                if (globalStatusTooltipEl) {
                    globalStatusTooltipEl.style.display = 'none';
                    globalStatusTooltipEl.innerHTML = '';
                }
                return;
            }
            const isEnemySide = Boolean(tooltipWrap.closest('.enemy-characters'));
            const statuses = Array.isArray(unit?.state?.statuses)
                ? unit.state.statuses.filter(
                    (status) =>
                        (Number(status?.remainingTurns) || 0) > 0 &&
                        !Boolean(status?.metadata?.hideTooltip) &&
                        !(isEnemySide && Boolean(status?.metadata?.hideTooltipFromEnemy)) &&
                        !(
                            currentPlayerUsername === unitUsername &&
                            (Boolean(status?.metadata?.hideTooltipFromOwner) ||
                                Boolean(status?.metadata?.hideTooltipFromUnitOwner))
                        )
                )
                : [];
            const statusDisplay = window.NarutoStatusDisplay || null;
            const chipContext = {
                skillName: (skillId) => findSkillById(skillId)?.name || '',
                skillNameAt: (skillIndex) => getRosterData()?.[unit?.rosterIndex]?.skills?.[skillIndex]?.name || '',
            };
            // Per status: how many turn ends it still has, so chips can say "each turn" only when true.
            const chipContextFor = (status) => ({
                ...chipContext,
                turnEnds: status?.display?.duration?.turnEnds ?? status?.remainingTurns,
            });
            // Each stat summed over every effect on this character, for "15 total" notes.
            const unitChipTotals = new Map(
                (statusDisplay
                    ? statusDisplay.totalChips(statuses.flatMap((status) =>
                        statusDisplay.buildStatusChips(status?.metadata || {}, chipContextFor(status))))
                    : []
                ).map((chip) => [chip.stat, chip])
            );
            const statusSignature = JSON.stringify(
                statuses.map((status) => ({
                    id: status?.id || '',
                    sourceSkillId: status?.sourceSkillId || '',
                    sourceUsername: status?.sourceUsername || '',
                    remainingTurns: Math.max(0, Number(status?.remainingTurns) || 0),
                    metadata: status?.metadata || {},
                    display: status?.display || null,
                }))
            );
            const renderSignature = `${dead ? 'dead' : 'alive'}:${currentPlayerUsername || ''}:${unitUsername || ''}:${isEnemySide ? 'enemy' : 'ally'}:${statusSignature}`;
            if (statusRenderSignatureByCard.get(card) === renderSignature) {
                return;
            }
            statusRenderSignatureByCard.set(card, renderSignature);
            tooltipWrap
                .querySelectorAll('.skilltooltipimage.dynamic-status-icon')
                .forEach((node) => node.remove());
            if (!statuses.length) {
                tooltipWrap.style.visibility = 'hidden';
                tooltipImgTemplate.removeAttribute('title');
                tooltipWrap.classList.remove('has-status');
                tooltipImgTemplate.style.display = 'none';
                return;
            }
            tooltipWrap.style.visibility = 'visible';
            tooltipWrap.classList.add('has-status');
            const groupedStatuses = [];
            const groupByKey = new Map();
            // A passive and the status its awakening grants share one icon. Both carry the
            // passive's name and no source skill.
            const awakenedPassiveNames = new Set(statuses
                .filter((status) => status?.metadata?.passiveAwakening && status?.metadata?.sourceSkillName)
                .map((status) => status.metadata.sourceSkillName));
            statuses.forEach((status, index) => {
                const sourceKey = `${status?.sourceUsername || unitUsername}:${status?.sourceSlot ?? ''}`;
                const passiveName = !status?.sourceSkillId && status?.metadata?.sourceSkillName;
                const key = passiveName && awakenedPassiveNames.has(passiveName)
                    ? `passive:${unitUsername}:${passiveName}`
                    : status?.sourceSkillId ? `skill:${sourceKey}:${status.sourceSkillId}` : `status:${status?.id}:${index}`;
                if (!groupByKey.has(key)) {
                    const group = {
                        key,
                        sourceSkillId: status?.sourceSkillId || null,
                        statuses: [],
                    };
                    groupByKey.set(key, group);
                    groupedStatuses.push(group);
                }
                groupByKey.get(key).statuses.push(status);
            });

            const buildStatusTooltipHtml = (group, statusSkill) => {
                const groupStatuses = Array.isArray(group?.statuses) ? group.statuses : [];
                const skillName =
                    statusSkill?.name ||
                    groupStatuses[0]?.metadata?.sourceSkillName ||
                    'Status';
                const groupedDamageDebuffTotal = groupStatuses.reduce((sum, status) => {
                    return (
                        sum +
                        Math.max(
                            0,
                            (Number(status?.metadata?.DamageDebuff) || 0) +
                                (Number(status?.metadata?.damageDebuffFlat) || 0)
                        )
                    );
                }, 0);
                const groupedNonAfflictionDebuffTotal = groupStatuses.reduce((sum, status) => {
                    return (
                        sum +
                        Math.max(
                            0,
                            (Number(status?.metadata?.NonAfflictionDamageDebuff) || 0) +
                                (Number(status?.metadata?.nonAfflictionDamageDebuffFlat) || 0)
                        )
                    );
                }, 0);
                const groupedTurnEndDamageTotal = groupStatuses.reduce((sum, status) => {
                    return sum + Math.max(0, Number(status?.metadata?.turnEndDamage) || 0);
                }, 0);
                const formatTurnsLabel = (remainingTurns) => {
                    const remaining = Math.max(0, Number(remainingTurns) || 0);
                    if (remaining >= 99) return 'Infinite';
                    return `${remaining} TURN${remaining === 1 ? '' : 'S'} LEFT`;
                };
                const splitTooltipTextIntoLines = (text, statusMetadata = {}) => {
                    let normalized = String(text || '').trim();
                    normalized = normalized
                        .replace(
                            /Amaterasu and Tsukuyomi are enhanced but cost more\.?\s+This character have increased cooldowns\./gi,
                            'Amaterasu and Tsukuyomi are enhanced: double cost and +2 cooldowns.'
                        )
                        .replace(
                            /Amaterasu and Tsukuyomi are enhanced but cost more(?: and have increased cooldowns)?\.?/gi,
                            'Amaterasu and Tsukuyomi are enhanced: double cost and +2 cooldowns.'
                        )
                        .replace(/\bThis character have increased cooldowns\./gi, 'This character has increased cooldowns.');
                    // Several skills write generic tooltip text ("has permanent destructible
                    // defense", "takes additional damage", "has damage reduction") and rely on
                    // the actual point value being injected here at render time from the live
                    // status metadata, since that value can grow via stacking (mergeNumericAddKeys)
                    // after the status is first applied. Baking a fixed number into the source
                    // text instead would go stale the moment the status stacks again.
                    const injectMissingValue = (value, phraseRegex, buildReplacement) => {
                        if (!(value > 0)) return;
                        if (!phraseRegex.test(normalized)) return;
                        normalized = normalized.replace(phraseRegex, (...args) =>
                            typeof buildReplacement === 'function'
                                ? buildReplacement(value, ...args)
                                : args[0]
                        );
                    };
                    const defensePoints = Math.max(0, Number(statusMetadata?.destructibleDefensePoints) || 0);
                    // Tooltips that bake in a fixed amount ("has 30 destructible defense") show the
                    // live remaining points instead, so damage to the defense is reflected at once.
                    if (Number.isFinite(Number(statusMetadata?.destructibleDefensePoints))) {
                        normalized = normalized.replace(
                            /\b\d+(\s+(?:points? of\s+)?(?:permanent\s+)?destructible defense)/gi,
                            (match, phrase) => `${defensePoints}${phrase}`
                        );
                    }
                    injectMissingValue(
                        defensePoints,
                        /\b(has|have)\s+permanent destructible defense\b/i,
                        (value, match, verb) => `${verb} ${value} points of permanent destructible defense`
                    );
                    injectMissingValue(
                        defensePoints,
                        /\b(has|have)\s+destructible defense\b/i,
                        (value, match, verb) => `${verb} ${value} points of destructible defense`
                    );
                    const bonusDamage = Math.max(0, Number(statusMetadata?.bonusDamageFromSourceSkillsFlat) || 0);
                    injectMissingValue(
                        bonusDamage,
                        /\b(takes|take)\s+additional damage\b/i,
                        (value, match, verb) => `${verb} ${value} additional damage`
                    );
                    const skillBonusValue =
                        statusMetadata?.skillDamageBonuses && typeof statusMetadata.skillDamageBonuses === 'object'
                            ? Math.max(0, ...Object.values(statusMetadata.skillDamageBonuses).map((v) => Number(v) || 0))
                            : 0;
                    injectMissingValue(
                        skillBonusValue,
                        /\b(deals|deal)\s+additional damage\b/i,
                        (value, match, verb) => `${verb} ${value} additional damage`
                    );
                    const nonAfflictionBonusDamage = Math.max(
                        0,
                        Number(statusMetadata?.bonusDamageFromSourceNonAfflictionFlat) || 0
                    );
                    injectMissingValue(
                        nonAfflictionBonusDamage,
                        /\b(takes|take)\s+additional non-affliction damage\b/i,
                        (value, match, verb) => `${verb} ${value} additional non-affliction damage`
                    );
                    const incomingNonAfflictionBonus = Math.max(
                        0,
                        Number(statusMetadata?.nonAfflictionDamageTakenBonusFlat) || 0
                    );
                    injectMissingValue(
                        incomingNonAfflictionBonus,
                        /\b(takes|take)\s+additional damage from non-affliction skills\b/i,
                        (value, match, verb) => `${verb} ${value} additional damage from non-affliction skills`
                    );
                    const damageReduction = Math.max(0, Number(statusMetadata?.damageReductionFlat) || 0);
                    injectMissingValue(
                        damageReduction,
                        /\b(has|have)\s+damage reduction\b/i,
                        (value, match, verb) => `${verb} ${value} damage reduction`
                    );
                    injectMissingValue(
                        damageReduction,
                        /\b(has|have)\s+points of damage reduction\b/i,
                        (value, match, verb) => `${verb} ${value} points of damage reduction`
                    );
                    const nonAfflictionDebuff = Math.max(
                        0,
                        (Number(statusMetadata?.NonAfflictionDamageDebuff) || 0) +
                            (Number(statusMetadata?.nonAfflictionDamageDebuffFlat) || 0)
                    );
                    injectMissingValue(
                        nonAfflictionDebuff,
                        /\b(deals|deal)\s+less non-affliction damage\b/i,
                        (value, match, verb) => `${verb} ${value} less non-affliction damage`
                    );
                    const flatDamageDebuff = Math.max(
                        0,
                        (Number(statusMetadata?.DamageDebuff) || 0) +
                            (Number(statusMetadata?.damageDebuffFlat) || 0)
                    );
                    injectMissingValue(
                        flatDamageDebuff,
                        /\b(deals|deal)\s+less damage\b/i,
                        (value, match, verb) => `${verb} ${value} less damage`
                    );
                    const turnEndDamage = Math.max(0, Number(statusMetadata?.turnEndDamage) || 0);
                    injectMissingValue(
                        turnEndDamage,
                        /\b(takes|take)\s+(?:piercing |affliction )?damage\b/i,
                        (value, match, verb) => {
                            const damageTypeMatch = match.match(/\b(piercing|affliction)\s+damage\b/i);
                            const damageType = damageTypeMatch ? `${damageTypeMatch[1].toLowerCase()} ` : '';
                            return `${verb} ${value} ${damageType}damage`;
                        }
                    );
                    const turnEndHeal = Math.max(0, Number(statusMetadata?.turnEndHealFlat) || 0);
                    injectMissingValue(
                        turnEndHeal,
                        /\b(heals|heal)\s+health\b/i,
                        (value, match, verb) => `${verb} ${value} health`
                    );
                    const turnEndHealthSteal = Math.max(0, Number(statusMetadata?.turnEndHealthSteal) || 0);
                    injectMissingValue(
                        turnEndHealthSteal,
                        /\b(steals|steal)\s+health\b/i,
                        (value, match, verb) => `${verb} ${value} health`
                    );
                    return normalized
                        .split(/\n+/)
                        .flatMap((part) =>
                            part.split(
                                /(?<=\.)\s+(?=This character|They|Their|All enemies|If |For \d+ turns|[A-Z][A-Za-z'-]+(?:\s+[A-Z][A-Za-z'-]+)*\s+(?:is|are|has|have|gains|gain|takes|take|deals|deal|targets?|costs?|will|can|cannot)\b)/i
                            )
                        )
                        .flatMap((part) =>
                            part.split(
                                /,\s+and\s+(?=[A-Z][A-Za-z'-]+(?:\s+[A-Z][A-Za-z'-]+)*\s+(?:costs?|targets?|deals?|takes?|gains?)\b)/
                            )
                        )
                        .flatMap((part) =>
                            part.split(
                                /\s+and\s+(?=(?:takes|take|deals|deal|loses|lose|has|have|gains|gain|receives|receive|removes|remove|stuns|stun|their skills|skills cost)\b)/i
                            )
                        )
                        .map((part) => part.trim())
                        .filter(Boolean)
                        .map((part, index) => {
                            if (
                                index > 0 &&
                                /^(takes|take|deals|deal|loses|lose|has|have|gains|gain|receives|receive|removes|remove|stuns|stun|skills cost)\b/i.test(part)
                            ) {
                                return `This character ${part}`;
                            }
                            return part;
                        });
                };
                const textRows = [];
                groupStatuses.forEach((status) => {
                    const statusMetadata = status?.metadata || {};
                    // 'merged': the passive's own text already describes the awakened state.
                    if (statusMetadata.passiveAwakening === 'merged' && groupStatuses.length > 1) return;
                    const currentCopy = findCurrentStatusCopy(status, unit);
                    let text =
                        currentCopy?.text ||
                        statusMetadata?.tooltipText ||
                        findTooltipTextByStatusId(status?.id) ||
                        status?.id ||
                        'Status effect';
                    const tooltipTemplate =
                        currentCopy?.template ||
                        (typeof statusMetadata?.tooltipTextTemplate === 'string'
                            ? statusMetadata.tooltipTextTemplate
                            : '');
                    const pendingRestoreTooltipTemplate =
                        typeof statusMetadata?.destructibleDefenseRestore?.pendingTooltipTextTemplate === 'string'
                            ? statusMetadata.destructibleDefenseRestore.pendingTooltipTextTemplate
                            : '';
                    const restoreTurnsLeft = Math.max(
                        0,
                        Number(statusMetadata?._destructibleDefenseRestoreTurnsLeft) || 0
                    );
                    const runtimeTooltipTemplate =
                        restoreTurnsLeft > 0 && pendingRestoreTooltipTemplate
                            ? pendingRestoreTooltipTemplate
                            : tooltipTemplate;
                    if (runtimeTooltipTemplate) {
                        const stackKey =
                            typeof statusMetadata?.stackMetadataKey === 'string'
                                ? statusMetadata.stackMetadataKey
                                : '';
                        text = runtimeTooltipTemplate.replace(/\{([a-zA-Z0-9_]+)\}/g, (_, key) => {
                            if (key === 'stacks' && stackKey) {
                                return String(Math.max(0, Number(statusMetadata?.[stackKey]) || 0));
                            }
                            if (key === 'restoreTurnsLeft') {
                                return String(restoreTurnsLeft);
                            }
                            if (key === 'turnEndDamage' && groupedTurnEndDamageTotal > 0) {
                                return String(groupedTurnEndDamageTotal);
                            }
                            if (
                                (key === 'NonAfflictionDamageDebuff' ||
                                    key === 'nonAfflictionDamageDebuffFlat') &&
                                groupedNonAfflictionDebuffTotal > 0
                            ) {
                                return String(groupedNonAfflictionDebuffTotal);
                            }
                            if (
                                (key === 'DamageDebuff' || key === 'damageDebuffFlat') &&
                                groupedDamageDebuffTotal > 0
                            ) {
                                return String(groupedDamageDebuffTotal);
                            }
                            const rawValue = statusMetadata?.[key];
                            if (rawValue === null || rawValue === undefined) {
                                return `{${key}}`;
                            }
                            if (typeof rawValue === 'number') {
                                return Number.isFinite(rawValue) ? String(rawValue) : '0';
                            }
                            return String(rawValue);
                        });
                    }
                    const hasCustomTooltipText = Boolean(statusMetadata?.tooltipText || runtimeTooltipTemplate);
                    if (groupedNonAfflictionDebuffTotal > 0 && !hasCustomTooltipText) {
                        const ownDebuff = Math.max(
                            0,
                            (Number(status?.metadata?.NonAfflictionDamageDebuff) || 0) +
                            (Number(status?.metadata?.nonAfflictionDamageDebuffFlat) || 0)
                        );
                        if (ownDebuff > 0) {
                            text = `This character deals ${groupedNonAfflictionDebuffTotal} less non-affliction damage.`;
                        }
                    }
                    if (groupedDamageDebuffTotal > 0 && !hasCustomTooltipText) {
                        const ownDebuff = Math.max(
                            0,
                            (Number(status?.metadata?.DamageDebuff) || 0) +
                                (Number(status?.metadata?.damageDebuffFlat) || 0)
                        );
                        if (ownDebuff > 0) {
                            text = `This character deals ${groupedDamageDebuffTotal} less damage.`;
                        }
                    }
                    const skillDamageBonuses =
                        status?.metadata?.skillDamageBonuses &&
                        typeof status.metadata.skillDamageBonuses === 'object'
                            ? status.metadata.skillDamageBonuses
                            : null;
                    if (skillDamageBonuses) {
                        const bonusLines = Object.entries(skillDamageBonuses)
                            .map(([skillId, value]) => {
                                const bonus = Number(value) || 0;
                                if (!skillId || bonus <= 0) return null;
                                const bonusSkill = findSkillById(skillId);
                                const bonusSkillName = bonusSkill?.name || 'This skill';
                                return `${bonusSkillName} deals ${bonus} additional damage.`;
                            })
                            .filter(Boolean);
                        if (bonusLines.length > 0 && !hasCustomTooltipText) {
                            text = bonusLines.join(' ');
                        }
                    }
                    const byRemaining = status?.metadata?.skillReplacementsByRemainingTurns;
                    if (byRemaining && typeof byRemaining === 'object') {
                        const remaining = Math.max(0, Number(status?.remainingTurns) || 0);
                        const replacements =
                            byRemaining[String(remaining)] || byRemaining[remaining] || null;
                        if (replacements && typeof replacements === 'object') {
                            const firstReplacementId = Object.values(replacements).find((id) => Boolean(id));
                            const replacementSkill = findSkillById(firstReplacementId);
                            const replacementName = replacementSkill?.name || null;
                            if (replacementName) {
                                if (text.includes('replaced by: .')) {
                                    text = text.replace('replaced by: .', `replaced by: ${replacementName}.`);
                                } else if (text.includes('replaced by:')) {
                                    text = `${text} ${replacementName}`;
                                }
                            }
                        }
                    }
                    const remaining = Math.max(0, Number(status?.remainingTurns) || 0);
                    const durationLabel = statusDisplay && status?.display?.duration
                        ? statusDisplay.describeDuration(status.display.duration)
                        : formatTurnsLabel(remaining);
                    const key = `${text}::${durationLabel}`;
                    if (textRows.some((row) => row.key === key)) return;
                    textRows.push({
                        key,
                        text,
                        durationLabel,
                        lines: splitTooltipTextIntoLines(text, statusMetadata),
                    });
                });
                const formatTooltipEffectText = (value) => {
                    const escaped = escapeHtml(value);
                    return escaped.replace(
                        /\b(\+?\d+(?:\s+(?:additional|less|points? of|random|piercing|affliction|physical|chakra|non-affliction|damage|health|turns?|turn|cooldowns?))?|double|Infinite|damage reduction|destructible defense|invulnerable|stunned?|ignores? stun effects?|additional damage|less damage|random chakra|piercing damage|affliction damage)\b/gi,
                        '<strong class="status-tooltip-emphasis">$1</strong>'
                    );
                };
                // Prose lines grouped by how long they last, with the words the title and icon
                // already say trimmed away.
                const durationGroups = [];
                const durationGroupByLabel = new Map();
                textRows.forEach((row) => {
                    const label = row.durationLabel || '';
                    if (!durationGroupByLabel.has(label)) {
                        const group = { label, lines: [] };
                        durationGroupByLabel.set(label, group);
                        durationGroups.push(group);
                    }
                    const group = durationGroupByLabel.get(label);
                    const rowLines = Array.isArray(row.lines) && row.lines.length ? row.lines : [row.text];
                    rowLines.forEach((line) => {
                        const normalizedLine = String(line || '').trim();
                        if (
                            /^This character has increased cooldowns\.$/i.test(normalizedLine) &&
                            group.lines.some((entry) => /enhanced:.*cooldowns?/i.test(entry))
                        ) {
                            return;
                        }
                        const tidyLine = statusDisplay
                            ? statusDisplay.tidyTooltipLine(normalizedLine, skillName)
                            : normalizedLine;
                        if (tidyLine && !group.lines.includes(tidyLine)) group.lines.push(tidyLine);
                    });
                });
                // withDurations: false when the prose sits in the details under a duration already shown.
                const renderProse = (withDurations) => durationGroups
                    .map((group, idx) => {
                        const line = group.lines
                            .map(
                                (sub) =>
                                    `<div class="status-tooltip-effect">` +
                                        `<span class="status-tooltip-bullet" aria-hidden="true"></span>` +
                                        `<span class="status-tooltip-desc-line">${formatTooltipEffectText(sub)}</span>` +
                                    `</div>`
                            )
                            .join('');
                        const divider =
                            idx < durationGroups.length - 1
                                ? `<div class="status-tooltip-line-divider"></div>`
                                : '';
                        const meta = withDurations && group.label
                            ? `<div class="status-tooltip-row-meta">${escapeHtml(group.label)}</div>`
                            : '';
                        return `<div class="status-tooltip-row">${line}${meta}</div>${divider}`;
                    })
                    .join('');
                const proseHtml = renderProse(true);

                // Short effect chips built from the canonical status metadata, with totals
                // when the same stat also comes from this character's other effects.
                const groupChips = statusDisplay
                    ? statusDisplay.totalChips(groupStatuses.flatMap((status) =>
                        statusDisplay.buildStatusChips(status?.metadata || {}, chipContextFor(status))))
                    : [];
                const chipsHtml = groupChips.length
                    ? `<div class="status-chips">${groupChips.map((chip) => {
                        const unitTotal = unitChipTotals.get(chip.stat);
                        const showUnitTotal = chip.value !== undefined && unitTotal &&
                            unitTotal.value > chip.value;
                        const tone = chip.tag ? 'tag' : chip.good === true ? 'good' : chip.good === false ? 'bad' : 'neutral';
                        return `<span class="status-chip status-chip--${tone}">${escapeHtml(chip.text)}` +
                            (chip.breakdown ? ` <span class="status-chip-note">(${escapeHtml(chip.breakdown)})</span>` : '') +
                            (showUnitTotal ? ` <span class="status-chip-note">· ${escapeHtml(String(unitTotal.value))} total</span>` : '') +
                            `</span>`;
                    }).join('')}</div>`
                    : '';
                // When the chips already say everything, the prose moves into the details.
                const chipsSayEverything = groupChips.length > 0 &&
                    groupStatuses.every((status) => status?.display?.described);
                const durationLabels = [...new Set(durationGroups.map((group) => group.label).filter(Boolean))];
                const compactDurationHtml = chipsSayEverything && durationLabels.length
                    ? `<div class="status-tooltip-row-meta status-tooltip-duration">${escapeHtml(durationLabels.join(' · '))}</div>`
                    : '';

                // Details on demand: folded prose, the source skill's full text, and keyword definitions.
                const detailParts = [];
                if (chipsSayEverything && proseHtml) detailParts.push(`<div class="status-tooltip-desc">${renderProse(false)}</div>`);
                const sourceDescription = String(statusSkill?.skilldescription || '').trim();
                if (sourceDescription) {
                    detailParts.push(
                        `<p class="status-tooltip-source"><span>${escapeHtml(statusSkill.name || 'Skill')}:</span> ` +
                        `${escapeHtml(sourceDescription)}</p>`
                    );
                }
                if (statusDisplay) {
                    const haystack = `${durationGroups.flatMap((group) => group.lines).join(' ')} ` +
                        `${groupChips.map((chip) => chip.text).join(' ')} ${sourceDescription}`.toLowerCase();
                    const classTerms = ['physical', 'chakra', 'mental', 'strategic'];
                    const matchedTerms = Object.keys(statusDisplay.GLOSSARY)
                        .filter((term) => new RegExp(`\\b${term}\\b`).test(haystack));
                    const definitions = [...new Set(matchedTerms
                        .filter((term) => !classTerms.includes(term))
                        .map((term) => statusDisplay.GLOSSARY[term]))];
                    // Skill classes share one line instead of repeating the same definition.
                    const matchedClasses = classTerms.filter((term) => matchedTerms.includes(term))
                        .map((term) => statusDisplay.classLabel(term));
                    if (matchedClasses.length) {
                        const names = matchedClasses.length > 1
                            ? `${matchedClasses.slice(0, -1).join(', ')} and ${matchedClasses[matchedClasses.length - 1]} are`
                            : `${matchedClasses[0]} is`;
                        definitions.push(`${names} ${matchedClasses.length > 1 ? 'skill classes' : 'a skill class'}. ` +
                            'Some effects only affect certain classes.');
                    }
                    if (definitions.length) {
                        detailParts.push(`<ul class="status-tooltip-glossary">${definitions
                            .map((definition) => `<li>${escapeHtml(definition)}</li>`).join('')}</ul>`);
                    }
                }
                const detailsHtml = detailParts.length
                    ? `<div class="status-tooltip-details">${detailParts.join('')}</div>` +
                        `<button type="button" class="status-tooltip-more">` +
                            `<span class="status-tooltip-more-closed">More details</span>` +
                            `<span class="status-tooltip-more-open">Fewer details</span>` +
                            `<kbd>Shift</kbd>` +
                        `</button>`
                    : '';

                // Who it came from at a glance: colored edge, the source icon, and whether the enemy can see it.
                const sources = groupStatuses.map((status) => status?.sourceUsername || unitUsername);
                const allegiance = sources.some((username) => username && username !== currentPlayerUsername)
                    ? 'enemy'
                    : sources.some((username) => username === currentPlayerUsername) ? 'ally' : '';
                const headIcon = resolveStatusIconSrc(group, statusSkill);
                const hiddenFromOpponent = groupStatuses.some((status) => status?.display?.hiddenFromOpponent);
                return (
                    `<div class="status-tooltip-item${allegiance ? ` status-tooltip-item--${allegiance}` : ''}">` +
                        `<div class="status-tooltip-head">` +
                            (headIcon ? `<img class="status-tooltip-icon" src="${escapeHtml(headIcon)}" alt="">` : '') +
                            `<div class="status-tooltip-title">${escapeHtml(skillName)}</div>` +
                            (hiddenFromOpponent
                                ? `<span class="status-tooltip-hidden" title="The enemy can't see this effect">Hidden from enemy</span>`
                                : '') +
                        `</div>` +
                        chipsHtml +
                        (chipsSayEverything
                            ? compactDurationHtml
                            : `<div class="status-tooltip-desc">${proseHtml}</div>`) +
                        detailsHtml +
                    `</div>`
                );
            };

            groupedStatuses.forEach((group, index) => {
                const statusSkill = findSkillById(group?.sourceSkillId);
                const sources = group.statuses.map((status) => status?.sourceUsername || unitUsername);
                const allegiance = sources.some((username) => username && username !== currentPlayerUsername)
                    ? 'enemy'
                    : sources.some((username) => username === currentPlayerUsername) ? 'ally' : '';
                const iconEl =
                    index === 0 ? tooltipImgTemplate : tooltipImgTemplate.cloneNode(true);
                if (index > 0) {
                    iconEl.classList.remove('status-icon-template');
                    iconEl.classList.add('dynamic-status-icon');
                } else {
                    iconEl.classList.remove('dynamic-status-icon');
                }
                iconEl.classList.toggle('status-helpful', allegiance === 'ally');
                iconEl.classList.toggle('status-harmful', allegiance === 'enemy');
                // A one-time effect that has already fired (Haku's Sacrifice) stays visible, dimmed.
                const spent = group.statuses.length > 0 && group.statuses.every((status) => Boolean(status?.metadata?.spent));
                iconEl.classList.toggle('status-spent', spent);
                iconEl.alt = `${statusSkill?.name || group.statuses[0]?.metadata?.sourceSkillName || 'Status'}${allegiance ? ` (${allegiance} skill)` : ''}`;
                iconEl.style.display = 'block';
                iconEl.removeAttribute('title');
                const iconSrc = resolveStatusIconSrc(group, statusSkill);
                if (iconSrc) {
                    iconEl.src = iconSrc;
                }
                const tooltipHtml = buildStatusTooltipHtml(group, statusSkill);
                iconEl.onmouseenter = (event) => {
                    cancelGlobalStatusTooltipHide();
                    const tooltip = ensureGlobalStatusTooltip();
                    tooltip.classList.toggle('is-expanded', Boolean(event.shiftKey));
                    tooltip.innerHTML = tooltipHtml;
                    tooltip.style.display = 'block';
                    const anchor = iconEl;
                    positionGlobalStatusTooltip(event, anchor, false, isEnemySide);
                };
                iconEl.onmousemove = (event) => {
                    if (!globalStatusTooltipEl || globalStatusTooltipEl.style.display === 'none') return;
                    const anchor = iconEl;
                    positionGlobalStatusTooltip(event, anchor, false, isEnemySide);
                };
                iconEl.onmouseleave = scheduleGlobalStatusTooltipHide;
                if (index > 0) {
                    tooltipWrap.appendChild(iconEl);
                }
            });
        };

        const renderBoardStatuses = (data) => {
            measureIngameStep('renderBoardStatuses', () => {
                if (!data || typeof data !== 'object') return;
                const board = data.board && typeof data.board === 'object' ? data.board : null;
                if (!board) return;
                const playerUnits = currentPlayerUsername ? board[currentPlayerUsername] : null;
                const opponentUsername = data.opponent?.username || currentOpponentUsername;
                const opponentUnits = opponentUsername ? board[opponentUsername] : null;
                if (Array.isArray(playerCards) && Array.isArray(playerUnits)) {
                    playerCards.forEach((card, slot) =>
                        renderStatusTooltipForCard(card, playerUnits[slot], currentPlayerUsername || '')
                    );
                }
                if (Array.isArray(enemyCards) && Array.isArray(opponentUnits)) {
                    enemyCards.forEach((card, slot) =>
                        renderStatusTooltipForCard(card, opponentUnits[slot], opponentUsername || '')
                    );
                }
            });
        };

        const applyMatchState = (data) => {
            if (!data || typeof data !== 'object') return;
            if (battleEndShown) return;
            const matchStateSignature = JSON.stringify({
                currentTurn: data.currentTurn || '',
                turnExpiresAt: data.turnExpiresAt || '',
                status: data.status || '',
                winner: data.winner || '',
                board: data.board || null,
                chakraPools: data.chakraPools || null,
                pendingTurn: data.pendingTurn || null,
                combatEventIds: (Array.isArray(data.combatEvents) ? data.combatEvents : []).map((event) => event?.id),
            });
            if (matchStateSignature === lastMatchStateSignature) {
                return;
            }
            lastMatchStateSignature = matchStateSignature;
            measureIngameStep('applyMatchState', () => {
            const combatEvents = Array.isArray(data.combatEvents) ? data.combatEvents : [];
            if (observedCombatEventIds === null) {
                observedCombatEventIds = new Set(combatEvents.map((event) => event?.id).filter(Boolean));
            } else {
                const newCounterEvents = combatEvents.filter((event) =>
                    event?.id && !observedCombatEventIds.has(event.id) && event.outcome === 'countered'
                );
                observedCombatEventIds = new Set(combatEvents.map((event) => event?.id).filter(Boolean));
                newCounterEvents.slice(-2).forEach((event) => {
                    const counterSkill = getRosterData()?.flatMap((character) => character?.skills || [])
                        .find((skill) => skill?.id === event.counterSourceSkillId);
                    const counterName = counterSkill?.name || event.counterSourceSkillName || 'Counter';
                    showGameToast(`${counterName} countered ${event.skillName || 'a skill'}.`, 'warning', 4200);
                });
            }
            if (data.player?.username) {
                currentPlayerUsername = data.player.username;
            }
            if (typeof data.mode === 'string' && data.mode.trim()) {
                currentMatchMode = data.mode.trim().toLowerCase();
            }
            if (data.eliteEncounter && !currentEliteEncounter) {
                currentEliteEncounter = data.eliteEncounter;
                presentEliteEncounter(data.eliteEncounter, data.matchId);
            }
            if (data.towerEncounter) {
                if (!currentTowerEncounter) presentTowerEncounter(data.towerEncounter, data.matchId);
                currentTowerEncounter = data.towerEncounter;
                renderTowerPanel(data.towerEncounter);
            }
            if (data.opponent) {
                if (typeof data.opponent === 'string') {
                    currentOpponentDisplayName = data.opponent;
                } else if (data.opponent?.username) {
                    const nextOpponentUsername = data.opponent.username;
                    currentOpponentDisplayName = getPublicOpponentDisplayName(data.opponent);
                    latestOpponentProfileLadder = data.opponent?.profile?.ladder || null;
                    latestBotOpponentProfile = data.opponent?.isBot ? data.opponent.profile || null : null;
                    const opponentChanged = nextOpponentUsername !== currentOpponentUsername;
                    currentOpponentUsername = nextOpponentUsername;
                    if (opponentChanged || isGameBotUsername(nextOpponentUsername)) {
                        hydrateOpponentIdentity(nextOpponentUsername, currentOpponentDisplayName).catch(() => {});
                    }
                }
            }
            if (!currentOpponentUsername && data.board && typeof data.board === 'object') {
                const otherKey = Object.keys(data.board).find((k) => k !== currentPlayerUsername);
                if (otherKey) currentOpponentUsername = otherKey;
            }
            const pool = data.chakraPools?.[currentPlayerUsername] || playerPoolState || emptyPool();
            renderChakra(pool);
            renderBoardHealth(data);
            if (selectedPlayerSkill) {
                const selectedSkill = getEffectiveSkillForActorSlot(
                    selectedPlayerSkill.actorSlot, selectedPlayerSkill.skillIdx
                );
                if (selectedSkill) {
                    renderSkillEnergyCost(selectedSkill, selectedPlayerSkill.actorSlot);
                    const selectedUnit = getActorUnitForSlot(currentPlayerUsername, selectedPlayerSkill.actorSlot);
                    const selectedCharacter = getRosterData()?.[selectedUnit?.rosterIndex];
                    if (selectedCharacter) {
                        renderSkillFacts(selectedCharacter, selectedSkill,
                            selectedPlayerSkill.actorSlot, selectedPlayerSkill.skillIdx);
                    }
                }
            }
            renderBoardStatuses(data);
            renderSkillCooldownBadges(data);
            pendingTurnState = normalizePendingTurn(data.pendingTurn);
            applyQueuedSkillVisuals();
            if (endTurnModalEl && endTurnModalEl.style.visibility === 'visible') {
                renderEndTurnModal(pool, pendingTurnState);
            }
            if (data.status === 'ended') {
                const didWin = Boolean(data.winner && data.winner === currentPlayerUsername);
                const opponentFromResult = didWin ? data.surrenderedBy : data.winner;
                showBattleEndOverlay({
                    didWin,
                    opponentUsername:
                        opponentFromResult === data.opponent?.username
                            ? currentOpponentDisplayName
                            : opponentFromResult || currentOpponentDisplayName || currentOpponentUsername,
                    expDelta: data.ladderResult?.expDelta,
                    clanExpDelta: data.ladderResult?.clanExpDelta,
                    ryoDelta: data.ladderResult?.ryoDelta,
                    ryoParts: data.ladderResult?.ryoParts,
                    missionResult: data.ladderResult?.missionResult || data.missionResult,
                    masteryResult: data.masteryResult,
                });
                return;
            }
            syncTurnState(data.currentTurn, data.turnExpiresAt);
            }, 24);
        };

        setSkillInteractivity(true);
        renderChakra();

        const energyClassMap = {
            ninjutsu: 'blue',
            bloodline: 'red',
            taijutsu: 'green',
            genjutsu: 'white',
            random: 'black',
        };

        const setSkillInfoMetaLabels = (labels = ['/ CHAKRA', '/ CLASSES', '/ COOLDOWN']) => {
            if (!skillInfo.metaEl) return;
            Array.from(skillInfo.metaEl.querySelectorAll('.sim-lbl')).forEach((labelEl, index) => {
                if (labels[index]) {
                    labelEl.textContent = labels[index];
                }
            });
        };

        const getTeamNames = (teamIndices = []) =>
            (Array.isArray(teamIndices) ? teamIndices : [])
                .map((rosterIndex) => getRosterData()?.[rosterIndex]?.name || '')
                .filter(Boolean);

        const renderPlayerProfileInfo = async (side = 'player') => {
            const isOpponent = side === 'opponent';
            const username = isOpponent ? currentOpponentUsername : currentPlayerUsername;
            if (!username) return;
            const displayUsername = isOpponent ? currentOpponentDisplayName || username : username;
            let cachedProfile = isOpponent
                ? publicProfileCacheByUsername.get(username.trim().toLowerCase())
                : profileCache;
            if (!cachedProfile) {
                cachedProfile = isOpponent ? await fetchPublicProfile(username) : await fetchProfile();
            }
            if (!cachedProfile && !isOpponent) {
                const cachedUser = readCachedUser();
                if (cachedUser?.username) {
                    cachedProfile = {
                        username: cachedUser.username,
                        profile: {
                            avatarUrl: cachedUser.avatarUrl || defaultProfileAvatar,
                            clan: { abbreviation: cachedUser.clanAbbreviation || 'None' },
                            ladder: cachedUser.ladder || null,
                            equippedTitle: cachedUser.equippedTitle || '',
                            equippedBorder: cachedUser.equippedBorder || '',
                        },
                    };
                }
            }
            const profile = cachedProfile?.profile || {};
            const ladder = normalizeLadderPresentation(profile.ladder);
            const clan = profile.clan || null;
            const avatarEl = document.querySelector(
                isOpponent ? '.player-avatar-right' : '.player-avatar-left'
            );
            const avatarSrc = avatarEl?.src || profile.avatarUrl || defaultProfileAvatar;
            const clanLabel = clan?.abbreviation || clan?.name || 'NONE';
            const ratioStr = `${ladder.wins} - ${ladder.losses} (${formatSignedNumber(ladder.streak)})`;
            const equippedTitle = typeof profile.equippedTitle === 'string' ? profile.equippedTitle.trim() : '';
            const rankLabel = equippedTitle || String(ladder.rank || 'GENIN');
            const borderUrl = typeof profile.equippedBorder === 'string' && /[./]/.test(profile.equippedBorder)
                ? profile.equippedBorder
                : '';
            const levelVal = String(ladder.level || 1);
            const ladderRankVal = ladder.ladderRank ? `#${ladder.ladderRank}` : formatSignedNumber(ladder.streak);

            const cardSet = isOpponent ? enemyCards : playerCards;
            const teamFaces = (Array.isArray(cardSet) ? cardSet : []).map((card) => {
                const img = card?.querySelector('.character-face');
                return img?.src || '';
            });

            const skillInfoContainer = document.querySelector('.skillinformation');
            if (skillInfoContainer) {
                skillInfoContainer.classList.add('profile-summary');
                let profileLayout = skillInfoContainer.querySelector('.profile-summary-layout');
                if (!profileLayout) {
                    profileLayout = document.createElement('div');
                    profileLayout.className = 'profile-summary-layout';
                    skillInfoContainer.appendChild(profileLayout);
                }
                profileLayout.innerHTML = `
                    <div class="profile-avatar-box">
                        <img class="profile-avatar-img" src="${escapeHtml(avatarSrc)}" alt="${escapeHtml(displayUsername)} avatar">
                        ${borderUrl ? `<img class="profile-avatar-border" src="${escapeHtml(borderUrl)}" alt="" aria-hidden="true" onerror="this.remove()">` : ''}
                    </div>
                    <div class="profile-details-column">
                        <div class="profile-username">${escapeHtml(displayUsername)}</div>
                        <div class="profile-rank-badge${equippedTitle ? ' is-equipped-title' : ''}">${escapeHtml(rankLabel)}</div>
                        <div class="profile-stats-grid">
                            <div class="profile-stat-item"><span class="profile-lbl">Clan</span><span class="profile-val">${escapeHtml(clanLabel)}</span></div>
                            <div class="profile-stat-item"><span class="profile-lbl">Level</span><span class="profile-val">${escapeHtml(levelVal)}</span></div>
                            <div class="profile-stat-item"><span class="profile-lbl">${ladder.ladderRank ? 'Ladder rank' : 'Streak'}</span><span class="profile-val">${escapeHtml(ladderRankVal)}</span></div>
                            <div class="profile-stat-item"><span class="profile-lbl">Record</span><span class="profile-val">${escapeHtml(ratioStr)}</span></div>
                        </div>
                    </div>
                    <div class="profile-team-section">
                        <div class="profile-team-header">Battle team</div>
                        <div class="profile-team-row">
                            ${teamFaces.map((faceSrc) => `
                                <div class="profile-team-face-box">
                                    <img class="profile-team-face-img" src="${escapeHtml(faceSrc)}" alt="Team character face">
                                </div>
                            `).join('')}
                        </div>
                    </div>
                `;
                profileLayout.style.display = 'flex';
            }

            activeCastingSkill = null;
            clearTargetHighlights();
        };

        const renderQueuedTargetTooltips = () => {
            measureIngameStep('renderQueuedTargetTooltips', () => {
                const allCards = [
                    ...(Array.isArray(playerCards) ? playerCards : []),
                    ...(Array.isArray(enemyCards) ? enemyCards : []),
                ];
                const pending = normalizePendingTurn(pendingTurnState);
                const queuedByTargetKey = new Map();
                Object.values(pending.queuedByActorSlot || {}).forEach((queued) => {
                    const actorSlot = Number.parseInt(queued?.actorSlot, 10);
                    const skillIdx = Number.parseInt(queued?.skillIndex, 10);
                    const effectiveSkill = getEffectiveSkillForActorSlot(actorSlot, skillIdx);
                    const iconSrc = effectiveSkill?.skillimage || '';
                    const selection = Array.isArray(queued?.targetSelection)
                        ? queued.targetSelection
                        : queued?.targetSelection
                            ? [queued.targetSelection]
                            : [];
                    selection.forEach((target) => {
                        const username = target?.username;
                        const slot = Number.parseInt(target?.slot, 10);
                        if (!username || !Number.isInteger(slot) || slot < 0) return;
                        const unit = latestBoardState?.[username]?.[slot];
                        const hp = Number(unit?.hp);
                        const dead = unit?.alive === false || (Number.isFinite(hp) && hp <= 0);
                        if (dead) return;
                        const key = `${slot} ${username}`;
                        if (!queuedByTargetKey.has(key)) {
                            queuedByTargetKey.set(key, { username, slot, entries: [] });
                        }
                        queuedByTargetKey.get(key).entries.push({
                            iconSrc,
                            skillName: effectiveSkill?.name || 'Queued Skill',
                        });
                    });
                });

                allCards.forEach((card) => {
                    if (!card) return;
                    const username = card.dataset.username || '';
                    const slot = Number.parseInt(card.dataset.slot, 10);
                    const targetKey = `${slot} ${username}`;
                    const entries = queuedByTargetKey.get(targetKey)?.entries || [];
                    const signature = entries
                        .map((entry) => `${entry.iconSrc || ''}|${entry.skillName || ''}`)
                        .join('||');
                    if (queuedTargetSignatureByCard.get(card) === signature) {
                        return;
                    }
                    queuedTargetSignatureByCard.set(card, signature);
                    const tooltipWrap = card.querySelector('.skilltooltips');
                    const tooltipImgTemplate =
                        tooltipWrap?.querySelector('.skilltooltipimage.status-icon-template') ||
                        tooltipWrap?.querySelector('.skilltooltipimage');
                    if (!tooltipWrap || !tooltipImgTemplate) return;
                    tooltipWrap
                        .querySelectorAll('.skilltooltipimage.dynamic-queued-target-icon')
                        .forEach((node) => node.remove());
                    if (!entries.length) return;
                    if (!tooltipImgTemplate.classList.contains('status-icon-template')) {
                        tooltipImgTemplate.classList.add('status-icon-template');
                    }
                    tooltipWrap.style.visibility = 'visible';
                    entries.forEach((entry) => {
                        const iconEl = tooltipImgTemplate.cloneNode(true);
                        iconEl.classList.remove('status-icon-template', 'dynamic-status-icon', 'status-helpful', 'status-harmful');
                        iconEl.classList.add('dynamic-queued-target-icon');
                        iconEl.style.display = 'block';
                        if (entry.iconSrc) {
                            iconEl.src = entry.iconSrc;
                        }
                        iconEl.alt = `Targeted by ${entry.skillName}`;
                        iconEl.title = `Targeted by: ${entry.skillName}`;
                        tooltipWrap.appendChild(iconEl);
                    });
                });
            });
        };

        const renderSkillEnergyCost = (skill, actorSlot = null) => {
            if (!skillInfo.energyEl) return;
            skillInfo.energyEl.innerHTML = '';
            const effectiveEnergy = getEffectiveEnergyList(skill.energy || [], actorSlot, skill);
            if (!effectiveEnergy.length) {
                const noneText = document.createElement('span');
                noneText.className = 'energy-none';
                noneText.textContent = ' none';
                skillInfo.energyEl.appendChild(noneText);
                return;
            }
            effectiveEnergy.forEach((type) => {
                const box = document.createElement('span');
                const normalized = typeof type === 'string' ? type.trim().toLowerCase() : '';
                const cls = energyClassMap[normalized];
                box.className = ['chakra-box', cls].filter(Boolean).join(' ');
                if (!cls) {
                    box.style.backgroundColor = '#000';
                }
                skillInfo.energyEl.appendChild(box);
            });
        };

        const renderSkillInfo = (character, skill, actorSlot = null, skillIdx = null, isBrowseNavCall = false) => {
            if (!skill || !character) return;
            selectedPlayerSkill = Number.isInteger(actorSlot) && Number.isInteger(skillIdx)
                ? { actorSlot, skillIdx }
                : null;
            if (!isBrowseNavCall && enemySkillBrowseState) {
                enemySkillBrowseState = null;
                if (skillInfo.browseNavEl) skillInfo.browseNavEl.style.display = 'none';
            }
            const skillInfoContainer = document.querySelector('.skillinformation');
            if (skillInfoContainer) {
                skillInfoContainer.classList.remove('profile-summary');
                const profileLayout = skillInfoContainer.querySelector('.profile-summary-layout');
                if (profileLayout) profileLayout.style.display = 'none';
            }
            setSkillInfoMetaLabels();
            if (skillInfo.imgEl) {
                skillInfo.imgEl.src = skill.skillimage || '';
                skillInfo.imgEl.alt = skill.name || 'Skill';
            }
            if (skillInfo.nameEl) {
                skillInfo.nameEl.textContent = skill.name || 'Skill';
            }
            if (skillInfo.descEl) {
                if (typeof window.renderSkillDescription === 'function') {
                    window.renderSkillDescription(
                        skillInfo.descEl,
                        skill.skilldescription || '',
                        character.skills.map((entry) => entry?.name)
                    );
                } else {
                    skillInfo.descEl.textContent = skill.skilldescription || '';
                }
            }
            if (skillInfo.cooldownEl) {
                skillInfo.cooldownEl.textContent = skill.cooldown ?? '-';
            }
            if (skillInfo.classesEl) {
                skillInfo.classesEl.innerHTML = '';
                const classes = getVisibleSkillClasses(skill.classes);
                if (classes.length === 0) {
                    skillInfo.classesEl.textContent = 'None';
                } else {
                    classes.forEach(cls => {
                        const badge = document.createElement('span');
                        badge.className = 'skill-class-badge class-' + cls.toLowerCase();
                        badge.textContent = cls;
                        skillInfo.classesEl.appendChild(badge);
                    });
                }
            }
            if (skillInfo.classPickerWrapEl && skillInfo.classPickerEl) {
                const options = getClassChoiceOptions(skill);
                const picker = skillInfo.classPickerEl;
                const key = getClassChoiceKey(actorSlot, skillIdx);
                if (!options.length || !key) {
                    skillInfo.classPickerWrapEl.style.display = 'none';
                    picker.innerHTML = '';
                } else {
                    const queuedForActor = getQueuedSkillForActorSlot(actorSlot);
                    const queuedChoice =
                        queuedForActor && Number.parseInt(queuedForActor.skillIndex, 10) === skillIdx
                            ? normalizeClassChoice(queuedForActor.classChoice)
                            : '';
                    const storedChoice = normalizeClassChoice(classChoiceBySkillKey.get(key));
                    const selectedChoice = [queuedChoice, storedChoice, options[0]].find(
                        (entry) => entry && options.includes(entry)
                    );
                    classChoiceBySkillKey.set(key, selectedChoice);
                    skillInfo.classPickerWrapEl.style.display = 'flex';
                    picker.innerHTML = '';
                    options.forEach((optionValue) => {
                        const optionEl = document.createElement('option');
                        optionEl.value = optionValue;
                        optionEl.textContent = formatClassChoiceLabel(optionValue);
                        picker.appendChild(optionEl);
                    });
                    picker.value = selectedChoice;
                    picker.onchange = () => {
                        const next = normalizeClassChoice(picker.value);
                        if (!next || !options.includes(next)) return;
                        classChoiceBySkillKey.set(key, next);
                        if (
                            activeCastingSkill &&
                            activeCastingSkill.actorSlot === actorSlot &&
                            activeCastingSkill.skillIdx === skillIdx
                        ) {
                            activeCastingSkill.classChoice = next;
                        }
                    };
                }
            }
            renderSkillEnergyCost(skill, actorSlot);
            renderSkillFacts(character, skill, actorSlot, skillIdx);
        };

        // Name of the skill that applies a status, searched through nested effects, so a skill
        // can say "35 vs. Ninja Wire Trap" instead of a status id.
        const statusSourceNameCache = new Map();
        const findStatusSourceName = (statusId) => {
            if (!statusId) return '';
            if (statusSourceNameCache.has(statusId)) return statusSourceNameCache.get(statusId);
            const appliesStatus = (value, depth = 0) => {
                if (!value || typeof value !== 'object' || depth > 8) return false;
                if (Array.isArray(value)) return value.some((entry) => appliesStatus(entry, depth + 1));
                if (value.statusId === statusId && value.type !== 'remove_status') return true;
                return Object.values(value).some((entry) => appliesStatus(entry, depth + 1));
            };
            let name = '';
            for (const entry of getRosterData() || []) {
                const found = (entry?.skills || []).find((skill) => appliesStatus(skill?.effects));
                if (found) { name = found.name || ''; break; }
            }
            statusSourceNameCache.set(statusId, name);
            return name;
        };

        // Short facts under a skill's description: its live state (from the server), its target,
        // and the damage and healing its definition lists. Describes data; predicts nothing.
        const describeSkillEffects = (skill) => {
            const facts = [];
            const skillClasses = (Array.isArray(skill?.classes) ? skill.classes : [])
                .map((entry) => String(entry || '').toLowerCase().replace(/\*$/, ''));
            const scopeText = {
                'other-enemies': ' to other enemies', 'all-enemy': ' to all enemies',
                'random-enemy': ' to a random enemy', self: ' to self',
            };
            (Array.isArray(skill?.effects) ? skill.effects : []).forEach((effect) => {
                const amount = Number(effect?.amount) || 0;
                if (amount <= 0) return;
                const condition = effect?.condition && typeof effect.condition === 'object' ? effect.condition : null;
                const conditionalAmount = Number(condition?.conditionalAmount);
                const describedCondition = condition && condition.statusId && condition.scope === 'target' &&
                    Number.isFinite(conditionalAmount);
                // Other conditional effects are left to the description text.
                if (condition && !describedCondition) return;
                if (effect.type === 'damage') {
                    const affliction = Boolean(effect?.metadata?.afflictionDamage) || skillClasses.includes('affliction');
                    const kind = affliction ? 'affliction ' : effect?.metadata?.ignoreDamageReduction ? 'piercing ' : '';
                    const where = scopeText[effect.scope] || '';
                    facts.push({ tone: 'neutral', text: `${amount} ${kind}damage${where}` });
                    if (describedCondition) {
                        const source = findStatusSourceName(condition.statusId);
                        if (source) facts.push({ tone: 'good', text: `${conditionalAmount}${where} vs. ${source}` });
                    }
                } else if (effect.type === 'heal' && !condition) {
                    const where = { 'all-allies': ' all allies', self: ' self' }[effect.scope] || '';
                    facts.push({ tone: 'good', text: `Heals${where} ${amount}` });
                }
            });
            return facts;
        };

        const renderSkillFacts = (character, skill, actorSlot = null, skillIdx = null) => {
            const factsEl = skillInfo.factsEl;
            if (!factsEl) return;
            const statusDisplay = window.NarutoStatusDisplay || null;
            const facts = [];
            const unit = Number.isInteger(actorSlot) ? getActorUnitForSlot(currentPlayerUsername, actorSlot) : null;
            const live = Number.isInteger(skillIdx) ? unit?.state?.skillStates?.[skillIdx] : null;
            if (live) {
                if (live.lockedReason) facts.push({ tone: 'bad', text: `Locked: ${live.lockedReason}` });
                else if (live.cooldownRemaining > 0) {
                    facts.push({ tone: 'bad',
                        text: `On cooldown: ${live.cooldownRemaining} turn${live.cooldownRemaining === 1 ? '' : 's'}` });
                } else facts.push({ tone: 'good', text: 'Ready' });
                const baseName = character?.skills?.[skillIdx]?.name;
                if (live.replaced && baseName) facts.push({ tone: 'tag', text: `Replaces ${baseName}` });
            }
            const target = statusDisplay ? statusDisplay.targetLabel(live?.target || skill?.target) : '';
            if (target) facts.push({ tone: 'tag', text: target });
            facts.push(...describeSkillEffects(skill));
            factsEl.innerHTML = facts
                .map((fact) => `<span class="status-chip status-chip--${fact.tone}">${escapeHtml(fact.text)}</span>`)
                .join('');
            factsEl.style.display = facts.length ? '' : 'none';
            // The facts share the skill name's line; drop trailing chips that would be cut off.
            const factsRight = factsEl.getBoundingClientRect().right;
            let overflowed = false;
            factsEl.querySelectorAll('.status-chip').forEach((chip) => {
                overflowed = overflowed || chip.getBoundingClientRect().right > factsRight + 0.5;
                if (overflowed) chip.style.display = 'none';
            });
        };

        let enemySkillBrowseState = null; // { side: 'opponent' | 'player', charSlot: 0..2, skillIdx: 0..3 }

        const getCharacterBySideAndSlot = (side, slot) => {
            if (!Number.isInteger(slot) || slot < 0) return null;
            const teamIndices = side === 'player' ? currentPlayerTeamIndices : currentOpponentTeamIndices;
            const rosterIndex = teamIndices?.[slot];
            if (!Number.isInteger(rosterIndex)) return null;
            // Each side's skills show with that side's Black Market skin.
            return drawCharacterForSide(getRosterData()?.[rosterIndex] || null,
                side === 'player' ? latestPlayerEntry : latestOpponentEntry);
        };

        const renderEnemySkillBrowse = () => {
            if (!enemySkillBrowseState) {
                if (skillInfo.browseNavEl) skillInfo.browseNavEl.style.display = 'none';
                return;
            }
            const { side, charSlot, skillIdx } = enemySkillBrowseState;
            const character = getCharacterBySideAndSlot(side, charSlot);
            if (!character || !Array.isArray(character.skills) || !character.skills.length) {
                if (skillInfo.browseNavEl) skillInfo.browseNavEl.style.display = 'none';
                return;
            }
            const safeSkillIdx = Math.max(0, Math.min(character.skills.length - 1, skillIdx));
            enemySkillBrowseState.skillIdx = safeSkillIdx;
            const skill = character.skills[safeSkillIdx];
            if (!skill) return;

            renderSkillInfo(character, skill, null, null, true);

            if (skillInfo.browseNavEl) {
                skillInfo.browseNavEl.style.display = 'flex';
                skillInfo.browseNavEl.innerHTML = `
                    <div class="skill-browse-char-nav">
                        <button type="button" class="skill-browse-prev" aria-label="Previous character">&lsaquo;</button>
                        <span class="skill-browse-label">${escapeHtml(character.name || 'Character')}</span>
                        <button type="button" class="skill-browse-next" aria-label="Next character">&rsaquo;</button>
                    </div>
                    <div class="skill-browse-skills-row">
                        ${character.skills.map((s, idx) => `
                            <div class="skill-browse-icon-box ${idx === safeSkillIdx ? 'active' : ''}" data-skill-idx="${idx}" title="${escapeHtml(s.name || 'Skill')}">
                                <img class="skill-browse-icon-img" src="${escapeHtml(s.skillimage || '')}" alt="${escapeHtml(s.name || 'Skill')}">
                            </div>
                        `).join('')}
                    </div>
                `;

                const prevBtn = skillInfo.browseNavEl.querySelector('.skill-browse-prev');
                const nextBtn = skillInfo.browseNavEl.querySelector('.skill-browse-next');
                if (prevBtn) {
                    prevBtn.addEventListener('click', (e) => {
                        e.stopPropagation();
                        const teamIndices = side === 'player' ? currentPlayerTeamIndices : currentOpponentTeamIndices;
                        const totalSlots = teamIndices?.length || 3;
                        let nextSlot = (charSlot - 1 + totalSlots) % totalSlots;
                        for (let i = 0; i < totalSlots; i++) {
                            if (getCharacterBySideAndSlot(side, nextSlot)) break;
                            nextSlot = (nextSlot - 1 + totalSlots) % totalSlots;
                        }
                        enemySkillBrowseState = { side, charSlot: nextSlot, skillIdx: 0 };
                        renderEnemySkillBrowse();
                    });
                }
                if (nextBtn) {
                    nextBtn.addEventListener('click', (e) => {
                        e.stopPropagation();
                        const teamIndices = side === 'player' ? currentPlayerTeamIndices : currentOpponentTeamIndices;
                        const totalSlots = teamIndices?.length || 3;
                        let nextSlot = (charSlot + 1) % totalSlots;
                        for (let i = 0; i < totalSlots; i++) {
                            if (getCharacterBySideAndSlot(side, nextSlot)) break;
                            nextSlot = (nextSlot + 1) % totalSlots;
                        }
                        enemySkillBrowseState = { side, charSlot: nextSlot, skillIdx: 0 };
                        renderEnemySkillBrowse();
                    });
                }
                skillInfo.browseNavEl.querySelectorAll('.skill-browse-icon-box').forEach((box) => {
                    box.addEventListener('click', (e) => {
                        e.stopPropagation();
                        const sIdx = Number.parseInt(box.dataset.skillIdx, 10);
                        if (Number.isInteger(sIdx)) {
                            enemySkillBrowseState.skillIdx = sIdx;
                            renderEnemySkillBrowse();
                        }
                    });
                });
            }
        };

        const startEnemySkillBrowse = (charArg, sideArg = 'opponent') => {
            let slot = 0;
            let side = sideArg;
            if (Number.isInteger(charArg)) {
                slot = charArg;
            } else if (typeof charArg === 'object' && charArg) {
                const teamIndices = side === 'player' ? currentPlayerTeamIndices : currentOpponentTeamIndices;
                const foundSlot = (teamIndices || []).findIndex(
                    (rIdx) => getRosterData()?.[rIdx]?.id === charArg.id || getRosterData()?.[rIdx]?.name === charArg.name
                );
                slot = foundSlot >= 0 ? foundSlot : 0;
            }
            enemySkillBrowseState = { side, charSlot: slot, skillIdx: 0 };
            renderEnemySkillBrowse();
        };

        const bindProfileInfoTrigger = (selector, side) => {
            Array.from(document.querySelectorAll(selector)).forEach((element) => {
                if (!element) return;
                element.setAttribute('role', 'button');
                element.setAttribute('tabindex', '0');
                element.addEventListener('click', () => renderPlayerProfileInfo(side));
                element.addEventListener('keydown', (event) => {
                    if (event.key !== 'Enter' && event.key !== ' ') return;
                    event.preventDefault();
                    renderPlayerProfileInfo(side);
                });
            });
        };

        bindProfileInfoTrigger('.player-left .player-name, .player-avatar-left', 'player');
        bindProfileInfoTrigger('.player-right .player-name, .player-avatar-right', 'opponent');

        const renderDynamicSkillIcons = () => {
            measureIngameStep('renderDynamicSkillIcons', () => {
                playerSkillMetaByKey.forEach((meta, key) => {
                    if (!meta?.imgEl) return;
                    const effectiveSkill = getEffectiveSkillForActorSlot(meta.actorSlot, meta.skillIdx) || meta?.baseSkill;
                    if (!effectiveSkill) return;
                    const nextSignature = `${effectiveSkill.id || ''}|${effectiveSkill.skillimage || ''}|${effectiveSkill.name || ''}`;
                    if (dynamicSkillSignatureByKey.get(key) === nextSignature) {
                        meta.skill = effectiveSkill;
                        return;
                    }
                    dynamicSkillSignatureByKey.set(key, nextSignature);
                    meta.skill = effectiveSkill;
                    if (meta.imgEl.getAttribute('src') !== (effectiveSkill.skillimage || '')) {
                        meta.imgEl.src = effectiveSkill.skillimage || '';
                    }
                    meta.imgEl.alt = effectiveSkill.name || `Skill ${meta.skillIdx + 1}`;
                });
            });
        };

        const fetchTargetOptions = async (actorSlot, skillIdx, skill = null) => {
            if (!matchIdFromUrl) return;
            clearTargetHighlights();
            clearTargetingSkillVisual();
            activeTargetOptions = null;
            activeCastingSkill = null;
            const skillEl = playerSkillMetaByKey.get(`${actorSlot}:${skillIdx}`)?.imgEl || null;
            if (skillEl) {
                skillEl.classList.add('targeting-skill');
            }
            try {
                
                // Use WebSocket RPC for instant targets
                let data = null;
                if (wsConnection && wsConnection.readyState === WebSocket.OPEN) {
                    const reqId = Date.now().toString() + Math.random().toString();
                    const wsPromise = new Promise((resolve, reject) => {
                        wsRequests.set(reqId, { resolve, reject });
                        setTimeout(() => reject(new Error('WS timeout')), 3000);
                    });
                    
                    wsConnection.send(JSON.stringify({
                        type: 'skill_targets',
                        reqId,
                        matchId: matchIdFromUrl,
                        actingUsername: currentPlayerUsername,
                        actorSlot,
                        skillIndex: skillIdx
                    }));
                    
                    data = await wsPromise;
                } else {
                    const res = await window.ArenaSession.fetch(
                        `${API_BASE_URL}/api/match/${encodeURIComponent(matchIdFromUrl)}/skill/targets`,
                        {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            credentials: 'include',
                            body: JSON.stringify({ actorSlot, skillIndex: skillIdx }),
                        }
                    );
                    if (!res.ok) throw new Error('Unable to fetch targets.');
                    data = await res.json();
                }
                
                if (!data || (!data.ok && !data.targetType)) {
                    throw new Error('Unable to fetch targets.');
                }

                if (data.pendingTurn && typeof data.pendingTurn === 'object') {
                    pendingTurnState = normalizePendingTurn(data.pendingTurn);
                    applyQueuedSkillVisuals();
                }
                activeTargetOptions = data;
                const classChoiceOptions = getClassChoiceOptions(skill);
                const key = getClassChoiceKey(actorSlot, skillIdx);
                const classChoice = normalizeClassChoice(classChoiceBySkillKey.get(key));
                activeCastingSkill = {
                    actorSlot,
                    skillIdx,
                    skill,
                    skillEl,
                    classChoiceOptions,
                    classChoice:
                        classChoiceOptions.length > 0 && classChoiceOptions.includes(classChoice)
                            ? classChoice
                            : classChoiceOptions[0] || null,
                };
                renderTargetHighlights(data);
            } catch (error) {
                console.warn('Target fetch failed.', error);
                activeTargetOptions = null;
                activeCastingSkill = null;
                clearTargetingSkillVisual();
            }
        };

        const getValidTargetKeySet = () => {
            if (!activeTargetOptions || !Array.isArray(activeTargetOptions.targets)) return new Set();
            return new Set(activeTargetOptions.targets.map((t) => `${t.username}:${t.slot}`));
        };

        const closeClassChoicePopup = () => {
            pendingQueuePayload = null;
            if (!classChoicePopupEl) return;
            classChoicePopupEl.classList.remove('visible');
            classChoicePopupEl.setAttribute('aria-hidden', 'true');
            if (classChoicePopupOptionsEl) {
                classChoicePopupOptionsEl.innerHTML = '';
            }
        };

        const queueSelectedSkill = ({ actorSlot, skillIdx, selection, classChoice = null }) => {
            if (!matchIdFromUrl) return Promise.resolve();
            const previousPendingTurnState = clonePendingTurnState();
            const previousPlayerPoolState = normalizePool(playerPoolState);
            const optimisticSkill =
                activeCastingSkill?.actorSlot === actorSlot && activeCastingSkill?.skillIdx === skillIdx
                    ? activeCastingSkill.skill
                    : getEffectiveSkillForActorSlot(actorSlot, skillIdx);
            applyOptimisticQueuedSkill({
                actorSlot,
                skillIdx,
                skill: optimisticSkill,
                selection,
                classChoice,
            });
            return window.ArenaSession.fetch(`${API_BASE_URL}/api/match/${encodeURIComponent(matchIdFromUrl)}/skill/queue`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify({
                    actorSlot,
                    skillIndex: skillIdx,
                    targetSelection: selection,
                    ...(classChoice ? { classChoice } : {}),
                }),
            })
                .then(async (response) => {
                    const data = await response.json();
                    if (!response.ok || !data?.ok) {
                        throw new Error(data?.error || 'Unable to queue skill.');
                    }
                    playIngameSound(applySkillSound);
                    renderChakra(data.chakraPools?.[currentPlayerUsername] || emptyPool());
                    pendingTurnState = normalizePendingTurn(data.pendingTurn);
                    applyQueuedSkillVisuals();
                    syncTurnState(data.currentTurn, data.turnExpiresAt);
                })
                .catch((error) => {
                    pendingTurnState = previousPendingTurnState;
                    playerPoolState = previousPlayerPoolState;
                    renderChakra(playerPoolState);
                    applyQueuedSkillVisuals();
                    console.warn('Failed to queue skill.', error);
                    showGameActionMessage(error?.message || 'Unable to queue skill.');
                })
                .finally(() => {
                    closeClassChoicePopup();
                    clearTargetHighlights();
                    clearTargetingSkillVisual();
                    activeTargetOptions = null;
                    activeCastingSkill = null;
                });
        };

        const openClassChoicePopup = ({ actorSlot, skillIdx, selection, options = [] }) => {
            if (!classChoicePopupEl || !classChoicePopupOptionsEl || !options.length) return;
            pendingQueuePayload = { actorSlot, skillIdx, selection };
            classChoicePopupOptionsEl.innerHTML = '';
            options.forEach((optionValue) => {
                const button = document.createElement('button');
                button.type = 'button';
                button.textContent = formatClassChoiceLabel(optionValue);
                button.addEventListener('click', () => {
                    const key = getClassChoiceKey(actorSlot, skillIdx);
                    if (key) classChoiceBySkillKey.set(key, optionValue);
                    queueSelectedSkill({
                        actorSlot,
                        skillIdx,
                        selection,
                        classChoice: optionValue,
                    });
                });
                classChoicePopupOptionsEl.appendChild(button);
            });
            classChoicePopupEl.classList.add('visible');
            classChoicePopupEl.setAttribute('aria-hidden', 'false');
        };

        const handleCardTargetClick = (event) => {
            const card = event.currentTarget;
            const username = card.dataset.username;
            const slot = Number.parseInt(card.dataset.slot, 10);
            if (!activeTargetOptions || !activeCastingSkill || !matchIdFromUrl) {
                // Not actively targeting: clicking an enemy portrait opens their
                // kit in the skill-info panel so it can be browsed like the
                // player's own skills.
                if (username && username === currentOpponentUsername && Number.isInteger(slot)) {
                    const rosterIndex = currentOpponentTeamIndices?.[slot];
                    const character = Number.isInteger(rosterIndex)
                        ? drawCharacterForSide(getRosterData()?.[rosterIndex], latestOpponentEntry) : null;
                    if (character) startEnemySkillBrowse(character);
                }
                return;
            }
            const validKeys = getValidTargetKeySet();
            if (!validKeys.has(`${username}:${slot}`)) return;
            const selection =
                activeTargetOptions.mode === 'all'
                    ? activeTargetOptions.targets.map((t) => ({ username: t.username, slot: t.slot }))
                    : { username, slot };
            const classChoiceOptions = Array.isArray(activeCastingSkill.classChoiceOptions)
                ? activeCastingSkill.classChoiceOptions
                : [];
            if (classChoiceOptions.length > 0) {
                clearTargetHighlights();
                clearTargetingSkillVisual();
                openClassChoicePopup({
                    actorSlot: activeCastingSkill.actorSlot,
                    skillIdx: activeCastingSkill.skillIdx,
                    selection,
                    options: classChoiceOptions,
                });
                return;
            }
            queueSelectedSkill({
                actorSlot: activeCastingSkill.actorSlot,
                skillIdx: activeCastingSkill.skillIdx,
                selection,
            });
        };

        if (classChoicePopupCancelButton) {
            classChoicePopupCancelButton.addEventListener('click', () => {
                closeClassChoicePopup();
                clearTargetHighlights();
                clearTargetingSkillVisual();
                activeTargetOptions = null;
                activeCastingSkill = null;
            });
        }
        if (classChoicePopupEl) {
            classChoicePopupEl.addEventListener('click', (event) => {
                if (event.target !== classChoicePopupEl) return;
                closeClassChoicePopup();
                clearTargetHighlights();
                clearTargetingSkillVisual();
                activeTargetOptions = null;
                activeCastingSkill = null;
            });
        }

        const attachCardTargetHandlers = (cards, username) => {
            cards.forEach((card, slot) => {
                if (!card) return;
                card.dataset.username = username;
                card.dataset.slot = slot;
                card.removeEventListener('click', handleCardTargetClick);
                card.addEventListener('click', handleCardTargetClick);
            });
        };

        const loadMatchForIngame = async () => {
            const matchId = matchIdFromUrl;
            await ingameRosterReady;
            if (!matchId || !Array.isArray(getRosterData()) || getRosterData().length === 0) return;
            try {
                const response = await window.ArenaSession.fetch(
                    `${API_BASE_URL}/api/match/${encodeURIComponent(matchId)}?resetPendingExchange=1`,
                    {
                        credentials: 'include',
                    }
                );
                const data = await response.json();
                if (!data?.ok) return;
                await ingameRosterReady;

                const playerCardsLocal = Array.from(document.querySelectorAll('.player-characters .character-card'));
                const enemyCardsLocal = Array.from(document.querySelectorAll('.enemy-characters .character-card'));
                playerCardsLocal.forEach((card) => card && card.classList.remove('targetable'));
                if (!playerCardsLocal.length || !enemyCardsLocal.length) return;
                // The board owns each slot's character. A stored team can be out of
                // sync with an existing match, which puts another unit's status
                // (including its passive) beside the portrait from the team list.
                const boardTeam = (username, fallbackTeam) => {
                    const units = data.board?.[username];
                    if (!Array.isArray(units)) return fallbackTeam;
                    return units.map((unit, slot) =>
                        Number.isInteger(unit?.rosterIndex) ? unit.rosterIndex : fallbackTeam[slot]
                    );
                };
                const team = boardTeam(data.player?.username, data.player?.team || []);
                const enemyTeam = boardTeam(data.opponent?.username, data.opponent?.team || []);
                if (!Array.isArray(team) || team.length > playerCardsLocal.length) return;
                if (!Array.isArray(enemyTeam) || enemyTeam.length > enemyCardsLocal.length) return;
                currentPlayerTeamIndices = team.slice();
                currentOpponentTeamIndices = enemyTeam.slice();
                playerSkillMetaByKey.clear();
                statusRenderSignatureByCard = new WeakMap();
                queuedTargetSignatureByCard = new WeakMap();
                dynamicSkillSignatureByKey.clear();
                queuedSkillKeySet = new Set();
                lastMatchStateSignature = '';

                const playerNameEl = document.querySelector('.player-name.red');
                if (playerNameEl && data.player?.username) {
                    playerNameEl.textContent = data.player.username;
                }
                const enemyNameEl = document.querySelector('.player-right .player-name.red');
                if (enemyNameEl && data.opponent?.username) {
                    const nextOpponentUsername = data.opponent.username;
                    currentOpponentDisplayName = getPublicOpponentDisplayName(data.opponent);
                    latestOpponentProfileLadder = data.opponent?.profile?.ladder || null;
                    latestBotOpponentProfile = data.opponent?.isBot ? data.opponent.profile || null : null;
                    enemyNameEl.textContent = currentOpponentDisplayName || nextOpponentUsername;
                    const opponentChanged = nextOpponentUsername !== currentOpponentUsername;
                    currentOpponentUsername = nextOpponentUsername;
                    if (opponentChanged || isGameBotUsername(nextOpponentUsername)) {
                        hydrateOpponentIdentity(nextOpponentUsername, currentOpponentDisplayName).catch(() => {});
                    }
                }

                latestOpponentEntry = data.opponent || null;
                latestPlayerEntry = data.player || null;
                const populateCard = (card, rosterIndex, isPlayer, slotIndex) => {
                    const character = drawCharacterForSide(getRosterData()[rosterIndex], isPlayer ? data.player : data.opponent);
                    if (!character) {
                        card.style.visibility = 'hidden';
                        return;
                    }
                    card.style.visibility = '';
                    const face = card.querySelector('.character-face');
                    if (face) {
                        face.src = character.facePicture || '';
                        face.alt = character.name || 'Character';
                        face.dataset.aliveSrc = face.src;
                    }
                    const tooltipWrap = card.querySelector('.skilltooltips');
                    const tooltipImg = card.querySelector('.skilltooltips .skilltooltipimage');
                    if (tooltipWrap && tooltipImg) {
                        tooltipWrap.style.visibility = 'hidden';
                        tooltipImg.title = '';
                    }
                    const skillImgs = Array.from(card.querySelectorAll('.skillscrollingame .skillimage'));
                    if (Array.isArray(character.skills)) {
                        skillImgs.forEach((imgEl, skillIdx) => {
                            const skill = character.skills[skillIdx];
                            if (!skill) return;
                            imgEl.src = skill.skillimage || '';
                            imgEl.alt = skill.name || `Skill ${skillIdx + 1}`;
                            imgEl.dataset.actorSlot = String(slotIndex);
                            imgEl.dataset.skillIdx = String(skillIdx);
                            if (isPlayer) {
                                const key = `${slotIndex}:${skillIdx}`;
                                playerSkillMetaByKey.set(key, {
                                    actorSlot: slotIndex,
                                    skillIdx,
                                    skill,
                                    baseSkill: skill,
                                    imgEl,
                                });
                                imgEl.style.cursor = 'pointer';
                                const existingSkillClickHandler = imgEl._skillClickHandler;
                                if (typeof existingSkillClickHandler === 'function') {
                                    imgEl.removeEventListener('click', existingSkillClickHandler);
                                }
                                const onSkillClick = () => {
                                    const effectiveSkill =
                                        getEffectiveSkillForActorSlot(slotIndex, skillIdx) || skill;
                                    renderSkillInfo(character, effectiveSkill, slotIndex, skillIdx);
                                    if (!currentPlayerUsername || currentPlayerUsername !== currentTurnUsername) {
                                        return;
                                    }
                                    const queued = getQueuedSkillForActorSlot(slotIndex);
                                    if (queued && queued.skillIndex === skillIdx) {
                                        clearTargetHighlights();
                                        clearTargetingSkillVisual();
                                        activeTargetOptions = null;
                                        activeCastingSkill = null;
                                        const previousPendingTurnState = clonePendingTurnState();
                                        const previousPlayerPoolState = normalizePool(playerPoolState);
                                        applyOptimisticCancelQueuedSkill(slotIndex);
                                        window.ArenaSession.fetch(
                                            `${API_BASE_URL}/api/match/${encodeURIComponent(
                                                matchIdFromUrl
                                            )}/skill/cancel`,
                                            {
                                                method: 'POST',
                                                headers: { 'Content-Type': 'application/json' },
                                                credentials: 'include',
                                                body: JSON.stringify({ actorSlot: slotIndex }),
                                            }
                                        )
                                            .then(async (response) => {
                                                const data = await response.json();
                                                if (!response.ok || !data?.ok) {
                                                    throw new Error(data?.error || 'Unable to cancel skill.');
                                                }
                                                renderChakra(
                                                    data.chakraPools?.[currentPlayerUsername] || emptyPool()
                                                );
                                                pendingTurnState = normalizePendingTurn(data.pendingTurn);
                                                applyQueuedSkillVisuals();
                                                syncTurnState(data.currentTurn, data.turnExpiresAt);
                                            })
                                            .catch((error) => {
                                                pendingTurnState = previousPendingTurnState;
                                                playerPoolState = previousPlayerPoolState;
                                                renderChakra(playerPoolState);
                                                applyQueuedSkillVisuals();
                                                console.warn('Failed to cancel skill.', error);
                                            });
                                        return;
                                    }
                                    const actorUnit = latestBoardState?.[currentPlayerUsername]?.[slotIndex];
                                    // Reuse the exact predicate driving the greyed-out visual state so a
                                    // skill that looks disabled can never still be clicked (and vice versa),
                                    // including the "another skill is already queued for this actor" case.
                                    if (!isSkillUsable({ actorSlot: slotIndex, skillIdx }, actorUnit)) {
                                        const actorHp = Number(actorUnit?.hp);
                                        const actorDead = actorUnit?.alive === false || (Number.isFinite(actorHp) && actorHp <= 0);
                                        if (actorDead) {
                                            showGameToast(`${character.name || 'Shinobi'} is defeated.`, 'error');
                                        } else if (isActorStunned(actorUnit)) {
                                            showGameToast(`${character.name || 'Shinobi'} is stunned and cannot act!`, 'error');
                                            card.classList.remove('action-invalid-shake');
                                            void card.offsetWidth;
                                            card.classList.add('action-invalid-shake');
                                        } else if (isActorEnemyTargetingStunned(actorUnit) && skillIsEnemyTargeting(effectiveSkill)) {
                                            showGameToast(`${character.name || 'Shinobi'} cannot target enemies right now.`, 'warning');
                                        } else if (isSkillBlockedByClassLock(actorUnit, effectiveSkill) || isSkillBlockedByIndexLock(actorUnit, skillIdx)) {
                                            showGameToast(`${effectiveSkill?.name || 'Skill'} is unavailable this turn.`, 'warning');
                                        } else if (isSkillBlockedByActorCondition(actorUnit, effectiveSkill)) {
                                            showGameToast(`${effectiveSkill?.name || 'Skill'} needs its required condition.`, 'warning');
                                        } else if (!hasValidTargetsForSkill({ actorSlot: slotIndex, skillIdx }, actorUnit, effectiveSkill)) {
                                            showGameToast(`No legal targets for ${effectiveSkill?.name || 'skill'}.`, 'warning');
                                        } else if (getQueuedSkillForActorSlot(slotIndex)) {
                                            showGameToast(`Cancel ${character.name || 'this character'}'s queued skill first.`, 'warning');
                                        } else {
                                            const cd = getCooldownRemainingForMeta({ actorSlot: slotIndex, skillIdx }, actorUnit);
                                            if (cd > 0) {
                                                showGameToast(`${effectiveSkill?.name || 'Skill'} is on cooldown (${cd} turn${cd === 1 ? '' : 's'} remaining).`, 'warning');
                                                imgEl.classList.remove('action-invalid-shake');
                                                void imgEl.offsetWidth;
                                                imgEl.classList.add('action-invalid-shake');
                                            } else if (!canAffordSkillWithPendingReservations(effectiveSkill?.energy, slotIndex, effectiveSkill)) {
                                                showGameToast(`Not enough chakra for ${effectiveSkill?.name || 'skill'}!`, 'warning');
                                                const chakraEl = document.querySelector('.chakra-display');
                                                if (chakraEl) {
                                                    chakraEl.classList.remove('action-invalid-shake');
                                                    void chakraEl.offsetWidth;
                                                    chakraEl.classList.add('action-invalid-shake');
                                                }
                                            }
                                        }
                                        return;
                                    }
                                    fetchTargetOptions(slotIndex, skillIdx, effectiveSkill).catch(() =>
                                        clearTargetHighlights()
                                    );
                                };
                                imgEl._skillClickHandler = onSkillClick;
                                imgEl.addEventListener('click', onSkillClick);
                            }
                        });
                    }
                };

                playerCardsLocal.forEach((card, idx) => populateCard(card, team[idx], true, idx));
                enemyCardsLocal.forEach((card, idx) => populateCard(card, enemyTeam[idx], false, idx));
                enemyCards = enemyCardsLocal;
                playerCards = playerCardsLocal;
                attachCardTargetHandlers(enemyCards, currentOpponentUsername || '');
                attachCardTargetHandlers(playerCards, data.player?.username || '');

                if (Array.isArray(team) && team.length > 0) {
                    const firstChar = getRosterData()[team[0]];
                    const firstSkill = firstChar?.skills?.[0];
                    if (firstSkill) {
                        renderSkillInfo(firstChar, firstSkill, 0, 0);
                    }
                }

                if (data.player?.username) {
                    currentPlayerUsername = data.player.username;
                }
                if (!hasPlayedMatchEntrySound && data.player?.username && data.currentTurn) {
                    playIngameSound(
                        data.player.username === data.currentTurn ? startFirstSound : secondPlayerStartSound
                    );
                    hasPlayedMatchEntrySound = true;
                }
                applyMatchState(data);
                renderDynamicSkillIcons();
                window.ArenaSession.markStartup('battle-ready');
            } catch (error) {
                console.warn('Failed to load match data.', error);
            }
        };

        loadMatchForIngame();

        
        let wsConnection = null;
        const wsRequests = new Map();
        let wsReconnectTimer = null;
        let wsHeartbeatTimer = null;
        let connectionBannerEl = null;

        const setConnectionBannerVisible = (visible, message = '⚡ Reconnecting to battle server...') => {
            if (!connectionBannerEl) {
                connectionBannerEl = document.querySelector('.battle-connection-banner');
                if (!connectionBannerEl) {
                    connectionBannerEl = document.createElement('div');
                    connectionBannerEl.className = 'battle-connection-banner hidden';
                    connectionBannerEl.textContent = message;
                    document.body.appendChild(connectionBannerEl);
                }
            }
            connectionBannerEl.textContent = message;
            connectionBannerEl.classList.toggle('hidden', !visible);
        };

        const connectBattleWebSocket = () => {
            if (wsConnection || !matchIdFromUrl || battleEndShown || typeof WebSocket === 'undefined') return;
            const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
            const host = window.location.host;
            const wsUrl = `${protocol}//${host}/ws?matchId=${encodeURIComponent(matchIdFromUrl)}`;
            try {
                const ws = new WebSocket(wsUrl);
                ws.onopen = () => {
                    setConnectionBannerVisible(false);
                    if (matchPoll) {
                        clearInterval(matchPoll);
                        matchPoll = null;
                    }
                    if (wsReconnectTimer) {
                        clearTimeout(wsReconnectTimer);
                        wsReconnectTimer = null;
                    }
                    wsHeartbeatTimer = setInterval(() => {
                        if (ws.readyState === WebSocket.OPEN) {
                            ws.send(JSON.stringify({ type: 'ping' }));
                        }
                    }, 25000);
                };
                ws.onmessage = (event) => {
                    try {
                        const data = JSON.parse(event.data);
                        if (data?.type === 'skill_targets_response' && data.reqId) {
                            if (wsRequests.has(data.reqId)) {
                                wsRequests.get(data.reqId).resolve(data.payload);
                                wsRequests.delete(data.reqId);
                            }
                            return;
                        }
                        if (data?.reqId && wsRequests.has(data.reqId)) {
                            wsRequests.get(data.reqId).resolve(data);
                            wsRequests.delete(data.reqId);
                            return;
                        }
                        if (data?.type === 'match_state' && data.payload) {
                            if (data.payload.player?.username) {
                                currentPlayerUsername = data.payload.player.username;
                            }
                            applyMatchState(data.payload);
                        } else if (data?.type === 'match_update' && data.data) {
                            applyMatchState(data.data);
                        } else if (data?.ok && data?.board) {
                            applyMatchState(data);
                        }
                    } catch (e) {
                        console.error('WebSocket message parsing error', e);
                    }
                };
                ws.onclose = () => {
                    wsConnection = null;
                    if (wsHeartbeatTimer) {
                        clearInterval(wsHeartbeatTimer);
                        wsHeartbeatTimer = null;
                    }
                    if (!battleEndShown && !document.hidden) {
                        wsReconnectTimer = setTimeout(() => {
                            connectBattleWebSocket();
                        }, 5000);
                        startMatchPoll();
                    }
                };
                ws.onerror = () => {
                    try {
                        ws.close();
                    } catch (_) {}
                };
                wsConnection = ws;
            } catch (err) {
                startMatchPoll();
            }
        };

        const startMatchPoll = () => {
            if (matchPoll || !matchIdFromUrl) return;
            matchPoll = setInterval(async () => {
                if (matchPollInFlight || battleEndShown || document.hidden) {
                    return;
                }
                matchPollInFlight = true;
                try {
                    const res = await window.ArenaSession.fetch(`${API_BASE_URL}/api/match/${encodeURIComponent(matchIdFromUrl)}`, {
                        credentials: 'include',
                    });
                    if (!res.ok) {
                        throw new Error('Match not found or finished.');
                    }
                    const data = await res.json();
                    if (!data?.ok) {
                        throw new Error('Match unavailable.');
                    }
                    if (data.player?.username) {
                        currentPlayerUsername = data.player.username;
                    }
                    setConnectionBannerVisible(false);
                    applyMatchState(data);
                } catch (error) {
                    clearInterval(matchPoll);
                    matchPoll = null;
                } finally {
                    matchPollInFlight = false;
                }
            }, 1500);
        };

        // Match updates name and draw characters, so they wait for the live roster.
        ingameRosterReady.then(() => {
            startMatchPoll();
            connectBattleWebSocket();
        });
        const surrenderButton = document.querySelector('.surrenderbutton');
        const handleReadySectionClick = async () => {
            if (!currentPlayerUsername || !currentTurnUsername) return;
            if (currentPlayerUsername !== currentTurnUsername) return;
            await openEndTurnModal();
        };

        const handleEndTurnConfirm = async () => {
            if (isEndingTurn || !matchIdFromUrl) return;
            const pending = normalizePendingTurn(pendingTurnState);
            if (pending.unresolvedRandom > 0) {
                updateEndTurnButtons();
                return;
            }
            isEndingTurn = true;
            if (endTurnOkButton) {
                endTurnOkButton.disabled = true;
            }
            try {
                const response = await window.ArenaSession.fetch(
                    `${API_BASE_URL}/api/match/${encodeURIComponent(matchIdFromUrl)}/turn/end`,
                    {
                        method: 'POST',
                        credentials: 'include',
                    }
                );
                const data = await response.json();
                if (!response.ok || !data?.ok) {
                    throw new Error(data?.error || 'Failed to end turn.');
                }
                playIngameSound(nextRoundSound);
                applyMatchState(data);
                closeEndTurnModal();
            } catch (error) {
                console.warn('Failed to end turn.', error);
            } finally {
                isEndingTurn = false;
                updateEndTurnButtons();
            }
        };

        const handleEndTurnCancel = () => {
            closeEndTurnModal();
        };

        const adjustRandomChakra = async (chakraType, delta) => {
            if (!matchIdFromUrl) return;
            try {
                const response = await window.ArenaSession.fetch(
                    `${API_BASE_URL}/api/match/${encodeURIComponent(matchIdFromUrl)}/turn/random/adjust`,
                    {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        credentials: 'include',
                        body: JSON.stringify({ chakraType, delta }),
                    }
                );
                const data = await response.json();
                if (!response.ok || !data?.ok) {
                    throw new Error(data?.error || 'Unable to adjust random chakra.');
                }
                renderChakra(data.chakraPools?.[currentPlayerUsername] || emptyPool());
                pendingTurnState = normalizePendingTurn(data.pendingTurn);
                applyQueuedSkillVisuals();
                syncTurnState(data.currentTurn, data.turnExpiresAt);
                if (endTurnModalEl && endTurnModalEl.style.visibility === 'visible') {
                    renderEndTurnModal(playerPoolState, pendingTurnState);
                }
            } catch (error) {
                console.warn('Failed to adjust random chakra.', error);
            }
        };

        const handleExchangeConfirm = async () => {
            if (!matchIdFromUrl || battleEndShown) return;
            if (!currentPlayerUsername || currentPlayerUsername !== currentTurnUsername) return;
            try {
                const response = await window.ArenaSession.fetch(
                    `${API_BASE_URL}/api/match/${encodeURIComponent(matchIdFromUrl)}/chakra/exchange`,
                    {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        credentials: 'include',
                        body: JSON.stringify({
                            chakraType: selectedExchangeType,
                            spendAssignments: exchangeSpendAssignments,
                        }),
                    }
                );
                const data = await response.json();
                if (!response.ok || !data?.ok) {
                    throw new Error(data?.error || 'Unable to exchange chakra.');
                }
                renderChakra(data.chakraPools?.[currentPlayerUsername] || emptyPool());
                pendingTurnState = normalizePendingTurn(data.pendingTurn);
                applyQueuedSkillVisuals();
                syncTurnState(data.currentTurn, data.turnExpiresAt);
                exchangeSpendAssignments = emptyPool();
                closeExchangeModal();
            } catch (error) {
                console.warn('Failed to exchange chakra.', error);
            }
        };

        if (readySectionEl) {
            readySectionEl.addEventListener('click', () => {
                handleReadySectionClick().catch((error) =>
                    console.warn('Failed to open end turn dialog.', error)
                );
            });
        }
        if (endTurnOkButton) {
            endTurnOkButton.addEventListener('click', () => {
                handleEndTurnConfirm().catch((error) => console.warn('Turn end confirm failed.', error));
            });
        }
        if (endTurnCancelButton) {
            endTurnCancelButton.addEventListener('click', handleEndTurnCancel);
        }
        if (exchangeLabel) {
            exchangeLabel.addEventListener('click', (event) => {
                event.preventDefault();
                event.stopPropagation();
                openExchangeModal();
            });
        }
        exchangeChoiceButtons.forEach((button) => {
            const type = getExchangeTypeFromButton(button);
            if (!type) return;
            button.addEventListener('click', () => {
                selectedExchangeType = type;
                renderExchangeModal(playerPoolState);
            });
        });
        if (exchangeModalEl) {
            const columns = Array.from(exchangeModalEl.querySelectorAll('.exchange_chakra_column'));
            const leftRows = Array.from(columns[0]?.querySelectorAll('.exchange_chakra_row') || []);
            leftRows.forEach((row) => {
                const name = row.querySelector('.chakra-name')?.textContent?.trim().toLowerCase();
                const symbols = Array.from(row.querySelectorAll('.exchange_symbol'));
                if (!name || symbols.length < 2 || !chakraTypes.includes(name)) return;
                const minusEl = symbols[0];
                const plusEl = symbols[1];
                minusEl.style.cursor = 'pointer';
                plusEl.style.cursor = 'pointer';
                minusEl.addEventListener('click', () => {
                    adjustExchangeSpend(name, -1);
                    renderExchangeModal(playerPoolState);
                });
                plusEl.addEventListener('click', () => {
                    adjustExchangeSpend(name, 1);
                    renderExchangeModal(playerPoolState);
                });
            });
        }
        if (exchangeOkButton) {
            exchangeOkButton.addEventListener('click', () => {
                handleExchangeConfirm().catch((error) =>
                    console.warn('Exchange confirm failed.', error)
                );
            });
        }
        if (exchangeCancelButton) {
            exchangeCancelButton.addEventListener('click', closeExchangeModal);
        }
        chakraTypes.forEach((type) => {
            const row = endTurnLeftRowEls[type];
            if (!row) return;
            const plusButton = row.querySelector('.plus-button');
            const minusButton = row.querySelector('.minus-button');
            if (plusButton) {
                plusButton.addEventListener('click', (event) => {
                    event.stopPropagation();
                    adjustRandomChakra(type, 1).catch((error) =>
                        console.warn('Random chakra + failed.', error)
                    );
                });
            }
            if (minusButton) {
                minusButton.addEventListener('click', (event) => {
                    event.stopPropagation();
                    adjustRandomChakra(type, -1).catch((error) =>
                        console.warn('Random chakra - failed.', error)
                    );
                });
            }
        });

        const handleSurrender = async () => {
            if (!matchIdFromUrl) return;
            try {
                const response = await window.ArenaSession.fetch(
                    `${API_BASE_URL}/api/match/${encodeURIComponent(matchIdFromUrl)}/surrender`,
                    {
                        method: 'POST',
                        credentials: 'include',
                    }
                );
                const data = await response.json();
                if (!response.ok || !data?.ok) {
                    throw new Error(data?.error || 'Failed to surrender.');
                }
                const didWin = Boolean(data.winner && data.winner === currentPlayerUsername);
                const opponentUsername = didWin
                    ? data.surrenderedBy
                    : data.winner || currentOpponentUsername;
                const opponentDisplay =
                    opponentUsername === currentOpponentUsername
                        ? currentOpponentDisplayName || currentOpponentUsername
                        : opponentUsername;
                showBattleEndOverlay({
                    didWin,
                    opponentUsername: opponentDisplay,
                    expDelta: data.ladderResult?.expDelta,
                    clanExpDelta: data.ladderResult?.clanExpDelta,
                    ryoDelta: data.ladderResult?.ryoDelta,
                    ryoParts: data.ladderResult?.ryoParts,
                    missionResult: data.ladderResult?.missionResult || data.missionResult,
                });
            } catch (error) {
                console.warn('Failed to surrender.', error);
                window.location.href = getMatchExitUrl();
            }
        };

        if (battleEndOverlayEl) {
            battleEndOverlayEl.classList.remove('visible');
        }
        if (exchangeModalEl) {
            exchangeModalEl.style.visibility = 'hidden';
            renderExchangeModal(playerPoolState);
        }
        if (battleEndContinueButton) {
            battleEndContinueButton.addEventListener('click', () => {
                window.location.href = getMatchExitUrl();
            });
        }

        if (surrenderButton) {
            surrenderButton.addEventListener('click', openSurrenderConfirm);
        }
        if (surrenderConfirmOkButton) {
            surrenderConfirmOkButton.addEventListener('click', () => {
                handleSurrender().catch((error) => console.warn('Surrender failed.', error));
            });
        }
        if (surrenderConfirmCancelButton) {
            surrenderConfirmCancelButton.addEventListener('click', closeSurrenderConfirm);
        }

        return;
    }

    await hydratePlayerIdentity(verifiedUser);

    const logoutButton = document.querySelector('.logout-button');
    const quickButton = document.querySelector('.quick-button');
    const ladderButton = document.querySelector('.ladder-button');
    const privateButton = document.querySelector('.private-button');
    const trainingDummyButton = document.querySelector('.training-dummy-button');
    const settingsTrainingDummyButton = document.getElementById('modal-training-dummy-btn');
    const searchingBackdrop = document.querySelector('.searching-backdrop');
    const searchingOverlay = document.querySelector('.searchingscroll');
    const searchingMessage = document.querySelector('.searching');
    const searchingModeLabel = document.querySelector('.match-dialog-mode');
    const searchingDetail = document.querySelector('.searching-detail');
    const searchingWaiting = document.querySelector('.match-search-waiting');
    const searchingOpening = document.querySelector('.match-search-opening');
    const cancelSearchingButton = document.querySelector('.cancel-button');
    const privateMatchBackdrop = document.querySelector('.private-match-backdrop');
    const privateMatchInput = document.querySelector('.private-match-input');
    const privateMatchError = document.querySelector('.private-match-error');
    const privateMatchOkButton = document.querySelector('.private-match-ok');
    const privateMatchCancelButton = document.querySelector('.private-match-cancel');
    let activeSearchTargetUsername = '';
    let activeSearchMode = 'quick';
    const foundMatchSound = new Audio('sounds/found-match.mp3');
    const skillViewerOpenSound = new Audio('sounds/scroll_open.mp3');
    const skillViewerCloseSound = new Audio('sounds/scroll_close.mp3');
    let matchmakingPoll = null;
    let isSearching = false;
    let pendingMatchRedirect = null;
    const isCurrentUserAdmin = () => String(profileCache?.role || '').trim().toLowerCase() === 'admin';
    if (trainingDummyButton) {
        trainingDummyButton.hidden = !isCurrentUserAdmin();
    }
    const handleLogout = async () => {
        try {
            await window.ArenaSession.fetch(`${API_BASE_URL}/api/logout`, {
                method: 'POST',
                credentials: 'include',
            });
        } catch (error) {
            console.warn('Logout request failed; proceeding to clear session locally.', error);
        } finally {
            window.ArenaSession.storage.removeItem('narutoUser');
            window.location.href = 'selection-login.html';
        }
    };

    if (logoutButton) {
        logoutButton.addEventListener('click', handleLogout);
    }

    const clearPendingMatchRedirect = () => {
        if (!pendingMatchRedirect) return;
        window.clearTimeout(pendingMatchRedirect);
        pendingMatchRedirect = null;
    };

    const playOneShotSound = (audio) => {
        soundManager.play(audio);
    };

    const setSearchingState = (state = 'searching', mode = activeSearchMode, { elite = false } = {}) => {
        if (!searchingMessage) return;
        const modeLabels = { ladder: 'Ranked match', quick: 'Quick match', private: 'Private match', training: 'Training' };
        if (searchingModeLabel) searchingModeLabel.textContent = modeLabels[mode] || modeLabels.quick;
        searchingOverlay?.classList.toggle('is-found', state === 'found');
        const isEliteFound = state === 'found' && elite;
        searchingOverlay?.classList.toggle('is-elite', isEliteFound);
        const foundIcon = searchingOverlay?.querySelector('.match-search-found-icon');
        if (foundIcon) foundIcon.textContent = isEliteFound ? '精鋭' : '✓';
        if (searchingWaiting) searchingWaiting.hidden = state === 'found';
        if (searchingOpening) searchingOpening.hidden = state !== 'found';
        if (cancelSearchingButton) cancelSearchingButton.disabled = state === 'found';
        if (isEliteFound) {
            searchingMessage.textContent = 'Elite encounter';
            if (searchingDetail) {
                searchingDetail.textContent = 'A far stronger shinobi has answered. Win for double EXP, ryo and mission progress. Lose and nothing is taken.';
            }
            searchingMessage.focus({ preventScroll: true });
            playOneShotSound(foundMatchSound);
            return;
        }
        if (state === 'found') {
            searchingMessage.textContent = mode === 'training' ? 'Training battle ready' : 'Opponent found';
            if (searchingDetail) searchingDetail.textContent = 'Your battle is about to begin.';
            searchingMessage.focus({ preventScroll: true });
            playOneShotSound(foundMatchSound);
            return;
        }
        searchingMessage.textContent =
            mode === 'training'
                ? 'Preparing training battle'
                : (mode === 'private' || mode === 'war') && activeSearchTargetUsername
                    ? `Searching for ${activeSearchTargetUsername}`
                    : 'Searching for an opponent';
        if (searchingDetail) searchingDetail.textContent =
            mode === 'ladder' ? 'Looking for a ranked opponent.'
                : mode === 'private' ? 'Looking for this player in the private queue.'
                : mode === 'war' ? 'Waiting for your opponent to start this war battle.'
                    : mode === 'training' ? 'Setting up your practice battle.'
                        : 'Looking for an available opponent.';
    };

    const openSearching = () => {
        if (!searchingOverlay || !searchingBackdrop) return;
        searchingBackdrop.classList.remove('hidden');
        searchingBackdrop.classList.add('visible');
        if (!cancelSearchingButton?.disabled) cancelSearchingButton?.focus({ preventScroll: true });
    };

    const closeSearching = () => {
        if (!searchingOverlay || !searchingBackdrop) return;
        const wasOpen = searchingBackdrop.classList.contains('visible');
        const returnButton = activeSearchMode === 'ladder' ? ladderButton
            : activeSearchMode === 'private' ? privateButton
                : activeSearchMode === 'training' ? trainingDummyButton : quickButton;
        clearPendingMatchRedirect();
        setSearchingState('searching');
        searchingBackdrop.classList.add('hidden');
        searchingBackdrop.classList.remove('visible');
        if (wasOpen) returnButton?.focus({ preventScroll: true });
    };

    closeSearching();

    const openPrivateMatchDialog = () => {
        if (!privateMatchBackdrop) return;
        if (privateMatchError) {
            privateMatchError.textContent = '';
        }
        if (privateMatchInput) {
            privateMatchInput.value = '';
        }
        privateMatchBackdrop.classList.remove('hidden');
        privateMatchBackdrop.classList.add('visible');
        if (privateMatchInput) {
            window.setTimeout(() => privateMatchInput.focus(), 0);
        }
    };

    const closePrivateMatchDialog = () => {
        if (!privateMatchBackdrop) return;
        privateMatchBackdrop.classList.add('hidden');
        privateMatchBackdrop.classList.remove('visible');
        if (privateMatchError) {
            privateMatchError.textContent = '';
        }
        privateButton?.focus({ preventScroll: true });
    };

    const scheduleMatchRedirect = (matchId, matchStartsAt) => {
        if (!matchId) return;
        clearPendingMatchRedirect();
        const startAtMs = matchStartsAt ? new Date(matchStartsAt).getTime() : Date.now();
        const delayMs = Math.max(0, startAtMs - Date.now());
        pendingMatchRedirect = window.setTimeout(() => {
            pendingMatchRedirect = null;
            closeSearching();
            redirectToMatch(matchId);
        }, delayMs);
    };

    const handleMatchFound = (data = {}) => {
        if (!data?.matchFound || !data?.matchId) return false;
        const startAtMs = data.matchStartsAt ? new Date(data.matchStartsAt).getTime() : Date.now();
        const shouldHold = !data.matchReady && startAtMs > Date.now();
        if (!shouldHold) {
            closeSearching();
            redirectToMatch(data.matchId);
            return true;
        }
        openSearching();
        setSearchingState('found', activeSearchMode, { elite: Boolean(data.elite) });
        isSearching = false;
        if (matchmakingPoll) {
            clearInterval(matchmakingPoll);
            matchmakingPoll = null;
        }
        scheduleMatchRedirect(data.matchId, data.matchStartsAt);
        return true;
    };

    const resumeMatchIfActive = async () => {
        try {
            const data = await initialMatchStatusPromise;
            if (data?.matchFound && data.matchId) {
                handleMatchFound(data);
            }
        } catch (error) {
            console.warn('Failed to resume active match.', error);
        }
    };

    const redirectToMatch = (matchId) => {
        window.location.href = `ingame.html?matchId=${encodeURIComponent(matchId)}`;
    };
    resumeMatchIfActive();

    const startPollingMatch = () => {
        if (matchmakingPoll) return;
        matchmakingPoll = setInterval(async () => {
            try {
                const response = await window.ArenaSession.fetch(`${API_BASE_URL}/api/match/status`, {
                    credentials: 'include',
                });
                const data = await response.json();
                if (data?.matchFound && data.matchId) {
                    handleMatchFound(data);
                }
            } catch (error) {
                console.warn('Match status check failed:', error);
            }
        }, 2000);
    };

    const readApiJson = async (response, fallbackMessage = 'Request failed.') => {
        const text = await response.text();
        if (!text) return {};
        try {
            return JSON.parse(text);
        } catch (error) {
            throw new Error(
                response.status === 404
                    ? 'This server has not loaded the latest training dummy endpoint yet. Restart the server and try again.'
                    : fallbackMessage
            );
        }
    };

    const joinMatchmaking = async (mode = 'quick', options = {}) => {
        if (isSearching) return;
        const team = getTeamIndices();
        if (team.length !== 3) {
            showGameToast('Select 3 characters to form your team before entering battle!', 'warning');
            const slotsContainer = document.querySelector('.selected-characters') || document.querySelector('.selection-slots');
            if (slotsContainer) {
                slotsContainer.classList.remove('action-invalid-shake');
                void slotsContainer.offsetWidth;
                slotsContainer.classList.add('action-invalid-shake');
            }
            return;
        }
        isSearching = true;
        activeSearchMode = mode;
        activeSearchTargetUsername = mode === 'private' || mode === 'war' ? (options.targetUsername || '').trim() : '';
        setSearchingState('searching', mode);
        openSearching();
        try {
            const response = await window.ArenaSession.fetch(`${API_BASE_URL}/api/match/join`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify({
                    team,
                    mode,
                    targetUsername: mode === 'war' ? '' : options.targetUsername || '',
                    warSetId: options.warSetId || '',
                }),
            });
            const data = await readApiJson(response, 'Could not start matchmaking. Please try again.');
            if (!response.ok || !data?.ok) {
                throw new Error(data?.error || 'Could not start matchmaking. Please try again.');
            }
            if (data?.matchFound && data.matchId) {
                handleMatchFound(data);
                return;
            }
            startPollingMatch();
        } catch (error) {
            console.error('Failed to join matchmaking:', error);
            isSearching = false;
            activeSearchTargetUsername = '';
            closeSearching();
            showGameToast(error?.message || 'Could not start matchmaking. Please try again.', 'error');
        }
    };

    const startTrainingDummyMatch = async () => {
        if (isSearching) return;
        if (!isCurrentUserAdmin()) {
            showGameToast('Training Dummy is available to admins only.', 'warning');
            return;
        }
        const team = getTeamIndices();
        if (team.length !== 3) {
            showGameToast('Select 3 characters to form your team before starting training dummy battle!', 'warning');
            return;
        }
        isSearching = true;
        activeSearchMode = 'training';
        activeSearchTargetUsername = '';
        setSearchingState('searching', 'training');
        openSearching();
        try {
            await persistTeamSelection();
            const response = await window.ArenaSession.fetch(`${API_BASE_URL}/api/admin/training-dummy/start`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify({
                    team,
                }),
            });
            const data = await readApiJson(response, 'Could not start training dummy match.');
            if (!response.ok || !data?.ok || !data.matchId) {
                throw new Error(data?.error || 'Could not start training dummy match.');
            }
            handleMatchFound(data);
        } catch (error) {
            console.error('Failed to start training dummy match:', error);
            isSearching = false;
            activeSearchTargetUsername = '';
            closeSearching();
            showGameToast(error?.message || 'Could not start training dummy match.', 'error');
        }
    };

    const cancelMatchmaking = async () => {
        isSearching = false;
        activeSearchTargetUsername = '';
        if (matchmakingPoll) {
            clearInterval(matchmakingPoll);
            matchmakingPoll = null;
        }
        closeSearching();
        try {
            await window.ArenaSession.fetch(`${API_BASE_URL}/api/match/cancel`, {
                method: 'POST',
                credentials: 'include',
            });
        } catch (error) {
            console.warn('Failed to cancel matchmaking:', error);
        }
    };

    if (quickButton) {
        quickButton.addEventListener('click', (event) => {
            event.preventDefault();
            persistTeamSelection();
            joinMatchmaking('quick');
        });
    }

    if (ladderButton) {
        ladderButton.addEventListener('click', (event) => {
            event.preventDefault();
            persistTeamSelection();
            joinMatchmaking('ladder');
        });
    }

    if (privateButton) {
        privateButton.addEventListener('click', (event) => {
            event.preventDefault();
            openPrivateMatchDialog();
        });
    }

    if (trainingDummyButton) {
        trainingDummyButton.addEventListener('click', (event) => {
            event.preventDefault();
            startTrainingDummyMatch();
        });
    }
    if (settingsTrainingDummyButton) {
        settingsTrainingDummyButton.addEventListener('click', (event) => {
            event.preventDefault();
            startTrainingDummyMatch();
        });
    }

    if (privateMatchCancelButton) {
        privateMatchCancelButton.addEventListener('click', (event) => {
            event.preventDefault();
            closePrivateMatchDialog();
        });
    }

    if (privateMatchOkButton) {
        privateMatchOkButton.addEventListener('click', (event) => {
            event.preventDefault();
            const targetUsername = privateMatchInput ? privateMatchInput.value.trim() : '';
            if (!targetUsername) {
                if (privateMatchError) {
                    privateMatchError.textContent = 'Enter a username.';
                }
                if (privateMatchInput) {
                    privateMatchInput.focus();
                }
                return;
            }
            closePrivateMatchDialog();
            persistTeamSelection();
            joinMatchmaking('private', { targetUsername });
        });
    }

    if (privateMatchInput) {
        privateMatchInput.addEventListener('keydown', (event) => {
            if (event.key === 'Enter') {
                event.preventDefault();
                if (privateMatchOkButton) {
                    privateMatchOkButton.click();
                }
                return;
            }
            if (event.key === 'Escape') {
                event.preventDefault();
                closePrivateMatchDialog();
            }
        });
    }

    if (cancelSearchingButton) {
        cancelSearchingButton.addEventListener('click', (event) => {
            event.preventDefault();
            cancelMatchmaking();
        });
    }

    const playSkillViewerSound = (audio) => {
        soundManager.play(audio);
    };

    const openSkillViewer = () => {
        if (!skillViewer || !skillViewer.classList.contains('collapsed')) return;
        skillViewer.classList.remove('collapsed');
        skillViewer.setAttribute('aria-hidden', 'false');
        playSkillViewerSound(skillViewerOpenSound);
    };

    const closeSkillViewer = () => {
        if (!skillViewer || skillViewer.classList.contains('collapsed')) return;
        skillViewer.classList.add('collapsed');
        skillViewer.setAttribute('aria-hidden', 'true');
        rosterSlotElements.forEach((slot) => slot?.classList.remove('preview-active'));
        if (skillViewer.contains(document.activeElement) && currentCharacterIndex !== null) {
            rosterSlotElements[currentCharacterIndex]?.focus({ preventScroll: true });
        }
        playSkillViewerSound(skillViewerCloseSound);
    };

    if (skillViewer) {
        closeSkillViewer();
        skillViewer.setAttribute('aria-hidden', String(skillViewer.classList.contains('collapsed')));
    }

    document.addEventListener('keydown', (event) => {
        if (event.key !== 'Escape' || !skillViewer || skillViewer.classList.contains('collapsed')) return;
        if (skillViewer.contains(document.activeElement) || slotList.contains(document.activeElement)) {
            event.preventDefault();
            closeSkillViewer();
        }
    });

    let roster = Array.isArray(pageCharacterRoster) ? pageCharacterRoster : [];
    if (pageName === 'selection.html') {
        roster = await loadCharacterRoster();
    }

    const unlockActionEl = document.getElementById('character-unlock-action');
    const unlockPriceEl = document.getElementById('character-unlock-price');
    const unlockBuyBtn = document.getElementById('character-unlock-buy');
    const unlockErrorEl = document.getElementById('character-unlock-error');
    let rosterRyoBalance = loadedRosterRyoBalance;
    const setRosterRyoBalance = (value) => {
        rosterRyoBalance = Math.max(0, Number(value) || 0);
        document.querySelectorAll('[data-ryo-balance]').forEach((el) => {
            el.textContent = Math.round(rosterRyoBalance).toLocaleString('en-US');
        });
        document.dispatchEvent(new CustomEvent('arena:ryo-changed', { detail: { ryo: rosterRyoBalance } }));
    };

    const CHARACTERS_PER_PAGE = 21;
    let totalPages = 1;
    let currentRosterPage = 0;
    let rosterLockMode = 'all';
    let currentCharacterIndex = null;
    slotList.innerHTML = '';

    if (rosterArcFilterEl && rosterCatalog) {
        const arcGroups = new Map();
        rosterCatalog.listAvailableArcs(roster).forEach((arc) => {
            let group = arcGroups.get(arc.series);
            if (!group) {
                group = document.createElement('optgroup');
                group.label = arc.series;
                rosterArcFilterEl.appendChild(group);
                arcGroups.set(arc.series, group);
            }
            const option = document.createElement('option');
            option.value = arc.id;
            option.textContent = arc.label;
            group.appendChild(option);
        });
    }

    const renderEnergy = (energyList = []) => {
        if (!energyBarEl) return;
        energyBarEl.innerHTML = '';
        const energyClassMap = {
            ninjutsu: 'energy-ninjutsu',
            bloodline: 'energy-bloodline',
            random: 'energy-random',
            genjutsu: 'energy-genjutsu',
            taijutsu: 'energy-taijutsu',
        };
        const normalizedList = (Array.isArray(energyList) ? energyList : [])
            .filter((type) => {
                const normalized = typeof type === 'string' ? type.trim().toLowerCase() : '';
                return normalized && normalized !== 'none' && normalized !== 'non';
            });
        if (!normalizedList.length) {
            const noneText = document.createElement('span');
            noneText.className = 'energy-none';
            noneText.textContent = 'none';
            energyBarEl.appendChild(noneText);
            return;
        }
        normalizedList.forEach((type) => {
            const normalized = typeof type === 'string' ? type.trim().toLowerCase() : '';
            const pip = document.createElement('span');
            const colorClass = energyClassMap[normalized];
            pip.className = ['energy-pip', 'filled', colorClass].filter(Boolean).join(' ');
            pip.title = type;
            energyBarEl.appendChild(pip);
        });
    };

    const renderClasses = (classes = []) => {
        if (!classesEl) return;
        classesEl.innerHTML = '';
        getVisibleSkillClasses(classes).forEach((cls) => {
            const span = document.createElement('span');
            span.className = 'class-type';
            span.textContent = cls;
            classesEl.appendChild(span);
        });
    };

    const setActiveSkillImage = (activeIndex) => {
        skillImages.forEach((img, idx) => {
            img.classList.toggle('active', idx === activeIndex);
            img.setAttribute('aria-pressed', String(idx === activeIndex));
        });
    };

    const ensureSkillImageSlots = (count) => {
        if (!skillImagesContainer) return;
        const required = Math.max(0, Number(count) || 0);
        const current = Array.from(skillImagesContainer.querySelectorAll('.skill-image'));
        if (current.length < required) {
            for (let i = current.length; i < required; i += 1) {
                const img = document.createElement('img');
                img.className = 'skill-image';
                img.dataset.skillIndex = String(i);
                img.alt = `Skill ${i + 1}`;
                img.src = '';
                attachImageFallback(img, REMASTER_ASSETS.skillFallback);
                skillImagesContainer.appendChild(img);
            }
        } else if (current.length > required) {
            current.slice(required).forEach((img) => img.remove());
        }
        skillImages = Array.from(skillImagesContainer.querySelectorAll('.skill-image'));
    };

    const renderSkill = (skill, activeIndex = 0) => {
        if (!skill) return;
        skillDetailCardEl?.classList.remove('is-empty', 'is-passive', 'is-biography');
        if (skillDetailKindEl) skillDetailKindEl.hidden = true;
        if (passiveEl) passiveEl.setAttribute('aria-pressed', 'false');
        if (portraitButtonEl) portraitButtonEl.setAttribute('aria-pressed', 'false');
        if (skillNameEl) {
            skillNameEl.textContent = skill.name || 'Skill name';
            skillNameEl.style.visibility = 'visible';
        }
        if (skillDescEl) {
            const description = skill.skilldescription || '';
            const skillNames = (roster[currentCharacterIndex]?.skills || []).map((entry) => entry?.name);
            if (typeof window.renderSkillDescription === 'function') {
                window.renderSkillDescription(skillDescEl, description, skillNames);
            } else {
                skillDescEl.textContent = description;
            }
            skillDescEl.scrollTop = 0;
        }
        if (skillDetailImageEl) {
            skillDetailImageEl.style.display = '';
            attachImageFallback(skillDetailImageEl, REMASTER_ASSETS.skillFallback);
            setImageSrcWithFallback(skillDetailImageEl, skill.skillimage, REMASTER_ASSETS.skillFallback);
            skillDetailImageEl.alt = skill.name || 'Selected skill';
        }
        if (skillDetailMetaEl) {
            skillDetailMetaEl.style.display = 'flex';
        }
        renderEnergy(skill.energy);
        renderClasses(skill.classes);
        if (cooldownEl) {
            cooldownEl.textContent = skill.cooldown ?? '-';
        }
        setActiveSkillImage(activeIndex);
    };

    const renderPassive = (character) => {
        const passive = character?.passive;
        if (!passive || (!passive.name && !passive.description)) return;
        skillDetailCardEl?.classList.remove('is-empty', 'is-biography');
        skillDetailCardEl?.classList.add('is-passive');
        if (skillDetailKindEl) {
            skillDetailKindEl.textContent = 'Passive effect';
            skillDetailKindEl.hidden = false;
        }
        if (passiveEl) passiveEl.setAttribute('aria-pressed', 'true');
        if (portraitButtonEl) portraitButtonEl.setAttribute('aria-pressed', 'false');
        if (skillNameEl) skillNameEl.textContent = passive.name || 'Passive effect';
        if (skillDescEl) {
            if (typeof window.renderSkillDescription === 'function') {
                window.renderSkillDescription(skillDescEl, passive.description || '',
                    (character.skills || []).map((skill) => skill?.name));
            } else {
                skillDescEl.textContent = passive.description || '';
            }
            skillDescEl.scrollTop = 0;
        }
        if (skillDetailImageEl) {
            attachImageFallback(skillDetailImageEl, REMASTER_ASSETS.skillFallback);
            setImageSrcWithFallback(skillDetailImageEl, passive.icon, REMASTER_ASSETS.skillFallback);
            skillDetailImageEl.alt = '';
            skillDetailImageEl.style.display = '';
        }
        if (skillDetailMetaEl) skillDetailMetaEl.style.display = 'none';
        setActiveSkillImage(-1);
    };

    const renderBiography = (character) => {
        if (!character) return;
        skillDetailCardEl?.classList.remove('is-empty', 'is-passive');
        skillDetailCardEl?.classList.add('is-biography');
        if (skillDetailKindEl) {
            skillDetailKindEl.textContent = 'Character';
            skillDetailKindEl.hidden = false;
        }
        if (portraitButtonEl) portraitButtonEl.setAttribute('aria-pressed', 'true');
        if (passiveEl) passiveEl.setAttribute('aria-pressed', 'false');
        if (skillNameEl) skillNameEl.textContent = character.name || 'Character';
        if (skillDescEl) {
            const skillNames = (character.skills || []).map((skill) => skill?.name).filter(Boolean);
            skillDescEl.textContent = [
                character.passive?.name ? `Passive: ${character.passive.name}.` : '',
                skillNames.length ? `Skills: ${skillNames.join(', ')}.` : '',
            ].filter(Boolean).join(' ');
            skillDescEl.scrollTop = 0;
        }
        if (skillDetailImageEl) {
            attachImageFallback(skillDetailImageEl, REMASTER_ASSETS.characterFallback);
            setImageSrcWithFallback(skillDetailImageEl, character.facePicture, REMASTER_ASSETS.characterFallback);
            skillDetailImageEl.alt = character.name ? `${character.name} portrait` : 'Character portrait';
            skillDetailImageEl.style.display = '';
        }
        if (skillDetailMetaEl) skillDetailMetaEl.style.display = 'none';
        setActiveSkillImage(-1);
    };

    const renderCharacterOverview = () => {
        skillDetailCardEl?.classList.add('is-empty');
        skillDetailCardEl?.classList.remove('is-passive', 'is-biography');
        if (skillDetailKindEl) skillDetailKindEl.hidden = true;
        if (passiveEl) passiveEl.setAttribute('aria-pressed', 'false');
        if (portraitButtonEl) portraitButtonEl.setAttribute('aria-pressed', 'false');
        if (skillNameEl) {
            skillNameEl.textContent = 'No skills to preview';
            skillNameEl.style.visibility = 'visible';
        }
        if (skillDescEl) {
            skillDescEl.textContent = 'This character has no visible skills.';
        }
        if (skillDetailImageEl) {
            skillDetailImageEl.style.display = 'none';
            skillDetailImageEl.alt = '';
        }
        if (skillDetailMetaEl) {
            skillDetailMetaEl.style.display = 'none';
        }
        renderEnergy([]);
        renderClasses([]);
        if (cooldownEl) {
            cooldownEl.textContent = '-';
        }
        setActiveSkillImage(-1);
    };

    // The skills the preview shows: same-named alternate forms are left out (skill-visibility.js).
    const previewSkillsFor = (character) => (window.ArenaSkillVisibility
        ? window.ArenaSkillVisibility.previewSkills(character.skills)
        : character.skills.filter((skill) => skill && !skill.omitFromSelectionViewer));

    const handleSkillSelect = (skillIndex) => {
        if (currentCharacterIndex === null) return;
        const character = roster[currentCharacterIndex];
        if (!character || !Array.isArray(character.skills)) return;
        const viewerSkills = previewSkillsFor(character);
        const skill = viewerSkills[skillIndex];
        if (!skill) return;
        renderSkill(skill, skillIndex);
    };

    // Aura colours. Blurring a whole portrait averages it to skin tone, so most
    // characters glowed the same orange. Instead, read the most distinctive
    // colours (hair, eyes, headband, chakra) from the portrait, with a light
    // contribution from the first skill icons: the strongest hue lights the
    // main glow, and a clearly different hue lights the far one. Skin,
    // near-greys, near-blacks and near-whites carry little weight. If the
    // portrait cannot be read, the CSS falls back to the blurred portrait.
    const auraPaletteCache = new Map();
    let auraRenderToken = 0;
    const hslToCss = (h, s, l) => `hsl(${Math.round(h)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%)`;
    // Each character gets its own glow layout: where the two glows sit, how
    // big they are, and where in their drift they start. It is seeded from the
    // character's id, so a character always opens the same way and two
    // characters rarely open alike.
    const applyAuraLayout = (el, seedText) => {
        let seed = 2166136261;
        for (let i = 0; i < seedText.length; i += 1) {
            seed ^= seedText.charCodeAt(i);
            seed = Math.imul(seed, 16777619);
        }
        const next = () => {
            seed = Math.imul(seed ^ (seed >>> 15), 2246822507);
            seed = Math.imul(seed ^ (seed >>> 13), 3266489909);
            seed ^= seed >>> 16;
            return (seed >>> 0) / 4294967296;
        };
        const between = (min, max) => min + (max - min) * next();
        const dirs = ['normal', 'reverse', 'alternate', 'alternate-reverse'];
        el.style.setProperty('--a-x', `${between(-30, 6).toFixed(1)}%`);
        el.style.setProperty('--a-y', `${between(-100, -55).toFixed(1)}%`);
        el.style.setProperty('--a-w', `${between(95, 125).toFixed(1)}%`);
        el.style.setProperty('--a-delay', `${(-between(0, 13)).toFixed(2)}s`);
        el.style.setProperty('--a-dir', dirs[Math.floor(next() * dirs.length)]);
        el.style.setProperty('--b-x', `${between(-22, 8).toFixed(1)}%`);
        el.style.setProperty('--b-y', `${between(-95, -45).toFixed(1)}%`);
        el.style.setProperty('--b-w', `${between(40, 62).toFixed(1)}%`);
        el.style.setProperty('--b-delay', `${(-between(0, 17)).toFixed(2)}s`);
        el.style.setProperty('--b-dir', dirs[Math.floor(next() * dirs.length)]);
    };
    const AURA_BINS = 24;
    // Adds one image's colours into the hue bins, scaled by `weight`.
    // Resolves false if the image cannot be loaded or read.
    const readAuraColours = (url, bins, weight) => new Promise((resolve) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.decoding = 'async';
        img.onerror = () => resolve(false);
        img.onload = () => {
            try {
                const size = 40;
                const canvas = document.createElement('canvas');
                canvas.width = size;
                canvas.height = size;
                const ctx = canvas.getContext('2d', { willReadFrequently: true });
                ctx.drawImage(img, 0, 0, size, size);
                const data = ctx.getImageData(0, 0, size, size).data;
                for (let i = 0; i < data.length; i += 4) {
                    if (data[i + 3] < 128) continue;
                    const r = data[i] / 255, g = data[i + 1] / 255, b = data[i + 2] / 255;
                    const max = Math.max(r, g, b), min = Math.min(r, g, b);
                    const l = (max + min) / 2;
                    const d = max - min;
                    if (d < 0.08 || l < 0.12 || l > 0.9) continue;
                    const sat = d / (1 - Math.abs(2 * l - 1));
                    if (sat < 0.28) continue;
                    let h;
                    if (max === r) h = ((g - b) / d) % 6;
                    else if (max === g) h = (b - r) / d + 2;
                    else h = (r - g) / d + 4;
                    h = (h * 60 + 360) % 360;
                    let w = weight * sat * sat * (1 - Math.abs(l - 0.5) * 1.4);
                    // Skin, light or dark: warm and only moderately saturated.
                    if (h >= 5 && h <= 45 && l > 0.32 && sat < 0.85) w *= 0.12;
                    if (w <= 0) continue;
                    const bin = bins[Math.floor(h / (360 / AURA_BINS)) % AURA_BINS];
                    const rad = h * Math.PI / 180;
                    bin.w += w;
                    bin.x += Math.cos(rad) * w;
                    bin.y += Math.sin(rad) * w;
                    bin.s += sat * w;
                }
                resolve(true);
            } catch (error) {
                resolve(false);
            }
        };
        img.src = url;
    });
    // The portrait leads; the first skill icons add the colours a tight face
    // crop leaves out (a green suit, a chakra colour).
    const extractAuraPalette = async (portraitUrl, skillUrls = []) => {
        const bins = Array.from({ length: AURA_BINS }, () => ({ w: 0, x: 0, y: 0, s: 0 }));
        const portraitRead = await readAuraColours(portraitUrl, bins, 1);
        if (!portraitRead) return null;
        await Promise.all(skillUrls.slice(0, 3).map((url) => readAuraColours(url, bins, 0.12)));
        // Smooth neighbouring bins so a hue split across a bin edge still wins.
        const scored = bins.map((bin, i) => ({
            i,
            score: bin.w + 0.5 * (bins[(i + AURA_BINS - 1) % AURA_BINS].w + bins[(i + 1) % AURA_BINS].w),
        }));
        scored.sort((a, b) => b.score - a.score);
        const hueOf = (bin) => (Math.atan2(bin.y, bin.x) * 180 / Math.PI + 360) % 360;
        const colourOf = (bin, lightness) => {
            const sat = Math.min(1, Math.max(0.9, bin.s / bin.w + 0.25));
            return hslToCss(hueOf(bin), sat, lightness);
        };
        const first = scored.find((entry) => bins[entry.i].w > 0);
        if (!first) return null;
        const primaryHue = hueOf(bins[first.i]);
        const second = scored.find((entry) => {
            const bin = bins[entry.i];
            if (bin.w <= 0 || entry.i === first.i) return false;
            const gap = Math.abs(((hueOf(bin) - primaryHue + 540) % 360) - 180);
            return gap >= 55 && entry.score >= first.score * 0.08;
        });
        const secondary = second ? colourOf(bins[second.i], 0.54) : hslToCss((primaryHue + 150) % 360, 0.9, 0.53);
        return [colourOf(bins[first.i], 0.53), secondary];
    };

    const renderCharacter = (character, index) => {
        if (!character) return;
        currentCharacterIndex = index;
        rosterSlotElements.forEach((slot) => slot?.classList.remove('preview-active'));
        if (!skillViewer?.classList.contains('collapsed') && rosterSlotElements[index] && !rosterSlotElements[index].classList.contains('slot-empty')) {
            rosterSlotElements[index].classList.add('preview-active');
        }
        if (nameEl) {
            nameEl.textContent = character.name || 'Unknown shinobi';
        }
        if (characterArcEl) {
            const arc = rosterCatalog?.getArc(character);
            characterArcEl.hidden = !arc;
            characterArcEl.textContent = arc ? `${arc.series} / ${arc.label}` : '';
        }
        renderCharacterMasteryPanel(character);
        if (portraitButtonEl) {
            portraitButtonEl.setAttribute('aria-label', `View biography: ${character.name || 'Character'}`);
            portraitButtonEl.onclick = () => renderBiography(character);
        }
        if (passiveEl) {
            const passive = character.passive;
            const hasPassive = Boolean(passive && (passive.name || passive.description));
            passiveEl.hidden = !hasPassive;
            if (hasPassive) {
                if (passiveNameEl) passiveNameEl.textContent = passive.name || 'Passive effect';
                if (passiveImageEl) {
                    attachImageFallback(passiveImageEl, REMASTER_ASSETS.skillFallback);
                    setImageSrcWithFallback(passiveImageEl, passive.icon, REMASTER_ASSETS.skillFallback);
                    passiveImageEl.alt = '';
                }
                passiveEl.onclick = () => renderPassive(character);
                passiveEl.setAttribute('aria-label', `View passive effect: ${passive.name || 'Passive effect'}`);
            }
        }
        if (unlockActionEl) {
            const locked = character.unlocked === false;
            unlockActionEl.hidden = !locked;
            // Black Market characters are bought with Blood in the Shop, not here with Ryo.
            const blackMarket = character.blackMarketPrice != null;
            const price = blackMarket
                ? Math.max(0, Number(character.blackMarketPrice) || 0)
                : Number.isFinite(Number(character.purchasePrice))
                    ? Math.max(0, Number(character.purchasePrice)) : 1000;
            if (unlockPriceEl) {
                unlockPriceEl.textContent = price.toLocaleString('en-US');
                const label = unlockPriceEl.parentElement;
                if (label) {
                    label.textContent = '';
                    label.append(blackMarket ? 'Black Market: ' : 'Unlock for ', unlockPriceEl, blackMarket ? ' Blood' : ' Ryo');
                }
            }
            if (unlockErrorEl) unlockErrorEl.textContent = '';
            if (unlockBuyBtn) {
                const short = !blackMarket && locked && rosterRyoBalance < price;
                unlockBuyBtn.disabled = short;
                unlockBuyBtn.textContent = blackMarket ? 'Open the Black Market' : short ? 'Not enough Ryo' : 'Purchase character';
            }
        }
        if (portraitEl) {
            attachImageFallback(portraitEl, REMASTER_ASSETS.characterFallback);
            setImageSrcWithFallback(portraitEl, character.facePicture, REMASTER_ASSETS.characterFallback);
            portraitEl.alt = character.name ? `${character.name} portrait` : 'Character portrait';
        }
        // The preview board takes on the colours of the character on show:
        // their portrait, blurred into a wash behind the name. Restarting the
        // aura's animation fades the new colours in on each pick.
        const previewAuraEl = document.querySelector('.preview-aura');
        if (previewAuraEl) {
            const art = typeof character.facePicture === 'string' ? character.facePicture.replace(/["\\\n]/g, '') : '';
            previewAuraEl.style.setProperty('--preview-art', art ? `url("${art}")` : 'none');
            previewAuraEl.classList.remove('is-fresh', 'has-palette');
            applyAuraLayout(previewAuraEl, character.id || character.characterId || character.name || String(index));
            const token = String(++auraRenderToken);
            previewAuraEl.dataset.auraToken = token;
            const showAura = (palette) => {
                if (previewAuraEl.dataset.auraToken !== token) return;
                if (palette) {
                    previewAuraEl.style.setProperty('--aura-a', palette[0]);
                    previewAuraEl.style.setProperty('--aura-b', palette[1]);
                    previewAuraEl.classList.add('has-palette');
                }
                void previewAuraEl.offsetWidth;
                previewAuraEl.classList.add('is-fresh');
            };
            const skillArt = Array.isArray(character.skills)
                ? character.skills.map((skill) => skill?.skillimage).filter((url) => typeof url === 'string' && url)
                : [];
            const cached = art ? auraPaletteCache.get(art) : null;
            if (!art || cached !== undefined) {
                showAura(cached || null);
            } else {
                extractAuraPalette(art, skillArt).then((palette) => {
                    auraPaletteCache.set(art, palette);
                    showAura(palette);
                });
            }
        }
        updateTeamToggle();
        if (Array.isArray(character.skills)) {
            const viewerSkills = previewSkillsFor(character);
            ensureSkillImageSlots(viewerSkills.length);
            if (skillImagesContainer) {
                skillImagesContainer.scrollLeft = 0;
            }
            viewerSkills.forEach((skill, skillIdx) => {
                const targetImg = skillImages[skillIdx];
                if (!targetImg) return;
                attachImageFallback(targetImg, REMASTER_ASSETS.skillFallback);
                if (skill) {
                    setImageSrcWithFallback(targetImg, skill.skillimage, REMASTER_ASSETS.skillFallback);
                    targetImg.alt = skill.name || `Skill ${skillIdx + 1}`;
                    targetImg.title = skill.hiddenFromSelectionViewer
                        ? `${skill.name || `Skill ${skillIdx + 1}`} (alternate)`
                        : skill.name || `Skill ${skillIdx + 1}`;
                    targetImg.classList.toggle('alternate-skill', Boolean(skill.hiddenFromSelectionViewer));
                    targetImg.style.visibility = 'visible';
                    targetImg.setAttribute('role', 'button');
                    targetImg.setAttribute('aria-label', `View ${targetImg.title}`);
                    targetImg.tabIndex = 0;
                    targetImg.draggable = false;
                    targetImg.onclick = () => handleSkillSelect(skillIdx);
                    targetImg.onkeydown = (event) => {
                        if (event.key !== 'Enter' && event.key !== ' ') return;
                        event.preventDefault();
                        handleSkillSelect(skillIdx);
                    };
                } else {
                    setImageSrcWithFallback(targetImg, '', REMASTER_ASSETS.skillFallback);
                    targetImg.alt = `Skill ${skillIdx + 1}`;
                    targetImg.title = '';
                    targetImg.classList.remove('alternate-skill');
                    targetImg.style.visibility = 'hidden';
                    targetImg.tabIndex = -1;
                    targetImg.onclick = null;
                    targetImg.onkeydown = null;
                }
            });
            if (viewerSkills.length) renderSkill(viewerSkills[0], 0);
            else if (character.passive) renderPassive(character);
            else renderCharacterOverview();
        } else {
            ensureSkillImageSlots(0);
            if (character.passive) renderPassive(character);
            else renderCharacterOverview();
        }
    };

    const handleCharacterSelect = (index, { openViewer = true, toggleViewer = false } = {}) => {
        const character = roster[index];
        if (!character) return;
        if (toggleViewer && currentCharacterIndex === index && !skillViewer?.classList.contains('collapsed')) {
            closeSkillViewer();
            return;
        }
        if (openViewer) {
            openSkillViewer();
        }
        renderCharacter(character, index);
    };

    const setDragPayload = (dataTransfer, payload) => {
        const serialized = JSON.stringify(payload);
        dataTransfer.setData('application/json', serialized);
        dataTransfer.setData('text/plain', serialized);
        dataTransfer.effectAllowed = 'copyMove';
        dataTransfer.dropEffect = 'move';
    };

    const parseDragPayload = (event) => {
        const raw = event.dataTransfer.getData('application/json') || event.dataTransfer.getData('text/plain');
        if (!raw) return null;
        try {
            return JSON.parse(raw);
        } catch (error) {
            return null;
        }
    };

    const handleSlotDragStart = (event, rosterIndex) => {
        const rosterSlot = rosterSlotElements[rosterIndex];
        if (
            rosterSlot &&
            (rosterSlot.classList.contains('slot-empty') || rosterSlot.classList.contains('slot-locked') || rosterSlot.classList.contains('slot-in-team'))
        ) {
            event.preventDefault();
            return;
        }
        const character = roster[rosterIndex];
        if (!character || !event.dataTransfer) return;
        setDragPayload(event.dataTransfer, { type: 'roster', rosterIndex });
        const img = event.target.closest('.slot-image');
        if (img) {
            const rect = img.getBoundingClientRect();
            event.dataTransfer.setDragImage(img, rect.width / 2, rect.height / 2);
        }
    };

    const startableButtons = [quickButton, ladderButton, privateButton, trainingDummyButton];
    const isRosterIndexSelectable = (index) => {
        const character = roster[index];
        return Boolean(character) && character.hidden !== true && character.unlocked !== false;
    };

    const updateGameButtons = () => {
        const filled = selectedAssignments.filter(Boolean).length;
        const enabled = filled >= 3;
        startableButtons.forEach((btn) => {
            if (!btn) return;
            btn.disabled = !enabled;
            btn.setAttribute('aria-disabled', enabled ? 'false' : 'true');
            btn.style.opacity = enabled ? '1' : '0.5';
            btn.style.pointerEvents = enabled ? 'auto' : 'none';
        });
    };

    const getTeamIndices = () =>
        selectedAssignments.map((assignment) => assignment?.characterIndex).filter((idx) => Number.isInteger(idx));

    const persistTeamSelection = async () => {
        const indices = selectedAssignments.map((assignment) => assignment?.characterIndex);
        if (!indices.every((idx) => Number.isInteger(idx))) {
            return;
        }
        try {
            await window.ArenaSession.fetch(`${API_BASE_URL}/api/team/save`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify({ team: indices }),
            });
        } catch (error) {
            console.warn('Failed to save team selection.', error);
        }
    };

    // Lets the clan war banner (selectionWar.js) read the team and start a war battle.
    window.ArenaWarBattle = {
        getTeam: getTeamIndices,
        start: (warSetId, opponent) => {
            persistTeamSelection();
            joinMatchmaking('war', { warSetId, targetUsername: opponent });
        },
    };

    const handleSlotDragEnd = () => {};

    const getCharacterMastery = (character) => {
        if (!loadedRosterMastery || !character) return null;
        const id = character.characterId || character.id;
        return loadedRosterMastery.byCharacterId?.[id] || loadedRosterMastery.unmastered || null;
    };

    // One quiet line under the name: level, a hairline bar, XP. XP to the next level is in the tooltip.
    const renderCharacterMasteryPanel = (character) => {
        const panel = document.getElementById('character-mastery');
        if (!panel) return;
        const mastery = getCharacterMastery(character);
        panel.hidden = !mastery;
        panel.textContent = '';
        if (!mastery) return;
        const xp = Math.max(0, Number(mastery.xp) || 0);
        const maxed = mastery.maxed || !mastery.next;
        const progress = maxed ? 1 : Math.max(0, Math.min(1, Number(mastery.progress) || 0));
        const level = document.createElement('span');
        level.className = 'character-mastery-level';
        level.textContent = mastery.label || `Mastery ${mastery.numeral || '0'}`;
        const bar = document.createElement('span');
        bar.className = 'mastery-bar';
        bar.setAttribute('aria-hidden', 'true');
        const fill = document.createElement('span');
        fill.style.width = `${(progress * 100).toFixed(1)}%`;
        bar.appendChild(fill);
        const count = document.createElement('span');
        count.className = 'character-mastery-xp';
        count.textContent = maxed
            ? `${xp.toLocaleString('en-US')} XP`
            : `${xp.toLocaleString('en-US')} / ${Number(mastery.next.xp).toLocaleString('en-US')} XP`;
        panel.append(level, bar, count);
        const detail = [
            mastery.label || `Mastery ${mastery.numeral}`,
            `${xp.toLocaleString('en-US')} Mastery XP`,
            maxed
                ? 'Maximum mastery level reached'
                : `${Number(mastery.xpToNext).toLocaleString('en-US')} XP until Mastery ${mastery.next.numeral}`,
        ].join(' · ');
        panel.title = detail;
        panel.setAttribute('aria-label', detail);
        panel.setAttribute('role', 'img');
    };

    const buildRosterSlot = (index) => {
        const slot = rosterSlotElements[index];
        const character = roster[index];
        if (!slot) return;
        slot.innerHTML = '';
        const isSelected = selectedAssignments.some((assignment) => assignment?.rosterIndex === index);
        if (!character) {
            slot.classList.add('slot-empty');
            slot.classList.remove('slot-locked', 'slot-in-team');
            slot.classList.remove('preview-active');
            slot.draggable = false;
            slot.title = '';
            return;
        }
        slot.classList.remove('slot-empty');
        const locked = character.unlocked === false;
        slot.classList.toggle('slot-locked', locked && !isSelected);
        slot.classList.toggle('slot-in-team', isSelected);
        slot.draggable = !locked && !isSelected;
        const arc = rosterCatalog?.getArc(character);
        slot.title = [character.name || 'Character', arc?.label,
            character.earlyAccess ? 'Early access: quick and private battles only' : '',
            isSelected ? 'In team — click to preview' : locked ? 'Locked — open to unlock with Ryo' : 'Double click to add to team']
            .filter(Boolean).join(' · ');
        slot.setAttribute('aria-label', `${character.name || 'Character'}, ${arc?.label || 'arc not assigned'}, ${isSelected ? 'in team' : locked ? 'locked' : 'unlocked'}`);
        const image = document.createElement('img');
        image.className = 'slot-image';
        attachImageFallback(image, REMASTER_ASSETS.characterFallback);
        setImageSrcWithFallback(image, character.facePicture, REMASTER_ASSETS.characterFallback);
        image.alt = character.name || `Character ${index + 1}`;
        image.draggable = !locked && !isSelected;
        slot.appendChild(image);
        if (character.earlyAccess && !isSelected) {
            const early = document.createElement('span');
            early.className = 'slot-early-label';
            early.textContent = 'EARLY';
            slot.appendChild(early);
        }
        const mastery = getCharacterMastery(character);
        if (mastery && mastery.level > 0 && !isSelected) {
            const badge = document.createElement('span');
            badge.className = `slot-mastery${mastery.maxed ? ' is-max' : ''}`;
            badge.textContent = mastery.numeral;
            badge.setAttribute('aria-hidden', 'true');
            slot.appendChild(badge);
            slot.title += ` · ${mastery.label}`;
        }
        if (isSelected) {
            const teamLabel = document.createElement('span');
            teamLabel.className = 'slot-team-label';
            teamLabel.textContent = 'IN TEAM';
            slot.appendChild(teamLabel);
        } else if (locked) {
            const lock = document.createElement('span');
            lock.className = 'slot-lock-label';
            lock.setAttribute('aria-hidden', 'true');
            lock.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/><circle cx="12" cy="15.5" r="1"/></svg>';
            slot.appendChild(lock);
        }
        image.addEventListener('dragstart', (event) => handleSlotDragStart(event, index));
        image.addEventListener('dragend', handleSlotDragEnd);
    };

    const fillRosterSlot = (index) => {
        buildRosterSlot(index);
    };

    const selectedCountLabelEl = document.getElementById('selected-count-label');
    const updateSelectedCountLabel = () => {
        if (!selectedCountLabelEl) return;
        const filled = selectedAssignments.filter(Boolean).length;
        const total = selectedAssignments.length;
        selectedCountLabelEl.textContent =
            filled >= total ? 'TEAM READY' : `SELECTED ${filled} / ${total}`;
        selectedCountLabelEl.classList.toggle('ready', filled >= total);
    };

    const setSelectedSlot = (slotIndex, assignment) => {
        const slotElement = selectedSlots[slotIndex];
        if (!slotElement) return;
        selectedAssignments[slotIndex] = assignment;
        slotElement.innerHTML = '';
        slotElement.classList.remove('drag-over');
        delete slotElement.dataset.characterIndex;
        if (!assignment) {
            slotElement.textContent = String(slotIndex + 1);
            slotElement.setAttribute('aria-label', `Team slot ${slotIndex + 1}, empty`);
            updateSelectedCountLabel();
            updateTeamToggle();
            return;
        }
        slotElement.dataset.characterIndex = String(assignment.characterIndex);
        const character = roster[assignment.characterIndex];
        const img = document.createElement('img');
        attachImageFallback(img, REMASTER_ASSETS.characterFallback);
        setImageSrcWithFallback(img, character?.facePicture, REMASTER_ASSETS.characterFallback);
        img.alt = character?.name || 'Selected character';
        img.className = 'selected-slot-image';
        img.draggable = true;
        const dragStart = (event) => {
            setDragPayload(event.dataTransfer, { type: 'selected', selectedIndex: slotIndex });
        };
        img.addEventListener('dragstart', dragStart);
        slotElement.appendChild(img);
        slotElement.setAttribute('aria-label', `Team slot ${slotIndex + 1}: ${character?.name || 'character'}. Press Enter to view, Delete to remove.`);
        // Stamp the portrait into the slot.
        slotElement.classList.remove('just-filled');
        void slotElement.offsetWidth;
        slotElement.classList.add('just-filled');
        handleCharacterSelect(assignment.characterIndex, { openViewer: false });
        updateGameButtons();
        persistTeamSelection();
        updateSelectedCountLabel();
        updateTeamToggle();
    };

    const handleSelectedSlotDrop = (event, targetSlotIndex) => {
        event.preventDefault();
        const slotElement = selectedSlots[targetSlotIndex];
        if (!slotElement) return;
        slotElement.classList.remove('drag-over');
        const payload = parseDragPayload(event);
        if (!payload) return;

        let incoming = null;
        if (payload.type === 'selected' && payload.selectedIndex === targetSlotIndex) {
            return;
        }

        if (
            payload.type === 'roster' &&
            Number.isInteger(payload.rosterIndex) &&
            isRosterIndexSelectable(payload.rosterIndex)
        ) {
            incoming = { characterIndex: payload.rosterIndex, rosterIndex: payload.rosterIndex };
        } else if (
            payload.type === 'selected' &&
            Number.isInteger(payload.selectedIndex) &&
            selectedAssignments[payload.selectedIndex]
        ) {
            incoming = selectedAssignments[payload.selectedIndex];
            setSelectedSlot(payload.selectedIndex, null);
        }

        if (!incoming) return;

        const displaced = selectedAssignments[targetSlotIndex];
        setSelectedSlot(targetSlotIndex, incoming);
        if (Number.isInteger(incoming.rosterIndex)) buildRosterSlot(incoming.rosterIndex);

        if (displaced && Number.isInteger(displaced.rosterIndex)) {
            fillRosterSlot(displaced.rosterIndex);
        }
        updateGameButtons();
        persistTeamSelection();
    };

    const handleSelectedSlotDragOver = (event, slotElement) => {
        event.preventDefault();
        event.dataTransfer.dropEffect = 'move';
        if (slotElement) {
            slotElement.classList.add('drag-over');
        }
    };

    const handleSelectedSlotDragLeave = (event, slotElement) => {
        event.preventDefault();
        if (slotElement) {
            slotElement.classList.remove('drag-over');
        }
    };

    const handleSelectedSlotDoubleClick = (slotIndex) => {
        const assignment = selectedAssignments[slotIndex];
        if (!assignment) return;
        setSelectedSlot(slotIndex, null);
        if (Number.isInteger(assignment.rosterIndex)) {
            fillRosterSlot(assignment.rosterIndex);
        }
        updateGameButtons();
        persistTeamSelection();
    };

    const handleSelectedSlotClick = (slotIndex) => {
        const assignment = selectedAssignments[slotIndex];
        if (!assignment) return;
        handleCharacterSelect(assignment.characterIndex, { openViewer: true });
    };

    const queueSelectionPreview = (callback) => {
        if (selectionClickTimer) {
            clearTimeout(selectionClickTimer);
        }
        selectionClickTimer = window.setTimeout(() => {
            selectionClickTimer = null;
            callback();
        }, 225);
    };

    const cancelSelectionPreview = () => {
        if (!selectionClickTimer) return;
        clearTimeout(selectionClickTimer);
        selectionClickTimer = null;
    };

    // A single-press alternative to double-tapping a roster tile: the preview
    // board offers to add the character on show, or to take them back out.
    const teamToggleEl = document.getElementById('character-team-toggle');
    function updateTeamToggle() {
        const teamToggleEl = document.getElementById('character-team-toggle');
        if (!teamToggleEl) return;
        const index = currentCharacterIndex;
        if (!Number.isInteger(index) || !isRosterIndexSelectable(index)) {
            teamToggleEl.hidden = true;
            return;
        }
        const inTeam = selectedAssignments.some((assignment) => assignment?.characterIndex === index);
        const full = selectedAssignments.every(Boolean);
        teamToggleEl.hidden = false;
        teamToggleEl.dataset.state = inTeam ? 'remove' : 'add';
        teamToggleEl.disabled = !inTeam && full;
        const label = inTeam ? 'Remove from team' : full ? 'Team full' : 'Add to team';
        teamToggleEl.setAttribute('aria-label', label);
        teamToggleEl.title = label;
    }
    if (teamToggleEl) {
        teamToggleEl.addEventListener('click', () => {
            const index = currentCharacterIndex;
            if (!Number.isInteger(index)) return;
            const slotIndex = selectedAssignments.findIndex((assignment) => assignment?.characterIndex === index);
            if (slotIndex >= 0) {
                handleSelectedSlotDoubleClick(slotIndex);
            } else {
                addRosterCharacterToSelection(index);
            }
            updateTeamToggle();
        });
    }

    const addRosterCharacterToSelection = (rosterIndex) => {
        if (!Number.isInteger(rosterIndex) || !isRosterIndexSelectable(rosterIndex)) return;
        const existingSlotIndex = selectedAssignments.findIndex(
            (assignment) => assignment?.characterIndex === rosterIndex
        );
        if (existingSlotIndex >= 0) return;
        const emptySlotIndex = selectedAssignments.findIndex((assignment) => !assignment);
        if (emptySlotIndex < 0) return;
        setSelectedSlot(emptySlotIndex, { characterIndex: rosterIndex, rosterIndex });
        buildRosterSlot(rosterIndex);
        updateGameButtons();
        persistTeamSelection();
    };

    const handleRosterDragOver = (event) => {
        event.preventDefault();
        event.dataTransfer.dropEffect = 'move';
    };

    const handleRosterDrop = (event, rosterIndex) => {
        event.preventDefault();
        const payload = parseDragPayload(event);
        if (!payload) return;
        if (
            payload.type === 'selected' &&
            Number.isInteger(payload.selectedIndex) &&
            selectedAssignments[payload.selectedIndex]
        ) {
            const assignment = selectedAssignments[payload.selectedIndex];
            setSelectedSlot(payload.selectedIndex, null);
            fillRosterSlot(assignment.rosterIndex);
        }
    };

    const updateRosterPageButtons = () => {
        if (lastPageButton) {
            const canGoBack = currentRosterPage > 0;
            lastPageButton.style.opacity = canGoBack ? '1' : '0.45';
            lastPageButton.style.pointerEvents = canGoBack ? 'auto' : 'none';
            lastPageButton.disabled = !canGoBack;
            lastPageButton.setAttribute('aria-disabled', canGoBack ? 'false' : 'true');
        }
        if (nextPageButton) {
            const canGoNext = currentRosterPage < totalPages - 1;
            nextPageButton.style.opacity = canGoNext ? '1' : '0.45';
            nextPageButton.style.pointerEvents = canGoNext ? 'auto' : 'none';
            nextPageButton.disabled = !canGoNext;
            nextPageButton.setAttribute('aria-disabled', canGoNext ? 'false' : 'true');
        }
    };

    const updateRosterLockFilter = () => {
        if (!rosterLockFilterEl) return;
        const labels = {
            all: ['Showing all characters. Click to show unlocked characters.', 'All characters — click for unlocked'],
            unlocked: ['Showing unlocked characters. Click to show locked characters.', 'Unlocked characters — click for locked'],
            locked: ['Showing locked characters. Click to show all characters.', 'Locked characters — click for all'],
        };
        rosterLockFilterEl.dataset.state = rosterLockMode;
        rosterLockFilterEl.setAttribute('aria-label', labels[rosterLockMode][0]);
        rosterLockFilterEl.title = labels[rosterLockMode][1];
    };

    const renderRosterPage = () => {
        slotList.innerHTML = '';
        rosterSlotElements.length = 0;
        const search = rosterSearchEl?.value || '';
        const arc = rosterArcFilterEl?.value || '';
        const availability = rosterLockMode === 'all' ? '' : rosterLockMode;
        const sort = rosterSortEl?.value || 'roster';
        const visibleIndices = rosterCatalog
            ? rosterCatalog.filterRosterIndices(roster, { search, arc, availability, sort })
            : roster.map((_, index) => index).filter((index) => roster[index]?.hidden !== true);
        totalPages = Math.max(1, Math.ceil(visibleIndices.length / CHARACTERS_PER_PAGE));
        currentRosterPage = Math.min(currentRosterPage, totalPages - 1);
        document.querySelector('.selectionpage')?.setAttribute('data-has-roster-pages', totalPages > 1 ? 'true' : 'false');
        if (rosterResultCountEl) {
            const count = visibleIndices.length;
            rosterResultCountEl.textContent = `${count} ${count === 1 ? 'character' : 'characters'}`
                + (totalPages > 1 ? ` · Page ${currentRosterPage + 1} of ${totalPages}` : '');
        }
        if (rosterEmptyEl) rosterEmptyEl.hidden = visibleIndices.length > 0;
        const pageStart = currentRosterPage * CHARACTERS_PER_PAGE;
        const pageEnd = pageStart + CHARACTERS_PER_PAGE;

        for (const i of visibleIndices.slice(pageStart, pageEnd)) {
            const listItem = document.createElement('li');
            listItem.className = 'slot-item';
            listItem.dataset.index = i;
            listItem.tabIndex = 0;
            listItem.setAttribute('role', 'button');
            listItem.addEventListener('dragover', handleRosterDragOver);
            listItem.addEventListener('drop', (event) => handleRosterDrop(event, i));

            const handleClick = () => {
                if (listItem.classList.contains('slot-empty')) return;
                if (listItem.classList.contains('slot-in-team')) {
                    handleCharacterSelect(i, { toggleViewer: true });
                    return;
                }
                if (listItem.classList.contains('slot-locked')) {
                    handleCharacterSelect(i, { toggleViewer: true });
                    return;
                }
                const now = Date.now();
                const isDoubleTap =
                    lastRosterTapIndex === i && now - lastRosterTapTime < DOUBLE_TAP_THRESHOLD_MS;
                lastRosterTapIndex = isDoubleTap ? null : i;
                lastRosterTapTime = now;
                if (isDoubleTap) {
                    cancelSelectionPreview();
                    addRosterCharacterToSelection(i);
                    return;
                }
                queueSelectionPreview(() => {
                    if (listItem.classList.contains('slot-empty') || listItem.classList.contains('slot-locked')) return;
                    handleCharacterSelect(i, { toggleViewer: true });
                });
            };

            listItem.addEventListener('click', handleClick);
            listItem.addEventListener('keydown', (event) => {
                if (event.key !== 'Enter' && event.key !== ' ') return;
                event.preventDefault();
                handleClick();
            });
            listItem.addEventListener('dragstart', (event) => handleSlotDragStart(event, i));
            listItem.addEventListener('dragend', handleSlotDragEnd);

            rosterSlotElements[i] = listItem;
            slotList.appendChild(listItem);
            buildRosterSlot(i);
            if (i === currentCharacterIndex && !skillViewer?.classList.contains('collapsed') && !listItem.classList.contains('slot-empty')) {
                listItem.classList.add('preview-active');
            }
        }

        const shownCount = Math.max(0, Math.min(CHARACTERS_PER_PAGE, visibleIndices.length - pageStart));
        for (let cell = shownCount; cell < CHARACTERS_PER_PAGE; cell += 1) {
            const placeholder = document.createElement('li');
            placeholder.className = 'slot-item slot-placeholder';
            placeholder.setAttribute('aria-hidden', 'true');
            slotList.appendChild(placeholder);
        }

        updateRosterPageButtons();
    };

    const resetRosterFilters = () => {
        if (rosterSearchEl) rosterSearchEl.value = '';
        if (rosterArcFilterEl) rosterArcFilterEl.value = '';
        rosterLockMode = 'all';
        updateRosterLockFilter();
        currentRosterPage = 0;
        renderRosterPage();
        rosterSearchEl?.focus();
    };
    [rosterSearchEl, rosterArcFilterEl, rosterSortEl].forEach((control) => {
        control?.addEventListener(control === rosterSearchEl ? 'input' : 'change', () => {
            currentRosterPage = 0;
            renderRosterPage();
        });
    });
    rosterLockFilterEl?.addEventListener('click', () => {
        rosterLockMode = { all: 'unlocked', unlocked: 'locked', locked: 'all' }[rosterLockMode];
        updateRosterLockFilter();
        currentRosterPage = 0;
        renderRosterPage();
    });
    rosterEmptyResetEl?.addEventListener('click', resetRosterFilters);

    selectedSlots.forEach((slot, slotIndex) => {
        slot.addEventListener('click', () => {
            const now = Date.now();
            const isDoubleTap =
                lastSelectedSlotTapIndex === slotIndex &&
                now - lastSelectedSlotTapTime < DOUBLE_TAP_THRESHOLD_MS;
            lastSelectedSlotTapIndex = isDoubleTap ? null : slotIndex;
            lastSelectedSlotTapTime = now;
            if (isDoubleTap) {
                cancelSelectionPreview();
                handleSelectedSlotDoubleClick(slotIndex);
                return;
            }
            queueSelectionPreview(() => handleSelectedSlotClick(slotIndex));
        });
        slot.addEventListener('keydown', (event) => {
            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                handleSelectedSlotClick(slotIndex);
            } else if (event.key === 'Delete' || event.key === 'Backspace') {
                event.preventDefault();
                handleSelectedSlotDoubleClick(slotIndex);
            }
        });
        slot.addEventListener('dragover', (event) => handleSelectedSlotDragOver(event, slot));
        slot.addEventListener('dragenter', (event) => handleSelectedSlotDragOver(event, slot));
        slot.addEventListener('dragleave', (event) => handleSelectedSlotDragLeave(event, slot));
        slot.addEventListener('drop', (event) => handleSelectedSlotDrop(event, slotIndex));
    });

    const applySavedTeam = () => {
        const saved = profileCache?.savedTeamIndices;
        if (!Array.isArray(saved) || saved.length !== selectedSlots.length) {
            updateGameButtons();
            renderRosterPage();
            return;
        }
        const used = new Set();
        saved.forEach((rosterIdx, slotIdx) => {
            if (!Number.isInteger(rosterIdx) || rosterIdx < 0 || rosterIdx >= roster.length) return;
            if (!isRosterIndexSelectable(rosterIdx)) return;
            if (used.has(rosterIdx)) return;
            const assignment = { characterIndex: rosterIdx, rosterIndex: rosterIdx };
            setSelectedSlot(slotIdx, assignment);
            used.add(rosterIdx);
        });
        updateGameButtons();
        renderRosterPage();
    };

    if (nextPageButton) {
        nextPageButton.addEventListener('click', () => {
            if (currentRosterPage >= totalPages - 1) return;
            currentRosterPage += 1;
            renderRosterPage();
        });
    }

    if (lastPageButton) {
        lastPageButton.addEventListener('click', () => {
            if (currentRosterPage <= 0) return;
            currentRosterPage -= 1;
            renderRosterPage();
        });
    }

    if (unlockBuyBtn) {
        unlockBuyBtn.addEventListener('click', async () => {
            const purchasedIndex = currentCharacterIndex;
            const character = roster[purchasedIndex];
            if (!character || character.unlocked !== false) return;
            if (character.blackMarketPrice != null) {
                document.dispatchEvent(new CustomEvent('arena:open-shop', { detail: { category: 'blackmarket' } }));
                return;
            }
            const characterId = character.characterId || character.id;
            unlockBuyBtn.disabled = true;
            unlockBuyBtn.textContent = 'Purchasing...';
            if (unlockErrorEl) unlockErrorEl.textContent = '';
            let purchaseAccepted = false;
            try {
                const response = await window.ArenaSession.fetch(`${API_BASE_URL}/api/characters/buy-direct`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    credentials: 'include',
                    body: JSON.stringify({ characterId }),
                });
                const data = await response.json();
                if (!response.ok || !data?.ok) throw new Error(data?.error || 'Unable to purchase this character.');
                purchaseAccepted = true;
                if (!Array.isArray(data.unlockedCharacterIds) || !data.unlockedCharacterIds.includes(characterId)) {
                    throw new Error('Purchase succeeded, but roster access could not be confirmed. Refresh the page.');
                }
                character.unlocked = true;
                setRosterRyoBalance(data.ryo);
                renderRosterPage();
                if (currentCharacterIndex === purchasedIndex) renderCharacter(character, purchasedIndex);
                soundManager.play(new Audio('sounds/start-round.mp3'));
            } catch (error) {
                if (unlockErrorEl) unlockErrorEl.textContent = error.message || 'Unable to unlock this character.';
                unlockBuyBtn.disabled = purchaseAccepted;
                unlockBuyBtn.textContent = purchaseAccepted ? 'Refresh roster' : 'Try again';
            }
        });
    }

    // Lets the hub Shop share this roster's prices, Ryo balance, and unlock state.
    window.ArenaRoster = {
        getCharacters: () => roster,
        getArc: (character) => rosterCatalog?.getArc(character) || null,
        getRyo: () => rosterRyoBalance,
        setRyo: setRosterRyoBalance,
        markUnlocked: (characterId, ryo) => {
            const index = roster.findIndex((entry) => (entry?.characterId || entry?.id) === characterId);
            if (index !== -1) roster[index].unlocked = true;
            setRosterRyoBalance(ryo);
            renderRosterPage();
            if (index !== -1 && currentCharacterIndex === index) renderCharacter(roster[index], index);
        },
        // A Black Market skin was equipped (view) or taken off (null): redraw that character.
        applySkin: (characterId, view) => {
            const index = roster.findIndex((entry) => (entry?.characterId || entry?.id) === characterId);
            if (index === -1) return;
            const current = roster[index];
            const base = {
                ...current,
                facePicture: current.baseFacePicture || current.facePicture,
                skin: null,
                skills: (Array.isArray(current.skills) ? current.skills : []).map((skill) =>
                    skill && skill.baseSkillimage ? { ...skill, skillimage: skill.baseSkillimage } : skill),
            };
            const images = view?.skillImages || {};
            roster[index] = !view ? base : {
                ...base,
                baseFacePicture: base.facePicture,
                facePicture: view.facePicture || base.facePicture,
                skin: { id: view.skinId, name: view.name },
                skills: base.skills.map((skill) => (skill && images[skill.id]
                    ? { ...skill, baseSkillimage: skill.baseSkillimage || skill.skillimage, skillimage: images[skill.id] }
                    : skill)),
            };
            renderRosterPage();
            selectedAssignments.forEach((assignment, slotIndex) => {
                const slotImage = assignment && assignment.characterIndex === index
                    ? selectedSlots[slotIndex]?.querySelector('.selected-slot-image') : null;
                if (slotImage) setImageSrcWithFallback(slotImage, roster[index].facePicture, REMASTER_ASSETS.characterFallback);
            });
            if (currentCharacterIndex === index) renderCharacter(roster[index], index);
        },
    };
    document.dispatchEvent(new CustomEvent('arena:roster-ready'));

    renderRosterPage();
    window.ArenaSession.markStartup('roster-ready');
    updateGameButtons();
    persistTeamSelection();
    applySavedTeam();
    initBugReporter();
});

function initBugReporter() {
    if (document.getElementById('na-bug-overlay')) {
        return;
    }

    const overlay = document.createElement('div');
    overlay.className = 'na-bug-overlay';
    overlay.id = 'na-bug-overlay';
    overlay.setAttribute('aria-hidden', 'true');

    overlay.innerHTML = `
      <div class="na-bug-modal" role="dialog" aria-labelledby="na-bug-modal-title">
        <div class="na-bug-modal-header">
          <h3 class="na-bug-modal-title" id="na-bug-modal-title"><span>🐛</span> Early Access Feedback & Bug Report</h3>
          <button type="button" class="na-bug-modal-close" id="na-bug-close-btn" aria-label="Close">&times;</button>
        </div>
        <div class="na-bug-modal-body">
          <div class="na-bug-field-group">
            <label for="na-bug-category">Category</label>
            <select id="na-bug-category" class="na-bug-select">
              <option value="battle">Battle Glitch / Skill Error</option>
              <option value="balance">Character Balance</option>
              <option value="ui">Visual / Layout Issue</option>
              <option value="other" selected>General Feedback / Other</option>
            </select>
          </div>
          <div class="na-bug-field-group">
            <label for="na-bug-title">Summary Title</label>
            <input type="text" id="na-bug-title" class="na-bug-input" placeholder="e.g. Skill cooldown did not refresh after turn 3" maxlength="120" required />
          </div>
          <div class="na-bug-field-group">
            <label for="na-bug-description">Description</label>
            <textarea id="na-bug-description" class="na-bug-textarea" placeholder="Explain what happened, steps to reproduce, or your feedback..." maxlength="3000" required></textarea>
          </div>
          <div class="na-bug-checkbox-group">
            <input type="checkbox" id="na-bug-attach-telemetry" checked />
            <label for="na-bug-attach-telemetry">Attach active battle diagnostic state & recent logs</label>
          </div>
          <div class="na-bug-status-msg" id="na-bug-status-msg"></div>
        </div>
        <div class="na-bug-modal-footer">
          <button type="button" class="na-bug-btn-secondary" id="na-bug-cancel-btn">Cancel</button>
          <button type="button" class="na-bug-btn-primary" id="na-bug-submit-btn">Submit Report</button>
        </div>
      </div>`;

    document.body.appendChild(overlay);

    const closeBtn = document.getElementById('na-bug-close-btn');
    const cancelBtn = document.getElementById('na-bug-cancel-btn');
    const submitBtn = document.getElementById('na-bug-submit-btn');
    const categorySelect = document.getElementById('na-bug-category');
    const titleInput = document.getElementById('na-bug-title');
    const descTextarea = document.getElementById('na-bug-description');
    const attachCheckbox = document.getElementById('na-bug-attach-telemetry');
    const statusMsg = document.getElementById('na-bug-status-msg');

    function openModal() {
        overlay.classList.add('active');
        overlay.setAttribute('aria-hidden', 'false');
        statusMsg.className = 'na-bug-status-msg';
        statusMsg.textContent = '';
        statusMsg.style.display = 'none';
        titleInput.value = '';
        descTextarea.value = '';
        submitBtn.disabled = false;
        submitBtn.textContent = 'Submit Report';

        if (window.location.pathname.includes('ingame.html')) {
            categorySelect.value = 'battle';
        }
    }

    function closeModal() {
        overlay.classList.remove('active');
        overlay.setAttribute('aria-hidden', 'true');
    }

    document.addEventListener('click', (e) => {
        const trigger = e.target.closest('#na-bug-report-btn, #client-bug-report-btn, #hub-bug-report-btn, #ingame-bug-report-btn, .bugreportbutton, .bug-report-client-button, .ingame-bug-button');
        if (trigger) {
            e.preventDefault();
            openModal();
        }
    });

    closeBtn?.addEventListener('click', closeModal);
    cancelBtn?.addEventListener('click', closeModal);

    overlay.addEventListener('click', (e) => {
        if (e.target === overlay) closeModal();
    });

    submitBtn?.addEventListener('click', async () => {
        const title = titleInput.value.trim();
        const description = descTextarea.value.trim();
        const category = categorySelect.value;

        if (!title || title.length < 3) {
            statusMsg.className = 'na-bug-status-msg error';
            statusMsg.textContent = 'Please enter a summary title (at least 3 characters).';
            statusMsg.style.display = 'block';
            return;
        }

        if (!description || description.length < 5) {
            statusMsg.className = 'na-bug-status-msg error';
            statusMsg.textContent = 'Please enter a detailed description (at least 5 characters).';
            statusMsg.style.display = 'block';
            return;
        }

        const clientMetadata = {
            userAgent: navigator.userAgent,
            viewport: { width: window.innerWidth, height: window.innerHeight },
        };

        if (attachCheckbox.checked) {
            if (typeof activeMatchPayload !== 'undefined' && activeMatchPayload) {
                clientMetadata.matchId = activeMatchPayload.matchId || '';
                clientMetadata.turnNumber = activeMatchPayload.turnNumber || 0;
            }
            if (typeof activeMatchState !== 'undefined' && activeMatchState) {
                clientMetadata.matchId = clientMetadata.matchId || activeMatchState.matchId || activeMatchState.id || '';
                clientMetadata.turnNumber = activeMatchState.turnNumber || activeMatchState.turn || 0;
            }

            const logElem = document.getElementById('battle-log') || document.querySelector('.battle-log') || document.querySelector('.ready-section');
            if (logElem) {
                const logLines = Array.from(logElem.querySelectorAll('div, p, span, li'))
                    .map(el => el.textContent.trim())
                    .filter(Boolean);
                clientMetadata.battleLogs = logLines.slice(-15);
            }
        }

        submitBtn.disabled = true;
        submitBtn.textContent = 'Submitting...';

        try {
            const response = await window.ArenaSession.fetch('/api/bugs', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    category,
                    title,
                    description,
                    pageUrl: window.location.href,
                    clientMetadata,
                }),
            });

            const data = await response.json();
            if (!response.ok || data.error) {
                throw new Error(data.error || 'Failed to submit report.');
            }

            statusMsg.className = 'na-bug-status-msg success';
            statusMsg.textContent = data.message || 'Thank you! Your bug report has been submitted.';
            statusMsg.style.display = 'block';

            setTimeout(() => {
                closeModal();
            }, 1500);

        } catch (err) {
            statusMsg.className = 'na-bug-status-msg error';
            statusMsg.textContent = err.message || 'An unexpected error occurred.';
            statusMsg.style.display = 'block';
            submitBtn.disabled = false;
            submitBtn.textContent = 'Submit Report';
        }
    });
}
