// Dedicated Mobile Bottom Tab Bar (visible only on <= 768px via CSS)
// Context-aware tabs for Home, Event Detail, and Admin views.

export function mountMobileTabBar({ mode = 'home', onNavigate } = {}) {
  document.getElementById('mobileTabBar')?.remove();

  const nav = document.createElement('nav');
  nav.id = 'mobileTabBar';
  nav.className = 'mobile-tabbar';
  nav.setAttribute('aria-label', 'Mobile Navigation');

  let items = [];
  if (mode === 'event') {
    items = [
      { id: 'home', label: 'Events', href: '#', icon: '‹' },
      { id: 'about', label: 'About', target: 'about', icon: '◎' },
      { id: 'payment', label: 'Pay', target: 'payment', icon: '₹' },
      { id: 'register', label: 'Register', target: 'register', icon: '↗' },
    ];
  } else if (mode === 'admin') {
    items = [
      { id: 'home', label: 'Home', href: '#', icon: '⌂' },
      { id: 'events', label: 'Arenas', href: '#events', icon: '◈' },
      { id: 'admin', label: 'Admin', href: '#admin', icon: '⊞', active: true },
    ];
  } else {
    items = [
      { id: 'overview', label: 'Home', target: 'overview', icon: '⌂', active: true },
      { id: 'events', label: 'Arenas', target: 'events', icon: '◈' },
      { id: 'matrix', label: 'Matrix', target: 'matrix', icon: '≡' },
      { id: 'contact', label: 'Desk', target: 'contact', icon: '☎' },
      { id: 'admin', label: 'Admin', href: '#admin', icon: '⊞' },
    ];
  }

  nav.innerHTML = items
    .map((item) => {
      const cls = `mobile-tab${item.active ? ' is-active' : ''}`;
      if (item.href) {
        return `<a class="${cls}" href="${item.href}" data-tab-id="${item.id}"><span class="mobile-tab__icon" aria-hidden="true">${item.icon}</span><span>${item.label}</span></a>`;
      }
      return `<button type="button" class="${cls}" data-tab-id="${item.id}" data-tab-target="${item.target}"><span class="mobile-tab__icon" aria-hidden="true">${item.icon}</span><span>${item.label}</span></button>`;
    })
    .join('');

  nav.querySelectorAll('button[data-tab-target]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.getAttribute('data-tab-target');
      nav.querySelectorAll('.mobile-tab').forEach((t) => t.classList.remove('is-active'));
      btn.classList.add('is-active');
      if (onNavigate && target) onNavigate(target);
    });
  });

  document.body.appendChild(nav);

  return () => {
    nav.remove();
  };
}
