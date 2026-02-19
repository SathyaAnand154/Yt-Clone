import { useState, useEffect, useRef, useCallback } from "react";
import { useParams } from "react-router-dom";
import VideoCard from "./VideoCard";
import Shimmer from "./Shimmer";

export default function SearchFeed() {
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [nextPageToken, setNextPageToken] = useState(null);
  const { searchTerm } = useParams();
  const loaderRef = useRef(null);

  const fetchSearchResults = useCallback(async (pageToken = "") => {
    if (!searchTerm) return;
    setLoading(true);
    const params = new URLSearchParams({
      part: "snippet",
      q: searchTerm,
      maxResults: "12",
      type: "video",
      key: import.meta.env.VITE_YOUTUBE_API_KEY,
    });
    if (pageToken) params.set("pageToken", pageToken);

    try {
      const response = await fetch(
        `https://www.googleapis.com/youtube/v3/search?${params.toString()}`
      );

      const data = await response.json();
      const formattedVideos = (data.items || []).map((item) => ({
        id: item.id.videoId,
        title: item.snippet.title,
        channel: item.snippet.channelTitle,
        thumbnail: item.snippet.thumbnails.high.url,
      }));

      setVideos((prev) => (pageToken ? [...prev, ...formattedVideos] : formattedVideos));
      setNextPageToken(data.nextPageToken || null);
    } catch (error) {
      console.error("Search API Error:", error);
    } finally {
      setLoading(false);
    }
  }, [searchTerm]);

  useEffect(() => {
    if (searchTerm) fetchSearchResults();
  }, [searchTerm, fetchSearchResults]);

  const loadMore = useCallback(async () => {
    if (!nextPageToken) return;
    setLoadingMore(true);
    await fetchSearchResults(nextPageToken);
    setLoadingMore(false);
  }, [fetchSearchResults, nextPageToken]);

  useEffect(() => {
    if (!loaderRef.current) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && !loadingMore && nextPageToken) {
            loadMore();
          }
        });
      },
      { root: null, rootMargin: "200px", threshold: 0 }
    );

    observer.observe(loaderRef.current);
    return () => observer.disconnect();
  }, [loadMore, loadingMore, nextPageToken]);

  return (
    <>
      <div className="p-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {loading
          ? Array.from({ length: 12 }).map((_, i) => <Shimmer key={i} />)
          : videos.map((v) => <VideoCard key={v.id} video={v} />)}
      </div>

      <div ref={loaderRef} className="flex justify-center p-4">
        {loadingMore && <div className="text-gray-500">Loading more...</div>}
      </div>
    </>
  );
}


