import { useState, useCallback } from 'react';

// Finalytix data service
export interface FinalytixData {
    change: string;
    today: string;
    yesterday: string;
}

// Static user ID for Finalytix API
const FINALYTIX_USER_ID = 'D9ED45E9-D154-4990-8453-6800045DA5D8';
const FINALYTIX_API_URL = 'https://cynthetixapi-fha0fdd0eacee4cp.westus-01.azurewebsites.net/tempFinalytixData';

/**
 * Fetches Finalytix data from the API
 * @returns Promise<FinalytixData>
 */
export const fetchFinalytixData = async (): Promise<FinalytixData> => {
    try {
        const response = await fetch(FINALYTIX_API_URL, {
            method: 'GET',
            headers: {
                'x-user-external-id': FINALYTIX_USER_ID,
                'Content-Type': 'application/json',
            },
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data: FinalytixData = await response.json();
        return data;
    } catch (error) {
        console.error('Error fetching Finalytix data:', error);
        throw error;
    }
};

/**
 * Hook to fetch Finalytix data with loading and error states
 */
export const useFinalytixData = () => {
    const [data, setData] = useState<FinalytixData | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const fetchData = useCallback(async () => {
        setLoading(true);
        setError(null);

        try {
            const result = await fetchFinalytixData();
            setData(result);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to fetch data');
        } finally {
            setLoading(false);
        }
    }, []);

    return {
        data,
        loading,
        error,
        fetchData,
    };
};
