// Offline subprocess fixture: leaves time for stdin EOF before completing a request.
globalThis.fetch = async () => {
  await new Promise((r) => setTimeout(r, 30));
  return new Response('<div class="intern-wrap intern-item"><a href="/intern/detail/test" class="intern-detail__job">AI实习</a></div>' + ' '.repeat(600));
};
