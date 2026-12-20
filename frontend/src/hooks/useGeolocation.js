import { useCallback, useState } from 'react';

/**
 * Browser geolocation hook.
 * Never forces GPS permission — surfaces clear, actionable messages when denied or unavailable.
 */
export function useGeolocation() {
  const [coords, setCoords] = useState(null);
  const [status, setStatus] = useState('idle'); // idle | requesting | granted | denied | unavailable
  const [error, setError] = useState('');

  const requestLocation = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setStatus('unavailable');
      setError('Location services are not supported by your browser. Please search or click on the map.');
      return;
    }

    setStatus('requesting');
    setError('');

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setCoords([position.coords.latitude, position.coords.longitude]);
        setStatus('granted');
        setError('');
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          setStatus('denied');
          setError(
            'Location permission was denied. You can still search by locality/PIN code or select a point manually on the map.'
          );
        } else if (err.code === err.TIMEOUT) {
          setStatus('unavailable');
          setError('Location request timed out. Please search for your locality or pick on the map.');
        } else {
          setStatus('unavailable');
          setError('Unable to determine your current position. Please select a location manually.');
        }
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 }
    );
  }, []);

  return { coords, status, error, requestLocation, setCoords };
}
