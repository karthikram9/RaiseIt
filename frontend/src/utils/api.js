export const handleApiError = (err) => {
  console.error(err);
  return err?.response?.data?.error || 'Server error';
};

export const fetchWithRetry = async (fn, retries = 2) => {
  try {
    return await fn();
  } catch (err) {
    if (retries === 0) throw err;
    await new Promise(r => setTimeout(r, 2000));
    return fetchWithRetry(fn, retries - 1);
  }
};
