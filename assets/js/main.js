/**
 * Comportamiento común a todas las páginas: menú móvil y año del pie de página.
 * Se carga como script normal (no módulo) para funcionar aunque falle otro archivo.
 */
(function () {
    'use strict';

    // Año actual en el pie de página
    var year = document.getElementById('current-year');
    if (year) year.textContent = String(new Date().getFullYear());

    // Menú móvil
    var toggle = document.getElementById('menu-toggle');
    var menu = document.getElementById('mobile-menu');
    if (!toggle || !menu) return;

    function setOpen(open) {
        toggle.setAttribute('aria-expanded', String(open));
        toggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
        toggle.querySelector('.icon-open').hidden = open;
        toggle.querySelector('.icon-close').hidden = !open;
        menu.hidden = !open;
        document.body.style.overflow = open ? 'hidden' : '';
    }

    toggle.addEventListener('click', function () {
        setOpen(toggle.getAttribute('aria-expanded') !== 'true');
    });

    document.addEventListener('keydown', function (event) {
        if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
            setOpen(false);
            toggle.focus();
        }
    });

    menu.addEventListener('click', function (event) {
        if (event.target.closest('a')) setOpen(false);
    });

    // Si se agranda la pantalla con el menú abierto, ciérralo
    window.matchMedia('(min-width: 1024px)').addEventListener('change', function (e) {
        if (e.matches) setOpen(false);
    });
})();
