export const NETWORK_ERROR_MESSAGE =
  "We couldn't reach the server. Check your internet connection and try again.";

export async function fetchJson(url, options = {}) {
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    throw new Error(NETWORK_ERROR_MESSAGE);
  }

  let response;

  try {
    response = await fetch(url, options);
  } catch (err) {
    if (err.name === "AbortError") {
      throw err;
    }

    throw new Error(NETWORK_ERROR_MESSAGE, { cause: err });
  }

  let data = null;

  try {
    data = await response.json();
  } catch (err) {
    if (err.name === "AbortError") {
      throw err;
    }
  }

  return { response, data };
}
