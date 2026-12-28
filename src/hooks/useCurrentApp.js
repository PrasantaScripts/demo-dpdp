import { useSelector, useDispatch } from 'react-redux';
import { setCurrentApp } from '../app/store.js';

// Returns [currentApp, setId]. currentApp is the full Application object from
// the loaded list, or null if the list hasn't loaded or the id doesn't match.
export function useCurrentApp() {
  const dispatch = useDispatch();
  const currentAppId = useSelector((s) => s.session.currentAppId);
  const appList = useSelector((s) => s.session.appList);
  const current = appList.find((a) => a.id === currentAppId) || null;
  function setId(id) { dispatch(setCurrentApp(id)); }
  return [current, setId, appList];
}
