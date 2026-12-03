(() => {
  const openButton = document.getElementById('leaderboardOpen');
  if (!openButton) return;

  const modal = document.createElement('div');
  modal.className = 'leaderboard-modal';
  modal.hidden = true;
  modal.innerHTML = `
    <div class="leaderboard-backdrop" data-close-leaderboard></div>
    <section class="leaderboard-dialog" role="dialog" aria-modal="true" aria-labelledby="leaderboardTitle">
      <div class="leaderboard-dialog-header">
        <div><p class="reward-kicker">COMMUNITY RANKINGS</p><h2 id="leaderboardTitle">Leaderboard</h2></div>
        <button class="leaderboard-close" type="button" data-close-leaderboard aria-label="Close leaderboard">×</button>
      </div>
      <div class="leaderboard-tabs" id="leaderboardTabs">
        <button type="button" data-period="weekly">Weekly</button>
        <button type="button" data-period="monthly">Monthly</button>
        <button class="active" type="button" data-period="alltime">All-time</button>
      </div>
      <div class="leaderboard-list leaderboard-dialog-list" id="leaderboardDialogList"></div>
    </section>`;
  document.body.appendChild(modal);

  const close = () => {
    modal.hidden = true;
    document.body.classList.remove('modal-open');
    openButton.focus();
  };

  const open = () => {
    modal.hidden = false;
    document.body.classList.add('modal-open');
    modal.querySelector('.leaderboard-close').focus();
  };

  openButton.addEventListener('click', open);
  modal.addEventListener('click', event => {
    if (event.target.closest('[data-close-leaderboard]')) close();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !modal.hidden) close();
  });

  const levels = [
    [0, 500, 'New Player'], [500, 1500, 'Explorer'], [1500, 3500, 'Game Tester'],
    [3500, 7000, 'Pro Reviewer'], [7000, 12000, 'Elite Critic'], [12000, null, 'Legendary Reviewer']
  ];

  const render = period => {
    const multiplier = period === 'weekly' ? 0.55 : period === 'monthly' ? 0.78 : 1;
    let xp = 0;
    let levelName = 'New Player';
    if ('indexedDB' in window) {
      const request = indexedDB.open('critiq-rewards', 1);
      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains('user-progress')) {
          request.result.createObjectStore('user-progress');
        }
      };
      request.onsuccess = () => {
        const db = request.result;
        const transaction = db.transaction('user-progress', 'readonly');
        const get = transaction.objectStore('user-progress').get('alex-reviewer');
        get.onsuccess = () => {
          xp = Number(get.result?.xp) || 0;
          levelName = levels.find(([min, max]) => xp >= min && (max === null || xp < max))?.[2] || 'Legendary Reviewer';
          paint();
        };
      };
    } else {
      xp = Number(JSON.parse(localStorage.getItem('critiq-rewards') || '{}').xp) || 0;
      paint();
    }

    function paint() {
      const reviewers = [
        { name: 'NovaKite', level: 'Legendary Reviewer', xp: 11840 },
        { name: 'PixelMage', level: 'Elite Critic', xp: 9340 },
        { name: 'RiftRunner', level: 'Elite Critic', xp: 8210 },
        { name: 'LunaXP', level: 'Pro Reviewer', xp: 6420 },
        { name: 'Alex', level: levelName, xp, current: true }
      ].map(reviewer => ({ ...reviewer, xp: reviewer.current ? xp : Math.round(reviewer.xp * multiplier) }))
        .sort((a, b) => b.xp - a.xp);
      document.getElementById('leaderboardDialogList').innerHTML = reviewers.map((reviewer, index) => `
        <div class="leaderboard-row leaderboard-dialog-row">
          <span class="rank ${index === 0 ? 'first' : ''}">${index + 1}</span>
          <span class="mini-avatar">${reviewer.name[0]}</span>
          <div class="leaderboard-name"><strong>${reviewer.name}${reviewer.current ? ' (You)' : ''}</strong><small>${reviewer.level}</small></div>
          <span class="leaderboard-xp">${reviewer.xp.toLocaleString()} XP</span>
        </div>`).join('');
    }
  };

  modal.querySelector('#leaderboardTabs').addEventListener('click', event => {
    const button = event.target.closest('[data-period]');
    if (!button) return;
    modal.querySelectorAll('[data-period]').forEach(item => item.classList.remove('active'));
    button.classList.add('active');
    render(button.dataset.period);
  });
  render('alltime');
})();

const chatForm = document.getElementById('chatForm');
const chatLog = document.getElementById('chatLog');
const userPrompt = document.getElementById('userPrompt');
let currentGame = '';

chatForm?.addEventListener('submit', talkAboutGame);

function talkAboutGame(event) {
  event.preventDefault();
  const message = userPrompt.value.trim();
  if (!message) {
    return;
  }

  addMessage(message, 'user');
  currentGame = findGameTitle(message) || currentGame;
  addMessage(createReply(message), 'assistant');
  userPrompt.value = '';
  userPrompt.focus();
}

function findGameTitle(message) {
  const match = message.match(/\b(?:about|playing|play|game(?: called| is)?|in)\s+([^?!.,]+)/i);
  if (match) {
    const title = match[1].trim().replace(/^(?:the|a|an)\s+/i, '');
    if (title && !/^(?:game|this game|that game|a game|any game)$/i.test(title)) {
      return title;
    }
  }

  if (!currentGame && message.split(/\s+/).length <= 5 && !/[?!]/.test(message)) {
    return message.replace(/[.!,]+$/, '');
  }

  return '';
}

function createReply(message) {
  const lowerMessage = message.toLowerCase();
  const game = currentGame;

  if (/^(hi|hello|hey|yo)\b/.test(lowerMessage)) {
    return game
      ? `Hey! Still talking about ${game}? What part are you enjoying most?`
      : 'Hey! Which game is on your mind? Tell me its name and what you want to chat about.';
  }

  if (!game) {
    return 'Which game do you mean? Tell me the game title and I can chat about your thoughts, strategies, story, or what to try next.';
  }

  if (/\b(tip|help|stuck|strategy|boss|build|loadout|level|攻略)\b/.test(lowerMessage)) {
    return `Let's work through ${game} together. What are you trying to do, and what have you tried so far? Share your character/build or the part you're stuck on, and we can reason through some options.`;
  }

  if (/\b(story|lore|ending|character|plot|spoiler)\b/.test(lowerMessage)) {
    return `I'd be glad to discuss ${game}'s story or characters. Where are you in the game, and are spoilers okay?`;
  }

  if (/\b(recommend|similar|like .* game|what should i play)\b/.test(lowerMessage)) {
    return `What do you like most about ${game}—the combat, exploration, story, co-op, or something else? Tell me that and your platform, and I'll help narrow down what to try next.`;
  }

  if (/\b(review|opinion|worth it|enjoy|love|hate|think)\b/.test(lowerMessage)) {
    return `What's your take on ${game} so far? Tell me what you enjoy or would change, and we can compare its gameplay, story, or overall feel.`;
  }

  return `Let's talk ${game}! What are you curious about—gameplay, story, characters, strategies, or recommendations? This chat runs locally, so share details from the game if you want to discuss specific facts.`;
}

function addMessage(text, sender) {
  if (!chatLog) return;
  const messageElement = document.createElement('p');
  messageElement.className = `chat-message ${sender}-message`;
  messageElement.textContent = text;
  chatLog.append(messageElement);
  chatLog.scrollTop = chatLog.scrollHeight;
}

(() => {
  const DB_NAME = 'critiq-rewards';
  const STORE_NAME = 'user-progress';
  const PROFILE_KEY = 'alex-reviewer';

  const levels = [
    { name: 'New Player', min: 0, max: 500 },
    { name: 'Explorer', min: 500, max: 1500 },
    { name: 'Game Tester', min: 1500, max: 3500 },
    { name: 'Pro Reviewer', min: 3500, max: 7000 },
    { name: 'Elite Critic', min: 7000, max: 12000 },
    { name: 'Legendary Reviewer', min: 12000, max: null }
  ];

  const achievements = [
    { id: 'first-review', icon: '✦', name: 'First Review', detail: 'Submit 1 review' },
    { id: 'review-five', icon: '◈', name: 'On the Record', detail: 'Submit 5 reviews' },
    { id: 'review-ten', icon: '◆', name: 'Veteran Voice', detail: 'Submit 10 reviews' },
    { id: 'genre-five', icon: '◎', name: 'Genre Scout', detail: 'Review 5 genres' },
    { id: 'quality-ten', icon: '★', name: 'Quality Star', detail: 'Earn 10 quality scores' },
    { id: 'helpful-five', icon: '♥', name: 'Helpful Hand', detail: 'Get 5 helpful votes' },
    { id: 'helpful-ten', icon: '♛', name: 'Community Pick', detail: 'Get 10 helpful votes' },
    { id: 'challenge-three', icon: '⚑', name: 'Mission Ready', detail: 'Complete 3 challenges' },
    { id: 'week-streak', icon: '▣', name: 'Weekly Writer', detail: 'Review 7 days running' },
    { id: 'shopper', icon: '♢', name: 'Collector', detail: 'Purchase a reward' },
    { id: 'elite-level', icon: '▲', name: 'Elite Critic', detail: 'Reach level 5' },
    { id: 'legend', icon: '♜', name: 'Legend', detail: 'Reach level 6' }
  ];

  const shopItems = [
    { id: 'lime-frame', type: 'frame', icon: '◉', name: 'Lime Frame', cost: 120, theme: 'lime' },
    { id: 'cyan-frame', type: 'frame', icon: '◉', name: 'Cyan Frame', cost: 150, theme: 'cyan' },
    { id: 'pink-frame', type: 'frame', icon: '◉', name: 'Nova Frame', cost: 180, theme: 'pink' },
    { id: 'wizard-avatar', type: 'avatar', icon: '🧙', name: 'Void Wizard', cost: 220 },
    { id: 'cyber-avatar', type: 'avatar', icon: '🤖', name: 'Cyber Knight', cost: 260 },
    { id: 'dragon-avatar', type: 'avatar', icon: '🐉', name: 'Dragon Core', cost: 320 }
  ];

  const defaultState = {
    xp: 0,
    points: 0,
    reviews: [],
    helpful: 0,
    qualityScores: 0,
    completedChallenges: [],
    badges: [],
    ownedItems: [],
    equippedTheme: null,
    streak: 0,
    lastReviewDate: null,
    helpfulVoteDate: null,
    helpfulVotesToday: 0
  };

  let state = structuredClone(defaultState);
  let rating = 0;

  function openDatabase() {
    return new Promise((resolve, reject) => {
      if (!('indexedDB' in window)) {
        resolve(null);
        return;
      }
      const request = indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);
    });
  }

  async function loadState() {
    try {
      const db = await openDatabase();
      if (db) {
        const value = await new Promise((resolve, reject) => {
          const transaction = db.transaction(STORE_NAME, 'readonly');
          const request = transaction.objectStore(STORE_NAME).get(PROFILE_KEY);
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => reject(request.error);
        });
        if (value) state = { ...structuredClone(defaultState), ...value };
      } else {
        state = JSON.parse(localStorage.getItem(DB_NAME)) || structuredClone(defaultState);
      }
    } catch (error) {
      state = JSON.parse(localStorage.getItem(DB_NAME)) || structuredClone(defaultState);
    }
  }

  async function saveState() {
    try {
      const db = await openDatabase();
      if (db) {
        await new Promise((resolve, reject) => {
          const transaction = db.transaction(STORE_NAME, 'readwrite');
          transaction.objectStore(STORE_NAME).put(structuredClone(state), PROFILE_KEY);
          transaction.oncomplete = () => resolve();
          transaction.onerror = () => reject(transaction.error);
        });
      } else {
        localStorage.setItem(DB_NAME, JSON.stringify(state));
      }
    } catch (error) {
      localStorage.setItem(DB_NAME, JSON.stringify(state));
    }
  }

  function getLevel() {
    const index = levels.findIndex((level, i) =>
      level.max === null || (state.xp >= level.min && state.xp < level.max)
    );
    return index < 0 ? levels.length - 1 : index;
  }

  function notify(title, detail, icon = '★') {
    let stack = document.querySelector('.reward-toast-stack');
    if (!stack) {
      stack = document.createElement('div');
      stack.className = 'reward-toast-stack';
      document.body.appendChild(stack);
    }
    const toast = document.createElement('div');
    toast.className = 'reward-toast';
    toast.innerHTML = `<div class="reward-toast-icon">${icon}</div><div><strong>${title}</strong><span>${detail}</span></div>`;
    stack.appendChild(toast);
    window.setTimeout(() => toast.remove(), 4200);
  }

  function addXp(amount, reason) {
    const previousLevel = getLevel();
    state.xp += amount;
    state.points += Math.ceil(amount * 0.35);
    checkBadges();
    const currentLevel = getLevel();
    saveState();
    render();
    notify(`+${amount} XP`, reason, 'XP');
    if (currentLevel > previousLevel) {
      notify('Level Up!', levels[currentLevel].name, '▲');
    }
  }

  function normalizedText(text) {
    return text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  }

  function reviewSimilarity(a, b) {
    const aWords = new Set(normalizedText(a).split(' ').filter(word => word.length > 3));
    const bWords = new Set(normalizedText(b).split(' ').filter(word => word.length > 3));
    if (!aWords.size || !bWords.size) return 0;
    let shared = 0;
    aWords.forEach(word => { if (bWords.has(word)) shared += 1; });
    return shared / Math.max(aWords.size, bWords.size);
  }

  function qualityScore(game, genre, text, ratingValue) {
    let score = 0;
    const characters = text.trim().length;
    if (characters >= 180) score += 20;
    if (characters >= 400) score += 15;
    if (/[.!?]/.test(text) && text.includes(',')) score += 10;
    if (/strength|weakness|combat|story|graphics|sound|performance|recommend/i.test(text)) score += 15;
    if (game.trim().length >= 3) score += 10;
    if (genre) score += 10;
    if (ratingValue) score += 20;
    return Math.min(score, 100);
  }

  function updateQualityPreview() {
    const game = document.getElementById('reviewGame')?.value || '';
    const genre = document.getElementById('reviewGenre')?.value || '';
    const text = document.getElementById('reviewText')?.value || '';
    const score = qualityScore(game, genre, text, rating);
    document.getElementById('qualityScore').textContent = `Quality: ${score}`;
    const length = text.trim().length;
    document.getElementById('qualityHelp').textContent =
      length < 180 ? `${180 - length} more characters needed for a quality bonus.` :
      length < 400 ? 'Good detail. Add specific strengths or weaknesses for a stronger score.' :
      'Strong detailed review quality.';
  }

  function checkBadges() {
    const reviewCount = state.reviews.length;
    const genreCount = new Set(state.reviews.map(review => review.genre)).size;
    const level = getLevel();
    const challengeCount = state.completedChallenges.length;
    const unlock = [];
    const conditions = {
      'first-review': reviewCount >= 1,
      'review-five': reviewCount >= 5,
      'review-ten': reviewCount >= 10,
      'genre-five': genreCount >= 5,
      'quality-ten': state.qualityScores >= 10,
      'helpful-five': state.helpful >= 5,
      'helpful-ten': state.helpful >= 10,
      'challenge-three': challengeCount >= 3,
      'week-streak': state.streak >= 7,
      'shopper': state.ownedItems.length >= 1,
      'elite-level': level >= 4,
      'legend': level >= 5
    };
    Object.entries(conditions).forEach(([id, met]) => {
      if (met && !state.badges.includes(id)) {
        state.badges.push(id);
        unlock.push(id);
      }
    });
    unlock.forEach(id => {
      const badge = achievements.find(item => item.id === id);
      if (badge) notify('Achievement unlocked!', badge.name, badge.icon);
    });
  }

  function renderProfile() {
    const levelIndex = getLevel();
    const level = levels[levelIndex];
    const start = level.min;
    const end = level.max;
    let progress = 100;
    let progressText = 'MAX LEVEL';
    if (end !== null) {
      progress = Math.max(0, Math.min(100, ((state.xp - start) / (end - start)) * 100));
      progressText = `${state.xp - start} / ${end - start} XP`;
    }
    document.getElementById('profileLevel').textContent = level.name;
    document.getElementById('levelNumber').textContent = levelIndex + 1;
    document.getElementById('xpProgressText').textContent = progressText;
    document.getElementById('levelProgress').style.width = `${progress}%`;
    document.getElementById('totalXp').textContent = state.xp.toLocaleString();
    document.getElementById('reviewCount').textContent = state.reviews.length;
    document.getElementById('helpfulCount').textContent = state.helpful;
    document.getElementById('rewardPoints').textContent = state.points;
    document.getElementById('shopPoints').textContent = state.points;
  }

  function getChallenges() {
    const today = new Date().toISOString().slice(0, 10);
    const todayReviews = state.reviews.filter(review => review.date.slice(0, 10) === today).length;
    const detailedReviews = state.reviews.filter(review => review.quality >= 70).length;
    return [
      { id: 'daily-review', icon: '★', title: 'Write a quality review', detail: `${Math.min(todayReviews, 1)} / 1 today`, progress: Math.min(todayReviews, 1), target: 1, xp: 120 },
      { id: 'daily-genre', icon: '◎', title: 'Explore a new genre', detail: `${Math.min(new Set(state.reviews.map(review => review.genre)).size, 3)} / 3 genres`, progress: Math.min(new Set(state.reviews.map(review => review.genre)).size, 3), target: 3, xp: 180 },
      { id: 'weekly-quality', icon: '◆', title: 'Post 3 detailed reviews', detail: `${Math.min(detailedReviews, 3)} / 3 total`, progress: Math.min(detailedReviews, 3), target: 3, xp: 300 },
      { id: 'weekly-helpful', icon: '♥', title: 'Earn helpful recognition', detail: `${Math.min(state.helpful, 5)} / 5 total`, progress: Math.min(state.helpful, 5), target: 5, xp: 200 }
    ];
  }

  function renderChallenges() {
    document.getElementById('challengeList').innerHTML = getChallenges().map(challenge => {
      const complete = challenge.progress >= challenge.target;
      const claimed = state.completedChallenges.includes(challenge.id);
      return `<article class="challenge-item">
        <div class="challenge-icon">${challenge.icon}</div>
        <div><strong>${challenge.title}</strong><small>${claimed ? 'Claimed' : challenge.detail}</small></div>
        <span class="challenge-xp">${complete && !claimed ? 'CLAIM' : `+${challenge.xp}`}</span>
        <div class="challenge-bar"><span style="width:${Math.min(100, challenge.progress / challenge.target * 100)}%"></span></div>
      </article>`;
    }).join('');
  }

  function renderLeaderboard() {
    if (!document.getElementById('leaderboardList')) return;
    const period = document.querySelector('#leaderboardTabs .active')?.dataset.period || 'alltime';
    const multiplier = period === 'weekly' ? 0.55 : period === 'monthly' ? 0.78 : 1;
    const reviewers = [
      { name: 'NovaKite', level: 'Legendary Reviewer', xp: 11840 },
      { name: 'PixelMage', level: 'Elite Critic', xp: 9340 },
      { name: 'RiftRunner', level: 'Elite Critic', xp: 8210 },
      { name: 'LunaXP', level: 'Pro Reviewer', xp: 6420 },
      { name: 'Alex', level: levels[getLevel()].name, xp: state.xp, current: true }
    ].map((reviewer, index) => ({ ...reviewer, xp: reviewer.current ? state.xp : Math.round(reviewer.xp * multiplier) }))
      .sort((a, b) => b.xp - a.xp);
    document.getElementById('leaderboardList').innerHTML = reviewers.map((reviewer, index) => `
      <div class="leaderboard-row">
        <span class="rank ${index === 0 ? 'first' : ''}">${index + 1}</span>
        <span class="mini-avatar">${reviewer.name[0]}</span>
        <div class="leaderboard-name"><strong>${reviewer.name}${reviewer.current ? ' (You)' : ''}</strong><small>${reviewer.level}</small></div>
        <span class="leaderboard-xp">${reviewer.xp.toLocaleString()} XP</span>
      </div>`).join('');
  }

  function renderShop() {
    document.getElementById('shopGrid').innerHTML = shopItems.map(item => {
      const owned = state.ownedItems.includes(item.id);
      const isEquipped = state.equippedTheme === item.id;
      return `<article class="shop-item">
        <div class="shop-preview">${item.icon}</div>
        <strong>${item.name}</strong>
        <button type="button" class="${owned ? 'owned' : ''}" data-shop-item="${item.id}">
          ${owned ? (isEquipped ? 'Equipped' : 'Equip') : `${item.cost} pts`}
        </button>
      </article>`;
    }).join('');
  }

  function renderBadges() {
    document.getElementById('badgeGrid').innerHTML = achievements.map(badge => {
      const unlocked = state.badges.includes(badge.id);
      return `<article class="badge-item ${unlocked ? 'unlocked' : ''}">
        <span class="badge-icon">${badge.icon}</span>
        <strong>${badge.name}</strong>
        <small>${badge.detail}</small>
      </article>`;
    }).join('');
    document.getElementById('badgeCount').textContent = `${state.badges.length} / ${achievements.length} badges`;
  }

  function render() {
    renderProfile();
    renderChallenges();
    renderLeaderboard();
    renderShop();
    renderBadges();
    const avatar = document.getElementById('profileAvatar');
    avatar.classList.remove('theme-lime', 'theme-cyan', 'theme-pink');
    const equipped = shopItems.find(item => item.id === state.equippedTheme);
    if (equipped?.theme) avatar.classList.add(`theme-${equipped.theme}`);
  }

  async function submitReview(event) {
    event.preventDefault();
    const game = document.getElementById('reviewGame').value.trim();
    const genre = document.getElementById('reviewGenre').value;
    const text = document.getElementById('reviewText').value.trim();
    if (!game || !genre || !rating) {
      notify('Review incomplete', 'Choose a genre and rating.', '!');
      return;
    }
    if (text.length < 80) {
      notify('Review too short', 'Provide at least 80 characters of original detail.', '!');
      return;
    }

    const now = Date.now();
    const recentReviews = state.reviews.filter(review => now - new Date(review.date).getTime() < 60 * 60 * 1000);
    if (recentReviews.length >= 3) {
      notify('Submission limit', 'Wait before submitting another review.', '!');
      return;
    }

    const duplicate = state.reviews.find(review =>
      normalizedText(review.text) === normalizedText(text) ||
      reviewSimilarity(review.text, text) > 0.82
    );
    if (duplicate) {
      notify('Duplicate blocked', 'Copied or repeated reviews do not earn XP.', '!');
      return;
    }

    const score = qualityScore(game, genre, text, rating);
    if (score < 35) {
      notify('Low-quality review', 'Add specific gameplay, story, or performance details.', '!');
      return;
    }

    const newXp = 25 + Math.round(score * 0.55);
    state.reviews.push({ game, genre, text, rating, quality: score, date: new Date().toISOString() });
    if (score >= 70) state.qualityScores += 1;

    const today = new Date().toISOString().slice(0, 10);
    if (state.lastReviewDate !== today) {
      const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
      state.streak = state.lastReviewDate === yesterday ? state.streak + 1 : 1;
      state.lastReviewDate = today;
    }

    checkBadges();
    state.xp += newXp;
    state.points += Math.ceil(newXp * 0.35);
    await saveState();

    document.getElementById('reviewForm').reset();
    rating = 0;
    document.querySelectorAll('.rating-picker button').forEach(button => button.classList.remove('selected'));
    updateQualityPreview();
    render();
    notify(`+${newXp} XP`, `Quality review submitted · Score ${score}`, '★');
  }

  function receiveHelpfulVote() {
    const today = new Date().toISOString().slice(0, 10);
    if (state.helpfulVoteDate !== today) {
      state.helpfulVoteDate = today;
      state.helpfulVotesToday = 0;
    }
    if (state.helpfulVotesToday >= 5) {
      notify('Daily vote limit reached', 'Helpful-vote rewards reset tomorrow.', '!');
      return;
    }
    state.helpfulVotesToday += 1;
    state.helpful += 1;
    checkBadges();
    state.xp += 15;
    state.points += 5;
    saveState();
    render();
    notify('+15 XP', 'Your review was marked helpful', '♥');
  }

  function claimChallenges() {
    let claimedXp = 0;
    getChallenges().forEach(challenge => {
      if (challenge.progress >= challenge.target && !state.completedChallenges.includes(challenge.id)) {
        state.completedChallenges.push(challenge.id);
        claimedXp += challenge.xp;
      }
    });
    if (!claimedXp) {
      notify('No rewards ready', 'Complete a challenge first.', '!');
      return;
    }
    checkBadges();
    state.xp += claimedXp;
    state.points += Math.ceil(claimedXp * 0.35);
    saveState();
    render();
    notify(`+${claimedXp} XP`, 'Challenge rewards claimed', '⚑');
  }

  function buyOrEquip(button) {
    const item = shopItems.find(shopItem => shopItem.id === button.dataset.shopItem);
    if (!item) return;
    if (state.ownedItems.includes(item.id)) {
      if (item.type === 'frame') {
        state.equippedTheme = item.id;
      }
      saveState();
      render();
      notify('Reward equipped', item.name, item.icon);
      return;
    }
    if (state.points < item.cost) {
      notify('Not enough points', `${item.cost - state.points} more points needed.`, '!');
      return;
    }
    state.points -= item.cost;
    state.ownedItems.push(item.id);
    if (item.type === 'frame') state.equippedTheme = item.id;
    checkBadges();
    saveState();
    render();
    notify('Reward purchased!', item.name, item.icon);
  }

  async function initialize() {
    await loadState();
    checkBadges();
    await saveState();
    render();
  }

  document.getElementById('reviewText')?.addEventListener('input', updateQualityPreview);
  document.getElementById('reviewGame')?.addEventListener('input', updateQualityPreview);
  document.getElementById('reviewGenre')?.addEventListener('change', updateQualityPreview);
  document.getElementById('reviewForm')?.addEventListener('submit', submitReview);
  document.getElementById('claimChallenges')?.addEventListener('click', claimChallenges);
  document.getElementById('helpfulVote')?.addEventListener('click', receiveHelpfulVote);

  document.getElementById('ratingPicker')?.addEventListener('click', event => {
    const button = event.target.closest('[data-rating]');
    if (!button) return;
    rating = Number(button.dataset.rating);
    document.querySelectorAll('.rating-picker button').forEach(item => item.classList.toggle('selected', item === button));
    updateQualityPreview();
  });

  document.getElementById('leaderboardTabs')?.addEventListener('click', event => {
    const button = event.target.closest('[data-period]');
    if (!button) return;
    document.querySelectorAll('#leaderboardTabs button').forEach(item => item.classList.remove('active'));
    button.classList.add('active');
    renderLeaderboard();
  });

  document.getElementById('shopGrid')?.addEventListener('click', event => {
    const button = event.target.closest('[data-shop-item]');
    if (button) buyOrEquip(button);
  });

  initialize();
})();