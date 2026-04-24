// ========== Navbar scroll effect ==========
const navbar = document.querySelector('.navbar');
window.addEventListener('scroll', () => {
  if (window.scrollY > 20) navbar.classList.add('scrolled');
  else navbar.classList.remove('scrolled');
});

// ========== Mobile menu toggle ==========
const mobileToggle = document.querySelector('.mobile-toggle');
const navLinks = document.querySelector('.nav-links');
if (mobileToggle) {
  mobileToggle.addEventListener('click', () => {
    navLinks.classList.toggle('open');
  });
}

// ========== Scroll reveal ==========
const reveals = document.querySelectorAll('.reveal');
const revealObserver = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) entry.target.classList.add('visible');
  });
}, { threshold: 0.1 });
reveals.forEach(r => revealObserver.observe(r));

// ========== Job filter buttons ==========
const filterBtns = document.querySelectorAll('.filter-btn');
const jobCards = document.querySelectorAll('.job-card');
filterBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    filterBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    const filter = btn.dataset.filter;
    jobCards.forEach(card => {
      if (filter === 'all' || card.dataset.dept === filter) {
        card.style.display = 'flex';
      } else {
        card.style.display = 'none';
      }
    });
  });
});

// ========== Application form AJAX ==========
const applyForm = document.getElementById('applyForm');
if (applyForm) {
  applyForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const alertBox = document.getElementById('formAlert');
    const submitBtn = applyForm.querySelector('button[type="submit"]');
    const originalText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Submitting...';
    alertBox.className = 'alert';

    const formData = new FormData(applyForm);
    try {
      const response = await fetch('includes/submit_application.php', {
        method: 'POST',
        body: formData
      });
      const data = await response.json();
      if (data.status === 'success') {
        alertBox.className = 'alert alert-success show';
        alertBox.textContent = '✓ ' + data.message;
        applyForm.reset();
      } else {
        alertBox.className = 'alert alert-error show';
        alertBox.textContent = '✗ ' + (data.message || 'Something went wrong.');
      }
    } catch (err) {
      alertBox.className = 'alert alert-error show';
      alertBox.textContent = '✗ Network error. Please try again.';
    }
    submitBtn.disabled = false;
    submitBtn.textContent = originalText;
    window.scrollTo({ top: alertBox.offsetTop - 100, behavior: 'smooth' });
  });
}

// ========== Onboarding form AJAX ==========
const onboardForm = document.getElementById('onboardForm');
if (onboardForm) {
  onboardForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const alertBox = document.getElementById('formAlert');
    const submitBtn = onboardForm.querySelector('button[type="submit"]');
    const originalText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Registering...';
    alertBox.className = 'alert';

    const formData = new FormData(onboardForm);
    try {
      const response = await fetch('includes/submit_onboarding.php', {
        method: 'POST',
        body: formData
      });
      const data = await response.json();
      if (data.status === 'success') {
        alertBox.className = 'alert alert-success show';
        alertBox.textContent = '✓ ' + data.message;
        onboardForm.reset();
      } else {
        alertBox.className = 'alert alert-error show';
        alertBox.textContent = '✗ ' + (data.message || 'Something went wrong.');
      }
    } catch (err) {
      alertBox.className = 'alert alert-error show';
      alertBox.textContent = '✗ Network error. Please try again.';
    }
    submitBtn.disabled = false;
    submitBtn.textContent = originalText;
    window.scrollTo({ top: alertBox.offsetTop - 100, behavior: 'smooth' });
  });
}
