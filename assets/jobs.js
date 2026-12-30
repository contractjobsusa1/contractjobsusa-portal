
(() => {
  const form = document.getElementById('job-search');
  if (!form) return;

  const list = document.getElementById('job-list');
  const state = document.getElementById('feed-state');
  const count = document.getElementById('result-count');
  const updated = document.getElementById('updated-at');
  const sourceList = document.getElementById('source-list');

  let sources = [];

  const initialParams = new URLSearchParams(window.location.search);
  form.elements.q.value = initialParams.get('q') || '';
  form.elements.location.value = initialParams.get('location') || '';
  form.elements.type.value = initialParams.get('type') || '';

  const safeDate = value => {
    if (!value) return 'Date not provided';
    const date = new Date(value);
    return Number.isNaN(date.getTime())
      ? 'Date not provided'
      : `Posted ${date.toLocaleDateString()}`;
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
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      sourceList.append(a);
    });
  };

  const renderJobs = jobs => {
    list.replaceChildren();

    if (!jobs.length) {
      list.append(
        el(
          'div',
          'empty',
          'No matching US listings were returned. Try a broader keyword or location.'
        )
      );
      return;
    }

    jobs.forEach(job => {
      const card = el('article', 'job-card');

      card.append(el('span', 'tag', 'Employer source'));
      card.append(el('h3', '', job.title));
      card.append(el('div', 'job-company', job.company));

      const details = el('div', 'job-details');

      [
        job.location,
        job.employmentType !== 'Not specified'
          ? job.employmentType
          : '',
        job.workArrangement,
        safeDate(job.postedAt)
      ].filter(Boolean).forEach(value => {
        details.append(el('span', '', value));
      });

      card.append(details);

      const apply = el('div', 'apply');
      const a = el('a', 'arrow', 'View original posting and apply →');

      a.href = job.url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';

      apply.append(a);
      card.append(apply);
      list.append(card);
    });
  };

  const filterJobs = async () => {
    const q = (form.elements.q.value || '').trim();
    const location = (form.elements.location.value || '').trim();
    const type = (form.elements.type.value || '').trim().toLowerCase();

    const params = new URLSearchParams({ limit: '100' });

    if (q) params.set('q', q);
    if (location) params.set('location', location);

    count.textContent = 'Searching jobs...';
    state.classList.remove('error');
    state.textContent = 'Retrieving current employer listings...';

    try {
      const response = await fetch(
        `/.netlify/functions/jobs?${params.toString()}`,
        { headers: { Accept: 'application/json' } }
      );

      if (!response.ok) {
        throw new Error(`Feed request failed (${response.status})`);
      }

      const data = await response.json();
      const jobs = Array.isArray(data.jobs) ? data.jobs : [];

      sources = Array.isArray(data.sources) ? data.sources : [];
      renderSources();

      const filtered = jobs.filter(job => {
        if (!type) return true;

        if (type === 'remote') {
          return (job.workArrangement || '')
            .toLowerCase()
            .includes('remote');
        }

        return (job.employmentType || '')
          .toLowerCase()
          .includes(type);
      });

      renderJobs(filtered);

      count.textContent =
        `${filtered.length} matching listings` +
        ` (${jobs.length} returned by employer feeds)`;

      updated.textContent = data.updatedAt
        ? `Feed checked ${new Date(data.updatedAt).toLocaleString()}`
        : '';

      const available = Number(data.employersAvailable || 0);
      const total = Number(data.employersConfigured || 20);

      state.textContent =
        `${available} of ${total} employer feeds responded. ` +
        'Listings link directly to employer postings; verify details on the employer site.';

    } catch (error) {
      state.classList.add('error');
      state.textContent = `Search failed: ${error.message}`;

      count.textContent = 'Live listings could not be loaded';

      list.replaceChildren(
        el(
          'div',
          'empty',
          'Unable to load jobs. Please try again shortly.'
        )
      );
    }
  };

  form.addEventListener('submit', event => {
    event.preventDefault();
    filterJobs();
  });

  filterJobs();
})();
