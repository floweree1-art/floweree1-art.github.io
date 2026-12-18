/* 주말어디가 — 홈 화면 필터 스크립트 (외부 라이브러리 없음) */
(function () {
  'use strict';

  /* ── 1. 글 카테고리 필터 ───────────────────────────────────── */
  var postFilter = document.getElementById('postFilter');
  var postCards = Array.prototype.slice.call(document.querySelectorAll('.post-card[data-cat]'));
  var postShown = document.getElementById('postShown');
  var postEmpty = document.getElementById('postEmpty');

  function setPostCat(cat) {
    if (!postFilter) return;
    var n = 0;
    postCards.forEach(function (c) {
      var ok = (cat === 'all' || c.getAttribute('data-cat') === cat);
      c.hidden = !ok;
      if (ok) n++;
    });
    Array.prototype.forEach.call(postFilter.querySelectorAll('.chip'), function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-cat') === cat ? 'true' : 'false');
    });
    if (postShown) postShown.textContent = String(n);
    if (postEmpty) postEmpty.hidden = n !== 0;
  }

  if (postFilter) {
    postFilter.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('.chip') : null;
      if (!b) return;
      setPostCat(b.getAttribute('data-cat'));
    });
  }

  /* ── 2. 숙소 탐색 필터 (미니앱 로직 이어받음) ──────────────── */
  var stayWrap = document.getElementById('stays');
  var items = [];
  var chapters = [];
  var state = { region: '전체', type: '전체', tags: {}, q: '', favOnly: false };
  var KEY = 'jumal-stay-fav-v1-';
  var shownEl = document.getElementById('shown');
  var ofEl = document.getElementById('of');
  var totalEl = document.getElementById('stayTotal');
  var emptyEl = document.getElementById('empty');
  var emptyTitle = document.getElementById('emptyTitle');
  var emptyBody = document.getElementById('emptyBody');
  var resetBtn = document.getElementById('resetBtn');
  var resetBtn2 = document.getElementById('resetBtn2');
  var favToggle = document.getElementById('favToggle');
  var favCountEl = document.getElementById('favCount');
  var input = document.getElementById('q');

  if (stayWrap && shownEl && input) {
    chapters = Array.prototype.slice.call(stayWrap.querySelectorAll('.chapter'));
    Array.prototype.forEach.call(stayWrap.querySelectorAll('.stay'), function (el) {
      items.push({
        el: el,
        id: el.getAttribute('data-id'),
        region: el.getAttribute('data-region'),
        type: el.getAttribute('data-type'),
        tags: (el.getAttribute('data-tags') || '').split('|').filter(Boolean),
        text: (el.getAttribute('data-text') || '').toLowerCase(),
        heart: el.querySelector('.heart')
      });
    });

    function isFav(it) { return it.el.classList.contains('is-fav'); }

    function matches(it) {
      if (state.region !== '전체' && it.region !== state.region) return false;
      if (state.type !== '전체' && it.type !== state.type) return false;
      for (var t in state.tags) {
        if (state.tags[t] && it.tags.indexOf(t) === -1) return false;
      }
      if (state.favOnly && !isFav(it)) return false;
      if (state.q && it.text.indexOf(state.q) === -1) return false;
      return true;
    }

    function isFiltered() {
      return !!(state.q || state.region !== '전체' || state.type !== '전체' ||
        state.favOnly || Object.keys(state.tags).length);
    }

    function refreshFav() {
      var n = 0;
      items.forEach(function (it) { if (isFav(it)) n++; });
      if (favCountEl) favCountEl.textContent = String(n);
      if (favToggle) favToggle.setAttribute('aria-pressed', state.favOnly ? 'true' : 'false');
    }

    function apply() {
      var n = 0;
      items.forEach(function (it) {
        var ok = matches(it);
        it.el.hidden = !ok;
        if (ok) n++;
      });
      chapters.forEach(function (ch) {
        ch.hidden = !ch.querySelector('.stay:not([hidden])');
      });
      shownEl.textContent = String(n);
      if (ofEl) ofEl.hidden = !isFiltered();
      if (emptyEl) emptyEl.hidden = n !== 0;
      if (!n && emptyEl) {
        if (state.favOnly && !Object.keys(state.tags).length && !state.q &&
            state.region === '전체' && state.type === '전체') {
          emptyTitle.textContent = '아직 찜한 숙소가 없습니다';
          emptyBody.textContent = '카드 오른쪽 ♡를 눌러 마음에 드는 곳을 담아 두면 여기에 모입니다.';
        } else {
          emptyTitle.textContent = '조건에 맞는 숙소가 없습니다';
          emptyBody.textContent = '지역이나 조건을 하나 줄여 다시 찾아보세요.';
        }
      }
      if (resetBtn) resetBtn.hidden = !isFiltered();
      refreshFav();
    }

    // 찜 상태 불러오기
    items.forEach(function (it) {
      var v = null;
      try { v = localStorage.getItem(KEY + it.id); } catch (e) { v = null; }
      if (v === '1') {
        it.el.classList.add('is-fav');
        if (it.heart) it.heart.setAttribute('aria-pressed', 'true');
      }
    });
    items.forEach(function (it) {
      if (!it.heart) return;
      it.heart.addEventListener('click', function () {
        var on = !isFav(it);
        it.el.classList.toggle('is-fav', on);
        it.heart.setAttribute('aria-pressed', on ? 'true' : 'false');
        try {
          if (on) { localStorage.setItem(KEY + it.id, '1'); }
          else { localStorage.removeItem(KEY + it.id); }
        } catch (e) { /* 저장이 막힌 화면에서도 찜 표시는 유지 */ }
        if (state.favOnly) { apply(); } else { refreshFav(); }
      });
    });

    function syncGroup(id, value) {
      var list = document.getElementById(id).querySelectorAll('.chip');
      Array.prototype.forEach.call(list, function (b) {
        b.setAttribute('aria-pressed', b.getAttribute('data-v') === value ? 'true' : 'false');
      });
    }

    function bindGroup(id, fn) {
      document.getElementById(id).addEventListener('click', function (e) {
        var b = e.target.closest ? e.target.closest('.chip') : null;
        if (!b) return;
        fn(b.getAttribute('data-v'));
        apply();
      });
    }

    bindGroup('regions', function (v) { state.region = v; syncGroup('regions', v); });
    bindGroup('types', function (v) { state.type = v; syncGroup('types', v); });
    bindGroup('tags', function (v) {
      if (v === '전체') { state.tags = {}; }
      else if (state.tags[v]) { delete state.tags[v]; }
      else { state.tags[v] = true; }
      var list = document.getElementById('tags').querySelectorAll('.chip');
      var any = Object.keys(state.tags).length > 0;
      Array.prototype.forEach.call(list, function (b) {
        var k = b.getAttribute('data-v');
        b.setAttribute('aria-pressed',
          k === '전체' ? (!any ? 'true' : 'false') : (state.tags[k] ? 'true' : 'false'));
      });
    });

    input.addEventListener('input', function () {
      state.q = input.value.trim().toLowerCase();
      apply();
    });

    if (favToggle) {
      favToggle.addEventListener('click', function () {
        state.favOnly = !state.favOnly;
        apply();
      });
    }

    function resetAll() {
      state.q = ''; state.region = '전체'; state.type = '전체';
      state.tags = {}; state.favOnly = false;
      input.value = '';
      syncGroup('regions', '전체');
      syncGroup('types', '전체');
      Array.prototype.forEach.call(document.getElementById('tags').querySelectorAll('.chip'), function (b) {
        b.setAttribute('aria-pressed', b.getAttribute('data-v') === '전체' ? 'true' : 'false');
      });
      apply();
    }

    if (resetBtn) resetBtn.addEventListener('click', resetAll);
    if (resetBtn2) resetBtn2.addEventListener('click', function () { resetAll(); window.scrollTo({ top: 0, behavior: 'smooth' }); });

    // 숙소 수 표시
    if (totalEl) totalEl.textContent = String(items.length);

    // 해시(#stay-p01)로 들어오면 필터를 풀어 카드가 보이게
    function handleHash() {
      var h = location.hash || '';
      if (h.indexOf('#cat-') === 0) {
        var cat = h.slice(5);
        setPostCat(cat);
        var sec = document.getElementById('guides');
        if (sec) sec.scrollIntoView();
        return;
      }
      if (h.indexOf('#stay-') === 0) {
        resetAll();
        var target = document.getElementById(h.slice(1));
        if (target) target.scrollIntoView();
      }
      if (h === '#stays' || h === '#guides' || h === '#calendar') {
        var el = document.getElementById(h.slice(1));
        if (el) el.scrollIntoView();
      }
    }
    window.addEventListener('hashchange', handleHash);
    apply();
    handleHash();
  } else {
    // 숙소 영역이 없는 하위 페이지(글 페이지)에서도 #cat- 링크는 홈으로 넘어가므로 별도 처리 없음
  }
})();
