(() => {
  const form = document.getElementById('job-search');
  if (!form) return;
  const list = document.getElementById('job-list');
  const state = document.getElementById('feed-state');
  const count = document.getElementById('result-count');
  const updated = document.getElementById('updated-at');
  const sourceList = document.getElementById('source-list');
  let allJobs = [];
  let sources = [];
  const params = new URLSearchParams(window.location.search);
  form.elements.q.value = params.get('q') || '';
  form.elements.location.value = params.get('location') || '';
  form.elements.type.value = params.get('type') || '';

  const safeDate = value => {
    if (!value) return 'Date not provided';
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? 'Date not provided' : `Posted ${date.toLocaleDateString()}`;
  };
  const el = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const renderSources = () => {
    sourceList.replaceChildren();
    sources.forEach(source => {
      const a = el('a', '', source.company);
      a.href = source.careersUrl;
      a.target = '_blank'; a.rel = 'noopener noreferrer';
      sourceList.append(a);
    });
  };
  const renderJobs = jobs => {
    list.replaceChildren();
    if (!jobs.length) {
      list.append(el('div', 'empty', 'No matching US listings were returned by the connected employer feeds. Try a broader keyword or visit an employer career page below.'));
      return;
    }
    jobs.forEach(job => {
      const card = el('article', 'job-card');
      card.append(el('span', 'tag', 'Employer source'));
      card.append(el('h3', '', job.title));
      card.append(el('div', 'job-company', job.company));
      const details = el('div', 'job-details');
      [job.location, job.employmentType !== 'Not specified' ? job.employmentType : '', job.workArrangement, safeDate(job.postedAt)].filter(Boolean).forEach(value => details.append(el('span', '', value)));
      card.append(details);
      const apply = el('div', 'apply');
      const a = el('a', 'arrow', 'View original posting and apply →');
      a.href = job.url; a.target = '_blank'; a.rel = 'noopener noreferrer';
      apply.append(a);
      card.append(apply);
      list.append(card);
    });
  };
  const filterJobs = () => {
    const q = (form.elements.q.value || '').trim().toLowerCase();
    const location = (form.elements.location.value || '').trim().toLowerCase();
    const type = (form.elements.type.value || '').trim().toLowerCase();
    const filtered = allJobs.filter(job => {
      const text = `${job.title} ${job.company} ${job.location}`.toLowerCase();
      return (!q || text.includes(q)) && (!location || job.location.toLowerCase().includes(location)) && (!type || (type === 'remote' ? job.workArrangement === 'Remote' : job.employmentType.toLowerCase().includes(type)));
    });
    count.textContent = `${filtered.length} matching listings · ${allJobs.length} US listings received`;
    renderJobs(filtered);
  };
  form.addEventListener('submit', event => { event.preventDefault(); filterJobs(); });

  fetch('/.netlify/functions/jobs?limit=100', { headers: { Accept: 'application/json' } })
    .then(response => { if (!response.ok) throw new Error(`Feed request failed (${response.status})`); return response.json(); })
    .then(data => {
      allJobs = Array.isArray(data.jobs) ? data.jobs : [];
      sources = Array.isArray(data.sources) ? data.sources : [];
      renderSources();
      updated.textContent = data.updatedAt ? `Feed checked ${new Date(data.updatedAt).toLocaleString()}` : '';
      const available = Number(data.employersAvailable || 0);
      const total = Number(data.employersConfigured || 20);
      state.textContent = `${available} of ${total} employer feeds responded. Listings link directly to employer postings; unavailable feeds are listed below as career-page links.`;
      count.textContent = `${allJobs.length} US listings received`;
      filterJobs();
    })
    .catch(error => {
      state.classList.add('error');
      state.textContent = `The live feed is temporarily unavailable: ${error.message}. Use the official employer career pages below.`;
      count.textContent = 'Live listings could not be loaded';
      list.replaceChildren(el('div', 'empty', 'Please try again shortly or browse the official employer career pages below.'));

    });
})();
