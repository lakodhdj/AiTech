import { useEffect } from 'react';

const BASE = 'AI Code Coach';

export function useDocumentTitle(pageTitle) {
  useEffect(() => {
    document.title = pageTitle ? `${pageTitle} · ${BASE}` : BASE;
  }, [pageTitle]);
}
