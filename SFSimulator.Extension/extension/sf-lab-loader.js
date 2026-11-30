function sfLabLoad() {
  const runtime = globalThis.browser?.runtime ?? globalThis.chrome.runtime;
  const doc = document.head || document.documentElement;
  const styles = document.createElement('link');
  styles.rel = 'stylesheet';
  styles.href = runtime.getURL('styles.css');
  doc.appendChild(styles);

  const bootstrap = document.createElement('sf-lab');
  bootstrap.setAttribute('extension-base-url', runtime.getURL(''));
  document.body.appendChild(bootstrap);

  const main = document.createElement('script');
  main.type = 'module';
  main.src = runtime.getURL('main.js');
  setTimeout(function () {
    doc.appendChild(main);
  }, 300);
}

sfLabLoad();
