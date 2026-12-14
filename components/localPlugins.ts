const resources = new Map<string, Promise<void>>();

function loadResource(url: string) {
  const cached = resources.get(url);
  if (cached) return cached;

  const pending = new Promise<void>((resolve, reject) => {
    const element = url.endsWith('.css') ? document.createElement('link') : document.createElement('script');
    if (element instanceof HTMLLinkElement) {
      element.rel = 'stylesheet';
      element.href = url;
    } else {
      element.src = url;
      // Prism 由文档页面显式触发高亮。
      if (url.endsWith('/prism.js')) element.setAttribute('data-manual', '');
    }
    element.onload = () => resolve();
    element.onerror = () => {
      element.remove();
      reject(new Error(`加载失败：${url}`));
    };
    document.head.appendChild(element);
  }).catch((error) => {
    resources.delete(url);
    throw error;
  });
  resources.set(url, pending);
  return pending;
}

export async function loadVideoJs() {
  await Promise.all([
    loadResource('/plugins/videojs/8.3.0/video-js.min.css'),
    loadResource('/plugins/videojs/8.3.0/video.min.js'),
  ]);
  return window.videojs;
}

export async function loadHls() {
  await loadResource('/plugins/hls/hls.js@1.1.4/hls.min.js');
  return (window as Window & { Hls?: unknown }).Hls;
}

export async function highlightCode() {
  if (!document.querySelector('code[class*="lang-"], code[class*="language-"], [class*="lang-"] code, [class*="language-"] code')) return;
  try {
    await Promise.all([
      loadResource('/plugins/prism/1.29.0/prism.css'),
      loadResource('/plugins/prism/1.29.0/prism.js'),
    ]);
    window.Prism.highlightAll();
  } catch (error) {
    console.error(error);
  }
}
