// WordPress derives REST embeddings from _links; keep both fields in the query.
const API = 'https://public-api.wordpress.com/wp/v2/sites/reneorense.wordpress.com';
function postTime(post) {
  const utc = post.date_gmt;
  return Date.parse(utc && !/(?:Z|[+-]\d{2}:?\d{2})$/i.test(utc) ? utc + 'Z' : (utc || post.date));
}
export async function loadLabEdition({fetcher=fetch,signal,now=Date.now()}={}) {
  const endpoint = API + '/posts';
  const params = new URLSearchParams({
    status: 'publish',
    per_page: '5',
    page: '1',
    orderby: 'date',
    order: 'desc',
    _embed: 'wp:featuredmedia,wp:term',
    _fields: 'id,title,link,date,date_gmt,modified_gmt,status,content.protected,featured_media,_links,_embedded'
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
    const stamp = postTime(post);
    return Number.isInteger(post.id) &&
      post.status === 'publish' &&
      typeof post.link === 'string' &&
      post.link.startsWith('https://reneorense.wordpress.com/') &&
      !post.password &&
      !post.content?.protected &&
      Number.isFinite(stamp) &&
      stamp <= now;
  });
  published.sort((a,b) => postTime(b) - postTime(a) || b.id - a.id);
  return Promise.all(published.slice(0,5).map(async post => {
    const terms = post._embedded?.['wp:term']?.flat?.() ?? [];
    const lab = terms.find(term => (term.slug || '').startsWith('ren-') && (term.slug || '').endsWith('-lab'));
    let media = post._embedded?.['wp:featuredmedia']?.[0];
    if (Number.isInteger(post.featured_media) && post.featured_media > 0 &&
        (media?.id !== post.featured_media || !media.source_url)) {
      // Retrieve just this post's assigned attachment if an embed was omitted.
      // Never use a different post's image or leak a protected/draft item.
      media = null;
      try {
        const response = await fetcher(API + '/media/' + post.featured_media +
          '?_fields=id,source_url,media_details,modified_gmt', {signal, credentials: 'omit', cache: 'no-store'});
        if (response.ok) {
          const attachment = await response.json();
          if (attachment.id === post.featured_media) media = attachment;
        }
      } catch { /* The article link is still useful without an image. */ }
    }
    return { post, media, lab: { name: lab?.name || 'REN AFTERHOURS' } };
  }));
}
