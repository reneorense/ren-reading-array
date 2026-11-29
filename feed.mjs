export async function loadLabEdition({fetcher=fetch,signal,now=Date.now()}={}) {
  const endpoint = 'https://public-api.wordpress.com/wp/v2/sites/reneorense.wordpress.com/posts';
  const params = new URLSearchParams({
    status: 'publish',
    per_page: '5',
    page: '1',
    orderby: 'date',
    order: 'desc',
    _embed: 'wp:featuredmedia,wp:term',
    _fields: 'id,title,link,date,date_gmt,status,password,content,categories,_embedded'
  });
  const response = await fetcher(endpoint + '?' + params.toString(), {
    signal,
    credentials: 'omit',
    cache: 'no-store'
  });
  if (!response.ok) throw new Error('WordPress feed unavailable: ' + response.status);
  const rows = await response.json();
  if (!Array.isArray(rows)) throw new Error('Invalid WordPress feed');
  const published = rows.filter(post => {
    const rawDate = post.date_gmt || post.date;
    const stamp = Date.parse(post.date_gmt && !/[zZ]|[+-]\\d\\d:\\d\\d$/.test(post.date_gmt) ? post.date_gmt + 'Z' : rawDate);
    return Number.isInteger(post.id) &&
      post.status === 'publish' &&
      typeof post.link === 'string' &&
      post.link.startsWith('https://reneorense.wordpress.com/') &&
      !post.password &&
      !post.content?.protected &&
      Number.isFinite(stamp) &&
      stamp <= now;
  });
  published.sort((a,b) => {
    const dateA = Date.parse(a.date_gmt && !/[zZ]|[+-]\\d\\d:\\d\\d$/.test(a.date_gmt) ? a.date_gmt + 'Z' : (a.date_gmt || a.date));
    const dateB = Date.parse(b.date_gmt && !/[zZ]|[+-]\\d\\d:\\d\\d$/.test(b.date_gmt) ? b.date_gmt + 'Z' : (b.date_gmt || b.date));
    return dateB - dateA || b.id - a.id;
  });
  return published.slice(0,5).map(post => {
    const terms = post._embedded?.['wp:term']?.flat?.() ?? [];
    const lab = terms.find(term => (term.slug || '').startsWith('ren-') && (term.slug || '').endsWith('-lab'));
    return { post, lab: { name: lab?.name || 'REN AFTERHOURS' } };
  });
}
