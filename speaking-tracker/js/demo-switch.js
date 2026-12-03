/* demo-switch.js — speaking-tracker.html is the ONLY page. Opened normally it talks to the real Apps Script API
 * (js/config.js). Opened as speaking-tracker.html?demo it runs the real backend code inside the browser instead
 * (demo/*: one sample student, data kept in this browser only — never touches the Google Sheet).
 * Must be the first script on the page: the demo files are written in before js/config.js runs. */
(function () {
  'use strict';
  if (!/[?&]demo(=|&|$)/.test(location.search)) return;
  document.write('<link rel="stylesheet" href="demo/demo.css">' +
    '<script src="demo/code-gs.js"><\/script><script src="demo/seed.js"><\/script><script src="demo/demo-backend.js"><\/script>');
})();
