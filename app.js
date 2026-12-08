const STORAGE_KEY = 'bibijan_advent_2026_v2';
// Опционально: URL вашего webhook (например, Cloudflare Worker / Apps Script), который пересылает сообщение в Telegram
const TG_WEBHOOK_URL = '';

let state = {
  opened: [],
  redeemed: [],
  answered: {},
  previewAll: false
};

try {
  const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
  if (Array.isArray(saved.opened)) state.opened = saved.opened;
  if (Array.isArray(saved.redeemed)) state.redeemed = saved.redeemed;
  if (saved.answered && typeof saved.answered === 'object') state.answered = saved.answered;
  if (typeof saved.previewAll === 'boolean') state.previewAll = saved.previewAll;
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
  if (state.previewAll) return 24;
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
const previewToggleBtn = document.getElementById('preview-toggle');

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
const countdownEl = document.getElementById('ny-countdown');
const rewardBtn = document.getElementById('reward-btn');
const rewardModal = document.getElementById('reward-modal');
const rewardClose = document.getElementById('reward-close');
const rewardBody = document.getElementById('reward-body');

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
  previewToggleBtn.textContent = state.previewAll
    ? '📅 Вернуть режим по датам'
    : '🔓 Открыть все дни (предпросмотр)';
  updateRewardButton();
}

function getQuizStats() {
  const answeredKeys = Object.keys(state.answered);
  const correct = answeredKeys.filter(d => {
    const it = ADVENT_DAYS.find(x => x.day === Number(d));
    return it && it.quiz.answer === state.answered[d];
  }).length;
  return { answered: answeredKeys.length, correct };
}

function updateRewardButton() {
  const { answered } = getQuizStats();
  const unlocked = answered >= ADVENT_DAYS.length;
  rewardBtn.classList.toggle('unlocked', unlocked);
  rewardBtn.classList.toggle('locked', !unlocked);
  rewardBtn.textContent = unlocked
    ? '🏆 Секретная награда (24/24)!'
    : `🔒 Награда за 24/24 (${answered}/24)`;
}

function updateCountdown() {
  const now = new Date();
  const target = new Date(2027, 0, 1, 0, 0, 0);
  const diff = target - now;
  if (diff <= 0) {
    countdownEl.textContent = '🎆 С Новым 2027 годом!';
    return;
  }
  const d = Math.floor(diff / 86400000);
  const h = Math.floor((diff % 86400000) / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);
  const s = Math.floor((diff % 60000) / 1000);
  countdownEl.textContent = `⏳ До Нового года: ${d}д ${String(h).padStart(2, '0')}ч ${String(m).padStart(2, '0')}м ${String(s).padStart(2, '0')}с`;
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
  dayModal.classList.remove('hidden');
}

function activateCouponIfAny(item) {
  if (!item.coupon || state.redeemed.includes(item.day)) return;
  state.redeemed.push(item.day);
  saveState();
  renderCalendar();
  if (TG_WEBHOOK_URL) {
    fetch(TG_WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        day: item.day,
        title: item.title,
        coupon: item.coupon
      })
    }).catch(() => {});
  }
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
      activateCouponIfAny(item);
      renderQuiz(item);
      updateRewardButton();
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

modalClose.addEventListener('click', () => dayModal.classList.add('hidden'));
dayModal.addEventListener('click', e => {
  if (e.target === dayModal) dayModal.classList.add('hidden');
});

previewToggleBtn.addEventListener('click', () => {
  state.previewAll = !state.previewAll;
  saveState();
  renderCalendar();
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
    rewardModal.classList.add('hidden');
  }
});

rewardBtn.addEventListener('click', () => {
  const { answered, correct } = getQuizStats();
  if (answered < ADVENT_DAYS.length) {
    rewardBody.innerHTML = `
      <div class="certificate-box">
        <h3>Ещё чуть-чуть ✨</h3>
        <p>Ответь на вопросы во всех 24 окошках до Нового года, чтобы открыть этот секретный сертификат и финальное письмо на 2027 год!</p>
        <span class="reward-score">Прогресс: ${answered} из 24 дней</span>
      </div>
    `;
  } else {
    rewardBody.innerHTML = `
      <div class="certificate-box">
        <h3>Официальный сертификат «Лучшая жена 2026»</h3>
        <p>Выдан <strong>Малике (бибижан)</strong> за 458 дней любви, терпения, «Малика-баффа», переезд в Бишкек и создание нашей семьи.</p>
        <span class="reward-score">Верных ответов: ${correct} из 24 ❤️</span>
      </div>
      <p class="modal-story">
        Любимая моя, этот год изменил всё: от первого «привет, только с радиантами знакомлюсь» мы дошли до общего дома, кыз узату и нашего первого Нового года вместе. В 2027-м я хочу ещё больше наших путешествий, смеха, спокойных вечеров рядом и исполнения всех твоих желаний. Спасибо, что выбрала меня!
      </p>
      <div class="modal-fact">💌 Действует бессрочно: право на объятия, заботу и любовь Амана в любое время суток.</div>
    `;
  }
  rewardModal.classList.remove('hidden');
});
rewardClose.addEventListener('click', () => rewardModal.classList.add('hidden'));
rewardModal.addEventListener('click', e => {
  if (e.target === rewardModal) rewardModal.classList.add('hidden');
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
updateCountdown();
setInterval(updateCountdown, 1000);
renderCalendar();
