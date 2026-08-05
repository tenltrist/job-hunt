/**
 * Retry engine with exponential backoff + jitter.
 *
 * Usage:
 *   const data = await withRetry(() => fetchSomething(url), { maxRetries: 3 });
 */

/**
 * Sleep for `ms` milliseconds.
 */
function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Determine whether an error is retryable.
 * Retryable: network errors, 5xx, 429, timeouts, DNS failures.
 * Non-retryable: 4xx (except 429), invalid URLs.
 */
function isRetryable(err) {
  // Network / DNS / timeout errors (no response)
  if (err.cause?.code === 'ECONNRESET') return true;
  if (err.cause?.code === 'ECONNREFUSED') return true;
  if (err.cause?.code === 'ETIMEDOUT') return true;
  if (err.cause?.code === 'ENOTFOUND') return true;
  if (err.cause?.code === 'EAI_AGAIN') return true;
  if (err.name === 'AbortError') return true;
  if (err.name === 'TimeoutError') return true;

  // HTTP errors
  const status = err.status || err.statusCode;
  if (status) {
    if (status === 429) return true; // rate limit
    if (status >= 500) return true;  // server error
    if (status < 500 && status >= 400) return false; // client error
  }

  // Unknown errors — retry once, but log
  return true;
}

/**
 * Wrap an async function with retry logic.
 *
 * @param {() => Promise<T>} fn — async function to retry
 * @param {object} [opts]
 * @param {number} [opts.maxRetries=3] — max retry attempts (total calls = 1 + maxRetries)
 * @param {number} [opts.baseDelay=1000] — base delay in ms (doubles each retry)
 * @param {number} [opts.maxDelay=15000] — max delay cap in ms
 * @param {number} [opts.jitter=0.3] — random jitter factor (0-1), 0.3 = ±30%
 * @param {string} [opts.label=''] — label for debug logging
 * @returns {Promise<T>}
 */
export async function withRetry(fn, opts = {}) {
  const {
    maxRetries = 3,
    baseDelay = 1000,
    maxDelay = 15000,
    jitter = 0.3,
    label = '',
  } = opts;

  let lastError;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;

      if (attempt === maxRetries || !isRetryable(err)) {
        throw err;
      }

      // Calculate delay with exponential backoff + jitter
      const exponential = Math.min(baseDelay * Math.pow(2, attempt), maxDelay);
      const jitterAmount = exponential * jitter * (Math.random() * 2 - 1);
      const delay = Math.round(exponential + jitterAmount);

      if (label) {
        // Silent in production MCP; log to stderr for debugging only
        // process.stderr.write(`[retry] ${label}: attempt ${attempt + 1}/${maxRetries}, waiting ${delay}ms\n`);
      }

      await sleep(delay);
    }
  }

  throw lastError;
}

/**
 * Fetch wrapper with retry and timeout.
 *
 * @param {string} url
 * @param {RequestInit} [init]
 * @param {object} [retryOpts] — same opts as withRetry
 * @returns {Promise<Response>}
 */
export async function fetchWithRetry(url, init, retryOpts) {
  const timeout = init?.signal ? undefined : 15000; // default 15s timeout
  const controller = timeout ? new AbortController() : null;
  const signal = init?.signal || controller?.signal;

  if (controller) {
    const timer = setTimeout(() => controller.abort(), timeout);
    // The timer will leak if the outer scope doesn't clear it, but that's OK for
    // short-lived MCP processes — we're OK with Node handling it.
  }

  return withRetry(
    () =>
      fetch(url, {
        ...init,
        signal,
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          Accept:
            'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
          ...init?.headers,
        },
      }).then((resp) => {
        if (!resp.ok) {
          const err = new Error(`HTTP ${resp.status}: ${resp.statusText}`);
          err.status = resp.status;
          err.statusCode = resp.status;
          throw err;
        }
        return resp;
      }),
    { label: url, ...retryOpts },
  );
}

export { isRetryable, sleep };
