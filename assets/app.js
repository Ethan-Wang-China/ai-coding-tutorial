/* ============================================================
   交互逻辑 · 纯原生 JS · 渐进增强 · 含 reduced-motion 降级
   ============================================================ */
(function () {
  'use strict';
  var REDUCE = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  document.addEventListener('DOMContentLoaded', function () {
    initReveal();
    initProgress();
    initTerminals();
    initFlips();
    initSeg();
    initQuiz();
    initFaq();
  });

  /* ---- 滚动淡入 ---- */
  function initReveal() {
    var els = document.querySelectorAll('.reveal');
    if (REDUCE || !('IntersectionObserver' in window)) {
      els.forEach(function (e) { e.classList.add('in'); });
      return;
    }
    // threshold:0 + 正的底部 rootMargin：元素接近视口即点亮，
    // 确保紧贴页脚的最后一个区块也能可靠触发（避免永久隐藏）。
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { threshold: 0, rootMargin: '0px 0px 12% 0px' });
    els.forEach(function (e) { io.observe(e); });
  }

  /* ---- 顶部阅读进度条 ---- */
  function initProgress() {
    var bar = document.querySelector('.progress');
    if (!bar) return;
    function upd() {
      var h = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.width = (h > 0 ? (window.scrollY / h) * 100 : 0) + '%';
    }
    window.addEventListener('scroll', upd, { passive: true });
    window.addEventListener('resize', upd);
    upd();
  }

  /* ---- 可操作仿真终端 ---- */
  function initTerminals() {
    document.querySelectorAll('.term').forEach(function (term) {
      term.classList.add('js');

      // 复制按钮
      var copyText = term.getAttribute('data-copy');
      if (!copyText) {
        var firstCmd = term.querySelector('.ln--cmd .t');
        if (firstCmd) copyText = firstCmd.textContent;
      }
      if (copyText) {
        var cp = document.createElement('button');
        cp.className = 'term__copy'; cp.type = 'button'; cp.textContent = '复制';
        cp.addEventListener('click', function () {
          copyToClipboard(copyText);
          cp.textContent = '已复制 ✓'; cp.classList.add('done');
          setTimeout(function () { cp.textContent = '复制'; cp.classList.remove('done'); }, 1600);
        });
        term.appendChild(cp);
      }

      // 运行按钮
      var run = document.createElement('button');
      run.className = 'term__run'; run.type = 'button';
      run.innerHTML = '<span>▶</span> 运行';
      run.addEventListener('click', function () { runTerm(term, run); });
      term.appendChild(run);
    });
  }

  function runTerm(term, run) {
    if (term.classList.contains('running')) return;
    var lines = [].slice.call(term.querySelectorAll('.ln'));
    var body = term.querySelector('.term__body');
    term.classList.add('running');
    run.innerHTML = '<span>↻</span> 运行中';

    lines.forEach(function (l) {
      l.classList.remove('show');
      var t = l.querySelector('.t');
      if (t) { if (!t.dataset.full) t.dataset.full = t.textContent; t.textContent = ''; }
    });

    var i = 0;
    function done() {
      term.classList.remove('running');
      run.innerHTML = '<span>↻</span> 再来一次';
    }
    function next() {
      if (i >= lines.length) { done(); return; }
      var line = lines[i];
      line.classList.add('show');
      if (body) body.scrollTop = body.scrollHeight;
      var t = line.querySelector('.t');
      var isCmd = line.classList.contains('ln--cmd') || line.classList.contains('ln--type');

      if (t && !REDUCE) {
        typeText(t, t.dataset.full, function () {
          i++; setTimeout(next, isCmd ? 320 : 120);
        });
      } else {
        if (t) t.textContent = t.dataset.full;
        i++;
        setTimeout(next, REDUCE ? 40 : (isCmd ? 160 : 240));
      }
    }
    next();
  }

  function typeText(el, text, cb) {
    var caret = document.createElement('span');
    caret.className = 'caret';
    el.parentNode.appendChild(caret);
    var j = 0;
    var speed = text.length > 38 ? 20 : 40;
    (function tick() {
      if (j <= text.length) {
        el.textContent = text.slice(0, j);
        j++; setTimeout(tick, speed);
      } else { caret.parentNode && caret.parentNode.removeChild(caret); cb(); }
    })();
  }

  /* ---- 翻翻卡 ---- */
  function initFlips() {
    document.querySelectorAll('.flip').forEach(function (f) {
      f.setAttribute('role', 'button');
      f.setAttribute('tabindex', '0');
      function toggle() { f.classList.toggle('flipped'); }
      f.addEventListener('click', toggle);
      f.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); }
      });
    });
  }

  /* ---- 切换器（对比页演示） ---- */
  function initSeg() {
    document.querySelectorAll('[data-seg]').forEach(function (seg) {
      var btns = [].slice.call(seg.querySelectorAll('button'));
      btns.forEach(function (b) {
        b.addEventListener('click', function () {
          btns.forEach(function (x) { x.classList.remove('on'); });
          b.classList.add('on');
          var id = b.getAttribute('data-target');
          document.querySelectorAll('.swap').forEach(function (s) {
            s.classList.toggle('on', s.id === id);
          });
        });
      });
    });
  }

  /* ---- "三问帮你选"测验 ---- */
  function initQuiz() {
    document.querySelectorAll('[data-quiz]').forEach(function (quiz) {
      var blocks = [].slice.call(quiz.querySelectorAll('[data-q]'));
      var picks = {};
      blocks.forEach(function (block, idx) {
        var opts = [].slice.call(block.querySelectorAll('.opt'));
        opts.forEach(function (opt) {
          opt.addEventListener('click', function () {
            opts.forEach(function (o) { o.classList.remove('pick-c', 'pick-x'); });
            var pick = opt.getAttribute('data-pick');
            opt.classList.add(pick === 'c' ? 'pick-c' : 'pick-x');
            picks[idx] = pick;
            if (Object.keys(picks).length === blocks.length) showResult(quiz, picks);
          });
        });
      });
    });
  }

  function showResult(quiz, picks) {
    var c = 0, x = 0;
    Object.keys(picks).forEach(function (k) { picks[k] === 'c' ? c++ : x++; });
    var res = quiz.querySelector('[data-result]');
    if (!res) return;
    var big = res.querySelector('[data-rectext]');
    var desc = res.querySelector('[data-recdesc]');
    res.classList.remove('verdict-c', 'verdict-x', 'verdict-both');
    if (c > x) {
      big.textContent = '👉 选 Claude Code';
      desc.innerHTML = '你更看重<b>代码质量和复杂项目</b>。Claude Code 会先把整个项目读懂再动手，适合改大工程、追求结果稳。';
      res.classList.add('verdict-c');
      big.className = 'big grad-c';
    } else if (x > c) {
      big.textContent = '👉 选 Codex CLI';
      desc.innerHTML = '你更看重<b>速度、省钱、上手快</b>。Codex 跑得快、省 token，装一行命令就能用，适合预算有限或快速试。';
      res.classList.add('verdict-x');
      big.className = 'big grad-x';
    } else {
      big.textContent = '🤝 两个都适合你';
      desc.innerHTML = '需求比较均衡。建议<b>先用 Codex 上手</b>（装起来最快），熟了再装 Claude Code 对比手感——很多人最后两个都留着。';
      res.classList.add('verdict-both');
      big.className = 'big grad';
    }
    res.classList.add('show');
    res.scrollIntoView({ behavior: REDUCE ? 'auto' : 'smooth', block: 'center' });
  }

  /* ---- FAQ 折叠 ---- */
  function initFaq() {
    document.querySelectorAll('.faq__q').forEach(function (q) {
      q.addEventListener('click', function () {
        var item = q.closest('.faq__item');
        var ans = item.querySelector('.faq__a');
        var open = item.classList.toggle('open');
        ans.style.maxHeight = open ? (ans.scrollHeight + 'px') : '0';
      });
    });
  }

  /* ---- 复制到剪贴板（带降级） ---- */
  function copyToClipboard(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).catch(fallback);
    } else { fallback(); }
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); } catch (e) {}
      document.body.removeChild(ta);
    }
  }
})();
