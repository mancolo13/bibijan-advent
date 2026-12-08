const STORAGE_KEY = 'bibijan_advent_2026_v2';

let state = {
  opened: [],
  redeemed: [],
  answered: {}
};

try {
  const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
  if (Array.isArray(saved.opened)) state.opened = saved.opened;
  if (Array.isArray(saved.redeemed)) state.redeemed = saved.redeemed;
  if (saved.answered && typeof saved.answered === 'object') state.answered = saved.answered;
} catch {
  // ignore storage errors
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}

function getUnlockedMaxDay() {
  const now = new Date();
  const month = now.getMonth(); // 11 = December
  const date = now.getDate();
  if (month === 11) return Math.min(24, Math.max(1, date));
  if (now.getFullYear() > 2026) return 24;
  return 8;
}

const gridEl = document.getElementById('calendar-grid');
const openedCountEl = document.getElementById('opened-count');
const redeemedCountEl = document.getElementById('redeemed-count');
const totalCouponsEl = document.getElementById('total-coupons');

const dayModal = document.getElementById('day-modal');
const modalClose = document.getElementById('modal-close');
const modalDayBadge = document.getElementById('modal-day-badge');
const modalDate = document.getElementById('modal-date');
const modalIcon = document.getElementById('modal-icon');
const modalTitle = document.getElementById('modal-title');
const modalStory = document.getElementById('modal-story');
const modalQuoteText = document.getElementById('modal-quote-text');
const modalQuoteMeta = document.getElementById('modal-quote-meta');
const modalFact = document.getElementById('modal-fact');
const couponBox = document.getElementById('coupon-box');
const modalCouponText = document.getElementById('modal-coupon-text');
const redeemBtn = document.getElementById('redeem-btn');
const quizQuestion = document.getElementById('quiz-question');
const quizOptions = document.getElementById('quiz-options');
const quizResult = document.getElementById('quiz-result');
const memoryBox = document.getElementById('memory-box');
const modalPhotoWrap = document.getElementById('modal-photo-wrap');
const modalPhoto = document.getElementById('modal-photo');

const statsModal = document.getElementById('stats-modal');
const statsBtn = document.getElementById('stats-btn');
const statsClose = document.getElementById('stats-close');
const statsGrid = document.getElementById('stats-grid');

let activeDayObj = null;

function renderCalendar() {
  const maxDay = getUnlockedMaxDay();
  gridEl.innerHTML = '';

  for (const item of ADVENT_DAYS) {
    const isLocked = item.day > maxDay;
    const isOpened = state.opened.includes(item.day);
    const isRedeemed = state.redeemed.includes(item.day);

    const card = document.createElement('button');
    card.type = 'button';
    card.className = `door-card${isOpened ? ' opened' : ''}${isLocked ? ' locked' : ''}`;

    let statusText = '✨ Открыть';
    if (isLocked) statusText = `🔒 ${item.day} дек`;
    else if (isRedeemed) statusText = '🎟️ Купон';
    else if (isOpened) statusText = '❤️ Открыто';

    card.innerHTML = `
      <div class="door-top">
        <span class="door-num">${item.day}</span>
        <span class="door-status">${statusText}</span>
      </div>
      <div class="door-icon">${isLocked ? '❄️' : item.icon}</div>
      <div>
        <div class="door-title">${isLocked ? `Сюрприз ${item.day} декабря` : item.title}</div>
        <div class="door-theme">${isLocked ? 'Откроется совсем скоро' : item.theme}</div>
      </div>
    `;

    card.addEventListener('click', () => {
      if (isLocked) return;
      openDay(item);
    });

    gridEl.appendChild(card);
  }

  openedCountEl.textContent = state.opened.length;
  redeemedCountEl.textContent = state.redeemed.length;
  totalCouponsEl.textContent = ADVENT_DAYS.filter(d => Boolean(d.coupon)).length;
}

function openDay(item) {
  activeDayObj = item;
  if (!state.opened.includes(item.day)) {
    state.opened.push(item.day);
    saveState();
    renderCalendar();
  }

  modalDayBadge.textContent = `День ${item.day}`;
  modalDate.textContent = item.date;
  modalIcon.textContent = item.icon;
  modalTitle.textContent = item.title;
  modalStory.textContent = item.story;
  modalQuoteText.textContent = `«${item.quote.text}»`;
  modalQuoteMeta.textContent = `— ${item.quote.who}, ${item.quote.date}`;
  modalFact.textContent = `✨ ${item.fact}`;
  if (item.coupon) {
    modalCouponText.textContent = item.coupon;
    couponBox.classList.remove('hidden');
  } else {
    modalCouponText.textContent = '';
    couponBox.classList.add('hidden');
  }

  if (item.photo) {
    modalPhoto.src = item.photo;
    modalPhotoWrap.classList.remove('hidden');
  } else {
    modalPhoto.src = '';
    modalPhotoWrap.classList.add('hidden');
  }

  renderQuiz(item);
  updateRedeemButton();
  dayModal.classList.remove('hidden');
}

function renderQuiz(item) {
  const picked = state.answered[item.day];
  quizQuestion.textContent = item.quiz.q;
  quizOptions.innerHTML = '';
  quizResult.textContent = '';
  memoryBox.classList.toggle('hidden', picked === undefined);

  item.quiz.options.forEach((opt, idx) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'quiz-opt';
    b.textContent = opt;
    if (picked !== undefined) {
      b.disabled = true;
      if (idx === item.quiz.answer) b.classList.add('correct');
      else if (idx === picked) b.classList.add('wrong');
    }
    b.addEventListener('click', () => {
      state.answered[item.day] = idx;
      saveState();
      renderQuiz(item);
      quizResult.textContent = idx === item.quiz.answer
        ? '🎉 Правильно! Ты всё помнишь ❤️'
        : '🙈 Не угадала, но вот как это было…';
    });
    quizOptions.appendChild(b);
  });

  if (picked !== undefined && !quizResult.textContent) {
    quizResult.textContent = picked === item.quiz.answer ? '✅ Отвечено верно' : '💭 Правильный ответ выделен зелёным';
  }
}

function updateRedeemButton() {
  if (!activeDayObj) return;
  const isRedeemed = state.redeemed.includes(activeDayObj.day);
  redeemBtn.classList.toggle('redeemed', isRedeemed);
  redeemBtn.textContent = isRedeemed
    ? '✅ Купон активирован! (нажми, чтобы отменить)'
    : 'Активировать купон 🎁';
}

redeemBtn.addEventListener('click', () => {
  if (!activeDayObj) return;
  const d = activeDayObj.day;
  if (state.redeemed.includes(d)) {
    state.redeemed = state.redeemed.filter(x => x !== d);
  } else {
    state.redeemed.push(d);
  }
  saveState();
  updateRedeemButton();
  renderCalendar();
});

modalClose.addEventListener('click', () => dayModal.classList.add('hidden'));
dayModal.addEventListener('click', e => {
  if (e.target === dayModal) dayModal.classList.add('hidden');
});

// Stats modal
function renderStats() {
  const tiles = [
    { value: ADVENT_STATS.totalMessages, label: 'всего сообщений в чате' },
    { value: `${ADVENT_STATS.daysCount} дня`, label: 'вместе на связи с 02.09.2025' },
    { value: ADVENT_STATS.fromHer, label: 'сообщений от тебя, бибижан' },
    { value: ADVENT_STATS.fromHim, label: 'сообщений от Амана' },
    { value: ADVENT_STATS.photosCount, label: 'отправленных фотографий' },
    { value: ADVENT_STATS.stickersCount, label: 'стикеров и эмоций' },
    { value: ADVENT_STATS.loveCount, label: 'раз написано «люблю тебя»' },
    { value: ADVENT_STATS.peakDayCount, label: `рекорд за день (${ADVENT_STATS.peakDay})` },
    { value: `${Object.keys(state.answered).filter(d => { const it = ADVENT_DAYS.find(x => x.day === Number(d)); return it && it.quiz.answer === state.answered[d]; }).length} / ${Object.keys(state.answered).length}`, label: 'твоих верных ответов в вопросах' }
  ];
  statsGrid.innerHTML = tiles
    .map(t => `<div class="stat-tile"><strong>${t.value}</strong><span>${t.label}</span></div>`)
    .join('');
}

statsBtn.addEventListener('click', () => {
  renderStats();
  statsModal.classList.remove('hidden');
});
statsClose.addEventListener('click', () => statsModal.classList.add('hidden'));
statsModal.addEventListener('click', e => {
  if (e.target === statsModal) statsModal.classList.add('hidden');
});

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    dayModal.classList.add('hidden');
    statsModal.classList.add('hidden');
  }
});

// Gentle snow animation
const snowCanvas = document.getElementById('snow-canvas');
const sctx = snowCanvas.getContext('2d');
let flakes = [];

function initSnow() {
  snowCanvas.width = window.innerWidth;
  snowCanvas.height = window.innerHeight;
  flakes = Array.from({ length: 65 }, () => ({
    x: Math.random() * snowCanvas.width,
    y: Math.random() * snowCanvas.height,
    r: 1.2 + Math.random() * 2.6,
    vy: 0.4 + Math.random() * 0.9,
    vx: -0.25 + Math.random() * 0.5,
    alpha: 0.25 + Math.random() * 0.55
  }));
}

function animateSnow() {
  sctx.clearRect(0, 0, snowCanvas.width, snowCanvas.height);
  for (const f of flakes) {
    f.x += f.vx;
    f.y += f.vy;
    if (f.y > snowCanvas.height) {
      f.y = -6;
      f.x = Math.random() * snowCanvas.width;
    }
    if (f.x > snowCanvas.width) f.x = 0;
    if (f.x < 0) f.x = snowCanvas.width;
    sctx.beginPath();
    sctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
    sctx.fillStyle = `rgba(255, 248, 240, ${f.alpha})`;
    sctx.fill();
  }
  requestAnimationFrame(animateSnow);
}

window.addEventListener('resize', initSnow);
initSnow();
animateSnow();
renderCalendar();
