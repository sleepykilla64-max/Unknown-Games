document.addEventListener('DOMContentLoaded', function() {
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

    const currentPath = window.location.pathname;
    const currentSession = JSON.parse(localStorage.getItem('currentSession') || '{}');
    
    if (currentPath.includes('index.html') || currentPath === '/' || currentPath.endsWith('/')) {
        if (currentSession.username && !currentSession.isAdmin) {
            window.location.href = 'games.html';
            return;
        } else if (currentSession.isAdmin) {
            window.location.href = 'admin.html';
            return;
        }
    }
    
    const navToggle = document.getElementById('navToggle');
    const navMenu = document.getElementById('navMenu');
    const subscribeBtn = document.getElementById('subscribeBtn');
    const testBtn = document.getElementById('testBtn');
    const signupForm = document.getElementById('signupForm');

    if (navToggle) {
        navToggle.addEventListener('click', function() {
            navMenu.classList.toggle('active');
        });
    }

    if (subscribeBtn) {
        subscribeBtn.addEventListener('click', function() {
            window.location.href = 'subscription.html';
        });
    }

    if (testBtn) {
        testBtn.addEventListener('click', function() {
            alert('Test button clicked! Subscription feature coming soon.');
        });
    }

    const signinForm = document.getElementById('signinForm');
    if (signinForm) {
        const usernameInput = document.getElementById('username');
        const pinInput = document.getElementById('pin');
        
        if (usernameInput) {
            usernameInput.addEventListener('input', function() {
                document.getElementById('usernameError').textContent = '';
            });
        }
        
        if (pinInput) {
            pinInput.addEventListener('input', function() {
                document.getElementById('pinError').textContent = '';
            });
        }
        
        signinForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            
            const username = document.getElementById('username').value.trim();
            const pin = document.getElementById('pin').value;
            
            if (username === '') {
                document.getElementById('usernameError').textContent = 'Username is required';
                return;
            }
            
            if (pin.length < 4) {
                document.getElementById('pinError').textContent = 'PIN must be at least 4 digits';
                return;
            }
            
            const isAdmin = username === 'Martin67' && pin === '676767';
            
            if (isAdmin) {
                const currentSession = {
                    username: username,
                    isAdmin: true,
                    timestamp: new Date().toISOString()
                };
                localStorage.setItem('currentSession', JSON.stringify(currentSession));
                window.location.href = 'admin.html';
                return;
            }
            
            const allUsers = getAllUsers();
            const user = allUsers.find(u => u.username === username);
            
            if (!user) {
                document.getElementById('usernameError').textContent = 'User not found. Please sign up first.';
                return;
            }
            
            if (user.status === 'suspended') {
                alert('Your account is suspended due to suspicious login activity. Please contact the administrator.');
                return;
            }
            
            if (user.status === 'banned') {
                alert('Your account has been banned. Please contact the administrator.');
                return;
            }
            
            if (user.status === 'pending') {
                alert('Your account is still pending approval. Please wait for admin approval.');
                return;
            }
            
            if (user.pin !== pin) {
                document.getElementById('pinError').textContent = 'Incorrect PIN';
                return;
            }
            
            try {
                const response = await fetch('https://api.ipify.org?format=json');
                const data = await response.json();
                const currentIP = data.ip;
                
                if (user.ip && user.ip !== currentIP) {
                    user.warnings = (user.warnings || 0) + 1;
                    
                    if (user.warnings >= 3) {
                        user.status = 'suspended';
                        saveAllUsers(allUsers);
                        alert('Your account has been suspended due to multiple login attempts from different IP addresses.');
                        return;
                    }
                    
                    saveAllUsers(allUsers);
                    alert(`WARNING: Login from different IP address detected. Warning ${user.warnings}/3. Your account will be suspended after 3 warnings.`);
                } else if (!user.ip) {
                    user.ip = currentIP;
                    saveAllUsers(allUsers);
                }
                
                const currentSession = {
                    username: username,
                    ip: currentIP,
                    timestamp: new Date().toISOString()
                };
                
                localStorage.setItem('currentSession', JSON.stringify(currentSession));
                window.location.href = 'games.html';
                
            } catch (error) {
                alert('Unable to verify IP address. Please try again.');
            }
        });
    }

    if (signupForm) {
        const signupUsernameInput = document.getElementById('signupUsername');
        
        const pendingUsers = getPendingUsers();
        if (signupUsernameInput) {
            const existingPending = pendingUsers.find(u => u.username === signupUsernameInput.value);
            if (existingPending) {
                signupForm.style.display = 'none';
                document.getElementById('signupIntro').style.display = 'none';
                document.querySelector('.signup-container h2').textContent = 'Account Pending';
                document.getElementById('pendingUsername').textContent = existingPending.username;
                document.getElementById('pendingMessage').style.display = 'block';
            }
        }
        
        signupForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            
            const username = document.getElementById('signupUsername').value.trim();
            
            if (username === '') {
                document.getElementById('signupUsernameError').textContent = 'Username is required';
                return;
            }
            
            if (username.length < 3) {
                document.getElementById('signupUsernameError').textContent = 'Username must be at least 3 characters';
                return;
            }
            
            const allUsers = getAllUsers();
            const pendingUsers = getPendingUsers();
            
            if (allUsers.some(u => u.username === username) || pendingUsers.some(u => u.username === username)) {
                document.getElementById('signupUsernameError').textContent = 'Username already exists';
                return;
            }
            
            pendingUsers.push({
                username: username,
                requestedAt: new Date().toISOString()
            });
            
            localStorage.setItem('pendingUsers', JSON.stringify(pendingUsers));
            
            signupForm.style.display = 'none';
            document.getElementById('signupIntro').style.display = 'none';
            document.querySelector('.signup-container h2').textContent = 'Account Pending';
            document.getElementById('pendingUsername').textContent = username;
            document.getElementById('pendingMessage').style.display = 'block';
        });
    }

    const gameButtons = document.querySelectorAll('.game-button');
    const gameModal = document.getElementById('gameModal');
    const gameFrame = document.getElementById('gameFrame');
    const closeModalBtn = document.getElementById('closeModalBtn');
    const fullscreenBtn = document.getElementById('fullscreenBtn');
    const openNewPageBtn = document.getElementById('openNewPageBtn');
    const logoutBtn = document.getElementById('logoutBtn');
    let currentGameUrl = '';

    if (gameButtons.length > 0) {
        gameButtons.forEach(button => {
            button.addEventListener('click', function() {
                const gameUrl = this.getAttribute('data-game');
                currentGameUrl = gameUrl;
                gameFrame.src = gameUrl;
                gameModal.style.display = 'flex';
            });
        });
    }

    if (closeModalBtn) {
        closeModalBtn.addEventListener('click', function() {
            gameModal.style.display = 'none';
            gameFrame.src = '';
            currentGameUrl = '';
        });
    }

    if (gameModal) {
        gameModal.addEventListener('click', function(e) {
            if (e.target === gameModal) {
                gameModal.style.display = 'none';
                gameFrame.src = '';
                currentGameUrl = '';
            }
        });
    }

    if (fullscreenBtn) {
        fullscreenBtn.addEventListener('click', function() {
            const frame = document.getElementById('gameFrame');
            if (frame.requestFullscreen) {
                frame.requestFullscreen();
            } else if (frame.webkitRequestFullscreen) {
                frame.webkitRequestFullscreen();
            } else if (frame.msRequestFullscreen) {
                frame.msRequestFullscreen();
            }
        });
    }

    if (openNewPageBtn) {
        openNewPageBtn.addEventListener('click', function() {
            if (currentGameUrl) {
                const newWindow = window.open('about:blank', '_blank');
                newWindow.document.write(`
                    <!DOCTYPE html>
                    <html>
                    <head>
                        <title>Game</title>
                        <style>
                            body, html {
                                margin: 0;
                                padding: 0;
                                width: 100%;
                                height: 100%;
                                overflow: hidden;
                            }
                            iframe {
                                width: 100%;
                                height: 100%;
                                border: none;
                            }
                        </style>
                    </head>
                    <body>
                        <iframe src="${currentGameUrl}" allowfullscreen></iframe>
                    </body>
                    </html>
                `);
                newWindow.document.close();
            }
        });
    }

    if (logoutBtn) {
        logoutBtn.addEventListener('click', function(e) {
            e.preventDefault();
            localStorage.removeItem('currentSession');
            window.location.href = 'index.html';
        });
    }
});
