import { useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';

// Each page calls usePageMeta({title, crumb}) to set the header title and description.
export function usePageMeta({ title, crumb }) {
  const ctx = useOutletContext();
  useEffect(() => {
    ctx?.setMeta?.({ title, crumb });
  }, [title, crumb]);
}
