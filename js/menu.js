(() => {
  var menu = document.querySelector('[data-menu]');
  var openBtn = document.querySelector('[data-menu-open]');
  var burgerIcon = openBtn ? openBtn.querySelector('.menu-icon-burger') : null;
  var closeIcon = openBtn ? openBtn.querySelector('.menu-icon-close') : null;

  if (!menu || !openBtn) return;

  function showOpen() {
    menu.classList.remove('is-hidden');
    document.body.classList.add('menu-open');
    if (burgerIcon) burgerIcon.style.display = 'none';
    if (closeIcon) closeIcon.style.display = '';
  }

  function showClosed() {
    menu.classList.add('is-hidden');
    document.body.classList.remove('menu-open');
    if (burgerIcon) burgerIcon.style.display = '';
    if (closeIcon) closeIcon.style.display = 'none';
  }

  openBtn.addEventListener('click', function () {
    if (menu.classList.contains('is-hidden')) {
      showOpen();
    } else {
      showClosed();
    }
  });

  menu.querySelectorAll('.mob-menu__link').forEach(function (link) {
    link.addEventListener('click', showClosed);
  });
})();
