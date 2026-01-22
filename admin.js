document.addEventListener('DOMContentLoaded', function() {
    const currentSession = JSON.parse(localStorage.getItem('currentSession') || '{}');
    
    if (!currentSession.isAdmin) {
        window.location.href = 'subscription.html';
        return;
    }

    const adminLogoutBtn = document.getElementById('adminLogoutBtn');
    const tabBtns = document.querySelectorAll('.tab-btn');
    const filterBtns = document.querySelectorAll('.filter-btn');
    const setPinModal = document.getElementById('setPinModal');
    const setPinForm = document.getElementById('setPinForm');
    const cancelPinBtn = document.getElementById('cancelPinBtn');
    
    let currentFilter = 'all';
    let selectedUsername = '';

    loadPendingUsers();
    loadAllUsers();

    tabBtns.forEach(btn => {
        btn.addEventListener('click', function() {
            tabBtns.forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            
            document.querySelectorAll('.tab-content').forEach(tab => {
                tab.classList.remove('active');
            });
            
            const tabId = this.getAttribute('data-tab') + 'Tab';
            document.getElementById(tabId).classList.add('active');
        });
    });

    filterBtns.forEach(btn => {
        btn.addEventListener('click', function() {
            filterBtns.forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            currentFilter = this.getAttribute('data-filter');
            loadAllUsers();
        });
    });

    adminLogoutBtn.addEventListener('click', function(e) {
        e.preventDefault();
        localStorage.removeItem('currentSession');
        window.location.href = 'index.html';
    });

    cancelPinBtn.addEventListener('click', function() {
        setPinModal.style.display = 'none';
        selectedUsername = '';
    });

    setPinForm.addEventListener('submit', function(e) {
        e.preventDefault();
        
        const pin = document.getElementById('newPin').value;
        
        if (pin.length < 4 || pin.length > 6) {
            alert('PIN must be 4-6 digits');
            return;
        }
        
        approveUser(selectedUsername, pin);
        setPinModal.style.display = 'none';
        selectedUsername = '';
        document.getElementById('newPin').value = '';
    });

    function loadPendingUsers() {
        const pendingUsers = getPendingUsers();
        const container = document.getElementById('pendingUsersList');
        
        if (pendingUsers.length === 0) {
            container.innerHTML = '<p class="empty-message">No pending users</p>';
            return;
        }
        
        container.innerHTML = '';
        
        pendingUsers.forEach(user => {
            const userCard = document.createElement('div');
            userCard.className = 'user-card';
            userCard.innerHTML = `
                <div class="user-info">
                    <div class="user-name">${user.username}</div>
                    <div class="user-meta">Requested: ${new Date(user.requestedAt).toLocaleString()}</div>
                </div>
                <div class="user-actions">
                    <button class="btn btn-primary btn-small" onclick="showSetPinModal('${user.username}')">Approve</button>
                    <button class="btn btn-secondary btn-small" onclick="rejectUser('${user.username}')">Reject</button>
                </div>
            `;
            container.appendChild(userCard);
        });
    }

    function loadAllUsers() {
        const allUsers = getAllUsers();
        const container = document.getElementById('allUsersList');
        
        let filteredUsers = allUsers;
        if (currentFilter !== 'all') {
            filteredUsers = allUsers.filter(u => u.status === currentFilter);
        }
        
        if (filteredUsers.length === 0) {
            container.innerHTML = '<p class="empty-message">No users found</p>';
            return;
        }
        
        container.innerHTML = '';
        
        filteredUsers.forEach(user => {
            const userCard = document.createElement('div');
            userCard.className = 'user-card';
            
            const statusClass = user.status === 'active' ? 'status-active' : 
                               user.status === 'suspended' ? 'status-suspended' : 
                               'status-banned';
            
            userCard.innerHTML = `
                <div class="user-info">
                    <div class="user-name">${user.username} <span class="user-status ${statusClass}">${user.status}</span></div>
                    <div class="user-meta">
                        IP: ${user.ip || 'Not set'} | 
                        Warnings: ${user.warnings || 0}/3 | 
                        PIN: ${user.pin ? '****' : 'Not set'}
                    </div>
                    ${user.createdAt ? `<div class="user-meta">Created: ${new Date(user.createdAt).toLocaleString()}</div>` : ''}
                </div>
                <div class="user-actions">
                    ${user.status === 'suspended' ? `<button class="btn btn-primary btn-small" onclick="unsuspendUser('${user.username}')">Unsuspend</button>` : ''}
                    ${user.status === 'active' ? `<button class="btn btn-secondary btn-small" onclick="suspendUser('${user.username}')">Suspend</button>` : ''}
                    ${user.status === 'banned' ? `<button class="btn btn-primary btn-small" onclick="unbanUser('${user.username}')">Unban</button>` : ''}
                    ${user.status !== 'banned' ? `<button class="btn btn-error btn-small" onclick="banUser('${user.username}')">Ban</button>` : ''}
                    ${user.warnings > 0 ? `<button class="btn btn-secondary btn-small" onclick="resetWarnings('${user.username}')">Reset Warnings</button>` : ''}
                </div>
            `;
            container.appendChild(userCard);
        });
    }

    window.showSetPinModal = function(username) {
        selectedUsername = username;
        document.getElementById('modalUsername').textContent = username;
        setPinModal.style.display = 'flex';
    };

    window.approveUser = function(username, pin) {
        const pendingUsers = getPendingUsers();
        const userIndex = pendingUsers.findIndex(u => u.username === username);
        
        if (userIndex === -1) return;
        
        const pendingUser = pendingUsers[userIndex];
        pendingUsers.splice(userIndex, 1);
        savePendingUsers(pendingUsers);
        
        const allUsers = getAllUsers();
        allUsers.push({
            username: username,
            pin: pin,
            status: 'active',
            warnings: 0,
            createdAt: new Date().toISOString(),
            ip: null
        });
        saveAllUsers(allUsers);
        
        loadPendingUsers();
        loadAllUsers();
    };

    window.rejectUser = function(username) {
        if (!confirm(`Reject user ${username}?`)) return;
        
        const pendingUsers = getPendingUsers();
        const filtered = pendingUsers.filter(u => u.username !== username);
        savePendingUsers(filtered);
        loadPendingUsers();
    };

    window.suspendUser = function(username) {
        if (!confirm(`Suspend user ${username}?`)) return;
        
        const allUsers = getAllUsers();
        const user = allUsers.find(u => u.username === username);
        if (user) {
            user.status = 'suspended';
            saveAllUsers(allUsers);
            loadAllUsers();
        }
    };

    window.unsuspendUser = function(username) {
        const allUsers = getAllUsers();
        const user = allUsers.find(u => u.username === username);
        if (user) {
            user.status = 'active';
            user.warnings = 0;
            saveAllUsers(allUsers);
            loadAllUsers();
        }
    };

    window.banUser = function(username) {
        if (!confirm(`Ban user ${username}? This is a stronger action than suspension.`)) return;
        
        const allUsers = getAllUsers();
        const user = allUsers.find(u => u.username === username);
        if (user) {
            user.status = 'banned';
            saveAllUsers(allUsers);
            loadAllUsers();
        }
    };

    window.unbanUser = function(username) {
        const allUsers = getAllUsers();
        const user = allUsers.find(u => u.username === username);
        if (user) {
            user.status = 'active';
            user.warnings = 0;
            saveAllUsers(allUsers);
            loadAllUsers();
        }
    };

    window.resetWarnings = function(username) {
        const allUsers = getAllUsers();
        const user = allUsers.find(u => u.username === username);
        if (user) {
            user.warnings = 0;
            if (user.status === 'suspended') {
                user.status = 'active';
            }
            saveAllUsers(allUsers);
            loadAllUsers();
        }
    };

    function getAllUsers() {
        const users = localStorage.getItem('allUsers');
        return users ? JSON.parse(users) : [];
    }

    function saveAllUsers(users) {
        localStorage.setItem('allUsers', JSON.stringify(users));
    }

    function getPendingUsers() {
        const pending = localStorage.getItem('pendingUsers');
        return pending ? JSON.parse(pending) : [];
    }

    function savePendingUsers(users) {
        localStorage.setItem('pendingUsers', JSON.stringify(users));
    }
});
