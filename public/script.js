let currentUser = null;

// --- ЛОГИКА АВТОРИЗАЦИИ (БЕЗ ИЗМЕНЕНИЙ) ---
function switchToRegister() {
    document.getElementById('authForm').style.display = 'none';
    document.getElementById('registerForm').style.display = 'flex';
}

function switchToLogin() {
    document.getElementById('registerForm').style.display = 'none';
    document.getElementById('authForm').style.display = 'flex';
}

async function handleAuth() {
  const usernameInput = document.getElementById('usernameInput');
  const passwordInput = document.getElementById('passwordInput');
  const username = usernameInput.value;
  const password = passwordInput.value;

  if (!username || !password) {
    alert('Пожалуйста, заполните логин и пароль');
    return;
  }

  try {
    const response = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });

    const data = await response.json();
    if (data.success) {
      currentUser = data.user;
      updateUI();
      usernameInput.value = '';
      passwordInput.value = '';
    } else {
      alert(data.message);
    }
  } catch (error) {
    console.error('Auth error:', error);
    alert('Ошибка сервера при входе');
  }
}

async function handleRegister() {
    const usernameInput = document.getElementById('regUsernameInput');
    const emailInput = document.getElementById('regEmailInput');
    const passwordInput = document.getElementById('regPasswordInput');

    const username = usernameInput.value;
    const email = emailInput.value;
    const password = passwordInput.value;

    if (!username || !email || !password) {
        alert('Пожалуйста, заполните все поля для регистрации');
        return;
    }

    try {
        const response = await fetch('/api/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, email, password })
        });
        const data = await response.json();
        if(data.success) {
            currentUser = data.user;
            updateUI();
            usernameInput.value = '';
            emailInput.value = '';
            passwordInput.value = '';
            document.getElementById('registerForm').style.display = 'none';
        } else {
            alert(data.message);
        }
    } catch (error) {
        console.error('Register error:', error);
        alert('Ошибка сервера при регистрации');
    }
}

async function logout() {
  await fetch('/api/logout', { method: 'POST' });
  currentUser = null;
  updateUI();
}

function updateUI() {
    const authContainer = document.getElementById('authContainer');
    const authForm = document.getElementById('authForm');
    const registerForm = document.getElementById('registerForm');
    const userInfo = document.getElementById('userInfo');

  if (currentUser) {
    authForm.style.display = 'none';
    registerForm.style.display = 'none';
    userInfo.style.display = 'flex';
    document.getElementById('welcomeText').textContent = currentUser.username;
    const discount = currentUser.discount_percentage || 0;
    document.getElementById('discountText').textContent = discount > 0 ? `Ваша скидка: ${discount}%` : 'Нет активной скидки';
  } else {
    authForm.style.display = 'flex';
    registerForm.style.display = 'none';
    userInfo.style.display = 'none';
  }
}

// --- НОВАЯ ЛОГИКА КАРУСЕЛИ ---

function moveCarousel(direction) {
  const track = document.getElementById('carouselTrack');
  
  // Берем первую карточку, чтобы узнать её текущий размер
  const card = track.querySelector('.carousel-card');
  if (!card) return;

  const cardWidth = card.offsetWidth;
  const gap = 20; // Значение gap из CSS
  const scrollAmount = (cardWidth + gap) * direction;

  track.scrollBy({
    left: scrollAmount,
    behavior: 'smooth'
  });
}

// --- НАВИГАЦИЯ ---

function goToGame() {
  if (!currentUser) {
    alert('Пожалуйста, войдите в систему или зарегистрируйтесь, чтобы получить скидку!');
    document.querySelector('.glass-header').scrollIntoView({behavior: 'smooth'});
    return;
  }
  window.location.href = '/game';
}

// --- ЗАГРУЗКА И АНИМАЦИИ ---

async function checkAuth() {
  try {
    const response = await fetch('/api/user');
    const data = await response.json();
    if (data.success) {
      currentUser = data.user;
    }
  } catch (error) {
    console.log("Not logged in automatically");
  }
  updateUI();
}

document.addEventListener('DOMContentLoaded', () => {
  setTimeout(() => {
      const overlay = document.getElementById('intro-overlay');
      if(overlay) overlay.style.display = 'none';
      document.getElementById('main-content').classList.add('content-visible');
      document.body.classList.add('loaded');
  }, 2800);

  checkAuth();

  const observerOptions = {
      threshold: 0.15, 
      rootMargin: "0px 0px -50px 0px" 
  };

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('active');
      }
    });
  }, observerOptions);

  document.querySelectorAll('.reveal').forEach(el => {
    observer.observe(el);
  });

  const header = document.querySelector('.glass-header');
  window.addEventListener('scroll', () => {
      if (window.scrollY > 50) {
          header.classList.add('scrolled');
      } else {
          header.classList.remove('scrolled');
      }
  });
});