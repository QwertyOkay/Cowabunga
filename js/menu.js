(() => {
  var menu = document.querySelector('[data-menu]');
  var openBtn = document.querySelector('[data-menu-open]');

  if (!menu || !openBtn) return;

  openBtn.addEventListener('click', function () {
    var isOpen = !menu.classList.contains('is-hidden');
    if (isOpen) {
      menu.classList.add('is-hidden');
      document.body.classList.remove('menu-open');
    } else {
      menu.classList.remove('is-hidden');
      document.body.classList.add('menu-open');
    }
  });

  menu.querySelectorAll('.mob-menu__link').forEach(function (link) {
    link.addEventListener('click', function () {
      menu.classList.add('is-hidden');
      document.body.classList.remove('menu-open');
    });
  });
})();
