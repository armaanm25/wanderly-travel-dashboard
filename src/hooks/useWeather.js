import { useEffect, useState } from "react";

import { fetchWeather } from "../api/wanderly";

// place: { destination: "dubai" } or { country: "ARE" }, or null to skip.
export default function useWeather(place) {
  const [retryCount, setRetryCount] = useState(0);
  const [result, setResult] = useState({ key: "", data: null, error: "" });

  const placeKey = place
    ? `${place.destination ? `d:${place.destination}` : `c:${place.country}`}`
    : "";
  const requestKey = placeKey ? `${placeKey}#${retryCount}` : "";

  useEffect(() => {
    if (!requestKey) return undefined;

    const controller = new AbortController();
    const [kind, id] = requestKey.split("#")[0].split(":");
    const query = kind === "d" ? { destination: id } : { country: id };

    fetchWeather(query, controller.signal)
      .then((data) => setResult({ key: requestKey, data, error: "" }))
      .catch((err) => {
        if (err.name !== "AbortError") {
          setResult({ key: requestKey, data: null, error: err.message });
        }
      });

    return () => controller.abort();
  }, [requestKey]);

  const loading = Boolean(requestKey) && result.key !== requestKey;

  return {
    loading,
    data: loading ? null : result.data,
    error: loading ? "" : result.error,
    retry: () => setRetryCount((count) => count + 1),
  };
}
