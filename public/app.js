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
  leaderTierFilter: 'all',
  clubs: [],
  activities: [],
  bookings: [],
  leaderBookings: [],
  applications: [],
  venueRequests: [],
  pendingBookingActivity: null,
};

const ICONS = {
  clock: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`,
  pin: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>`,
  bag: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>`,
  wallet: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/></svg>`,
  calendar: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="4" rx="2"/><line x1="16" x2="16" y1="2" y2="6"/><line x1="8" x2="8" y1="2" y2="6"/><line x1="3" x2="21" y1="10" y2="10"/></svg>`,
  users: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
  alert: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>`,
  note: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>`,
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

function currentRole() {
  return state.user?.role || 'guest';
}

function roleDisplayName(role) {
  if (role === 'admin') return '学校管理员';
  if (role === 'club_leader') return '社团负责人';
  return '学生';
}

function categoryClass(cat) {
  if (cat === '学术科技') return 'cat-tech';
  if (cat === '志愿公益') return 'cat-volunteer';
  return 'cat-sports';
}

function allowedViewsForRole(role) {
  if (role === 'admin') return ['admin', 'activities'];
  if (role === 'club_leader') return ['leader-bookings', 'apply', 'activities'];
  return ['activities', 'clubs', 'bookings'];
}

function defaultViewForRole(role) {
  if (role === 'admin') return 'admin';
  if (role === 'club_leader') return 'leader-bookings';
  return 'activities';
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

function syncRoleWorkspace() {
  const role = currentRole();
  const subtitleEl = document.getElementById('brand-role-subtitle');
  const heroTitleEl = document.getElementById('hero-title');
  const heroSubEl = document.getElementById('hero-sub');
  const secTitleEl = document.getElementById('activities-section-title');
  const secDescEl = document.getElementById('activities-section-desc');
  const smartToggles = document.getElementById('activity-smart-toggles');

  document.querySelectorAll('#nav-links .nav-btn').forEach((btn) => {
    const roles = (btn.dataset.roles || '').split(',');
    btn.classList.toggle('hidden', !roles.includes(role));
  });

  if (role === 'club_leader') {
    subtitleEl.textContent = '负责人端 · 审报名与发活动';
    heroTitleEl.textContent = '全校已上架活动动态';
    heroSubEl.textContent = '只读查看各活动实时报名余量与筹备情况；可在「审核学生报名」或「发布活动」进行社团管理。';
    secTitleEl.textContent = '已上架活动 · 报名情况查看';
    secDescEl.textContent = '社团负责人仅用于审核学生报名、发布活动并查看情况，不能作为学生报名。';
    if (smartToggles) smartToggles.classList.add('hidden');
  } else if (role === 'admin') {
    subtitleEl.textContent = '校方管理端 · 审批中心';
    heroTitleEl.textContent = '全校已上架活动总览';
    heroSubEl.textContent = '所有上架活动均经过学校管理员审核物资与经费预算；请前往「学校审批台」处理待审活动。';
    secTitleEl.textContent = '全校已核准活动列表';
    secDescEl.textContent = '学校管理员仅负责审批社团活动与场地申请，此处为全校活动只读总览。';
    if (smartToggles) smartToggles.classList.add('hidden');
  } else {
    subtitleEl.textContent = '学生端 · 活动大厅';
    heroTitleEl.textContent = '高校社团活动大厅';
    heroSubEl.textContent = '选择心仪活动提交参加申请，由社团负责人确认通过；系统自动校验个人日程时间冲突。';
    secTitleEl.textContent = '开放报名活动';
    secDescEl.textContent = '所有场次均经学校审批上架；同时段活动自动互斥，不可重复报名。';
    if (smartToggles) smartToggles.classList.toggle('hidden', role !== 'student');
  }
}

function renderAuthArea() {
  const actions = document.getElementById('nav-actions');
  if (state.user) {
    const roleLabel = roleDisplayName(state.user.role);
    const roleClass =
      state.user.role === 'admin' ? 'role-admin' : state.user.role === 'club_leader' ? 'role-leader' : '';
    actions.innerHTML = `
      <div class="user-chip">
        <div class="user-chip-info">
          <strong>${escapeHtml(state.user.name)}</strong>
          <span class="${roleClass}">${roleLabel} · ${escapeHtml(state.user.studentId)}</span>
        </div>
        <button type="button" class="btn-logout" id="btn-logout">退出</button>
      </div>
    `;
    document.getElementById('btn-logout').addEventListener('click', () => {
      setAuth('', null);
      state.bookings = [];
      state.leaderBookings = [];
      state.hideConflict = false;
      state.onlyAvailable = false;
      showToast('已退出登录', 'success');
      switchView('activities');
      refreshAll();
    });
  } else {
    actions.innerHTML = `<button type="button" class="btn btn-primary" id="btn-open-auth">登录 / 切换身份</button>`;
    document.getElementById('btn-open-auth').addEventListener('click', () => openAuthModal('login'));
  }

  syncRoleWorkspace();
  const allowed = allowedViewsForRole(currentRole());
  if (!allowed.includes(state.view)) {
    switchView(defaultViewForRole(currentRole()));
  } else {
    updateActiveNavHighlight();
  }
}

function updateActiveNavHighlight() {
  const role = currentRole();
  document.querySelectorAll('#nav-links .nav-btn').forEach((btn) => {
    const roles = (btn.dataset.roles || '').split(',');
    const isVisible = roles.includes(role);
    btn.classList.toggle('active', isVisible && btn.dataset.view === state.view);
  });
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
  document.getElementById('auth-modal-title').textContent = isLogin ? '选择身份登录' : '注册学生账号';
}

function switchView(view) {
  const role = currentRole();
  const allowed = allowedViewsForRole(role);
  const targetView = allowed.includes(view) ? view : defaultViewForRole(role);

  state.view = targetView;
  updateActiveNavHighlight();

  document.querySelectorAll('.view').forEach((sec) => {
    sec.classList.toggle('active', sec.id === `view-${targetView}`);
  });

  if (targetView === 'bookings') loadBookings();
  if (targetView === 'leader-bookings') loadLeaderBookings();
  if (targetView === 'venues' || targetView === 'admin') loadVenueRequests();
  if (targetView === 'apply' || targetView === 'admin') loadActivityApplications();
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

  const leaderBookingBadge = document.getElementById('leader-booking-badge');
  if (leaderBookingBadge) {
    const cnt = stats.pendingBookingCount ?? 0;
    leaderBookingBadge.textContent = cnt;
    leaderBookingBadge.classList.toggle('hidden', cnt === 0);
  }

  const adminPending = (stats.pendingActivityCount ?? 0) + (stats.pendingVenueCount ?? 0);
  const adminBadge = document.getElementById('admin-pending-badge');
  if (adminBadge) {
    adminBadge.textContent = adminPending;
    adminBadge.classList.toggle('hidden', adminPending === 0);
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
  ['venue-club-id', 'apply-club-id'].forEach((id) => {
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
          <div class="card-top-row">
            <span class="cat-pill ${categoryClass(club.category)}">${escapeHtml(club.category)}</span>
            <span class="seat-pill">${club.memberCount} / ${club.maxCapacity} 人</span>
          </div>
          <div class="card-eyebrow">社长 · ${escapeHtml(club.presidentName)}</div>
          <h3 class="card-title">${escapeHtml(club.name)}</h3>
          <p class="card-desc">${escapeHtml(club.description)}</p>
          <div class="card-meta">
            <div class="meta-line">${ICONS.pin}<span>常规地点：${escapeHtml(club.location)}</span></div>
          </div>
          <div class="capacity-box">
            <div class="capacity-labels">
              <span>在册规模</span>
              <strong>${pct}% 满员度</strong>
            </div>
            <div class="progress"><div class="progress-bar" style="width:${pct}%"></div></div>
          </div>
          <div class="card-foot">
            <button type="button" class="btn btn-outline btn-sm btn-block" data-filter-club="${escapeHtml(club.category)}">查看该领域活动</button>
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
  const role = currentRole();

  if (role === 'guest') {
    strip.classList.add('hidden');
    return;
  }

  strip.classList.remove('hidden');

  if (role === 'club_leader') {
    strip.innerHTML = `
      <div class="schedule-strip-title">${ICONS.calendar}<span>社团负责人工作区：可在「审核学生报名」确认学生申请，或在「发布活动」报请学校审批</span></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button type="button" class="btn btn-outline btn-sm" id="btn-strip-leader-bookings">审核学生报名</button>
        <button type="button" class="btn btn-primary btn-sm" id="btn-strip-apply">发布新活动</button>
      </div>
    `;
    document.getElementById('btn-strip-leader-bookings').addEventListener('click', () => switchView('leader-bookings'));
    document.getElementById('btn-strip-apply').addEventListener('click', () => switchView('apply'));
    return;
  }

  if (role === 'admin') {
    strip.innerHTML = `
      <div class="schedule-strip-title">${ICONS.calendar}<span>学校管理员视图：当前仅展示全校已核准上架的活动总览</span></div>
      <button type="button" class="btn btn-primary btn-sm" id="btn-strip-admin">返回学校审批台</button>
    `;
    document.getElementById('btn-strip-admin').addEventListener('click', () => switchView('admin'));
    return;
  }

  const booked = state.activities.filter(
    (a) => a.myBookingStatus === 'confirmed' && a.myBookingApprovalStatus !== 'rejected',
  );
  if (booked.length === 0) {
    strip.innerHTML = `
      <div class="schedule-strip-title">${ICONS.calendar}<span>我的已占时段（0 场）</span></div>
      <div class="schedule-chips"><span style="font-size:13px;color:var(--ink-muted)">暂无已报名活动，可在下方大厅自由申请参加。</span></div>
      <button type="button" class="btn btn-outline btn-sm" id="btn-strip-bookings">我的活动</button>
    `;
  } else {
    strip.innerHTML = `
      <div class="schedule-strip-title">${ICONS.calendar}<span>我的已占时段（${booked.length} 场 · 自动检测时间冲突）</span></div>
      <div class="schedule-chips">
        ${booked
          .map(
            (a) =>
              `<span class="schedule-chip">${escapeHtml(a.startTime.slice(5))}–${escapeHtml(a.endTime.slice(-5))} · ${escapeHtml(a.title)}</span>`,
          )
          .join('')}
      </div>
      <button type="button" class="btn btn-outline btn-sm" id="btn-strip-bookings">查看审核进度</button>
    `;
  }
  const goBookings = document.getElementById('btn-strip-bookings');
  if (goBookings) goBookings.addEventListener('click', () => switchView('bookings'));
}

function renderActivities() {
  const grid = document.getElementById('activities-grid');
  const role = currentRole();
  const canAttend = role === 'guest' || role === 'student';

  let items = [...state.activities];
  if (role === 'student' && state.hideConflict) {
    items = items.filter((a) => !a.conflictBooking);
  }
  if (role === 'student' && state.onlyAvailable) {
    items = items.filter(
      (a) =>
        a.remaining > 0 ||
        (a.myBookingStatus === 'confirmed' && a.myBookingApprovalStatus !== 'rejected'),
    );
  }

  if (items.length === 0) {
    grid.innerHTML = `
      <div class="empty-state">
        <h3>没有找到符合条件的活动</h3>
        <p>试试清空搜索关键词或重置分类筛选条件。</p>
        <button type="button" class="btn btn-outline btn-sm" id="btn-reset-search">重置筛选</button>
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
    return;
  }

  grid.innerHTML = items
    .map((act) => {
      const pct = Math.min(100, Math.round((act.bookedCount / act.capacity) * 100));
      const isFull = act.remaining <= 0;
      const isLow = !isFull && act.remaining <= 5;
      const barClass = isFull ? 'full' : isLow ? 'low' : '';
      const isActiveBooking =
        role === 'student' && act.myBookingStatus === 'confirmed' && act.myBookingApprovalStatus !== 'rejected';
      const isApprovedBooking = isActiveBooking && act.myBookingApprovalStatus === 'approved';
      const isRejectedBooking = role === 'student' && act.myBookingStatus === 'confirmed' && act.myBookingApprovalStatus === 'rejected';
      const hasConflict = role === 'student' && Boolean(act.conflictBooking) && !isActiveBooking;

      let rightAction = '';
      if (!canAttend) {
        rightAction = `<span class="badge-subtle">${isFull ? '已报满' : `余 ${act.remaining} 席`}</span>`;
      } else if (isActiveBooking) {
        rightAction = `<button type="button" class="btn btn-danger-soft btn-sm" data-cancel-id="${act.myBookingId}">${
          isApprovedBooking ? '已通过 · 取消' : '待社团审核 · 取消'
        }</button>`;
      } else if (hasConflict) {
        rightAction = `<button type="button" class="btn btn-outline btn-sm" data-conflict-id="${act.id}">时段冲突</button>`;
      } else if (isFull) {
        rightAction = `<button type="button" class="btn btn-outline btn-sm" disabled>名额已满</button>`;
      } else if (isRejectedBooking) {
        rightAction = `<button type="button" class="btn btn-primary btn-sm" data-book-id="${act.id}">重新申请</button>`;
      } else {
        rightAction = `<button type="button" class="btn btn-primary btn-sm" data-book-id="${act.id}">申请参加</button>`;
      }

      return `
        <article class="card">
          <div class="card-top-row">
            <span class="cat-pill ${categoryClass(act.category)}">${escapeHtml(act.category)}</span>
            <span class="seat-pill ${barClass}">${isFull ? '已报满' : `余 ${act.remaining} / ${act.capacity} 席`}</span>
          </div>
          <div class="card-eyebrow">${escapeHtml(act.clubName)} · ${escapeHtml(act.organizerName || act.clubPresident)}</div>
          <h3 class="card-title">${escapeHtml(act.title)}</h3>
          <p class="card-desc">${escapeHtml(act.description)}</p>
          <div class="card-meta">
            <div class="meta-line">${ICONS.clock}<span>${escapeHtml(act.startTime)} – ${escapeHtml(act.endTime.slice(-5))}</span></div>
            <div class="meta-line">${ICONS.pin}<span>${escapeHtml(act.location)}</span></div>
          </div>
          <div class="card-facts">
            <div class="fact-line">${ICONS.bag}<span><strong>携带：</strong>${escapeHtml(act.requiredItems || '按现场安排即可')}</span></div>
            <div class="fact-line">${ICONS.wallet}<span><strong>经费：</strong>${act.budgetAmount > 0 ? `¥${act.budgetAmount}（${escapeHtml(act.budgetDetail || '活动补给')}）` : '无需额外经费'}</span></div>
            ${
              act.enableRoleScreening
                ? `<div class="fact-line" style="color:var(--primary)">${ICONS.users}<span><strong>参与方式：</strong>可选「上台演出（填问卷分级）」或「当观众（免问卷）」</span></div>`
                : ''
            }
          </div>
          ${
            hasConflict
              ? `<div class="conflict-banner">${ICONS.alert}<span>与已报活动「${escapeHtml(act.conflictBooking.activityTitle)}」（${escapeHtml(act.conflictBooking.startTime.slice(5))}–${escapeHtml(act.conflictBooking.endTime.slice(-5))}）冲突</span></div>`
              : ''
          }
          <div class="capacity-box">
            <div class="capacity-labels">
              <span>已申请 ${act.bookedCount} 人</span>
              <strong class="${barClass}">${pct}%</strong>
            </div>
            <div class="progress">
              <div class="progress-bar ${barClass}" style="width:${pct}%"></div>
            </div>
          </div>
          <div class="card-foot">
            <button type="button" class="btn btn-outline btn-sm" data-detail-id="${act.id}">查看详情</button>
            <div class="card-actions">
              ${rightAction}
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
          `时间冲突：与已申请活动「${act.conflictBooking.activityTitle}」时段重叠，请先取消冲突场次`,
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
    showToast('请先登录学生账号后再申请参加活动', 'error');
    openAuthModal('login');
    return;
  }
  if (state.user.role !== 'student') {
    showToast('仅学生账号可申请参加活动', 'error');
    return;
  }
  const act = state.activities.find((a) => a.id === activityId);
  if (!act) return;
  if (act.conflictBooking) {
    showToast(
      `时间冲突：你已申请「${act.conflictBooking.activityTitle}」（${act.conflictBooking.startTime}）`,
      'error',
    );
    return;
  }
  state.pendingBookingActivity = act;
  document.getElementById('booking-modal-subtitle').textContent = `${act.title} · ${act.startTime} - ${act.endTime.slice(-5)} · ${act.location}`;
  const itemsEl = document.getElementById('booking-modal-items');
  if (act.requiredItems) {
    itemsEl.innerHTML = `<strong>行前携带提醒：</strong>${escapeHtml(act.requiredItems)}`;
    itemsEl.classList.remove('hidden');
  } else {
    itemsEl.classList.add('hidden');
  }

  const roleSection = document.getElementById('booking-role-section');
  const screeningBox = document.getElementById('booking-screening-box');
  if (roleSection && screeningBox) {
    if (act.enableRoleScreening) {
      roleSection.classList.remove('hidden');
      const audienceRadio = document.querySelector('input[name="booking-role"][value="audience"]');
      if (audienceRadio) audienceRadio.checked = true;
      screeningBox.classList.add('hidden');

      const questions = act.screeningQuestions || [];
      screeningBox.innerHTML = `
        <div class="panel-note" style="margin:0 0 10px;font-size:12.5px;">
          请对社团负责人设置的每项要求打 <strong>✓（符合）</strong> 或 <strong>✕（不符合）</strong>（至少需符合 1 项才可报名上台演出）：
        </div>
        ${questions
          .map(
            (q, idx) => `
          <div class="screening-q-item" data-question="${escapeHtml(q)}">
            <span class="screening-q-title">${idx + 1}. ${escapeHtml(q)}</span>
            <div class="screening-q-options">
              <label class="screening-opt screening-opt-yes">
                <input type="radio" name="screening-q-${idx}" value="true" />
                <span class="mark-symbol">✓</span><span>符合</span>
              </label>
              <label class="screening-opt screening-opt-no">
                <input type="radio" name="screening-q-${idx}" value="false" checked />
                <span class="mark-symbol">✕</span><span>不符合</span>
              </label>
            </div>
          </div>
        `,
          )
          .join('')}
        <div id="booking-screening-warning" class="form-feedback is-error hidden" style="margin-top:8px;">
          当前所有条件均不符合，不可报名上台演出（可改选上方「当观众 / 凑人数」直接参加）。
        </div>
      `;
    } else {
      roleSection.classList.add('hidden');
      screeningBox.classList.add('hidden');
      screeningBox.innerHTML = '';
    }
  }

  document.getElementById('booking-note').value = '';
  syncBookingScreeningGuard();
  document.getElementById('booking-modal').classList.remove('hidden');
}

function syncBookingScreeningGuard() {
  const act = state.pendingBookingActivity;
  const confirmBtn = document.getElementById('btn-confirm-booking');
  const warningEl = document.getElementById('booking-screening-warning');
  if (!confirmBtn) return;

  if (!act || !act.enableRoleScreening) {
    confirmBtn.disabled = false;
    confirmBtn.textContent = '提交参加申请';
    if (warningEl) warningEl.classList.add('hidden');
    return;
  }

  const selectedRole = document.querySelector('input[name="booking-role"]:checked')?.value || 'audience';
  if (selectedRole !== 'performer') {
    confirmBtn.disabled = false;
    confirmBtn.textContent = '提交参加申请';
    if (warningEl) warningEl.classList.add('hidden');
    return;
  }

  const items = document.querySelectorAll('#booking-screening-box .screening-q-item');
  const anyMatched = Array.from(items).some((_, idx) => {
    return document.querySelector(`input[name="screening-q-${idx}"]:checked`)?.value === 'true';
  });

  const blocked = items.length > 0 && !anyMatched;
  confirmBtn.disabled = blocked;
  confirmBtn.textContent = blocked ? '条件均不符合，不可报名演出' : '提交参加申请';
  if (warningEl) warningEl.classList.toggle('hidden', !blocked);
}

function openDetailModal(act) {
  const role = currentRole();
  const canAttend = role === 'guest' || role === 'student';
  const isActiveBooking =
    role === 'student' && act.myBookingStatus === 'confirmed' && act.myBookingApprovalStatus !== 'rejected';
  const isFull = act.remaining <= 0;
  const hasConflict = role === 'student' && Boolean(act.conflictBooking) && !isActiveBooking;
  const body = document.getElementById('detail-modal-body');

  let actionHtml = '';
  if (!canAttend) {
    actionHtml = `<span class="badge-subtle">${role === 'admin' ? '审批角色只读视图' : '负责人只读视图'} · 已报 ${act.bookedCount}/${act.capacity} 人</span>`;
  } else if (isActiveBooking) {
    actionHtml = `<button type="button" class="btn btn-danger-soft" id="detail-cancel-btn">取消报名</button>`;
  } else if (hasConflict) {
    actionHtml = `<button type="button" class="btn btn-outline" disabled>时段冲突不可报名</button>`;
  } else if (isFull) {
    actionHtml = `<button type="button" class="btn btn-outline" disabled>名额已满</button>`;
  } else {
    actionHtml = `<button type="button" class="btn btn-primary" id="detail-book-btn">立即申请参加</button>`;
  }

  body.innerHTML = `
    <div style="margin-bottom:8px;padding-right:36px">
      <span class="cat-pill ${categoryClass(act.category)}">${escapeHtml(act.category)}</span>
    </div>
    <div class="card-eyebrow">${escapeHtml(act.clubName)}</div>
    <h2 id="detail-modal-title" class="modal-title" style="margin-bottom:8px">${escapeHtml(act.title)}</h2>
    <p style="margin:0 0 12px;color:var(--ink-muted);font-size:13.5px">${escapeHtml(act.description)}</p>

    <div class="detail-meta-grid">
      <div class="detail-box"><small>活动时间</small><strong>${escapeHtml(act.startTime)} – ${escapeHtml(act.endTime.slice(-5))}</strong></div>
      <div class="detail-box"><small>活动地点</small><strong>${escapeHtml(act.location)}</strong></div>
      <div class="detail-box"><small>负责人</small><strong>${escapeHtml(act.organizerName || act.clubPresident)}</strong></div>
      <div class="detail-box"><small>剩余席位</small><strong>${act.remaining} / ${act.capacity} 席</strong></div>
    </div>

    <div class="detail-section">
      <strong>需携带物品与物资准备</strong>
      <div>${escapeHtml(act.requiredItems || '按现场安排参与即可，无额外自带物品要求。')}</div>
    </div>

    <div class="detail-section">
      <strong>核准经费预算</strong>
      <div>${act.budgetAmount > 0 ? `¥${act.budgetAmount} 元 — ${escapeHtml(act.budgetDetail || '用于活动物资与现场保障')}` : '本场活动无需额外经费支持（¥0）'}</div>
    </div>

    ${
      hasConflict
        ? `<div class="conflict-banner">${ICONS.alert}<span>日程冲突提醒：该活动与您已报名的「${escapeHtml(act.conflictBooking.activityTitle)}」（${escapeHtml(act.conflictBooking.startTime)} – ${escapeHtml(act.conflictBooking.endTime.slice(-5))}）时间重叠，不可同时报名。</span></div>`
        : ''
    }

    <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:14px">
      ${actionHtml}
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
    showToast('已取消报名并释放名额', 'success');
    await Promise.all([loadActivities(), loadBookings(), loadStats()]);
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function handleRebook(activityId) {
  try {
    await api('/api/bookings', {
      method: 'POST',
      body: JSON.stringify({ activityId, note: '重新申请参加' }),
    });
    showToast('已重新提交参加申请！', 'success');
    await Promise.all([loadActivities(), loadBookings(), loadStats()]);
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function bookingStatusDisplay(b) {
  if (b.status === 'cancelled') return { cls: 'cancelled', text: '已取消' };
  if (b.approvalStatus === 'approved') return { cls: 'approved', text: '已通过 · 确认参加' };
  if (b.approvalStatus === 'rejected') return { cls: 'rejected', text: '未通过（社团驳回）' };
  return { cls: 'pending', text: '待社团负责人审核' };
}

async function loadBookings() {
  const container = document.getElementById('bookings-container');
  if (currentRole() !== 'student') {
    container.innerHTML = `
      <div class="empty-state">
        <h3>请登录学生账号查看我的活动</h3>
        <p>学生可在活动大厅申请参加活动，并在此跟踪社团负责人审核进度与行前携带物品。</p>
        <button type="button" class="btn btn-primary" id="btn-booking-login">学生账号登录</button>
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
        <h3>暂时还没有报名的活动</h3>
        <p>去活动大厅挑选感兴趣的校园社团活动参加吧。</p>
        <button type="button" class="btn btn-primary" id="btn-go-activities">浏览活动大厅</button>
      </div>
    `;
    document.getElementById('btn-go-activities').addEventListener('click', () => switchView('activities'));
    return;
  }

  container.innerHTML = `
    <div class="ticket-list">
      ${list
        .map((b) => {
          const st = bookingStatusDisplay(b);
          const canCancel = b.status === 'confirmed' && b.approvalStatus !== 'rejected';
          const datePart = (b.activityStartTime || '').slice(5, 10) || '待定';
          const timePart = `${(b.activityStartTime || '').slice(-5)}–${(b.activityEndTime || '').slice(-5)}`;
          return `
            <article class="ticket-card">
              <div class="ticket-date-block">
                <strong>${escapeHtml(datePart)}</strong>
                <span>${escapeHtml(timePart)}</span>
              </div>
              <div class="ticket-info">
                <div class="card-eyebrow">${escapeHtml(b.clubName)} · 负责人 ${escapeHtml(b.organizerName || '社团负责人')}</div>
                <h3>${escapeHtml(b.activityTitle)}</h3>
                <div class="venue-meta">
                  <span>${ICONS.pin} ${escapeHtml(b.activityLocation)}</span>
                  ${
                    b.participantRole === 'performer'
                      ? `<span class="tier-pill tier-performer">上台演出 / 表演</span>`
                      : b.participantRole === 'audience'
                        ? `<span class="tier-pill tier-audience">观众 / 凑人数（免问卷）</span>`
                        : ''
                  }
                  ${b.note ? `<span>${ICONS.note} 备注：${escapeHtml(b.note)}</span>` : ''}
                </div>
                ${
                  b.requiredItems
                    ? `<div class="fact-line" style="margin-top:8px;color:var(--primary)">${ICONS.bag}<span><strong>行前携带：</strong>${escapeHtml(b.requiredItems)}</span></div>`
                    : ''
                }
                ${
                  b.reviewNote
                    ? `<div class="panel-note" style="margin:6px 0 0">社团审核回复：${escapeHtml(b.reviewNote)}${b.reviewerName ? `（${escapeHtml(b.reviewerName)}）` : ''}</div>`
                    : ''
                }
              </div>
              <div class="ticket-actions">
                <span class="status-badge status-${st.cls}">${st.text}</span>
                ${
                  canCancel
                    ? `<button type="button" class="btn btn-danger-soft btn-sm" data-ticket-cancel="${b.id}">取消报名</button>`
                    : `<button type="button" class="btn btn-outline btn-sm" data-ticket-rebook="${b.activityId}">重新申请</button>`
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

async function loadLeaderBookings() {
  if (currentRole() !== 'club_leader') return;
  const list = await api('/api/bookings/manage');
  state.leaderBookings = list;
  renderLeaderBookingsList();
}

function renderLeaderBookingsList() {
  const el = document.getElementById('leader-bookings-list');
  if (!el) return;

  const pending = state.leaderBookings.filter((b) => (b.approvalStatus || 'pending') === 'pending');
  const history = state.leaderBookings.filter((b) => (b.approvalStatus || 'pending') !== 'pending');
  const countBadge = document.getElementById('leader-booking-count-badge');
  if (countBadge) countBadge.textContent = `${pending.length} 条待审核`;

  let html = '';
  if (pending.length === 0) {
    html += `<div class="empty-state" style="padding:28px"><h3>当前没有待审核的学生报名</h3><p>学生在活动大厅点击「申请参加」后，会出现在这里由您审核确认。</p></div>`;
  } else {
    html += pending
      .map(
        (b) => `
      <div class="venue-item">
        <div class="venue-top">
          <div>
            <strong>${escapeHtml(b.studentName)}（${escapeHtml(b.studentId)}）</strong>
            <div class="card-eyebrow" style="margin-bottom:0">${escapeHtml(b.clubName)} · 报名活动「${escapeHtml(b.activityTitle)}」</div>
          </div>
          <span class="status-badge status-pending">待社团审核</span>
        </div>
        <div class="venue-meta">
          <span>${ICONS.users} ${escapeHtml(b.department || '在校学生')}</span>
          <span>${ICONS.clock} ${escapeHtml(b.activityStartTime)} – ${escapeHtml(b.activityEndTime.slice(-5))}</span>
          <span>${ICONS.pin} ${escapeHtml(b.activityLocation)}</span>
          ${b.note ? `<span>${ICONS.note} 学生留言：${escapeHtml(b.note)}</span>` : ''}
        </div>
        <div class="review-box">
          <input type="text" class="review-note-input" id="booking-review-note-${b.id}" placeholder="填写审核回复（选填，例如：已确认名额，请准时携带物品到场）" />
          <div class="review-actions">
            <button type="button" class="btn btn-primary btn-sm" data-booking-review="${b.id}" data-decision="approved">通过报名</button>
            <button type="button" class="btn btn-danger-soft btn-sm" data-booking-review="${b.id}" data-decision="rejected">拒绝报名</button>
          </div>
        </div>
      </div>
    `,
      )
      .join('');
  }

  if (history.length > 0) {
    html += `<h4 style="margin:14px 0 4px;font-size:13.5px;color:var(--ink-muted)">近期已审核报名（${history.length} 条）</h4>`;
    html += history
      .slice(0, 8)
      .map(
        (b) => `
      <div class="venue-item">
        <div class="venue-top">
          <div>
            <strong>${escapeHtml(b.studentName)}（${escapeHtml(b.studentId)}）</strong>
            <div class="card-eyebrow" style="margin-bottom:0">${escapeHtml(b.clubName)} · ${escapeHtml(b.activityTitle)}</div>
          </div>
          <span class="status-badge status-${b.approvalStatus}">${b.approvalStatus === 'approved' ? '已通过' : '已拒绝'}</span>
        </div>
        ${b.reviewNote ? `<div class="panel-note" style="margin:2px 0 0">审核回复：${escapeHtml(b.reviewNote)}</div>` : ''}
      </div>
    `,
      )
      .join('');
  }

  el.innerHTML = html;

  el.querySelectorAll('[data-booking-review]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const bookingId = Number(btn.dataset.bookingReview);
      const decision = btn.dataset.decision;
      const noteEl = document.getElementById(`booking-review-note-${bookingId}`);
      const reviewNote =
        noteEl?.value.trim() ||
        (decision === 'approved' ? '社团负责人已确认名额，请按时参加' : '名额或参与条件暂不匹配');
      try {
        await api(`/api/bookings/${bookingId}/review`, {
          method: 'POST',
          body: JSON.stringify({ decision, reviewNote }),
        });
        showToast(decision === 'approved' ? '已通过该学生的参加申请' : '已拒绝并释放该名额', 'success');
        await Promise.all([loadLeaderBookings(), loadActivities(), loadStats()]);
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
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
  if (status === 'approved') return '已通过并上架';
  if (status === 'rejected') return '已驳回';
  return '待学校管理员审批';
}

function renderAppDetailsBlock(app) {
  return `
    <div class="venue-top">
      <div>
        <strong>${escapeHtml(app.title)}</strong>
        <div class="card-eyebrow" style="margin-bottom:0">
          ${escapeHtml(app.clubName)} · ${escapeHtml(app.category)}
          <span class="role-tag leader">申报人：${escapeHtml(app.applicantName)}</span>
        </div>
      </div>
      <span class="status-badge status-${app.status}">${appStatusLabel(app.status)}</span>
    </div>
    <p style="margin:2px 0;font-size:13px;color:var(--ink-muted)">${escapeHtml(app.description)}</p>
    <div class="venue-meta">
      <span>${ICONS.clock} ${escapeHtml(app.startTime)} – ${escapeHtml(app.endTime.slice(-5))}</span>
      <span>${ICONS.pin} ${escapeHtml(app.location)}</span>
      <span>${ICONS.users} 上限 ${app.capacity} 人</span>
      <span class="budget-tag">${ICONS.wallet} 申请资金 ¥${app.budgetAmount}</span>
    </div>
    <div class="card-facts" style="margin:4px 0 0">
      <div class="fact-line">${ICONS.bag}<span><strong>携带物品：</strong>${escapeHtml(app.requiredItems)}</span></div>
      <div class="fact-line">${ICONS.wallet}<span><strong>资金明细：</strong>${escapeHtml(app.budgetDetail || (app.budgetAmount > 0 ? '详见预算说明' : '无需经费'))}</span></div>
      ${
        app.enableRoleScreening
          ? `<div class="fact-line" style="color:var(--primary)">${ICONS.users}<span><strong>演出筛选问卷：</strong>${escapeHtml((app.screeningQuestions || []).join(' / '))}（观众免填）</span></div>`
          : ''
      }
    </div>
    ${
      app.reviewNote
        ? `<div class="panel-note" style="margin:4px 0 0;color:var(--primary)">学校审批意见：${escapeHtml(app.reviewNote)}${app.reviewerName ? `（${escapeHtml(app.reviewerName)}）` : ''}</div>`
        : ''
    }
  `;
}

function renderApplicationsList() {
  const el = document.getElementById('applications-list');
  if (!el) return;

  const filtered =
    state.appStatusFilter === 'all'
      ? state.applications
      : state.applications.filter((a) => a.status === state.appStatusFilter);

  document.getElementById('apply-count-badge').textContent = `(${filtered.length})`;

  if (filtered.length === 0) {
    el.innerHTML = `<div class="empty-state" style="padding:28px"><h3>暂无该状态的活动申请</h3><p>可以在左侧提交新的社团活动方案。</p></div>`;
    return;
  }

  el.innerHTML = filtered.map((app) => `<div class="venue-item">${renderAppDetailsBlock(app)}</div>`).join('');
}

function renderAdminApplicationsList() {
  const el = document.getElementById('admin-apps-list');
  if (!el) return;
  const pending = state.applications.filter((a) => a.status === 'pending');
  const history = state.applications.filter((a) => a.status !== 'pending');

  if (pending.length === 0 && history.length === 0) {
    el.innerHTML = `<div class="empty-state" style="padding:28px"><h3>暂无待审批的活动申请</h3></div>`;
    return;
  }

  let html = '';
  if (pending.length === 0) {
    html += `<div class="empty-state" style="padding:24px"><h3>当前没有待学校审批的活动申请</h3></div>`;
  } else {
    html += pending
      .map(
        (app) => `
      <div class="venue-item">
        ${renderAppDetailsBlock(app)}
        <div class="review-box">
          <input type="text" class="review-note-input" id="app-review-note-${app.id}" placeholder="填写校方审批意见（选填，例如：经费与携带物资核准，准予上架）" />
          <div class="review-actions">
            <button type="button" class="btn btn-primary btn-sm" data-app-review="${app.id}" data-decision="approved">批准并上架活动大厅</button>
            <button type="button" class="btn btn-danger-soft btn-sm" data-app-review="${app.id}" data-decision="rejected">驳回申请</button>
          </div>
        </div>
      </div>
    `,
      )
      .join('');
  }

  if (history.length > 0) {
    html += `<h4 style="margin:14px 0 4px;font-size:13.5px;color:var(--ink-muted)">近期已审批记录（${history.length} 条）</h4>`;
    html += history.slice(0, 6).map((a) => `<div class="venue-item">${renderAppDetailsBlock(a)}</div>`).join('');
  }

  el.innerHTML = html;

  el.querySelectorAll('[data-app-review]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const appId = Number(btn.dataset.appReview);
      const decision = btn.dataset.decision;
      const noteInput = document.getElementById(`app-review-note-${appId}`);
      const reviewNote =
        noteInput?.value.trim() ||
        (decision === 'approved' ? '学校管理员审批通过，预算与物资核准上架' : '活动方案或资金预算需调整后再报');

      try {
        await api(`/api/activity-applications/${appId}/review`, {
          method: 'POST',
          body: JSON.stringify({ decision, reviewNote }),
        });
        showToast(decision === 'approved' ? '审批通过！活动已上架活动大厅' : '已驳回该活动申请', 'success');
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
  const venueBadge = document.getElementById('venue-count-badge');
  if (venueBadge) venueBadge.textContent = `(${list.length})`;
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
          <span>${ICONS.calendar} ${escapeHtml(r.bookingDate)}</span>
          <span>${ICONS.clock} ${escapeHtml(r.startTime)} – ${escapeHtml(r.endTime)}</span>
          <span>${ICONS.users} 预计 ${r.expectedCount} 人</span>
          <span>申请人：${escapeHtml(r.applicantName)}</span>
        </div>
        ${r.reviewNote ? `<div class="panel-note" style="margin:4px 0 0">审批备注：${escapeHtml(r.reviewNote)}${r.reviewerName ? `（${escapeHtml(r.reviewerName)}）` : ''}</div>` : ''}
        ${
          isAdmin && r.status === 'pending' && onlyAdminPending
            ? `<div class="review-box">
                <input type="text" class="review-note-input" id="venue-review-note-${r.id}" placeholder="填写场地审批备注（选填）" />
                <div class="review-actions">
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
  const role = currentRole();
  const tasks = [loadStats(), loadClubs(), loadActivities()];
  if (role === 'club_leader') {
    tasks.push(loadLeaderBookings(), loadActivityApplications(), loadVenueRequests());
  }
  if (role === 'admin') {
    tasks.push(loadActivityApplications(), loadVenueRequests());
  }
  if (role === 'student' && state.view === 'bookings') {
    tasks.push(loadBookings());
  }
  await Promise.all(tasks);
}

function bindEvents() {
  document.getElementById('brand-home').addEventListener('click', (e) => {
    e.preventDefault();
    switchView(defaultViewForRole(currentRole()));
  });

  document.querySelectorAll('#nav-links .nav-btn').forEach((btn) => {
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
      showToast(`欢迎回来，${res.user.name}（${roleDisplayName(res.user.role)}）`, 'success');
      switchView(defaultViewForRole(res.user.role));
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
      switchView('activities');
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

  document.getElementById('booking-role-choices')?.addEventListener('change', (e) => {
    const target = e.target;
    if (target && target.name === 'booking-role') {
      const screeningBox = document.getElementById('booking-screening-box');
      if (screeningBox) {
        screeningBox.classList.toggle('hidden', target.value !== 'performer');
      }
      syncBookingScreeningGuard();
    }
  });

  document.getElementById('booking-screening-box')?.addEventListener('change', () => {
    syncBookingScreeningGuard();
  });

  document.getElementById('booking-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!state.pendingBookingActivity) return;
    const act = state.pendingBookingActivity;
    let participantRole = 'general';
    const screeningAnswers = [];

    if (act.enableRoleScreening) {
      const selectedRole = document.querySelector('input[name="booking-role"]:checked')?.value || 'audience';
      participantRole = selectedRole === 'performer' ? 'performer' : 'audience';
      if (participantRole === 'performer') {
        document.querySelectorAll('#booking-screening-box .screening-q-item').forEach((item, idx) => {
          const question = item.dataset.question || '';
          const val = document.querySelector(`input[name="screening-q-${idx}"]:checked`)?.value === 'true';
          if (question) screeningAnswers.push({ question, matched: val });
        });
        if (screeningAnswers.length > 0 && screeningAnswers.every((a) => !a.matched)) {
          syncBookingScreeningGuard();
          showToast('当前所有筛选条件均不符合，暂不可报名演出（可改选当观众）', 'error');
          return;
        }
      }
    }

    try {
      await api('/api/bookings', {
        method: 'POST',
        body: JSON.stringify({
          activityId: act.id,
          note: document.getElementById('booking-note').value,
          participantRole,
          screeningAnswers,
        }),
      });
      document.getElementById('booking-modal').classList.add('hidden');
      showToast('已提交参加申请，等待社团负责人审核', 'success');
      await Promise.all([loadActivities(), loadStats()]);
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  document.querySelectorAll('#leader-tier-filters .pill').forEach((pill) => {
    pill.addEventListener('click', () => {
      state.leaderTierFilter = pill.dataset.tier || 'all';
      document.querySelectorAll('#leader-tier-filters .pill').forEach((p) => {
        p.classList.toggle('active', p.dataset.tier === state.leaderTierFilter);
      });
      renderLeaderBookingsList();
    });
  });

  const applyFeedback = document.getElementById('apply-form-feedback');
  const budgetInput = document.getElementById('apply-budget');
  const budgetDetailInput = document.getElementById('apply-budget-detail');
  const budgetReqMark = document.getElementById('apply-budget-detail-req');
  const enableScreeningInput = document.getElementById('apply-enable-screening');
  const screeningFieldsEl = document.getElementById('apply-screening-fields');
  const screeningBuilderList = document.getElementById('screening-builder-list');
  const addScreeningBtn = document.getElementById('btn-add-screening-item');

  function getBuilderQuestions() {
    if (!screeningBuilderList) return [];
    return Array.from(screeningBuilderList.querySelectorAll('.screening-builder-input')).map((el) => el.value);
  }

  function renderScreeningBuilder(items) {
    if (!screeningBuilderList) return;
    const rows = items.length > 0 ? items : ['是否有舞蹈、声乐或器乐基础？', '是否有相关舞台演出/晚会经验？'];
    screeningBuilderList.innerHTML = rows
      .map(
        (val, idx) => `
      <div class="screening-builder-row">
        <span class="screening-builder-num">${idx + 1}.</span>
        <input type="text" class="screening-builder-input" maxlength="160" value="${escapeHtml(val)}" placeholder="例如：是否有舞蹈或声乐基础？" />
        ${
          rows.length > 1
            ? `<button type="button" class="screening-builder-remove" data-remove-idx="${idx}" title="删除此条" aria-label="删除此条">×</button>`
            : ''
        }
      </div>
    `,
      )
      .join('');

    screeningBuilderList.querySelectorAll('.screening-builder-remove').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.removeIdx);
        const current = getBuilderQuestions();
        current.splice(idx, 1);
        renderScreeningBuilder(current);
      });
    });
  }

  enableScreeningInput?.addEventListener('change', () => {
    const enabled = enableScreeningInput.checked;
    screeningFieldsEl?.classList.toggle('hidden', !enabled);
    if (enabled && screeningBuilderList && screeningBuilderList.children.length === 0) {
      renderScreeningBuilder(['是否有舞蹈、声乐或器乐基础？', '是否有相关舞台演出/晚会经验？']);
    }
  });

  addScreeningBtn?.addEventListener('click', () => {
    const current = getBuilderQuestions();
    if (current.length >= 10) {
      showToast('最多可添加 10 条筛选要求', 'error');
      return;
    }
    current.push('');
    renderScreeningBuilder(current);
    const inputs = screeningBuilderList?.querySelectorAll('.screening-builder-input');
    inputs?.[inputs.length - 1]?.focus();
  });

  function setApplyFeedback(message, type = 'error') {
    if (!applyFeedback) return;
    if (!message) {
      applyFeedback.textContent = '';
      applyFeedback.className = 'form-feedback hidden';
      return;
    }
    applyFeedback.textContent = message;
    applyFeedback.className = `form-feedback is-${type}`;
  }

  function syncBudgetRequirement() {
    const val = Number(budgetInput?.value || 0);
    const needDetail = Number.isFinite(val) && val > 0;
    if (budgetReqMark) budgetReqMark.classList.toggle('hidden', !needDetail);
    if (budgetDetailInput) budgetDetailInput.required = needDetail;
  }

  syncBudgetRequirement();
  budgetInput?.addEventListener('input', () => {
    syncBudgetRequirement();
    setApplyFeedback('');
  });

  const applyForm = document.getElementById('apply-activity-form');
  applyForm.addEventListener('input', () => setApplyFeedback(''));
  applyForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    setApplyFeedback('');

    if (currentRole() !== 'club_leader') {
      const msg = '仅社团负责人可提交活动发布方案（请先用 leader01 登录）';
      setApplyFeedback(msg, 'error');
      showToast(msg, 'error');
      return;
    }

    let clubId = Number(document.getElementById('apply-club-id').value);
    if (!clubId) {
      await loadClubs();
      clubId = Number(document.getElementById('apply-club-id').value);
    }
    if (!clubId) {
      const msg = '未获取到社团列表，请刷新页面后重试';
      setApplyFeedback(msg, 'error');
      showToast(msg, 'error');
      return;
    }

    const title = document.getElementById('apply-title').value.trim();
    const location = document.getElementById('apply-location').value.trim();
    const dateVal = document.getElementById('apply-date').value;
    const startVal = (document.getElementById('apply-start-time').value || '').slice(0, 5);
    const endVal = (document.getElementById('apply-end-time').value || '').slice(0, 5);
    const requiredItems = document.getElementById('apply-items').value.trim();
    const budgetAmount = Math.max(0, Math.round(Number(budgetInput.value || 0)));
    const budgetDetail = budgetDetailInput.value.trim();
    const description = document.getElementById('apply-desc').value.trim();
    const enableRoleScreening = Boolean(enableScreeningInput?.checked);
    const screeningQuestions = enableRoleScreening
      ? getBuilderQuestions()
          .map((s) => s.trim())
          .filter(Boolean)
      : [];

    if (!dateVal || !startVal || !endVal || startVal >= endVal) {
      const msg = '结束时间必须晚于开始时间，请检查活动时间段';
      setApplyFeedback(msg, 'error');
      showToast(msg, 'error');
      document.getElementById('apply-end-time')?.focus();
      return;
    }
    if (budgetAmount > 0 && !budgetDetail) {
      const msg = '申请资金大于 0 元时，请填写「资金用途明细」（不需要资金请将金额改为 0）';
      setApplyFeedback(msg, 'error');
      showToast(msg, 'error');
      budgetDetailInput?.focus();
      return;
    }
    if (enableRoleScreening && screeningQuestions.length === 0) {
      const msg = '已启用演出/表演身份筛选，请至少填写 1 条筛选要求';
      setApplyFeedback(msg, 'error');
      showToast(msg, 'error');
      screeningBuilderList?.querySelector('.screening-builder-input')?.focus();
      return;
    }

    const submitBtn = document.getElementById('btn-submit-apply');
    const originalText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = '提交中...';

    try {
      await api('/api/activity-applications', {
        method: 'POST',
        body: JSON.stringify({
          clubId,
          title,
          category: document.getElementById('apply-category').value,
          capacity: Number(document.getElementById('apply-capacity').value),
          location,
          startTime: `${dateVal} ${startVal}`,
          endTime: `${dateVal} ${endVal}`,
          requiredItems,
          budgetAmount,
          budgetDetail: budgetAmount === 0 && !budgetDetail ? '无需额外经费' : budgetDetail,
          description,
          enableRoleScreening,
          screeningQuestions,
        }),
      });
      document.getElementById('apply-title').value = '';
      document.getElementById('apply-items').value = '';
      budgetInput.value = '0';
      budgetDetailInput.value = '';
      document.getElementById('apply-desc').value = '';
      if (enableScreeningInput) enableScreeningInput.checked = false;
      screeningFieldsEl?.classList.add('hidden');
      if (screeningBuilderList) screeningBuilderList.innerHTML = '';
      syncBudgetRequirement();

      state.appStatusFilter = 'all';
      document.querySelectorAll('#apply-status-filters .pill').forEach((p) => {
        p.classList.toggle('active', p.dataset.appStatus === 'all');
      });
      document.querySelectorAll('#leader-apply-subtabs .pill').forEach((p) => {
        p.classList.toggle('active', p.dataset.leaderApplyTab === 'apps');
      });
      document.getElementById('leader-apply-pane-apps').classList.remove('hidden');
      document.getElementById('leader-apply-pane-venues').classList.add('hidden');

      setApplyFeedback('已提交给学校管理员审批，可在右侧「我的申报」查看进度！', 'success');
      showToast('活动与场地申请已提交！等待学校管理员审批', 'success');
      await Promise.all([loadActivityApplications(), loadVenueRequests(), loadStats()]);
    } catch (err) {
      setApplyFeedback(err.message, 'error');
      showToast(err.message, 'error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = originalText;
    }
  });

  document.querySelectorAll('#leader-apply-subtabs .pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tab = btn.dataset.leaderApplyTab;
      document.querySelectorAll('#leader-apply-subtabs .pill').forEach((p) => {
        p.classList.toggle('active', p.dataset.leaderApplyTab === tab);
      });
      document.getElementById('leader-apply-pane-apps').classList.toggle('hidden', tab !== 'apps');
      document.getElementById('leader-apply-pane-venues').classList.toggle('hidden', tab !== 'venues');
    });
  });

  document.getElementById('venue-form')?.addEventListener('submit', async (e) => {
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
      showToast('场地借用申请已提交，等待学校管理员审批', 'success');
      await Promise.all([loadVenueRequests(), loadStats()]);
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
  if (state.user) {
    switchView(defaultViewForRole(state.user.role));
  }
  await refreshAll();
}

bootstrap();
