const state = {
  token: localStorage.getItem('clubhub_token') || '',
  user: null,
  view: 'activities',
  activityCategory: '全部',
  activityQuery: '',
  clubCategory: '全部',
  clubs: [],
  activities: [],
  bookings: [],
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
  }, 3000);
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
  if (state.user) {
    const roleLabel = state.user.role === 'admin' ? '管理员' : '学生';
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
      showToast('已退出登录', 'success');
      if (state.view === 'admin') switchView('activities');
      refreshAll();
    });
    adminBtn.classList.toggle('hidden', state.user.role !== 'admin');
  } else {
    actions.innerHTML = `<button type="button" class="btn btn-primary" id="btn-open-auth">登录 / 注册</button>`;
    document.getElementById('btn-open-auth').addEventListener('click', () => openAuthModal('login'));
    adminBtn.classList.add('hidden');
  }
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
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

async function loadStats() {
  const stats = await api('/api/stats');
  document.getElementById('stat-clubs').textContent = stats.clubCount;
  document.getElementById('stat-activities').textContent = stats.activityCount;
  document.getElementById('stat-bookings').textContent = stats.bookingCount;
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
  const vSel = document.getElementById('venue-club-id');
  const aSel = document.getElementById('act-club-id');
  if (vSel) vSel.innerHTML = options;
  if (aSel) aSel.innerHTML = options;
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
              <button type="button" class="btn btn-outline btn-sm btn-block" data-filter-club="${escapeHtml(club.category)}">
                查看同类活动
              </button>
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
  renderActivities();
}

function renderActivities() {
  const grid = document.getElementById('activities-grid');
  if (state.activities.length === 0) {
    grid.innerHTML = `
      <div class="empty-state">
        <h3>没有找到符合条件的活动</h3>
        <p>试试清空搜索关键词或切换到「全部」分类。</p>
        <button type="button" class="btn btn-outline btn-sm" id="btn-reset-search">重置筛选</button>
      </div>
    `;
    document.getElementById('btn-reset-search').addEventListener('click', () => {
      state.activityCategory = '全部';
      state.activityQuery = '';
      document.getElementById('search-input').value = '';
      syncFilterPills('#activity-filters', '全部');
      loadActivities();
    });
    return;
  }

  grid.innerHTML = state.activities
    .map((act) => {
      const pct = Math.min(100, Math.round((act.bookedCount / act.capacity) * 100));
      const isFull = act.remaining <= 0;
      const isLow = !isFull && act.remaining <= 5;
      const barClass = isFull ? 'full' : isLow ? 'low' : '';
      const isBooked = act.myBookingStatus === 'confirmed';

      let actionBtn = '';
      if (isBooked) {
        actionBtn = `<button type="button" class="btn btn-danger-soft btn-sm" data-cancel-id="${act.myBookingId}">已预约 · 取消</button>`;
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
            <div class="card-eyebrow">${escapeHtml(act.clubName)}</div>
            <h3 class="card-title">${escapeHtml(act.title)}</h3>
            <p class="card-desc">${escapeHtml(act.description)}</p>
            <div class="card-meta">
              <div class="meta-line">🕒 ${escapeHtml(act.startTime)} - ${escapeHtml(act.endTime.slice(-5))}</div>
              <div class="meta-line">📍 ${escapeHtml(act.location)}</div>
            </div>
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
              <span class="badge-subtle">${isBooked ? '✓ 已确认席位' : isLow ? '席位紧张' : '开放预约中'}</span>
              ${actionBtn}
            </div>
          </div>
        </article>
      `;
    })
    .join('');

  grid.querySelectorAll('[data-book-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!state.user) {
        showToast('请先登录学生账号后再预约', 'error');
        openAuthModal('login');
        return;
      }
      const act = state.activities.find((a) => a.id === Number(btn.dataset.bookId));
      if (!act) return;
      state.pendingBookingActivity = act;
      document.getElementById('booking-modal-subtitle').textContent = `${act.title} · ${act.startTime} · ${act.location}`;
      document.getElementById('booking-note').value = '';
      document.getElementById('booking-modal').classList.remove('hidden');
    });
  });

  grid.querySelectorAll('[data-cancel-id]').forEach((btn) => {
    btn.addEventListener('click', () => handleCancelBooking(Number(btn.dataset.cancelId)));
  });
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
        <h3>登录后查看你的预约记录</h3>
        <p>你可以随时查看已预约的活动时间、地点，或一键取消释放名额。</p>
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
        <p>去活动广场挑一场感兴趣的社团活动吧。</p>
        <button type="button" class="btn btn-primary" id="btn-go-activities">浏览活动广场</button>
      </div>
    `;
    document.getElementById('btn-go-activities').addEventListener('click', () => switchView('activities'));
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
                <div class="card-eyebrow">${escapeHtml(b.clubName)}</div>
                <h3>${escapeHtml(b.activityTitle)}</h3>
                <div class="venue-meta">
                  <span>🕒 ${escapeHtml(b.activityStartTime)}</span>
                  <span>📍 ${escapeHtml(b.activityLocation)}</span>
                  ${b.note ? `<span>备注：${escapeHtml(b.note)}</span>` : ''}
                </div>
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

async function loadVenueRequests() {
  const list = await api('/api/venue-requests');
  state.venueRequests = list;
  renderVenueList('venues-list', false);
  renderVenueList('admin-venues-list', true);
  document.getElementById('venue-count-badge').textContent = `${list.length} 条记录`;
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
          isAdmin && r.status === 'pending'
            ? `<div class="review-actions">
                <button type="button" class="btn btn-primary btn-sm" data-review-id="${r.id}" data-decision="approved">通过</button>
                <button type="button" class="btn btn-danger-soft btn-sm" data-review-id="${r.id}" data-decision="rejected">驳回</button>
              </div>`
            : ''
        }
      </div>
    `,
    )
    .join('');

  el.querySelectorAll('[data-review-id]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        await api(`/api/venue-requests/${btn.dataset.reviewId}/review`, {
          method: 'POST',
          body: JSON.stringify({
            decision: btn.dataset.decision,
            reviewNote: btn.dataset.decision === 'approved' ? '排期无冲突，准予借用' : '该时段场地暂不开放',
          }),
        });
        showToast(btn.dataset.decision === 'approved' ? '已批准场地申请' : '已驳回申请', 'success');
        await loadVenueRequests();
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
  await Promise.all([loadStats(), loadClubs(), loadActivities(), loadVenueRequests()]);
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

  document.querySelectorAll('#club-filters .pill').forEach((pill) => {
    pill.addEventListener('click', () => {
      state.clubCategory = pill.dataset.category;
      syncFilterPills('#club-filters', state.clubCategory);
      loadClubs();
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
      await loadVenueRequests();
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
          description: document.getElementById('act-desc').value,
        }),
      });
      document.getElementById('act-title').value = '';
      document.getElementById('act-desc').value = '';
      showToast('新活动已发布到活动广场！', 'success');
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
