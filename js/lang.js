/* Cowabunga — shared site language (uk / ru / en).
   Order of choice: the visitor's pick saved in localStorage → the first supported
   browser language → English. Buttons with data-lang="xx" switch the language;
   pages subscribe with CWLang.onChange(fn) and read CWLang.get(). */
(function () {
  'use strict';

  var SUPPORTED = ['uk', 'ru', 'en'];
  var STORAGE_KEY = 'cw-lang';
  var listeners = [];

  function saved() {
    try {
      return localStorage.getItem(STORAGE_KEY);
    } catch (e) {
      return null;
    }
  }

  function detect() {
    var pick = saved();
    if (SUPPORTED.indexOf(pick) !== -1) return pick;

    var list = navigator.languages && navigator.languages.length
      ? navigator.languages
      : [navigator.language || ''];

    for (var i = 0; i < list.length; i++) {
      var code = String(list[i] || '').toLowerCase().split('-')[0];
      if (code === 'ua') code = 'uk';
      if (SUPPORTED.indexOf(code) !== -1) return code;
    }
    return 'en';
  }

  var current = detect();

  function markButtons() {
    var buttons = document.querySelectorAll('[data-lang]');
    for (var i = 0; i < buttons.length; i++) {
      var active = buttons[i].getAttribute('data-lang') === current;
      buttons[i].setAttribute('aria-pressed', active ? 'true' : 'false');
    }
  }

  function set(lang) {
    if (SUPPORTED.indexOf(lang) === -1 || lang === current) return;
    current = lang;
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch (e) {
      /* private mode: the choice lasts for this page view only */
    }
    markButtons();
    listeners.forEach(function (fn) {
      fn(lang);
    });
  }

  document.addEventListener('click', function (event) {
    var button = event.target.closest ? event.target.closest('[data-lang]') : null;
    if (!button) return;
    event.preventDefault();
    set(button.getAttribute('data-lang'));
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', markButtons);
  } else {
    markButtons();
  }

  window.CWLang = {
    supported: SUPPORTED.slice(),
    get: function () {
      return current;
    },
    set: set,
    onChange: function (fn) {
      listeners.push(fn);
    }
  };
})();
