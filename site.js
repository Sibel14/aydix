/* Aydix tanıtım sitesi — yalnız görsel canlandırma. İçerik JS olmadan da
   tamdır: sayılar HTML'de son hâliyle yazılıdır, film kontrollerle izlenebilir. */
(function () {
  'use strict';

  var kok = document.documentElement;
  kok.classList.add('js');
  var hareketAz = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Üst çubuk: kaydırınca camlaşır */
  var ust = document.getElementById('ust');
  var ustGuncelle = function () {
    ust.classList.toggle('dolu', window.scrollY > 24);
  };
  window.addEventListener('scroll', ustGuncelle, { passive: true });
  ustGuncelle();

  /* Belirme + sayaç */
  var bicim = function (deger, ondalik) {
    return deger.toLocaleString('tr-TR', {
      maximumFractionDigits: ondalik,
      minimumFractionDigits: ondalik,
    });
  };

  var say = function (el) {
    var hedef = parseFloat(el.getAttribute('data-say'));
    var ondalik = parseInt(el.getAttribute('data-ondalik') || '0', 10);
    var on = el.getAttribute('data-on') || '';
    var son = el.getAttribute('data-son') || '';
    var sure = 1600;
    var bas = null;
    var adim = function (t) {
      if (bas === null) bas = t;
      var p = Math.min(1, (t - bas) / sure);
      var e = 1 - Math.pow(1 - p, 4);
      el.textContent = on + bicim(hedef * e, ondalik) + son;
      if (p < 1) requestAnimationFrame(adim);
    };
    requestAnimationFrame(adim);
  };

  // Aynı kapsayıcıdaki öğelere sırayla gecikme
  var gruplar = new Map();
  document.querySelectorAll('.belir').forEach(function (el) {
    var ebeveyn = el.parentElement;
    var sira = gruplar.get(ebeveyn) || 0;
    el.style.setProperty('--gecikme', Math.min(sira * 0.09, 0.45) + 's');
    gruplar.set(ebeveyn, sira + 1);
  });

  if ('IntersectionObserver' in window && !hareketAz) {
    var gozcu = new IntersectionObserver(
      function (girdiler) {
        girdiler.forEach(function (g) {
          if (!g.isIntersecting) return;
          g.target.classList.add('gorundu');
          g.target.querySelectorAll('[data-say]').forEach(say);
          gozcu.unobserve(g.target);
        });
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.12 },
    );
    document.querySelectorAll('.belir').forEach(function (el) {
      gozcu.observe(el);
    });
    // Güvenlik ağı: tarayıcı kaydırma konumunu geri yüklediğinde ya da
    // gözcü geç kaldığında, ekranın üstünde kalan öğe gizli kalmasın
    var yetistir = function () {
      document.querySelectorAll('.belir:not(.gorundu)').forEach(function (el) {
        if (el.getBoundingClientRect().top < window.innerHeight * 0.95) {
          el.classList.add('gorundu');
          gozcu.unobserve(el);
        }
      });
    };
    window.addEventListener('load', function () {
      setTimeout(yetistir, 600);
    });
  } else {
    document.querySelectorAll('.belir').forEach(function (el) {
      el.classList.add('gorundu');
    });
  }

  /* Telefondaki film: görünürken oynar, dışarıdayken durur */
  var film = document.getElementById('tanitim');
  var ses = document.getElementById('ses');
  if (film) {
    if (hareketAz) {
      film.setAttribute('controls', '');
    } else if ('IntersectionObserver' in window) {
      new IntersectionObserver(
        function (girdiler) {
          girdiler.forEach(function (g) {
            if (g.isIntersecting) {
              var oynat = film.play();
              if (oynat && oynat.catch) oynat.catch(function () {});
            } else {
              film.pause();
            }
          });
        },
        { threshold: 0.25 },
      ).observe(film);
    }
  }

  if (ses && film) {
    ses.addEventListener('click', function () {
      var ac = film.muted;
      film.muted = !ac;
      if (ac) {
        film.currentTime = 0;
        var oynat = film.play();
        if (oynat && oynat.catch) oynat.catch(function () {});
      }
      ses.setAttribute('aria-pressed', ac ? 'true' : 'false');
      ses.querySelector('.ses-metin').textContent = ac ? 'Sesi kapat' : 'Sesi aç';
    });
  }

  /* Sinema modu */
  var sinema = document.getElementById('sinema');
  var sinemaFilm = document.getElementById('sinema-video');
  var sinemaKapat = function () {
    if (sinemaFilm) sinemaFilm.pause();
    if (sinema.open) sinema.close();
  };
  document.querySelectorAll('[data-film-ac]').forEach(function (d) {
    d.addEventListener('click', function () {
      if (!sinema || typeof sinema.showModal !== 'function') {
        window.open('aydix-tanitim.mp4', '_blank');
        return;
      }
      if (film) film.pause();
      sinema.showModal();
      sinemaFilm.currentTime = 0;
      sinemaFilm.muted = false;
      var oynat = sinemaFilm.play();
      if (oynat && oynat.catch) oynat.catch(function () {});
    });
  });
  if (sinema) {
    sinema.querySelector('[data-film-kapat]').addEventListener('click', sinemaKapat);
    sinema.addEventListener('click', function (e) {
      if (e.target === sinema) sinemaKapat();
    });
    sinema.addEventListener('close', function () {
      if (sinemaFilm) sinemaFilm.pause();
      // Telefondaki film ekrandaysa kaldığı yerden sessiz sürsün
      if (film && !hareketAz) {
        var r = film.getBoundingClientRect();
        if (r.bottom > 0 && r.top < window.innerHeight) {
          var oynat = film.play();
          if (oynat && oynat.catch) oynat.catch(function () {});
        }
      }
    });
  }

  /* Öncesi/sonrası kaydıracı */
  var oda = document.getElementById('oda');
  var kaydirac = document.getElementById('oda-kaydirac');
  if (oda && kaydirac) {
    var odaGuncelle = function () {
      oda.style.setProperty('--konum', kaydirac.value + '%');
    };
    kaydirac.addEventListener('input', odaGuncelle);
    odaGuncelle();
  }

  /* Özellik kartlarında imleci izleyen ışık */
  if (!hareketAz) {
    document.querySelectorAll('.ozellik').forEach(function (kart) {
      kart.addEventListener('pointermove', function (e) {
        var r = kart.getBoundingClientRect();
        kart.style.setProperty('--mx', e.clientX - r.left + 'px');
        kart.style.setProperty('--my', e.clientY - r.top + 'px');
      });
    });
  }
})();
