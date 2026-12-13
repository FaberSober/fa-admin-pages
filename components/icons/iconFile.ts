export const maxSvgBytes = 16 * 1024;

export function getSvgError(source: string) {
  if (new TextEncoder().encode(source).length > maxSvgBytes) return 'SVG 源码不能超过 16 KB';
  if (!source.trim()) return undefined;

  const document = new DOMParser().parseFromString(source.trim(), 'image/svg+xml');
  if (document.doctype
      || document.documentElement.localName !== 'svg'
      || document.documentElement.namespaceURI !== 'http://www.w3.org/2000/svg'
      || document.getElementsByTagName('parsererror').length > 0) {
    return '请输入有效的 SVG 源码';
  }
  return undefined;
}

export async function readIconImage(file: File) {
  if (!file.size || file.size > 100 * 1024) throw new Error('图片大小不能超过 100 KB');
  const bytes = new DataView(await file.arrayBuffer());
  const ext = file.name.split('.').pop()?.toLowerCase();
  const tag = (offset: number) => String.fromCharCode(...new Uint8Array(bytes.buffer, offset, 4));
  const png = ext === 'png' && bytes.byteLength >= 8 && bytes.getUint32(0) === 0x89504e47 && bytes.getUint32(4) === 0x0d0a1a0a;
  const webp = ext === 'webp' && bytes.byteLength >= 12 && tag(0) === 'RIFF' && tag(8) === 'WEBP';
  const jpeg = (ext === 'jpg' || ext === 'jpeg') && bytes.byteLength >= 3 && bytes.getUint16(0) === 0xffd8 && bytes.getUint8(2) === 255;
  if (!png && !webp && !jpeg) throw new Error('请选择扩展名与内容一致的 PNG、JPEG 或 WebP 图片');
  if (!jpeg) {
    for (let pos = webp ? 12 : 8; pos + 8 <= bytes.byteLength;) {
      const chunk = tag(webp ? pos : pos + 4);
      if (['acTL', 'ANIM', 'ANMF'].includes(chunk)) throw new Error('不支持动态图片');
      const length = bytes.getUint32(webp ? pos + 4 : pos, webp);
      pos += length + (webp ? 8 + (length & 1) : 12);
    }
  }
  const image = await createImageBitmap(file);
  const tooLarge = image.width > 512 || image.height > 512;
  image.close();
  if (tooLarge) throw new Error('图片宽高均不能超过 512 像素');
  return URL.createObjectURL(file);
}
