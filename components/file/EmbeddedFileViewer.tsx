import { FileViewer, type FileSource } from '@fa/file-viewer/viewer';
import { ThemeLayoutContext } from '@fa/ui';
import { useContext, useEffect, useState } from 'react';
import { loadPdf } from './loadPdf';
import fileSaveApi from '../../services/base/admin/fileSave';
import { embeddedSource, memberFormat } from './embeddedSource';

interface Props {
  name: string;
  session: string;
  format: string;
  download: boolean;
  reload: () => void;
}

function Member({ source }: { source: FileSource }) {
  const { themeDark } = useContext(ThemeLayoutContext);
  return <FileViewer source={source} dark={themeDark} />;
}

async function loadSource({ session, name, format, download }: Omit<Props, 'reload'>, signal: AbortSignal): Promise<FileSource> {
  if (format !== 'zip') {
    const blob = await fileSaveApi.previewDocument(session, format !== 'pdf', signal);
    return embeddedSource(blob, name, format, signal, download, loadPdf);
  }
  const { revision, entries } = await fileSaveApi.previewArchive(session, signal);
  return {
    kind: 'zip',
    archiveId: revision,
    name,
    entries,
    async openEntry(index, memberSignal) {
      const entry = entries[index];
      if (!entry || entry.reason) return { error: '该成员不支持预览' };
      try {
        const blob = await fileSaveApi.previewMember(session, revision, index, memberSignal);
        const source = await embeddedSource(blob, entry.path, memberFormat(entry.path), memberSignal, download, loadPdf);
        return { content: <Member source={source} /> };
      } catch {
        return { error: '成员读取失败，若授权过期请重新加载预览' };
      }
    },
  };
}

export default function EmbeddedFileViewer({ session, name, format, download, reload }: Props) {
  const { themeDark } = useContext(ThemeLayoutContext);
  const [source, setSource] = useState<FileSource>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setSource(undefined);
    setFailed(false);
    loadSource({ session, name, format, download }, signal)
      .then((result) => {
        if (!signal.aborted) setSource(result);
      })
      .catch(() => {
        if (!signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [session, name, format, download]);
  if (failed) return <FileViewer dark={themeDark} status="alert" message="预览失败，请检查文件格式、大小或授权" retry={reload} />;
  return <FileViewer dark={themeDark} source={source} />;
}
