import { useEffect, useState, useRef, useCallback } from "react";
import VideoCard from "./VideoCard";
import Shimmer from "./Shimmer";

export default function Feed() {
	const [videos, setVideos] = useState([]);
	const [loading, setLoading] = useState(true);
	const [loadingMore, setLoadingMore] = useState(false);
	const [nextPageToken, setNextPageToken] = useState(null);
	const loaderRef = useRef(null);

	const fetchVideos = useCallback(async (pageToken = "") => {
		const params = new URLSearchParams({
			part: "snippet",
			chart: "mostPopular",
			regionCode: "US",
			maxResults: "12",
			key: import.meta.env.VITE_YOUTUBE_API_KEY,
		});
		if (pageToken) params.set("pageToken", pageToken);

		try {
			const res = await fetch(`https://www.googleapis.com/youtube/v3/videos?${params.toString()}`);
			const data = await res.json();

			const formatted = (data.items || []).map((video) => ({
				id: video.id,
				title: video.snippet.title,
				channel: video.snippet.channelTitle,
				thumbnail: video.snippet.thumbnails.high.url,
			}));

			setVideos((prev) => (pageToken ? [...prev, ...formatted] : formatted));
			setNextPageToken(data.nextPageToken || null);
		} catch (err) {
			console.error("API Error:", err);
		}
	}, []);

	useEffect(() => {
		let mounted = true;
		(async () => {
			if (!mounted) return;
			setLoading(true);
			await fetchVideos();
			setLoading(false);
		})();
		return () => (mounted = false);
	}, [fetchVideos]);

	const loadMore = useCallback(async () => {
		if (!nextPageToken) return;
		setLoadingMore(true);
		await fetchVideos(nextPageToken);
		setLoadingMore(false);
	}, [fetchVideos, nextPageToken]);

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
			<div className="p-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
				{loading
					? Array.from({ length: 12 }).map((_, i) => <Shimmer key={i} />)
					: videos.map((video) => <VideoCard key={video.id} video={video} />)}
			</div>

			<div ref={loaderRef} className="flex justify-center p-4">
				{loadingMore && <div className="text-gray-500">Loading more...</div>}
			</div>
		</>
	);
}
