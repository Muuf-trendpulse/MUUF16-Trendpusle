/* MUUF16 Trendpusle — Supabase-connected trend reader.
   The Supabase publishable key is designed for browser use. Keep RLS enabled.
*/
const SUPABASE_URL = 'https://yfpkrodkbriynfeliked.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_35kf-54OdTbkKav31WHl0Q_oB9Cp2Ui';

const $ = (id) => document.getElementById(id);
const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[ch]));

let db = null;
let trends = [];
let saved = new Set(JSON.parse(localStorage.getItem('muufSavedIds') || '[]').map(String));
let currentCategory = 'All';
let savedOnly = false;

function setDbStatus(label, state = 'pending') {
  const el = $('dbStatus');
  if (!el) return;
  el.textContent = label;
  el.dataset.state = state;
}

function categoryName(value) {
  const text = String(value || 'Other').trim();
  const known = ['Creators', 'Tech', 'Lifestyle', 'Business'];
  return known.find((name) => name.toLowerCase() === text.toLowerCase()) || text;
}

function filteredTrends() {
  const query = ($('search')?.value || '').trim().toLowerCase();
  return trends.filter((trend) => {
    const category = categoryName(trend.category);
    const matchesCategory = currentCategory === 'All' || category.toLowerCase() === currentCategory.toLowerCase();
    const matchesSaved = !savedOnly || saved.has(String(trend.id));
    const text = `${trend.title || ''} ${trend.description || ''} ${category}`.toLowerCase();
    return matchesCategory && matchesSaved && (!query || text.includes(query));
  });
}

function render() {
  const list = $('trendList');
  if (!list) return;
  const items = filteredTrends();
  if (!trends.length) {
    list.innerHTML = '<div class="empty-state"><b>No trends published yet</b><p>Your database connection is ready, but the trends table has no entries. The next step is to add verified trend records or connect a live trend source.</p></div>';
  } else if (!items.length) {
    list.innerHTML = '<div class="empty-state"><b>No matching trends</b><p>Try another search or category, or save a trend from the full list.</p></div>';
  } else {
    list.innerHTML = items.map((trend) => {
      const id = String(trend.id);
      const category = categoryName(trend.category);
      const growth = Number.isFinite(Number(trend.growth_percent)) && trend.growth_percent !== null
        ? `${Number(trend.growth_percent) > 0 ? '+' : ''}${Number(trend.growth_percent)}% reported change`
        : 'Growth data not provided';
      const score = Number.isFinite(Number(trend.opportunity_score)) && trend.opportunity_score !== null
        ? `<div class="score"><b>${escapeHtml(trend.opportunity_score)}</b><small>EDITORIAL SCORE</small></div>`
        : '';
      return `<article class="trend"><div><div class="meta">${escapeHtml(category)} · <span class="growth">${escapeHtml(growth)}</span></div><h3>${escapeHtml(trend.title)}</h3><p>${escapeHtml(trend.description || 'No description has been added yet.')}</p><button class="save" data-save="${escapeHtml(id)}" aria-label="Save trend">${saved.has(id) ? '♥' : '♡'}</button></div>${score}</article>`;
    }).join('');
  }

  const savedVisible = trends.filter((trend) => saved.has(String(trend.id))).length;
  $('savedCount').textContent = String(savedVisible);
  $('trendCount').textContent = String(trends.length);
  $('opportunityCount').textContent = String(trends.filter((trend) => Number(trend.opportunity_score) >= 70).length);

  document.querySelectorAll('[data-save]').forEach((button) => {
    button.addEventListener('click', () => {
      const id = String(button.dataset.save);
      if (saved.has(id)) saved.delete(id); else saved.add(id);
      localStorage.setItem('muufSavedIds', JSON.stringify([...saved]));
      render();
    });
  });
}

async function loadTrends() {
  setDbStatus('Connecting to trend database…', 'pending');
  if (!window.supabase?.createClient) {
    setDbStatus('Database library did not load', 'error');
    $('trendList').innerHTML = '<div class="empty-state"><b>Could not load the database library</b><p>Check your internet connection and refresh this page.</p></div>';
    return;
  }
  try {
    db = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
    const { data, error } = await db
      .from('trends')
      .select('id,title,category,description,source,growth_percent,opportunity_score,created_at')
      .order('created_at', { ascending: false })
      .limit(100);
    if (error) throw error;
    trends = Array.isArray(data) ? data : [];
    setDbStatus('Trend database connected', 'ok');
    render();
  } catch (error) {
    console.error('Trend database error:', error);
    setDbStatus('Database connection needs attention', 'error');
    $('trendList').innerHTML = `<div class="empty-state"><b>We couldn't load trends</b><p>${escapeHtml(error.message || 'Unknown database error')}. Check the read-only public access policy in the setup instructions.</p></div>`;
  }
}

function go(section, button) {
  savedOnly = section === 'saved';
  const target = section === 'studio' ? document.querySelector('.studio')
    : section === 'tutorial' ? $('tutorial')
    : section === 'saved' || section === 'trends' ? $('trendList') : null;
  if (section === 'tutorial') $('tutorial').classList.remove('hidden');
  else $('tutorial').classList.add('hidden');
  if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  else window.scrollTo({ top: 0, behavior: 'smooth' });
  document.querySelectorAll('.bottom button').forEach((item) => item.classList.remove('selected'));
  if (button) button.classList.add('selected');
  render();
}

document.querySelectorAll('.chips button').forEach((button) => {
  button.addEventListener('click', () => {
    document.querySelectorAll('.chips button').forEach((item) => item.classList.remove('active'));
    button.classList.add('active');
    currentCategory = button.dataset.cat;
    savedOnly = false;
    render();
  });
});
$('searchBtn').addEventListener('click', render);
$('search').addEventListener('input', render);
$('viewAll').addEventListener('click', () => {
  currentCategory = 'All'; savedOnly = false;
  document.querySelectorAll('.chips button').forEach((item) => item.classList.toggle('active', item.dataset.cat === 'All'));
  render();
});

$('generate').addEventListener('click', () => {
  const topic = $('topic').value.trim();
  const output = $('ideas');
  if (!topic) { output.textContent = 'Enter a topic first, then generate a content pack.'; return; }
  const platform = $('platform').value;
  const audience = $('audience').value;
  const style = $('style').value;
  const hookTemplates = [
    `Nobody talks about this enough: ${topic}.`,
    `If you're a ${audience.toLowerCase()}, here's a simple way to understand ${topic}.`,
    `I wish I knew these 3 things about ${topic} sooner.`,
    `Stop scrolling if ${topic} interests you—try this.`,
    `Let's break ${topic} down in under a minute.`
  ];
  const ideasList = [
    `Beginner guide: explain ${topic} in 3 simple steps.`,
    `Myth vs fact: share one common misconception about ${topic}.`,
    `Quick checklist: 5 things to remember about ${topic}.`,
    `Challenge: try one small ${topic}-related action for 7 days.`,
    `Storytime: share a mistake or lesson connected to ${topic}.`
  ];
  const script = `VIDEO SCRIPT (30–45 seconds)\n[Hook] ${hookTemplates[0]}\n[Main] First, explain the key idea in plain language. Next, give one practical example that your audience can try. Finally, mention one common mistake to avoid.\n[Close] Ask viewers to comment with their question or experience.`;
  const caption = `Exploring ${topic}—one useful tip at a time. Save this for later and tell me what you want to learn next. #${topic.replace(/[^a-z0-9]/gi,'')} #${platform.replace(/[^a-z0-9]/gi,'')} #CreatorTips`;
  const pack = `MUUF16 IDEA STUDIO — CONTENT PACK\nTopic: ${topic}\nPlatform: ${platform}\nAudience: ${audience}\nStyle: ${style}\n\nHOOK OPTIONS\n${hookTemplates.map((h,i)=>`${i+1}. ${h}`).join('\n')}\n\nCONTENT IDEAS\n${ideasList.map((v,i)=>`${i+1}. ${v}`).join('\n')}\n\n${script}\n\nCAPTION STARTER\n${caption}\n\nSuggested CTA: “Follow for more practical ideas—and drop your next topic below.”\n\nNote: This pack is generated from built-in templates. It is not AI-powered yet; edit the wording to fit your voice and verify facts before posting.`;
  output.textContent = pack;
});

$('upgrade').addEventListener('click', () => $('payment').classList.toggle('hidden'));
$('payPro').addEventListener('click', () => $('payment').classList.remove('hidden'));
$('mtn').addEventListener('click', () => $('paymentNote').textContent = 'MTN MoMo selected. Send UGX 5,000 to 0778134067. Payment confirmation and Pro activation are not automated yet.');
$('airtel').addEventListener('click', () => $('paymentNote').textContent = 'Airtel Money selected. Send UGX 5,000 to 0743631538. Payment confirmation and Pro activation are not automated yet.');
$('submitTxn').addEventListener('click', () => {
  $('txnFeedback').textContent = 'Transaction submission is not connected yet. Do not rely on this form as a payment receipt. We must connect sign-in and secure payment verification before accepting customer payments.';
});

document.querySelectorAll('[data-copy]').forEach((button) => {
  button.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(button.dataset.copy); button.textContent = 'Copied'; }
    catch { button.textContent = button.dataset.copy; }
    setTimeout(() => { button.textContent = 'Copy'; }, 1200);
  });
});

$('navTrends').addEventListener('click', () => go('trends', $('navTrends')));
$('navStudio').addEventListener('click', () => go('studio', $('navStudio')));
$('navSaved').addEventListener('click', () => go('saved', $('navSaved')));
$('navTutorial').addEventListener('click', () => go('tutorial', $('navTutorial')));
document.querySelector('.bottom .selected').addEventListener('click', () => go('home', document.querySelector('.bottom .selected')));

loadTrends();
