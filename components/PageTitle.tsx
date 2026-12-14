import { useTitle } from 'ahooks';

export default function PageTitle({ name, site }: { name?: string; site?: string }) {
  useTitle([name, site].filter(Boolean).join(' | '), { restoreOnUnmount: true });
  return null;
}
