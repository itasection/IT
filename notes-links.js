(function () {
  const storageKey = 'itmec_notes_links';
  const customNotesKey = 'itmec_custom_notes';
  // Deployed SETTINGS_SCRIPT.gs Web App URL (ending in /exec)
  const SETTINGS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbysWTOCaNONuUMECfwLriwqvmPJDZ-9KafRVwJMFfeeTXwnfEroM4MyZUmlw24pYxCgZA/exec';

  function normalize(value) {
    return String(value || '')
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
  }

  function makeKey(item) {
    return [item.regulation, item.year, item.semester, item.category, item.subject]
      .map(normalize)
      .join('|');
  }

  function getSavedLinks() {
    try {
      const links = JSON.parse(localStorage.getItem(storageKey) || '{}');
      return links && typeof links === 'object' ? links : {};
    } catch (error) {
      return {};
    }
  }

  function getCustomNotes() {
    try {
      const arr = JSON.parse(localStorage.getItem(customNotesKey) || '[]');
      return Array.isArray(arr) ? arr : [];
    } catch (error) {
      return [];
    }
  }

  function getCatalog(doc) {
    const catalog = [];
    doc.querySelectorAll('.regulation').forEach((regulationSection) => {
      const regulation = Array.from(regulationSection.classList).find((name) => /^r\d+$/i.test(name));
      if (!regulation) return;

      regulationSection.querySelectorAll('.semester-section').forEach((yearSection) => {
        if (yearSection.dataset.customYear === '1') return;
        const year = yearSection.id;
        yearSection.querySelectorAll('.material-list').forEach((materialList) => {
          const title = materialList.previousElementSibling;
          const titleText = title ? title.textContent.trim() : '';
          const semester = /ODD/i.test(titleText) ? 'ODD' : /EVEN/i.test(titleText) ? 'EVEN' : 'PROJECT_VIVA';
          let category = '';

          Array.from(materialList.children).forEach((child) => {
            if (child.tagName === 'H4') {
              category = child.textContent.trim();
              return;
            }
            if (child.tagName !== 'UL' || !category || child.dataset.customGroup === '1') return;

            child.querySelectorAll('a:not(.custom-note-link)').forEach((link) => {
              const subject = link.textContent.trim();
              const href = link.getAttribute('href') || '';
              if (!link.dataset.defaultHref) link.dataset.defaultHref = href;
              const item = {
                regulation: regulation.toUpperCase(),
                year,
                semester,
                category,
                subject,
                defaultUrl: /^https:\/\//i.test(link.dataset.defaultHref) ? link.dataset.defaultHref : '',
                link
              };
              item.key = makeKey(item);
              catalog.push(item);
            });
          });
        });
      });
    });
    return catalog;
  }

  function applySavedLinks(doc) {
    const links = getSavedLinks();
    getCatalog(doc).forEach((item) => {
      const url = links[item.key];
      if (typeof url === 'string' && url.trim()) {
        item.link.href = url;
      } else if (item.link.dataset.defaultHref !== undefined) {
        item.link.setAttribute('href', item.link.dataset.defaultHref);
      }
    });
  }

  function yearTitle(year) {
    return year === 'first' ? 'First Year'
      : year === 'second' ? 'Second Year'
      : year === 'third' ? 'Third Year'
      : 'Final Year';
  }

  function semTitle(semester) {
    return semester === 'ODD' ? 'ODD Semester'
      : semester === 'EVEN' ? 'EVEN Semester'
      : 'Project & Viva';
  }

  function ensureYearOption(doc, year) {
    if (year !== 'first') return;
    const select = doc.getElementById('year');
    if (!select || select.querySelector('option[value="first"]')) return;
    const opt = doc.createElement('option');
    opt.value = 'first';
    opt.textContent = 'First Year';
    opt.dataset.customOpt = '1';
    const secondOpt = select.querySelector('option[value="second"]');
    select.insertBefore(opt, secondOpt || null);
  }

  function ensureMaterialList(doc, regClass, year, semester) {
    const regSection = doc.querySelector(`.regulation.${regClass}`);
    if (!regSection) return null;

    let yearSection = regSection.querySelector(`#${year}`);
    if (!yearSection) {
      yearSection = doc.createElement('div');
      yearSection.id = year;
      yearSection.className = 'semester-section';
      yearSection.dataset.customYear = '1';
      regSection.insertBefore(yearSection, regSection.firstChild);
      ensureYearOption(doc, year);
    }

    const wantedSem = semester === 'ODD' ? 'ODD' : semester === 'EVEN' ? 'EVEN' : 'PROJECT';
    const lists = Array.from(yearSection.querySelectorAll('.material-list'));
    for (const list of lists) {
      const prev = list.previousElementSibling;
      const text = prev ? prev.textContent.toUpperCase() : '';
      if (wantedSem === 'ODD' && text.includes('ODD')) return list;
      if (wantedSem === 'EVEN' && text.includes('EVEN')) return list;
      if (wantedSem === 'PROJECT' && (text.includes('PROJECT') || text.includes('VIVA'))) return list;
    }

    const titleEl = doc.createElement('div');
    titleEl.className = 'semester-title custom-sem-title';
    titleEl.textContent = `${yearTitle(year)} - ${semTitle(semester)}`;
    const listEl = doc.createElement('div');
    listEl.className = 'material-list custom-sem-list';
    yearSection.appendChild(titleEl);
    yearSection.appendChild(listEl);
    return listEl;
  }

  function applyCustomNotes(doc) {
    // 1. Clean previously injected custom note nodes
    doc.querySelectorAll('.custom-note-item, .custom-note-group, .custom-sem-title, .custom-sem-list').forEach((el) => el.remove());
    doc.querySelectorAll('.semester-section[data-custom-year="1"]').forEach((el) => {
      if (!el.classList.contains('active')) el.remove();
      else el.innerHTML = '';
    });
    doc.querySelectorAll('.material-list .coming-soon-box').forEach((box) => {
      box.style.display = '';
    });

    const notes = getCustomNotes();
    if (!notes.length) return;

    notes.forEach((note) => {
      const regClass = String(note.regulation || 'R21').toLowerCase();
      const year = String(note.year || 'second').toLowerCase();
      const semester = String(note.semester || 'ODD').toUpperCase();
      const category = String(note.category || 'Study Materials').trim();
      const subject = String(note.subject || '').trim();
      const url = String(note.url || '').trim();
      if (!subject || !/^https?:\/\//i.test(url)) return;

      const listEl = ensureMaterialList(doc, regClass, year, semester);
      if (!listEl) return;

      // Hide coming-soon placeholder for this semester once real notes are added
      listEl.querySelectorAll('.coming-soon-box').forEach((box) => {
        box.style.display = 'none';
      });

      // Match existing category heading (case-insensitive) or create new group
      let targetUl = null;
      const children = Array.from(listEl.children);
      for (let i = 0; i < children.length; i++) {
        if (children[i].tagName === 'H4' && children[i].textContent.trim().toLowerCase() === category.toLowerCase()) {
          if (children[i + 1] && children[i + 1].tagName === 'UL') {
            targetUl = children[i + 1];
            break;
          }
        }
      }
      if (!targetUl) {
        const h4 = doc.createElement('h4');
        h4.className = 'custom-note-group';
        h4.textContent = category;
        targetUl = doc.createElement('ul');
        targetUl.className = 'custom-note-group';
        targetUl.dataset.customGroup = '1';
        listEl.appendChild(h4);
        listEl.appendChild(targetUl);
      }

      const li = doc.createElement('li');
      li.className = 'custom-note-item';

      const a = doc.createElement('a');
      a.className = 'custom-note-link';
      a.href = url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.textContent = note.code ? `${note.code} — ${subject}` : subject;

      const pill = doc.createElement('span');
      pill.className = 'new-note-pill';
      pill.textContent = 'New';
      a.appendChild(doc.createTextNode(' '));
      a.appendChild(pill);
      li.appendChild(a);

      const metaParts = [];
      if (note.details && String(note.details).trim()) metaParts.push(String(note.details).trim());
      if (metaParts.length) {
        const small = doc.createElement('small');
        small.className = 'custom-note-meta';
        small.textContent = metaParts.join(' · ');
        li.appendChild(small);
      }

      targetUl.appendChild(li);
    });
  }

  async function syncFromCloud(doc) {
    if (!SETTINGS_SCRIPT_URL) return;
    try {
      const res = await fetch(`${SETTINGS_SCRIPT_URL}?action=getAll&t=${Date.now()}`, { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      if (!data || !data.success || !data.settings) return;

      if (Object.prototype.hasOwnProperty.call(data.settings, storageKey)) {
        const raw = data.settings[storageKey];
        if (typeof raw === 'string') localStorage.setItem(storageKey, raw);
      } else {
        localStorage.removeItem(storageKey);
      }

      if (Object.prototype.hasOwnProperty.call(data.settings, customNotesKey)) {
        const rawCustom = data.settings[customNotesKey];
        if (typeof rawCustom === 'string') localStorage.setItem(customNotesKey, rawCustom);
      } else {
        localStorage.removeItem(customNotesKey);
      }

      applySavedLinks(doc);
      applyCustomNotes(doc);
      window.dispatchEvent(new Event('itmec_notes_synced'));
    } catch (e) {
      // Keep cached localStorage notes silently when offline
    }
  }

  window.ITMECNotesLinks = {
    storageKey,
    customNotesKey,
    settingsUrl: SETTINGS_SCRIPT_URL,
    getCatalog,
    getSavedLinks,
    getCustomNotes,
    makeKey,
    applySavedLinks,
    applyCustomNotes,
    syncFromCloud
  };

  applySavedLinks(document);
  applyCustomNotes(document);
  syncFromCloud(document);
  window.addEventListener('storage', (event) => {
    if (event.key === storageKey) applySavedLinks(document);
    if (event.key === customNotesKey) applyCustomNotes(document);
  });
})();
