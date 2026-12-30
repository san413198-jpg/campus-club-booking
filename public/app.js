const state = {
  token: localStorage.getItem('clubhub_token') || '',
  user: null,
  view: 'activities',
  adminTab: 'apps',
  activityCategory: '全部',
  activityQuery: '',
  hideConflict: false,
  onlyAvailable: false,
  clubCategory: '全部',
  appStatusFilter: 'all',
  clubs: [],
  activities: [],
  bookings: [],
  applications: [],
  venueRequests: [],
  pendingBookingActivity: null,
};

function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function showToast(message, type = 'success') {
  const stack = document.getElementById('toast-stack');
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = message;
  stack.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(8px)';
    setTimeout(() => el.remove(), 220);
  }, 3200);
}

async function api(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (options.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  if (state.token) {
    headers.Authorization = `Bearer ${state.token}`;
  }
  const res = await fetch(path, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `请求失败（${res.status}）`);
  }
  return data;
}

function roleDisplayName(role) {
  if (role === 'admin') return '学校管理员';
  if (role === 'club_leader') return '社团负责人';
  return '学生';
}

function setAuth(token, user) {
  state.token = token || '';
  state.user = user || null;
  if (state.token) {
    localStorage.setItem('clubhub_token', state.token);
  } else {
    localStorage.removeItem('clubhub_token');
  }
  renderAuthArea();
}

function renderAuthArea() {
  const actions = document.getElementById('nav-actions');
  const adminBtn = document.getElementById('nav-admin');
  const smartToggles = document.getElementById('activity-smart-toggles');

  if (state.user) {
    const roleLabel = roleDisplayName(state.user.role);
    actions.innerHTML = `
      <div class="user-chip">
        <div class="user-chip-info">
          <strong>${escapeHtml(state.user.name)}</strong>
          <span>${roleLabel} · ${escapeHtml(state.user.studentId)}</span>
        </div>
        <button type="button" class="btn-logout" id="btn-logout">退出</button>
      </div>
    `;
    document.getElementById('btn-logout').addEventListener('click', () => {
      setAuth('', null);
      state.bookings = [];
      showToast('已退出登录', 'success');
      if (state.view === 'admin') switchView('activities');
      refreshAll();
    });
    adminBtn.classList.toggle('hidden', state.user.role !== 'admin');
    if (smartToggles) smartToggles.classList.remove('hidden');
  } else {
    actions.innerHTML = `<button type="button" class="btn btn-primary" id="btn-open-auth">登录 / 注册</button>`;
    document.getElementById('btn-open-auth').addEventListener('click', () => openAuthModal('login'));
    adminBtn.classList.add('hidden');
    if (smartToggles) smartToggles.classList.add('hidden');
  }
  renderApplyRoleBanner();
}

function renderApplyRoleBanner() {
  const banner = document.getElementById('apply-role-banner');
  if (!banner) return;
  if (!state.user) {
    banner.innerHTML = `
      <div class="role-banner-text">
        <strong>请先登录学生或社团负责人账号</strong>：登录后可提交活动申请（须写明携带物品与申请资金），经学校管理员审批通过后自动上架活动大厅。
      </div>
      <button type="button" class="btn btn-primary btn-sm" id="btn-apply-login">立即登录</button>
    `;
    document.getElementById('btn-apply-login').addEventListener('click', () => openAuthModal('login'));
    return;
  }

  const label = roleDisplayName(state.user.role);
  const tip =
    state.user.role === 'admin'
      ? '您当前是学校管理员，可在「审批工作台」审核他人申请，也可在此作为示范提交活动方案。'
      : state.user.role === 'club_leader'
        ? '您当前是社团负责人，发布活动申请时请务必写清参与者需携带物品与社团资金预算，提交后由学校管理员审批上架。'
        : '您当前是学生身份，可代表心仪社团发起活动提案并申请所需物资与经费，学校管理员审核通过后全校同学即可预约。';

  banner.innerHTML = `
    <div class="role-banner-text">
      <strong>当前身份：${escapeHtml(state.user.name)}（${label}）</strong> — ${tip}
    </div>
    ${
      state.user.role === 'admin'
        ? `<button type="button" class="btn btn-outline btn-sm" id="btn-go-admin-from-apply">前往审批工作台</button>`
        : ''
    }
  `;
  const goBtn = document.getElementById('btn-go-admin-from-apply');
  if (goBtn) goBtn.addEventListener('click', () => switchView('admin'));
}

function openAuthModal(tab = 'login') {
  document.getElementById('auth-modal').classList.remove('hidden');
  switchAuthTab(tab);
}

function closeAuthModal() {
  document.getElementById('auth-modal').classList.add('hidden');
}

function switchAuthTab(tab) {
  const isLogin = tab === 'login';
  document.getElementById('tab-login').classList.toggle('active', isLogin);
  document.getElementById('tab-register').classList.toggle('active', !isLogin);
  document.getElementById('login-form').classList.toggle('hidden', !isLogin);
  document.getElementById('register-form').classList.toggle('hidden', isLogin);
  document.getElementById('auth-modal-title').textContent = isLogin ? '欢迎回到社遇' : '创建学生账号';
}

function switchView(view) {
  state.view = view;
  document.querySelectorAll('.nav-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.view === view);
  });
  document.querySelectorAll('.view').forEach((sec) => {
    sec.classList.toggle('active', sec.id === `view-${view}`);
  });
  if (view === 'bookings') loadBookings();
  if (view === 'venues' || view === 'admin') loadVenueRequests();
  if (view === 'apply' || view === 'admin') loadActivityApplications();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function switchAdminTab(tab) {
  state.adminTab = tab;
  document.querySelectorAll('#admin-subtabs .pill').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.adminTab === tab);
  });
  document.querySelectorAll('.admin-pane').forEach((pane) => {
    pane.classList.toggle('active', pane.id === `admin-pane-${tab}`);
  });
}

async function loadStats() {
  const stats = await api('/api/stats');
  document.getElementById('stat-clubs').textContent = stats.clubCount;
  document.getElementById('stat-activities').textContent = stats.activityCount;
  document.getElementById('stat-bookings').textContent = stats.bookingCount;
  const pendingAppsEl = document.getElementById('stat-pending-apps');
  if (pendingAppsEl) pendingAppsEl.textContent = stats.pendingActivityCount ?? 0;

  const totalPending = (stats.pendingActivityCount ?? 0) + (stats.pendingVenueCount ?? 0);
  const badge = document.getElementById('admin-pending-badge');
  if (badge) {
    badge.textContent = totalPending;
    badge.classList.toggle('hidden', totalPending === 0);
  }
}

async function loadClubs() {
  const params = new URLSearchParams();
  if (state.clubCategory && state.clubCategory !== '全部') {
    params.set('category', state.clubCategory);
  }
  const list = await api(`/api/clubs?${params.toString()}`);
  state.clubs = list;
  renderClubs();
  populateClubSelects();
}

function populateClubSelects() {
  const options = state.clubs
    .map((c) => `<option value="${c.id}">${escapeHtml(c.name)}</option>`)
    .join('');
  ['venue-club-id', 'act-club-id', 'apply-club-id'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) {
      const prev = el.value;
      el.innerHTML = options;
      if (prev && state.clubs.some((c) => String(c.id) === prev)) {
        el.value = prev;
      }
    }
  });
}

function renderClubs() {
  const grid = document.getElementById('clubs-grid');
  if (state.clubs.length === 0) {
    grid.innerHTML = `<div class="empty-state"><h3>暂无匹配的社团</h3><p>换个分类看看吧。</p></div>`;
    return;
  }
  grid.innerHTML = state.clubs
    .map((club) => {
      const pct = Math.min(100, Math.round((club.memberCount / club.maxCapacity) * 100));
      return `
        <article class="card">
          <div class="card-media">
            <img src="${escapeHtml(club.coverImage)}" alt="${escapeHtml(club.name)}" loading="lazy" />
            <span class="card-tag">${escapeHtml(club.category)}</span>
          </div>
          <div class="card-body">
            <div class="card-eyebrow">社长 · ${escapeHtml(club.presidentName)}</div>
            <h3 class="card-title">${escapeHtml(club.name)}</h3>
            <p class="card-desc">${escapeHtml(club.description)}</p>
            <div class="card-meta">
              <div class="meta-line">📍 ${escapeHtml(club.location)}</div>
            </div>
            <div class="capacity-box">
              <div class="capacity-labels">
                <span>社团成员</span>
                <strong>${club.memberCount} / ${club.maxCapacity}</strong>
              </div>
              <div class="progress"><div class="progress-bar" style="width:${pct}%"></div></div>
            </div>
            <div class="card-foot">
              <div class="club-card-actions">
                <button type="button" class="btn btn-outline btn-sm" data-filter-club="${escapeHtml(club.category)}">
                  看同类活动
                </button>
                <button type="button" class="btn btn-primary btn-sm" data-apply-club="${club.id}" data-apply-cat="${escapeHtml(club.category)}">
                  申请办活动
                </button>
              </div>
            </div>
          </div>
        </article>
      `;
    })
    .join('');

  grid.querySelectorAll('[data-filter-club]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.activityCategory = btn.dataset.filterClub;
      state.activityQuery = '';
      document.getElementById('search-input').value = '';
      syncFilterPills('#activity-filters', state.activityCategory);
      switchView('activities');
      loadActivities();
    });
  });

  grid.querySelectorAll('[data-apply-club]').forEach((btn) => {
    btn.addEventListener('click', () => {
      switchView('apply');
      const sel = document.getElementById('apply-club-id');
      const cat = document.getElementById('apply-category');
      if (sel) sel.value = btn.dataset.applyClub;
      if (cat && btn.dataset.applyCat) cat.value = btn.dataset.applyCat;
    });
  });
}

async function loadActivities() {
  const params = new URLSearchParams();
  if (state.activityCategory && state.activityCategory !== '全部') {
    params.set('category', state.activityCategory);
  }
  if (state.activityQuery.trim()) {
    params.set('q', state.activityQuery.trim());
  }
  const list = await api(`/api/activities?${params.toString()}`);
  state.activities = list;
  renderScheduleStrip();
  renderActivities();
}

function renderScheduleStrip() {
  const strip = document.getElementById('schedule-strip');
  if (!strip) return;
  if (!state.user) {
    strip.classList.add('hidden');
    return;
  }
  const booked = state.activities.filter((a) => a.myBookingStatus === 'confirmed');
  strip.classList.remove('hidden');
  if (booked.length === 0) {
    strip.innerHTML = `
      <div class="schedule-strip-title">🗓️ 我的已约日程（0 场）</div>
      <div class="schedule-chips"><span style="font-size:13px;color:var(--ink-muted)">当前暂无冲突时段，可自由选择活动大厅中的场次。</span></div>
      <button type="button" class="btn btn-outline btn-sm" id="btn-strip-apply">我要申请新活动</button>
    `;
  } else {
    strip.innerHTML = `
      <div class="schedule-strip-title">🗓️ 我的已约日程（${booked.length} 场 · 自动避开冲突时段）</div>
      <div class="schedule-chips">
        ${booked
          .map(
            (a) =>
              `<span class="schedule-chip">${escapeHtml(a.startTime.slice(5))}–${escapeHtml(a.endTime.slice(-5))} · ${escapeHtml(a.title)}</span>`,
          )
          .join('')}
      </div>
      <button type="button" class="btn btn-outline btn-sm" id="btn-strip-bookings">管理日程</button>
    `;
  }
  const goApply = document.getElementById('btn-strip-apply');
  if (goApply) goApply.addEventListener('click', () => switchView('apply'));
  const goBookings = document.getElementById('btn-strip-bookings');
  if (goBookings) goBookings.addEventListener('click', () => switchView('bookings'));
}

function renderActivities() {
  const grid = document.getElementById('activities-grid');
  let items = [...state.activities];
  if (state.hideConflict) {
    items = items.filter((a) => !a.conflictBooking);
  }
  if (state.onlyAvailable) {
    items = items.filter((a) => a.remaining > 0 || a.myBookingStatus === 'confirmed');
  }

  if (items.length === 0) {
    grid.innerHTML = `
      <div class="empty-state">
        <h3>没有找到符合条件的活动</h3>
        <p>试试清空搜索关键词、取消冲突过滤，或去「申请活动」发起一场新活动。</p>
        <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap">
          <button type="button" class="btn btn-outline btn-sm" id="btn-reset-search">重置筛选</button>
          <button type="button" class="btn btn-primary btn-sm" id="btn-empty-apply">申请新活动</button>
        </div>
      </div>
    `;
    document.getElementById('btn-reset-search').addEventListener('click', () => {
      state.activityCategory = '全部';
      state.activityQuery = '';
      state.hideConflict = false;
      state.onlyAvailable = false;
      document.getElementById('search-input').value = '';
      document.getElementById('toggle-hide-conflict').checked = false;
      document.getElementById('toggle-only-available').checked = false;
      syncFilterPills('#activity-filters', '全部');
      loadActivities();
    });
    document.getElementById('btn-empty-apply').addEventListener('click', () => switchView('apply'));
    return;
  }

  grid.innerHTML = items
    .map((act) => {
      const pct = Math.min(100, Math.round((act.bookedCount / act.capacity) * 100));
      const isFull = act.remaining <= 0;
      const isLow = !isFull && act.remaining <= 5;
      const barClass = isFull ? 'full' : isLow ? 'low' : '';
      const isBooked = act.myBookingStatus === 'confirmed';
      const hasConflict = Boolean(act.conflictBooking) && !isBooked;

      let actionBtn = '';
      if (isBooked) {
        actionBtn = `<button type="button" class="btn btn-danger-soft btn-sm" data-cancel-id="${act.myBookingId}">已预约 · 取消</button>`;
      } else if (hasConflict) {
        actionBtn = `<button type="button" class="btn btn-outline btn-sm" data-conflict-id="${act.id}">时段冲突</button>`;
      } else if (isFull) {
        actionBtn = `<button type="button" class="btn btn-outline btn-sm" disabled>名额已满</button>`;
      } else {
        actionBtn = `<button type="button" class="btn btn-primary btn-sm" data-book-id="${act.id}">立即预约</button>`;
      }

      return `
        <article class="card">
          <div class="card-media">
            <img src="${escapeHtml(act.coverImage)}" alt="${escapeHtml(act.title)}" loading="lazy" />
            <span class="card-tag">${escapeHtml(act.category)}</span>
          </div>
          <div class="card-body">
            <div class="card-eyebrow">${escapeHtml(act.clubName)} · 负责人 ${escapeHtml(act.organizerName || act.clubPresident)}</div>
            <h3 class="card-title">${escapeHtml(act.title)}</h3>
            <p class="card-desc">${escapeHtml(act.description)}</p>
            <div class="card-meta">
              <div class="meta-line">🕒 ${escapeHtml(act.startTime)} - ${escapeHtml(act.endTime.slice(-5))}</div>
              <div class="meta-line">📍 ${escapeHtml(act.location)}</div>
            </div>
            <div class="card-facts">
              <div class="fact-line"><strong>🎒 携带：</strong><span>${escapeHtml(act.requiredItems || '按现场通知准备，无特殊物品要求')}</span></div>
              <div class="fact-line"><strong>💰 预算：</strong><span>${act.budgetAmount > 0 ? `校方核准 ¥${act.budgetAmount}（${escapeHtml(act.budgetDetail || '社团物资补给')}）` : '无需额外经费（¥0）'}</span></div>
            </div>
            ${
              hasConflict
                ? `<div class="conflict-banner">⚠ 与你已预约的「${escapeHtml(act.conflictBooking.activityTitle)}」（${escapeHtml(act.conflictBooking.startTime.slice(5))}–${escapeHtml(act.conflictBooking.endTime.slice(-5))}）时间冲突</div>`
                : ''
            }
            <div class="capacity-box">
              <div class="capacity-labels">
                <span>已预约 ${act.bookedCount} / ${act.capacity}</span>
                <strong class="${barClass}">${isFull ? '已报满' : `剩余 ${act.remaining} 席`}</strong>
              </div>
              <div class="progress">
                <div class="progress-bar ${barClass}" style="width:${pct}%"></div>
              </div>
            </div>
            <div class="card-foot">
              <button type="button" class="btn btn-outline btn-sm" data-detail-id="${act.id}">查看详情</button>
              <div class="card-actions">
                ${actionBtn}
              </div>
            </div>
          </div>
        </article>
      `;
    })
    .join('');

  grid.querySelectorAll('[data-detail-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const act = state.activities.find((a) => a.id === Number(btn.dataset.detailId));
      if (act) openDetailModal(act);
    });
  });

  grid.querySelectorAll('[data-book-id]').forEach((btn) => {
    btn.addEventListener('click', () => openBookingModalById(Number(btn.dataset.bookId)));
  });

  grid.querySelectorAll('[data-conflict-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const act = state.activities.find((a) => a.id === Number(btn.dataset.conflictId));
      if (act?.conflictBooking) {
        showToast(
          `时间冲突：与已约活动「${act.conflictBooking.activityTitle}」时段重叠，请先取消冲突场次后再预约`,
          'error',
        );
      }
    });
  });

  grid.querySelectorAll('[data-cancel-id]').forEach((btn) => {
    btn.addEventListener('click', () => handleCancelBooking(Number(btn.dataset.cancelId)));
  });
}

function openBookingModalById(activityId) {
  if (!state.user) {
    showToast('请先登录学生账号后再预约', 'error');
    openAuthModal('login');
    return;
  }
  const act = state.activities.find((a) => a.id === activityId);
  if (!act) return;
  if (act.conflictBooking) {
    showToast(
      `时间冲突：你已预约「${act.conflictBooking.activityTitle}」（${act.conflictBooking.startTime}）`,
      'error',
    );
    return;
  }
  state.pendingBookingActivity = act;
  document.getElementById('booking-modal-subtitle').textContent = `${act.title} · ${act.startTime} - ${act.endTime.slice(-5)} · ${act.location}`;
  const itemsEl = document.getElementById('booking-modal-items');
  if (act.requiredItems) {
    itemsEl.innerHTML = `<strong>🎒 行前携带提醒：</strong>${escapeHtml(act.requiredItems)}`;
    itemsEl.classList.remove('hidden');
  } else {
    itemsEl.classList.add('hidden');
  }
  document.getElementById('booking-note').value = '';
  document.getElementById('booking-modal').classList.remove('hidden');
}

function openDetailModal(act) {
  const isBooked = act.myBookingStatus === 'confirmed';
  const isFull = act.remaining <= 0;
  const hasConflict = Boolean(act.conflictBooking) && !isBooked;
  const body = document.getElementById('detail-modal-body');

  body.innerHTML = `
    <img src="${escapeHtml(act.coverImage)}" alt="${escapeHtml(act.title)}" class="detail-hero" />
    <div class="card-eyebrow">${escapeHtml(act.clubName)} · ${escapeHtml(act.category)}</div>
    <h2 id="detail-modal-title" class="modal-title" style="margin-bottom:8px">${escapeHtml(act.title)}</h2>
    <p style="margin:0 0 12px;color:var(--ink-muted);font-size:14px">${escapeHtml(act.description)}</p>

    <div class="detail-meta-grid">
      <div class="detail-box"><small>活动时间</small><strong>${escapeHtml(act.startTime)} - ${escapeHtml(act.endTime.slice(-5))}</strong></div>
      <div class="detail-box"><small>活动地点</small><strong>${escapeHtml(act.location)}</strong></div>
      <div class="detail-box"><small>负责人</small><strong>${escapeHtml(act.organizerName || act.clubPresident)}</strong></div>
      <div class="detail-box"><small>剩余席位</small><strong>${act.remaining} / ${act.capacity} 席</strong></div>
    </div>

    <div class="detail-section">
      <strong>🎒 需携带物品与物资准备</strong>
      <div>${escapeHtml(act.requiredItems || '按现场安排参与即可，无额外自带物品要求。')}</div>
    </div>

    <div class="detail-section">
      <strong>💰 申请与核准经费预算</strong>
      <div>${act.budgetAmount > 0 ? `¥${act.budgetAmount} 元 — ${escapeHtml(act.budgetDetail || '用于活动物资与现场保障')}` : '本场活动无需额外经费支持（¥0）'}</div>
    </div>

    ${
      hasConflict
        ? `<div class="conflict-banner">⚠ 日程冲突提醒：该活动与您已预约的「${escapeHtml(act.conflictBooking.activityTitle)}」（${escapeHtml(act.conflictBooking.startTime)} - ${escapeHtml(act.conflictBooking.endTime.slice(-5))}）时间重叠，不可同时预约。</div>`
        : ''
    }

    <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:16px">
      ${
        isBooked
          ? `<button type="button" class="btn btn-danger-soft" id="detail-cancel-btn">取消预约</button>`
          : hasConflict
            ? `<button type="button" class="btn btn-outline" disabled>时段冲突不可预约</button>`
            : isFull
              ? `<button type="button" class="btn btn-outline" disabled>名额已满</button>`
              : `<button type="button" class="btn btn-primary" id="detail-book-btn">立即预约占座</button>`
      }
    </div>
  `;

  const bookBtn = document.getElementById('detail-book-btn');
  if (bookBtn) {
    bookBtn.addEventListener('click', () => {
      document.getElementById('detail-modal').classList.add('hidden');
      openBookingModalById(act.id);
    });
  }
  const cancelBtn = document.getElementById('detail-cancel-btn');
  if (cancelBtn) {
    cancelBtn.addEventListener('click', async () => {
      document.getElementById('detail-modal').classList.add('hidden');
      await handleCancelBooking(act.myBookingId);
    });
  }

  document.getElementById('detail-modal').classList.remove('hidden');
}

async function handleCancelBooking(bookingId) {
  try {
    await api(`/api/bookings/${bookingId}/cancel`, { method: 'POST' });
    showToast('已取消预约并释放名额', 'success');
    await Promise.all([loadActivities(), loadBookings(), loadStats()]);
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function handleRebook(activityId) {
  try {
    await api('/api/bookings', {
      method: 'POST',
      body: JSON.stringify({ activityId, note: '重新预约' }),
    });
    showToast('重新预约成功！', 'success');
    await Promise.all([loadActivities(), loadBookings(), loadStats()]);
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function loadBookings() {
  const container = document.getElementById('bookings-container');
  if (!state.user) {
    container.innerHTML = `
      <div class="empty-state">
        <h3>登录后查看你的预约与个人日程</h3>
        <p>系统会自动按时间整理已预约场次，显示需携带物品提醒，并阻止时段冲突的重复报名。</p>
        <button type="button" class="btn btn-primary" id="btn-booking-login">立即登录</button>
      </div>
    `;
    document.getElementById('btn-booking-login').addEventListener('click', () => openAuthModal('login'));
    return;
  }

  const list = await api('/api/bookings/me');
  state.bookings = list;
  if (list.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <h3>暂时还没有预约记录</h3>
        <p>去活动大厅挑一场感兴趣的社团活动，或者自己发起活动申请吧。</p>
        <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap">
          <button type="button" class="btn btn-primary" id="btn-go-activities">浏览活动大厅</button>
          <button type="button" class="btn btn-outline" id="btn-go-apply">申请举办活动</button>
        </div>
      </div>
    `;
    document.getElementById('btn-go-activities').addEventListener('click', () => switchView('activities'));
    document.getElementById('btn-go-apply').addEventListener('click', () => switchView('apply'));
    return;
  }

  container.innerHTML = `
    <div class="ticket-list">
      ${list
        .map((b) => {
          const isConfirmed = b.status === 'confirmed';
          return `
            <article class="ticket-card">
              <img src="${escapeHtml(b.activityCover)}" alt="${escapeHtml(b.activityTitle)}" class="ticket-thumb" />
              <div class="ticket-info">
                <div class="card-eyebrow">${escapeHtml(b.clubName)} · 负责人 ${escapeHtml(b.organizerName || '社团负责人')}</div>
                <h3>${escapeHtml(b.activityTitle)}</h3>
                <div class="venue-meta">
                  <span>🕒 ${escapeHtml(b.activityStartTime)} - ${escapeHtml(b.activityEndTime.slice(-5))}</span>
                  <span>📍 ${escapeHtml(b.activityLocation)}</span>
                  ${b.note ? `<span>📝 备注：${escapeHtml(b.note)}</span>` : ''}
                </div>
                ${
                  b.requiredItems
                    ? `<div class="panel-note" style="margin:6px 0 0;color:var(--accent-bright)">🎒 行前携带：${escapeHtml(b.requiredItems)}</div>`
                    : ''
                }
              </div>
              <div class="ticket-actions">
                <span class="status-badge status-${b.status}">${isConfirmed ? '已预约' : '已取消'}</span>
                ${
                  isConfirmed
                    ? `<button type="button" class="btn btn-danger-soft btn-sm" data-ticket-cancel="${b.id}">取消预约</button>`
                    : `<button type="button" class="btn btn-outline btn-sm" data-ticket-rebook="${b.activityId}">重新预约</button>`
                }
              </div>
            </article>
          `;
        })
        .join('')}
    </div>
  `;

  container.querySelectorAll('[data-ticket-cancel]').forEach((btn) => {
    btn.addEventListener('click', () => handleCancelBooking(Number(btn.dataset.ticketCancel)));
  });
  container.querySelectorAll('[data-ticket-rebook]').forEach((btn) => {
    btn.addEventListener('click', () => handleRebook(Number(btn.dataset.ticketRebook)));
  });
}

async function loadActivityApplications() {
  const list = await api('/api/activity-applications');
  state.applications = list;
  renderApplicationsList();
  renderAdminApplicationsList();
  const pendingCount = list.filter((a) => a.status === 'pending').length;
  const tabBadge = document.getElementById('tab-badge-apps');
  const adminBadge = document.getElementById('admin-apps-badge');
  if (tabBadge) tabBadge.textContent = `(${pendingCount})`;
  if (adminBadge) adminBadge.textContent = `${pendingCount} 条待审`;
}

function appStatusLabel(status) {
  if (status === 'approved') return '已批准上架';
  if (status === 'rejected') return '已驳回';
  return '待学校审批';
}

function renderApplicationsList() {
  const el = document.getElementById('applications-list');
  if (!el) return;

  const filtered =
    state.appStatusFilter === 'all'
      ? state.applications
      : state.applications.filter((a) => a.status === state.appStatusFilter);

  document.getElementById('apply-count-badge').textContent = `${filtered.length} 条申请`;

  if (filtered.length === 0) {
    el.innerHTML = `<div class="empty-state" style="padding:28px"><h3>暂无该状态的活动申请</h3><p>可以在左侧提交新的活动申请。</p></div>`;
    return;
  }

  el.innerHTML = filtered
    .map((app) => {
      const roleCls = app.applicantRole === 'club_leader' ? 'leader' : '';
      return `
        <div class="venue-item">
          <div class="venue-top">
            <div>
              <strong>${escapeHtml(app.title)}</strong>
              <div class="card-eyebrow" style="margin-bottom:0">
                ${escapeHtml(app.clubName)} · ${escapeHtml(app.category)}
                <span class="role-tag ${roleCls}">${escapeHtml(app.applicantName)}（${roleDisplayName(app.applicantRole)}）</span>
              </div>
            </div>
            <span class="status-badge status-${app.status}">${appStatusLabel(app.status)}</span>
          </div>
          <p style="margin:2px 0;font-size:13px;color:var(--ink-muted)">${escapeHtml(app.description)}</p>
          <div class="venue-meta">
            <span>🕒 ${escapeHtml(app.startTime)} - ${escapeHtml(app.endTime.slice(-5))}</span>
            <span>📍 ${escapeHtml(app.location)}</span>
            <span>👥 上限 ${app.capacity} 人</span>
            <span class="budget-tag">💰 申请资金 ¥${app.budgetAmount}</span>
          </div>
          <div class="card-facts" style="margin:4px 0 0">
            <div class="fact-line"><strong>🎒 携带物品：</strong><span>${escapeHtml(app.requiredItems)}</span></div>
            <div class="fact-line"><strong>📑 资金明细：</strong><span>${escapeHtml(app.budgetDetail || (app.budgetAmount > 0 ? '详见活动预算说明' : '无需经费'))}</span></div>
          </div>
          ${
            app.reviewNote
              ? `<div class="panel-note" style="margin:4px 0 0">校方审批意见：${escapeHtml(app.reviewNote)}${app.reviewerName ? `（${escapeHtml(app.reviewerName)}）` : ''}</div>`
              : ''
          }
        </div>
      `;
    })
    .join('');
}

function renderAdminApplicationsList() {
  const el = document.getElementById('admin-apps-list');
  if (!el) return;
  const pending = state.applications.filter((a) => a.status === 'pending');
  const history = state.applications.filter((a) => a.status !== 'pending');

  if (pending.length === 0 && history.length === 0) {
    el.innerHTML = `<div class="empty-state" style="padding:28px"><h3>暂无活动申请记录</h3></div>`;
    return;
  }

  const renderItem = (app, isPending) => {
    const roleCls = app.applicantRole === 'club_leader' ? 'leader' : '';
    return `
      <div class="venue-item">
        <div class="venue-top">
          <div>
            <strong>${escapeHtml(app.title)}</strong>
            <div class="card-eyebrow" style="margin-bottom:0">
              ${escapeHtml(app.clubName)} · ${escapeHtml(app.category)}
              <span class="role-tag ${roleCls}">申请人：${escapeHtml(app.applicantName)}（${roleDisplayName(app.applicantRole)}）</span>
            </div>
          </div>
          <span class="status-badge status-${app.status}">${appStatusLabel(app.status)}</span>
        </div>
        <p style="margin:2px 0;font-size:13px;color:var(--ink-muted)">${escapeHtml(app.description)}</p>
        <div class="venue-meta">
          <span>🕒 ${escapeHtml(app.startTime)} - ${escapeHtml(app.endTime.slice(-5))}</span>
          <span>📍 ${escapeHtml(app.location)}</span>
          <span>👥 上限 ${app.capacity} 人</span>
          <span class="budget-tag">💰 申请资金 ¥${app.budgetAmount}</span>
        </div>
        <div class="card-facts" style="margin:4px 0 0">
          <div class="fact-line"><strong>🎒 需携带物品：</strong><span>${escapeHtml(app.requiredItems)}</span></div>
          <div class="fact-line"><strong>📑 经费用途：</strong><span>${escapeHtml(app.budgetDetail || (app.budgetAmount > 0 ? '未另附明细' : '无需经费'))}</span></div>
        </div>
        ${
          isPending
            ? `<div class="review-box">
                <input type="text" class="review-note-input" id="app-review-note-${app.id}" placeholder="填写校方审批意见（选填，例如：经费与安全措施核准，准予上架）" />
                <div class="review-actions" style="margin-top:0">
                  <button type="button" class="btn btn-primary btn-sm" data-app-review="${app.id}" data-decision="approved">批准并上架活动大厅</button>
                  <button type="button" class="btn btn-danger-soft btn-sm" data-app-review="${app.id}" data-decision="rejected">驳回申请</button>
                </div>
              </div>`
            : `<div class="panel-note" style="margin:4px 0 0">审批意见：${escapeHtml(app.reviewNote)}${app.reviewerName ? `（${escapeHtml(app.reviewerName)}）` : ''}</div>`
        }
      </div>
    `;
  };

  let html = '';
  if (pending.length === 0) {
    html += `<div class="empty-state" style="padding:24px"><h3>当前没有待审批的活动申请</h3></div>`;
  } else {
    html += pending.map((a) => renderItem(a, true)).join('');
  }

  if (history.length > 0) {
    html += `<h4 style="margin:14px 0 4px;font-size:14px;color:var(--ink-muted)">近期已处理记录（${history.length} 条）</h4>`;
    html += history.slice(0, 6).map((a) => renderItem(a, false)).join('');
  }

  el.innerHTML = html;

  el.querySelectorAll('[data-app-review]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const appId = Number(btn.dataset.appReview);
      const decision = btn.dataset.decision;
      const noteInput = document.getElementById(`app-review-note-${appId}`);
      const reviewNote =
        noteInput?.value.trim() ||
        (decision === 'approved' ? '校团委审批通过，预算与物资核准上架' : '活动时间或资金预算需调整后再报');

      try {
        await api(`/api/activity-applications/${appId}/review`, {
          method: 'POST',
          body: JSON.stringify({ decision, reviewNote }),
        });
        showToast(decision === 'approved' ? '已批准！该活动已同步上架活动大厅' : '已驳回该活动申请', 'success');
        await Promise.all([loadActivityApplications(), loadActivities(), loadStats()]);
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  });
}

async function loadVenueRequests() {
  const list = await api('/api/venue-requests');
  state.venueRequests = list;
  renderVenueList('venues-list', false);
  renderVenueList('admin-venues-list', true);
  document.getElementById('venue-count-badge').textContent = `${list.length} 条记录`;
  const pendingCount = list.filter((r) => r.status === 'pending').length;
  const tabBadge = document.getElementById('tab-badge-venues');
  const adminBadge = document.getElementById('admin-venues-badge');
  if (tabBadge) tabBadge.textContent = `(${pendingCount})`;
  if (adminBadge) adminBadge.textContent = `${pendingCount} 条待审`;
}

function statusLabel(status) {
  if (status === 'approved') return '已通过';
  if (status === 'rejected') return '已驳回';
  return '待审批';
}

function renderVenueList(targetId, onlyAdminPending) {
  const el = document.getElementById(targetId);
  if (!el) return;
  const rows = onlyAdminPending
    ? state.venueRequests.filter((r) => r.status === 'pending')
    : state.venueRequests;

  if (rows.length === 0) {
    el.innerHTML = `<div class="empty-state" style="padding:28px"><h3>暂无${onlyAdminPending ? '待审批' : ''}场地申请</h3></div>`;
    return;
  }

  const isAdmin = state.user?.role === 'admin';
  el.innerHTML = rows
    .map(
      (r) => `
      <div class="venue-item">
        <div class="venue-top">
          <div>
            <strong>${escapeHtml(r.venueName)}</strong>
            <div class="card-eyebrow" style="margin-bottom:0">${escapeHtml(r.clubName)} · ${escapeHtml(r.purpose)}</div>
          </div>
          <span class="status-badge status-${r.status}">${statusLabel(r.status)}</span>
        </div>
        <div class="venue-meta">
          <span>📅 ${escapeHtml(r.bookingDate)}</span>
          <span>🕒 ${escapeHtml(r.startTime)} - ${escapeHtml(r.endTime)}</span>
          <span>👥 预计 ${r.expectedCount} 人</span>
          <span>申请人：${escapeHtml(r.applicantName)}</span>
        </div>
        ${r.reviewNote ? `<div class="panel-note" style="margin:4px 0 0">审批备注：${escapeHtml(r.reviewNote)}${r.reviewerName ? `（${escapeHtml(r.reviewerName)}）` : ''}</div>` : ''}
        ${
          isAdmin && r.status === 'pending' && onlyAdminPending
            ? `<div class="review-box">
                <input type="text" class="review-note-input" id="venue-review-note-${r.id}" placeholder="填写场地审批备注（选填）" />
                <div class="review-actions" style="margin-top:0">
                  <button type="button" class="btn btn-primary btn-sm" data-review-id="${r.id}" data-decision="approved">通过</button>
                  <button type="button" class="btn btn-danger-soft btn-sm" data-review-id="${r.id}" data-decision="rejected">驳回</button>
                </div>
              </div>`
            : ''
        }
      </div>
    `,
    )
    .join('');

  el.querySelectorAll('[data-review-id]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const reqId = btn.dataset.reviewId;
      const decision = btn.dataset.decision;
      const noteEl = document.getElementById(`venue-review-note-${reqId}`);
      const reviewNote =
        noteEl?.value.trim() ||
        (decision === 'approved' ? '排期无冲突，准予借用' : '该时段场地暂不开放');
      try {
        await api(`/api/venue-requests/${reqId}/review`, {
          method: 'POST',
          body: JSON.stringify({ decision, reviewNote }),
        });
        showToast(decision === 'approved' ? '已批准场地申请' : '已驳回申请', 'success');
        await Promise.all([loadVenueRequests(), loadStats()]);
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  });
}

function syncFilterPills(selector, activeCategory) {
  document.querySelectorAll(`${selector} .pill`).forEach((p) => {
    p.classList.toggle('active', p.dataset.category === activeCategory);
  });
}

async function refreshAll() {
  await Promise.all([
    loadStats(),
    loadClubs(),
    loadActivities(),
    loadActivityApplications(),
    loadVenueRequests(),
  ]);
  if (state.view === 'bookings') await loadBookings();
}

function bindEvents() {
  document.getElementById('brand-home').addEventListener('click', (e) => {
    e.preventDefault();
    switchView('activities');
  });

  document.querySelectorAll('.nav-btn').forEach((btn) => {
    btn.addEventListener('click', () => switchView(btn.dataset.view));
  });

  document.querySelectorAll('#admin-subtabs .pill').forEach((btn) => {
    btn.addEventListener('click', () => switchAdminTab(btn.dataset.adminTab));
  });

  document.getElementById('hero-search-form').addEventListener('submit', (e) => {
    e.preventDefault();
    state.activityQuery = document.getElementById('search-input').value;
    loadActivities();
  });

  document.querySelectorAll('#activity-filters .pill').forEach((pill) => {
    pill.addEventListener('click', () => {
      state.activityCategory = pill.dataset.category;
      syncFilterPills('#activity-filters', state.activityCategory);
      loadActivities();
    });
  });

  document.getElementById('toggle-hide-conflict').addEventListener('change', (e) => {
    state.hideConflict = e.target.checked;
    renderActivities();
  });

  document.getElementById('toggle-only-available').addEventListener('change', (e) => {
    state.onlyAvailable = e.target.checked;
    renderActivities();
  });

  document.querySelectorAll('#club-filters .pill').forEach((pill) => {
    pill.addEventListener('click', () => {
      state.clubCategory = pill.dataset.category;
      syncFilterPills('#club-filters', state.clubCategory);
      loadClubs();
    });
  });

  document.querySelectorAll('#apply-status-filters .pill').forEach((pill) => {
    pill.addEventListener('click', () => {
      state.appStatusFilter = pill.dataset.appStatus;
      document.querySelectorAll('#apply-status-filters .pill').forEach((p) => {
        p.classList.toggle('active', p.dataset.appStatus === state.appStatusFilter);
      });
      renderApplicationsList();
    });
  });

  document.getElementById('btn-close-auth').addEventListener('click', closeAuthModal);
  document.getElementById('auth-modal').addEventListener('click', (e) => {
    if (e.target.id === 'auth-modal') closeAuthModal();
  });
  document.getElementById('tab-login').addEventListener('click', () => switchAuthTab('login'));
  document.getElementById('tab-register').addEventListener('click', () => switchAuthTab('register'));

  document.getElementById('fill-student').addEventListener('click', () => {
    document.getElementById('login-student-id').value = '20260001';
    document.getElementById('login-password').value = '123456';
  });
  document.getElementById('fill-leader').addEventListener('click', () => {
    document.getElementById('login-student-id').value = 'leader01';
    document.getElementById('login-password').value = '123456';
  });
  document.getElementById('fill-admin').addEventListener('click', () => {
    document.getElementById('login-student-id').value = 'admin01';
    document.getElementById('login-password').value = 'admin123';
  });

  document.getElementById('login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const res = await api('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          studentId: document.getElementById('login-student-id').value,
          password: document.getElementById('login-password').value,
        }),
      });
      setAuth(res.token, res.user);
      closeAuthModal();
      showToast(`欢迎回来，${res.user.name}！`, 'success');
      await refreshAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  document.getElementById('register-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const res = await api('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          studentId: document.getElementById('reg-student-id').value,
          name: document.getElementById('reg-name').value,
          department: document.getElementById('reg-department').value,
          password: document.getElementById('reg-password').value,
        }),
      });
      setAuth(res.token, res.user);
      closeAuthModal();
      showToast(`注册成功，欢迎你 ${res.user.name}！`, 'success');
      await refreshAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  document.getElementById('btn-close-booking').addEventListener('click', () => {
    document.getElementById('booking-modal').classList.add('hidden');
  });
  document.getElementById('booking-modal').addEventListener('click', (e) => {
    if (e.target.id === 'booking-modal') document.getElementById('booking-modal').classList.add('hidden');
  });

  document.getElementById('btn-close-detail').addEventListener('click', () => {
    document.getElementById('detail-modal').classList.add('hidden');
  });
  document.getElementById('detail-modal').addEventListener('click', (e) => {
    if (e.target.id === 'detail-modal') document.getElementById('detail-modal').classList.add('hidden');
  });

  document.getElementById('booking-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!state.pendingBookingActivity) return;
    try {
      await api('/api/bookings', {
        method: 'POST',
        body: JSON.stringify({
          activityId: state.pendingBookingActivity.id,
          note: document.getElementById('booking-note').value,
        }),
      });
      document.getElementById('booking-modal').classList.add('hidden');
      showToast('预约成功！已为你锁定名额', 'success');
      await Promise.all([loadActivities(), loadStats()]);
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  document.getElementById('apply-activity-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!state.user) {
      showToast('请先登录学生或社团负责人账号后再提交活动申请', 'error');
      openAuthModal('login');
      return;
    }
    const dateVal = document.getElementById('apply-date').value;
    const startVal = document.getElementById('apply-start-time').value;
    const endVal = document.getElementById('apply-end-time').value;
    const budgetAmount = Number(document.getElementById('apply-budget').value || 0);
    const budgetDetail = document.getElementById('apply-budget-detail').value.trim();

    try {
      await api('/api/activity-applications', {
        method: 'POST',
        body: JSON.stringify({
          clubId: Number(document.getElementById('apply-club-id').value),
          title: document.getElementById('apply-title').value,
          category: document.getElementById('apply-category').value,
          capacity: Number(document.getElementById('apply-capacity').value),
          location: document.getElementById('apply-location').value,
          startTime: `${dateVal} ${startVal}`,
          endTime: `${dateVal} ${endVal}`,
          coverImage: document.getElementById('apply-cover').value,
          requiredItems: document.getElementById('apply-items').value,
          budgetAmount,
          budgetDetail: budgetAmount === 0 && !budgetDetail ? '无需额外经费' : budgetDetail,
          description: document.getElementById('apply-desc').value,
        }),
      });
      document.getElementById('apply-title').value = '';
      document.getElementById('apply-items').value = '';
      document.getElementById('apply-budget-detail').value = '';
      document.getElementById('apply-desc').value = '';
      showToast('活动申请已提交！等待学校管理员审批后自动上架活动大厅', 'success');
      await Promise.all([loadActivityApplications(), loadStats()]);
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  document.getElementById('venue-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!state.user) {
      showToast('请先登录后再提交场地申请', 'error');
      openAuthModal('login');
      return;
    }
    try {
      await api('/api/venue-requests', {
        method: 'POST',
        body: JSON.stringify({
          clubId: Number(document.getElementById('venue-club-id').value),
          venueName: document.getElementById('venue-name').value,
          purpose: document.getElementById('venue-purpose').value,
          bookingDate: document.getElementById('venue-date').value,
          startTime: document.getElementById('venue-start').value,
          endTime: document.getElementById('venue-end').value,
          expectedCount: Number(document.getElementById('venue-count').value),
        }),
      });
      document.getElementById('venue-purpose').value = '';
      showToast('场地申请已提交，等待管理员审批', 'success');
      await Promise.all([loadVenueRequests(), loadStats()]);
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  document.getElementById('activity-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api('/api/activities', {
        method: 'POST',
        body: JSON.stringify({
          clubId: Number(document.getElementById('act-club-id').value),
          title: document.getElementById('act-title').value,
          category: document.getElementById('act-category').value,
          capacity: Number(document.getElementById('act-capacity').value),
          location: document.getElementById('act-location').value,
          startTime: document.getElementById('act-start').value,
          endTime: document.getElementById('act-end').value,
          coverImage: document.getElementById('act-cover').value,
          requiredItems: document.getElementById('act-items').value,
          budgetAmount: Number(document.getElementById('act-budget').value || 0),
          budgetDetail: document.getElementById('act-budget-detail').value,
          description: document.getElementById('act-desc').value,
        }),
      });
      document.getElementById('act-title').value = '';
      document.getElementById('act-items').value = '';
      document.getElementById('act-budget-detail').value = '';
      document.getElementById('act-desc').value = '';
      showToast('新活动已直发到活动大厅！', 'success');
      await Promise.all([loadActivities(), loadStats()]);
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
}

async function bootstrap() {
  bindEvents();
  if (state.token) {
    try {
      const profile = await api('/api/auth/me');
      state.user = profile;
    } catch {
      state.token = '';
      localStorage.removeItem('clubhub_token');
    }
  }
  renderAuthArea();
  await refreshAll();
}

bootstrap();
