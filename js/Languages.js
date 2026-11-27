/* Cowabunga — home page translations.
   Texts live in translations/{lang}.json. An element opts in with:
     data-i18n="key"        → textContent (use class "i18n-pre" to keep \n line breaks)
     data-i18n-aria="key"   → aria-label
     data-i18n-alt="key"    → alt
     data-i18n-title="key"  → title
   A key missing from the JSON leaves the element's current text untouched.
   Requires js/lang.js (window.CWLang). */
(function () {
  'use strict';

  var ATTRIBUTES = [
    ['data-i18n-aria', 'aria-label'],
    ['data-i18n-alt', 'alt'],
    ['data-i18n-title', 'title']
  ];
  var cache = {};

  function each(selector, fn) {
    var nodes = document.querySelectorAll(selector);
    for (var i = 0; i < nodes.length; i++) fn(nodes[i]);
  }

  function updateMap(lang) {
    var frame = document.getElementById('googleMap');
    if (frame) {
      var src = 'https://www.google.com/maps/embed?pb=!1m14!1m12!1m3!1d7000!2d30.4118!3d50.4588!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!5e0!3m2!1s' +
        lang + '!2sua!4v1764230400000!5m2!1s' + lang + '!2sua';
      if (frame.getAttribute('src') !== src) frame.setAttribute('src', src);
    }
    each('[data-map-link], .footer__address', function (link) {
      link.href = 'https://www.google.com/maps/@50.4588,30.4118,15z?hl=' + lang;
    });
  }

  function apply(dict, lang) {
    document.documentElement.lang = lang;

    each('[data-i18n]', function (el) {
      var value = dict[el.getAttribute('data-i18n')];
      if (typeof value === 'string') el.textContent = value;
    });

    ATTRIBUTES.forEach(function (pair) {
      each('[' + pair[0] + ']', function (el) {
        var value = dict[el.getAttribute(pair[0])];
        if (typeof value === 'string') el.setAttribute(pair[1], value);
      });
    });

    if (typeof dict.homeTitle === 'string') document.title = dict.homeTitle;
    var desc = document.getElementById('metaDesc');
    if (desc && dict.metaDesc) desc.setAttribute('content', dict.metaDesc);
    var keys = document.getElementById('metaKey');
    if (keys && dict.metaKey) keys.setAttribute('content', dict.metaKey);

    updateMap(lang);
  }

  function load(lang) {
    if (cache[lang]) {
      apply(cache[lang], lang);
      return;
    }
    fetch('translations/' + lang + '.json?nocache=' + Math.random())
      .then(function (response) {
        if (!response.ok) throw new Error('HTTP ' + response.status);
        return response.json();
      })
      .then(function (data) {
        cache[lang] = data;
        // The visitor may have switched again while this file was loading
        if (window.CWLang.get() === lang) apply(data, lang);
      })
      .catch(function (error) {
        console.error('Ошибка при загрузке перевода:', error);
      });
  }

  load(window.CWLang.get());
  window.CWLang.onChange(load);
})();
