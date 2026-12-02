'use strict';

const header = document.querySelector('.site-header');
const toggle = document.querySelector('.nav-toggle');
const nav = document.querySelector('#main-nav');
const mobileNav = window.matchMedia('(max-width: 850px)');

function setNavigationOpen(open) {
  toggle.setAttribute('aria-expanded', String(open));
  nav.classList.toggle('open', open);
}

header.classList.add('nav-enhanced');
toggle.hidden = false;
toggle.addEventListener('click', () => setNavigationOpen(!nav.classList.contains('open')));

nav.addEventListener('click', (event) => {
  const link = event.target.closest('a');
  if (!link || !nav.classList.contains('open')) return;

  setNavigationOpen(false);
  const section = document.getElementById(link.hash.slice(1));
  if (section) {
    section.tabIndex = -1;
    section.focus({ preventScroll: true });
  }
});

document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' || !nav.classList.contains('open')) return;
  setNavigationOpen(false);
  toggle.focus();
});

document.addEventListener('click', (event) => {
  if (!nav.contains(event.target) && !toggle.contains(event.target)) setNavigationOpen(false);
});

mobileNav.addEventListener('change', () => setNavigationOpen(false));

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

if ('IntersectionObserver' in window && !reducedMotion.matches) {
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('visible');
      observer.unobserve(entry.target);
    }
  }, { threshold: .12 });

  document.body.classList.add('reveal-ready');
  document.querySelectorAll('.reveal').forEach((section) => observer.observe(section));
}

const filters = document.querySelector('.filters');
const dishList = document.querySelector('#dish-list');
const menuStatus = document.querySelector('#menu-status');
const buttons = [...filters.querySelectorAll('button')];
const panels = [...dishList.querySelectorAll('.menu-panel')];

dishList.classList.add('menu-enhanced');
panels.slice(1).forEach((panel) => { panel.hidden = true; });
filters.hidden = false;

function selectMenuCategory(button) {
  if (button.getAttribute('aria-pressed') === 'true') return;

  const selectedPanel = panels.find((panel) => panel.dataset.category === button.dataset.filter);
  for (const option of buttons) option.setAttribute('aria-pressed', String(option === button));
  for (const panel of panels) panel.hidden = panel !== selectedPanel;

  menuStatus.textContent = `Категория «${button.textContent.trim()}». Позиций: ${selectedPanel.querySelectorAll('.dish').length}.`;
  selectedPanel.classList.add('is-changing');
}

filters.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-filter]');
  if (button) selectMenuCategory(button);
});

document.querySelector('[data-open-category]').addEventListener('click', (event) => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const button = buttons.find((option) => option.dataset.filter === event.currentTarget.dataset.openCategory);
  selectMenuCategory(button);
  button.focus({ preventScroll: true });
});

const bookingForm = document.querySelector('#booking-form');
const bookingDate = document.querySelector('#booking-date');
const bookingTime = document.querySelector('#booking-time');
const bookingGuests = document.querySelector('#booking-guests');
const bookingResult = document.querySelector('#booking-result');

const restaurantClock = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Europe/Moscow',
  year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
  hourCycle: 'h23',
});

function moscowNow() {
  const parts = Object.fromEntries(restaurantClock.formatToParts().map(({ type, value }) => [type, value]));
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    minutes: Number(parts.hour) * 60 + Number(parts.minute),
  };
}

function getTimes(date, now) {
  const today = Date.parse(`${now.date}T00:00:00Z`);
  if (!date || date.getTime() < today) return [];

  const day = date.getUTCDay();
  const weekend = day === 0 || day === 6;
  const opens = weekend ? 9 * 60 : 8 * 60;
  const closes = weekend ? 23 * 60 : 22 * 60;
  const times = [];

  for (let minute = opens; minute < closes; minute += 30) {
    if (date.getTime() === today && minute <= now.minutes) continue;
    const hours = String(Math.floor(minute / 60)).padStart(2, '0');
    const minutes = String(minute % 60).padStart(2, '0');
    times.push(`${hours}:${minutes}`);
  }

  return times;
}

function updateBookingTimes() {
  const now = moscowNow();
  const times = getTimes(bookingDate.valueAsDate, now);
  const previous = bookingTime.value;
  const prompt = bookingDate.value === now.date && !times.length ? 'Выберите другую дату' : 'Выберите время';

  bookingDate.min = now.date;
  bookingTime.replaceChildren(new Option(prompt, ''), ...times.map((time) => new Option(time, time)));
  if (times.includes(previous)) bookingTime.value = previous;
  bookingTime.setCustomValidity('');
}

bookingDate.min = moscowNow().date;
bookingDate.value = bookingDate.min;
updateBookingTimes();
bookingForm.hidden = false;

bookingForm.addEventListener('input', (event) => {
  bookingResult.textContent = '';
  if (event.target === bookingDate) updateBookingTimes();
  if (event.target === bookingTime) bookingTime.setCustomValidity('');
});

bookingForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const selectedTime = bookingTime.value;
  updateBookingTimes();

  if (!bookingDate.reportValidity()) return;
  if (selectedTime !== bookingTime.value) {
    bookingTime.setCustomValidity('Выберите будущее время визита.');
    bookingTime.reportValidity();
    return;
  }
  if (!bookingTime.reportValidity() || !bookingGuests.reportValidity()) return;

  const selectedDate = new Intl.DateTimeFormat('ru-RU', {
    timeZone: 'Europe/Moscow',
    day: 'numeric', month: 'long', year: 'numeric',
  }).format(bookingDate.valueAsDate);
  const selectedGuests = bookingGuests.selectedOptions[0].textContent;
  bookingResult.textContent = `Вы выбрали ${selectedDate}, ${selectedTime}, ${selectedGuests}. Для бронирования `;

  const call = document.createElement('a');
  call.className = 'text-link';
  call.href = 'tel:+79119858800';
  call.textContent = 'позвоните в ресторан';
  bookingResult.append(call, '.');
});
