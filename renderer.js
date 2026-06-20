const { ipcRenderer } = require('electron');

let appData = null;
let appSettings = null;
let selectedTaskId = null;
let editingTaskId = null;
let currentView = 'all';
let menuOpen = false;

function loadData() {
  appData = ipcRenderer.sendSync('get-data');
  appSettings = ipcRenderer.sendSync('get-settings');
  applyTheme(appSettings.theme);
  updateCatFilters();
  renderTasks();
}

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

function applyTheme(theme) {
  if (theme === 'dark') {
    document.body.classList.add('dark');
    document.getElementById('themeBtn').textContent = '☀️';
  } else {
    document.body.classList.remove('dark');
    document.getElementById('themeBtn').textContent = '🌙';
  }
  appSettings.theme = theme;
}

function toggleTheme() {
  const newTheme = appSettings.theme === 'dark' ? 'light' : 'dark';
  applyTheme(newTheme);
  ipcRenderer.sendSync('save-settings', appSettings);
}

function toggleMenu() {
  menuOpen = !menuOpen;
  document.getElementById('menuDropdown').classList.toggle('show', menuOpen);
}

document.addEventListener('click', (e) => {
  if (menuOpen && !e.target.closest('.menu-dropdown')) {
    menuOpen = false;
    document.getElementById('menuDropdown').classList.remove('show');
  }
});

function updateCatFilters() {
  const catFilter = document.getElementById('catFilter');
  const taskCat = document.getElementById('taskCat');
  
  catFilter.innerHTML = '<option value="">全部分类</option>';
  taskCat.innerHTML = '<option value="">无分类</option>';
  
  appData.categories.forEach(cat => {
    catFilter.innerHTML += `<option value="${cat.id}">${cat.name}</option>`;
    taskCat.innerHTML += `<option value="${cat.id}">${cat.name}</option>`;
  });
}

function formatDate(dateStr) {
  if (!dateStr) return { text: '', overdue: false };
  const d = new Date(dateStr);
  const now = new Date();
  const isOverdue = d < now;
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hours = String(d.getHours()).padStart(2, '0');
  const mins = String(d.getMinutes()).padStart(2, '0');
  return {
    text: `${year}-${month}-${day} ${hours}:${mins}`,
    overdue: isOverdue
  };
}

function isToday(dateStr) {
  if (!dateStr) return false;
  const d = new Date(dateStr);
  const now = new Date();
  return d.toDateString() === now.toDateString();
}

function isUpcoming(dateStr) {
  if (!dateStr) return false;
  const d = new Date(dateStr);
  const now = new Date();
  const weekLater = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  return d > now && d <= weekLater;
}

function getCategoryById(id) {
  return appData.categories.find(c => c.id === id);
}

function getPriorityBadge(priority) {
  const map = {
    normal: { text: '普通', class: 'badge-priority-normal' },
    important: { text: '重要', class: 'badge-priority-important' },
    urgent: { text: '紧急', class: 'badge-priority-urgent' }
  };
  return map[priority] || map.normal;
}

function getStatusBadge(status) {
  const map = {
    todo: { text: '待办', class: 'badge-status-todo' },
    progress: { text: '进行中', class: 'badge-status-progress' },
    done: { text: '已完成', class: 'badge-status-done' }
  };
  return map[status] || map.todo;
}

function toggleTaskStatus(task) {
  switch (task.status) {
    case 'todo':
      task.status = 'progress';
      break;
    case 'progress':
      task.status = 'done';
      if (task.repeat !== 'none') {
        resetRepeatingTask(task);
      }
      break;
    case 'done':
      task.status = 'todo';
      break;
  }
  task.updatedAt = new Date().toISOString();
  saveData();
}

function resetRepeatingTask(task) {
  task.status = 'todo';
  task.reminded = false;
  
  const now = new Date();
  
  if (task.dueDate) {
    let due = new Date(task.dueDate);
    switch (task.repeat) {
      case 'daily':
        while (due <= now) due.setDate(due.getDate() + 1);
        break;
      case 'weekly':
        while (due <= now) due.setDate(due.getDate() + 7);
        break;
      case 'monthly':
        while (due <= now) due.setMonth(due.getMonth() + 1);
        break;
      case 'weekdays':
        do {
          due.setDate(due.getDate() + 1);
        } while (due.getDay() === 0 || due.getDay() === 6);
        break;
    }
    task.dueDate = due.toISOString();
  }
  
  if (task.remindTime) {
    let remind = new Date(task.remindTime);
    switch (task.repeat) {
      case 'daily':
        while (remind <= now) remind.setDate(remind.getDate() + 1);
        break;
      case 'weekly':
        while (remind <= now) remind.setDate(remind.getDate() + 7);
        break;
      case 'monthly':
        while (remind <= now) remind.setMonth(remind.getMonth() + 1);
        break;
      case 'weekdays':
        do {
          remind.setDate(remind.getDate() + 1);
        } while (remind.getDay() === 0 || remind.getDay() === 6);
        break;
    }
    task.remindTime = remind.toISOString();
  }
  
  task.updatedAt = now.toISOString();
}

function setView(view) {
  currentView = view;
  document.querySelectorAll('.view-tab').forEach(tab => {
    tab.classList.toggle('active', tab.dataset.view === view);
  });
  renderTasks();
}

function renderTasks() {
  const searchQuery = document.getElementById('searchInput').value.toLowerCase();
  const catFilter = document.getElementById('catFilter').value;
  
  let tasks = appData.tasks.filter(t => {
    if (searchQuery && !t.title.toLowerCase().includes(searchQuery) && 
        !(t.description && t.description.toLowerCase().includes(searchQuery))) {
      return false;
    }
    if (catFilter && t.categoryId !== catFilter) return false;
    
    switch (currentView) {
      case 'today':
        return (isToday(t.dueDate) || (t.status !== 'done' && !t.dueDate && isToday(t.createdAt))) && t.status !== 'done';
      case 'upcoming':
        return isUpcoming(t.dueDate) && t.status !== 'done';
      case 'done':
        return t.status === 'done';
      default:
        return true;
    }
  });
  
  tasks.sort((a, b) => {
    const statusOrder = { todo: 0, progress: 1, done: 2 };
    const priOrder = { urgent: 0, important: 1, normal: 2 };
    if (statusOrder[a.status] !== statusOrder[b.status]) {
      return statusOrder[a.status] - statusOrder[b.status];
    }
    if (priOrder[a.priority] !== priOrder[b.priority]) {
      return priOrder[a.priority] - priOrder[b.priority];
    }
    if (a.dueDate && b.dueDate) {
      return new Date(a.dueDate) - new Date(b.dueDate);
    }
    if (a.dueDate) return -1;
    if (b.dueDate) return 1;
    return new Date(b.createdAt) - new Date(a.createdAt);
  });
  
  const total = appData.tasks.length;
  const done = appData.tasks.filter(t => t.status === 'done').length;
  const pending = total - done;
  const urgent = appData.tasks.filter(t => {
    if (t.status === 'done') return false;
    if (t.priority === 'urgent') return true;
    if (t.dueDate) {
      return new Date(t.dueDate) < new Date();
    }
    return false;
  }).length;
  const todayCount = appData.tasks.filter(t => {
    if (t.status === 'done') return false;
    return isToday(t.dueDate) || isToday(t.createdAt);
  }).length;
  
  document.getElementById('statsBar').innerHTML = `
    <div class="stat-card">
      <div class="stat-value">${total}</div>
      <div class="stat-label">总任务</div>
    </div>
    <div class="stat-card">
      <div class="stat-value">${todayCount}</div>
      <div class="stat-label">今日待办</div>
    </div>
    <div class="stat-card">
      <div class="stat-value">${pending}</div>
      <div class="stat-label">待完成</div>
    </div>
    <div class="stat-card">
      <div class="stat-value">${done}</div>
      <div class="stat-label">已完成</div>
    </div>
    <div class="stat-card">
      <div class="stat-value danger">${urgent}</div>
      <div class="stat-label">紧急/逾期</div>
    </div>
  `;
  
  const list = document.getElementById('taskList');
  
  if (tasks.length === 0) {
    let emptyMsg = '暂无任务，点击「添加任务」开始吧';
    if (currentView === 'today') emptyMsg = '今天没有待办任务 🎉';
    else if (currentView === 'upcoming') emptyMsg = '近一周没有即将到期的任务';
    else if (currentView === 'done') emptyMsg = '还没有完成的任务';
    else if (searchQuery) emptyMsg = '没有找到匹配的任务';
    
    list.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">${currentView === 'done' ? '✅' : searchQuery ? '🔍' : '📋'}</div>
        <p>${emptyMsg}</p>
      </div>
    `;
    updateActionButtons();
    return;
  }
  
  list.innerHTML = tasks.map(task => {
    const cat = getCategoryById(task.categoryId);
    const pri = getPriorityBadge(task.priority);
    const sta = getStatusBadge(task.status);
    const due = task.dueDate ? formatDate(task.dueDate) : null;
    const isSelected = selectedTaskId === task.id;
    const isDone = task.status === 'done';
    const isOverdue = due && due.overdue && !isDone;
    
    return `
      <div class="task-card ${isDone ? 'done' : ''} ${isOverdue ? 'overdue' : ''} ${isSelected ? 'selected' : ''}" 
           onclick="selectTask('${task.id}')" 
           ondblclick="toggleTaskAndSave('${task.id}')">
        <div class="checkbox-wrapper">
          <div class="custom-checkbox ${isDone ? 'checked' : ''}" 
               onclick="event.stopPropagation(); toggleTaskAndSave('${task.id}')"></div>
        </div>
        <div class="task-content">
          <div class="task-title">${escapeHtml(task.title)}</div>
          ${task.description ? `<div class="task-desc">${escapeHtml(task.description)}</div>` : ''}
          <div class="task-meta">
            ${cat ? `<span class="badge badge-category" style="background: ${cat.color}">${cat.name}</span>` : ''}
            <span class="badge ${pri.class}">${pri.text}</span>
            <span class="badge ${sta.class}">${sta.text}</span>
            ${due ? `<span class="badge badge-due ${due.overdue ? 'overdue' : ''}">⏰ ${due.text}</span>` : ''}
            ${task.repeat !== 'none' ? `<span class="badge badge-repeat">🔄 ${getRepeatText(task.repeat)}</span>` : ''}
          </div>
        </div>
        <div class="task-actions">
          <button class="icon-btn" onclick="event.stopPropagation(); editTask('${task.id}')" title="编辑">✏️</button>
          <button class="icon-btn delete" onclick="event.stopPropagation(); deleteTask('${task.id}')" title="删除">🗑️</button>
        </div>
      </div>
    `;
  }).join('');
  
  updateActionButtons();
}

function getRepeatText(repeat) {
  const map = {
    daily: '每天',
    weekly: '每周',
    monthly: '每月',
    weekdays: '工作日'
  };
  return map[repeat] || '';
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function selectTask(id) {
  selectedTaskId = selectedTaskId === id ? null : id;
  renderTasks();
}

function toggleTaskAndSave(id) {
  const task = appData.tasks.find(t => t.id === id);
  if (task) {
    toggleTaskStatus(task);
  }
}

function updateActionButtons() {
  document.getElementById('editBtn').disabled = !selectedTaskId;
  document.getElementById('delBtn').disabled = !selectedTaskId;
}

function openAddModal() {
  editingTaskId = null;
  document.getElementById('modalTitle').textContent = '添加任务';
  document.getElementById('taskId').value = '';
  document.getElementById('taskTitle').value = '';
  document.getElementById('taskDesc').value = '';
  document.getElementById('taskCat').value = '';
  document.getElementById('taskPriority').value = 'normal';
  document.getElementById('taskStatus').value = 'todo';
  document.getElementById('taskHasDue').checked = false;
  document.getElementById('taskHasRemind').checked = false;
  document.getElementById('taskRepeat').value = 'none';
  toggleDueTime();
  toggleRemindTime();
  
  const today = new Date().toISOString().split('T')[0];
  document.getElementById('taskDueDate').value = today;
  document.getElementById('taskRemindDate').value = today;
  
  document.getElementById('taskModal').classList.add('active');
  document.getElementById('taskTitle').focus();
  menuOpen = false;
  document.getElementById('menuDropdown').classList.remove('show');
}

function editTask(id) {
  const task = appData.tasks.find(t => t.id === id);
  if (!task) return;
  
  editingTaskId = id;
  document.getElementById('modalTitle').textContent = '编辑任务';
  document.getElementById('taskId').value = task.id;
  document.getElementById('taskTitle').value = task.title;
  document.getElementById('taskDesc').value = task.description || '';
  document.getElementById('taskCat').value = task.categoryId || '';
  document.getElementById('taskPriority').value = task.priority || 'normal';
  document.getElementById('taskStatus').value = task.status || 'todo';
  document.getElementById('taskRepeat').value = task.repeat || 'none';
  
  if (task.dueDate) {
    const d = new Date(task.dueDate);
    document.getElementById('taskHasDue').checked = true;
    document.getElementById('taskDueDate').value = d.toISOString().split('T')[0];
    document.getElementById('taskDueTime').value = `${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
  } else {
    document.getElementById('taskHasDue').checked = false;
  }
  
  if (task.remindTime) {
    const d = new Date(task.remindTime);
    document.getElementById('taskHasRemind').checked = true;
    document.getElementById('taskRemindDate').value = d.toISOString().split('T')[0];
    document.getElementById('taskRemindTime').value = `${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
  } else {
    document.getElementById('taskHasRemind').checked = false;
  }
  
  toggleDueTime();
  toggleRemindTime();
  document.getElementById('taskModal').classList.add('active');
}

function editSelected() {
  if (selectedTaskId) {
    editTask(selectedTaskId);
  }
}

function toggleDueTime() {
  document.getElementById('dueTimeGroup').style.display = 
    document.getElementById('taskHasDue').checked ? 'block' : 'none';
}

function toggleRemindTime() {
  document.getElementById('remindTimeGroup').style.display = 
    document.getElementById('taskHasRemind').checked ? 'block' : 'none';
}

function closeModal() {
  document.getElementById('taskModal').classList.remove('active');
}

function saveTask() {
  const title = document.getElementById('taskTitle').value.trim();
  if (!title) {
    alert('请输入任务标题');
    document.getElementById('taskTitle').focus();
    return;
  }
  
  const taskData = {
    title,
    description: document.getElementById('taskDesc').value.trim(),
    categoryId: document.getElementById('taskCat').value,
    priority: document.getElementById('taskPriority').value,
    status: document.getElementById('taskStatus').value,
    repeat: document.getElementById('taskRepeat').value,
    dueDate: null,
    remindTime: null,
    reminded: false
  };
  
  if (document.getElementById('taskHasDue').checked) {
    const date = document.getElementById('taskDueDate').value;
    const time = document.getElementById('taskDueTime').value;
    if (date) {
      taskData.dueDate = new Date(`${date}T${time}:00`).toISOString();
    }
  }
  
  if (document.getElementById('taskHasRemind').checked) {
    const date = document.getElementById('taskRemindDate').value;
    const time = document.getElementById('taskRemindTime').value;
    if (date) {
      taskData.remindTime = new Date(`${date}T${time}:00`).toISOString();
    }
  }
  
  if (editingTaskId) {
    const idx = appData.tasks.findIndex(t => t.id === editingTaskId);
    if (idx !== -1) {
      appData.tasks[idx] = {
        ...appData.tasks[idx],
        ...taskData,
        updatedAt: new Date().toISOString()
      };
    }
  } else {
    appData.tasks.push({
      id: generateId(),
      ...taskData,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });
  }
  
  saveData();
  closeModal();
}

function deleteTask(id) {
  if (confirm('确定要删除这个任务吗？')) {
    appData.tasks = appData.tasks.filter(t => t.id !== id);
    if (selectedTaskId === id) selectedTaskId = null;
    saveData();
  }
}

function deleteSelected() {
  if (selectedTaskId) {
    deleteTask(selectedTaskId);
  }
}

function saveData() {
  ipcRenderer.sendSync('save-data', appData);
  renderTasks();
}

function toggleWidget() {
  ipcRenderer.send('toggle-widget');
  menuOpen = false;
  document.getElementById('menuDropdown').classList.remove('show');
}

function openCategoryModal() {
  renderCategoryList();
  document.getElementById('categoryModal').classList.add('active');
  menuOpen = false;
  document.getElementById('menuDropdown').classList.remove('show');
}

function closeCategoryModal() {
  document.getElementById('categoryModal').classList.remove('active');
  updateCatFilters();
  renderTasks();
}

function renderCategoryList() {
  const list = document.getElementById('catList');
  list.innerHTML = appData.categories.map(cat => `
    <div class="cat-list-item">
      <div class="cat-info">
        <span class="cat-color-dot" style="background: ${cat.color}"></span>
        <span class="cat-name">${escapeHtml(cat.name)}</span>
      </div>
      <div class="cat-actions">
        <button class="icon-btn" onclick="editCategoryColor('${cat.id}')" title="修改颜色" style="width: 28px; height: 28px; font-size: 14px;">🎨</button>
        <button class="icon-btn delete" onclick="deleteCategory('${cat.id}')" title="删除分类" style="width: 28px; height: 28px; font-size: 14px;">✕</button>
      </div>
    </div>
  `).join('');
}

function addCategory() {
  const name = document.getElementById('newCatName').value.trim();
  const color = document.getElementById('newCatColor').value;
  
  if (!name) {
    alert('请输入分类名称');
    return;
  }
  
  appData.categories.push({
    id: generateId(),
    name,
    color
  });
  
  document.getElementById('newCatName').value = '';
  saveData();
  renderCategoryList();
}

function editCategoryColor(id) {
  const cat = appData.categories.find(c => c.id === id);
  if (!cat) return;
  
  const input = document.createElement('input');
  input.type = 'color';
  input.value = cat.color;
  input.style.position = 'fixed';
  input.style.opacity = '0';
  document.body.appendChild(input);
  
  const handleChange = () => {
    cat.color = input.value;
    saveData();
    renderCategoryList();
    cleanup();
  };
  
  const cleanup = () => {
    input.removeEventListener('change', handleChange);
    if (document.body.contains(input)) {
      document.body.removeChild(input);
    }
  };
  
  input.addEventListener('change', handleChange);
  input.click();
  
  setTimeout(cleanup, 60000);
}

function deleteCategory(id) {
  if (appData.categories.length <= 1) {
    alert('至少保留一个分类');
    return;
  }
  
  if (confirm('确定要删除这个分类吗？该分类下的任务将变为无分类。')) {
    appData.tasks.forEach(t => {
      if (t.categoryId === id) {
        t.categoryId = '';
      }
    });
    appData.categories = appData.categories.filter(c => c.id !== id);
    saveData();
    renderCategoryList();
  }
}

function exportData() {
  const success = ipcRenderer.sendSync('export-data');
  if (success) {
    alert('数据导出成功！');
  }
  menuOpen = false;
  document.getElementById('menuDropdown').classList.remove('show');
}

function importData() {
  const imported = ipcRenderer.sendSync('import-data');
  if (imported) {
    if (confirm('导入数据将覆盖当前数据，是否继续？')) {
      appData = imported;
      saveData();
      updateCatFilters();
      alert('数据导入成功！');
    }
  }
  menuOpen = false;
  document.getElementById('menuDropdown').classList.remove('show');
}

function openDataFolder() {
  ipcRenderer.send('open-data-folder');
  menuOpen = false;
  document.getElementById('menuDropdown').classList.remove('show');
}

function showShortcuts() {
  document.getElementById('shortcutsModal').classList.add('active');
  menuOpen = false;
  document.getElementById('menuDropdown').classList.remove('show');
}

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    closeModal();
    closeCategoryModal();
    document.getElementById('shortcutsModal').classList.remove('active');
  }
  if ((e.ctrlKey || e.metaKey) && e.key === 'n' && !e.shiftKey) {
    e.preventDefault();
    openAddModal();
  }
});

ipcRenderer.on('data-updated', () => {
  loadData();
});

ipcRenderer.on('show-add-task', () => {
  openAddModal();
});

ipcRenderer.on('task-reminder', () => {
  if (Notification.permission === 'default') {
    Notification.requestPermission();
  }
});

loadData();

setTimeout(() => {
  renderTasks();
}, 100);
