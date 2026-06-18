import { useState, useEffect, useRef } from 'react';

/**
 * @param isLoading The raw loading state from your API/Store
 * @param delay Time to wait before showing the skeleton (ms)
 * @param minDisplayTime Minimum time to show the skeleton once visible (ms)
 */
export function useDelayedLoading(isLoading: boolean, delay = 100, minDisplayTime = 500) {
    const [shouldShow, setShouldShow] = useState(false);
    const loadingStartTime = useRef<number | null>(null);
    const timerRef = useRef<NodeJS.Timeout | null>(null);

    useEffect(() => {
        // Clear any existing timers when isLoading changes or component unmounts
        if (timerRef.current) clearTimeout(timerRef.current);

        if (isLoading) {
            // If we are starting to load, wait 'delay' ms before showing the skeleton
            timerRef.current = setTimeout(() => {
                setShouldShow(true);
                loadingStartTime.current = Date.now();
            }, delay);
        } else {
            // If loading is finished
            if (shouldShow && loadingStartTime.current) {
                // If the skeleton was already shown, check how long it's been visible
                const visibleTime = Date.now() - loadingStartTime.current;
                const remainingTime = Math.max(0, minDisplayTime - visibleTime);

                if (remainingTime > 0) {
                    // Keep it visible for the remaining minimum time
                    timerRef.current = setTimeout(() => {
                        setShouldShow(false);
                        loadingStartTime.current = null;
                    }, remainingTime);
                } else {
                    // It's been visible long enough, hide immediately
                    setShouldShow(false);
                    loadingStartTime.current = null;
                }
            } else {
                // Skeleton was never shown because loading was too fast
                setShouldShow(false);
                loadingStartTime.current = null;
            }
        }

        return () => {
            if (timerRef.current) clearTimeout(timerRef.current);
        };
    }, [isLoading, delay, minDisplayTime, shouldShow]);

    return shouldShow;
}
