const els = {
  drawBtn: document.getElementById('draw-btn'),
  fortuneCard: document.getElementById('fortune-card'),
  poemTitle: document.getElementById('poem-title'),
  poemVerses: document.getElementById('poem-verses'),
  fortuneText: document.getElementById('fortune-text'),
};

let cachedFortunes = null;

function renderFortune(fortune) {
  if (!fortune) return;

  els.poemTitle.textContent = fortune.title;

  els.poemVerses.innerHTML = '';
  const verses = fortune.verses || [];
  for (let i = 0; i < verses.length; i += 2) {
    const row = document.createElement('div');
    row.className = 'couplet';

    const m1 = document.createElement('span');
    m1.className = 'hemistich';
    m1.textContent = verses[i] || '';
    row.appendChild(m1);

    if (verses[i + 1]) {
      const m2 = document.createElement('span');
      m2.className = 'hemistich';
      m2.textContent = verses[i + 1];
      row.appendChild(m2);
    }

    els.poemVerses.appendChild(row);
  }

  els.fortuneText.innerHTML = '';
  const paragraphs = (fortune.fortune || '').split('\n\n').filter(Boolean);
  for (const pText of paragraphs) {
    const p = document.createElement('p');
    p.textContent = pText;
    els.fortuneText.appendChild(p);
  }

  els.fortuneCard.classList.remove('hidden', 'reveal');
  void els.fortuneCard.offsetWidth;
  els.fortuneCard.classList.add('reveal');
}

async function getFortunesList() {
  if (cachedFortunes) return cachedFortunes;
  const res = await fetch('./data/fortunes.json');
  cachedFortunes = await res.json();
  return cachedFortunes;
}

async function loadRandomFortune() {
  const list = await getFortunesList();
  const idx = Math.floor(Math.random() * list.length);
  renderFortune(list[idx]);
}

els.drawBtn.addEventListener('click', () => {
  loadRandomFortune();
});
