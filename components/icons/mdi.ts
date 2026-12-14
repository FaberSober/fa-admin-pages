import mdiUrl from '@iconify-json/mdi/icons.json?url';
import { addCollection } from '@iconify/react/offline';

let mdiIconsPromise: Promise<string[]> | undefined;

let registered = false;

export function isMdiLoaded() {
  return registered;
}

export function loadMdiIcons(): Promise<string[]> {
  mdiIconsPromise ??= fetch(mdiUrl).then(async (response) => {
    if (!response.ok) throw new Error('MDI 图标加载失败，HTTP ' + response.status);
    const collection = await response.json();
    if (collection?.prefix !== 'mdi' || !collection.icons) throw new Error('MDI 图标集合无效');
    addCollection(collection);
    registered = true;
    return [...Object.keys(collection.icons), ...Object.keys(collection.aliases ?? {})].sort();
  }).catch((error) => {
    mdiIconsPromise = undefined;
    throw error;
  });
  return mdiIconsPromise;
}
