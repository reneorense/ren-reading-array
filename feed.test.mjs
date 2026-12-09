import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadLabEdition } from './feed.mjs';

const NOW=Date.parse('2026-12-09T08:30:00Z');
const post=(id,extra={})=>({id,link:'https://reneorense.wordpress.com/'+id+'/',date_gmt:'2026-12-09T07:00:00',status:'publish',...extra});
const answer=data=>({ok:true,json:async()=>data});

test('requests embedding links and returns five valid published posts newest-first',async()=>{
  const rows=await loadLabEdition({now:NOW,fetcher:async url=>{
    const query=new URL(url).searchParams;
    assert.equal(query.get('status'),'publish');
    assert.match(query.get('_fields'),/(^|,)_links(,|$)/);
    assert.match(query.get('_fields'),/(^|,)_embedded(,|$)/);
    return answer([post(1),post(3),post(2),post(6,{date_gmt:'2026-12-09T07:10:00+00:00'}),post(5),post(4),
      post(7,{content:{protected:true}}),post(8,{status:'draft'}),post(9,{date_gmt:'2026-12-09T08:31:00Z'}),
      post(10,{link:'https://example.com/not-wordpress'})]);
  }});
  assert.deepEqual(rows.map(r=>r.post.id),[6,5,4,3,2]);
});

test('uses the assigned attachment, with per-post fallback when embedded media is absent or mismatched',async()=>{
  const embedded={id:11,source_url:'https://example.com/eleven.jpg'};
  const fallback={id:12,source_url:'https://example.com/twelve.jpg'};
  const requests=[];
  const rows=await loadLabEdition({now:NOW,fetcher:async url=>{
    const path=new URL(url).pathname;
    requests.push(path);
    if(path.endsWith('/posts'))return answer([
      post(1,{featured_media:11,_embedded:{'wp:featuredmedia':[embedded]}}),
      post(2,{featured_media:12,_embedded:{'wp:featuredmedia':[embedded]}})]);
    assert.ok(path.endsWith('/media/12'));
    return answer(fallback);
  }});
  assert.deepEqual(rows.map(r=>r.media.source_url),[fallback.source_url,embedded.source_url]);
  assert.equal(requests.length,2);
});
