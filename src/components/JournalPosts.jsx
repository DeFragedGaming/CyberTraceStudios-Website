import React, { useEffect, useState } from "react";

const categories = ["Studio news","Development","Release notes","Cybersecurity","Community"];
function formattedDate(value) {
  return new Intl.DateTimeFormat("en-US", { dateStyle:"long", timeZone:"UTC" }).format(new Date(value));
}
function useJournal(page, category) {
  const [state,setState] = useState({ posts:[], loading:true, error:false, hasMore:false });
  useEffect(() => {
    const controller = new AbortController();
    setState({ posts:[], loading:true, error:false, hasMore:false });
    const query = new URLSearchParams({ page:String(page), ...(category ? {category} : {}) });
    fetch("/api/blog?" + query, { signal:controller.signal, credentials:"omit" }).then(response => {
      if (!response.ok) throw new Error("Unavailable");
      return response.json();
    }).then(data => {
      if (!Array.isArray(data.posts)) throw new Error("Invalid response");
      setState({ posts:data.posts, loading:false, error:false, hasMore:Boolean(data.hasMore) });
    }).catch(error => {
      if (error.name !== "AbortError") setState({ posts:[], loading:false, error:true, hasMore:false });
    });
    return () => controller.abort();
  },[page,category]);
  return state;
}
function PostMeta({post}) {
  return <div className="news-meta"><span className="status">{post.category}</span><time dateTime={post.publishedAt}>{formattedDate(post.publishedAt)}</time></div>;
}
export function JournalPosts() {
  const [category,setCategory] = useState("");
  const [page,setPage] = useState(1);
  const {posts,loading,error,hasMore} = useJournal(page,category);
  return <section className="dynamic-journal" aria-labelledby="recent-journal">
    <div className="sectionhead"><div><h2 id="recent-journal">Latest updates</h2><p>News and development posts from the studio.</p></div><label className="journal-filter">Category <select value={category} onChange={e=>{setCategory(e.target.value);setPage(1);}}><option value="">All categories</option>{categories.map(c=><option value={c} key={c}>{c}</option>)}</select></label></div>
    {loading ? <div className="note" role="status">Loading recent updates…</div> : error ? <div className="note">Recent posts are temporarily unavailable. The journal archive below is still accessible.</div> : posts.length ? <div className="journal-post-grid">{posts.map(post=><article className="panel journal-post" key={post.slug}><PostMeta post={post}/><h3><a href={"/blog/"+post.slug}>{post.title}</a></h3><p>{post.excerpt}</p>{post.tags.length>0&&<div className="journal-taglist">{post.tags.map(tag=><span key={tag}>{tag}</span>)}</div>}<a className="textlink" href={"/blog/"+post.slug}>Read article</a></article>)}</div> : <div className="note">{category ? "No published posts in this category." : "New updates will appear here as they are published."}</div>}
    {!loading&&!error&&(page>1||hasMore)?<div className="journal-pagination">{page>1&&<button className="btn secondary" onClick={()=>setPage(p=>p-1)}>Previous</button>}<span>Page {page}</span>{hasMore&&page<100&&<button className="btn secondary" onClick={()=>setPage(p=>p+1)}>Next</button>}</div>:null}
  </section>;
}
export function LatestJournal({ children }) {
  const {posts} = useJournal(1,"");
  const post=posts[0];
  return post ? <article className="news-teaser"><PostMeta post={post}/><h3>{post.title}</h3><p>{post.excerpt}</p><a className="btn secondary" href={"/blog/"+post.slug}>Read article</a></article> : children;
}
