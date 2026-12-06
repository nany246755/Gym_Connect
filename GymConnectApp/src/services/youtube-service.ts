
export interface ExerciseVideo {
  id: string;
  title: string;
  channelTitle: string;
  thumbnailUrl: string;
  videoUrl: string;
}

interface YouTubeSearchItem {
  id?: {
    videoId?: string;
  };
  snippet?: {
    title?: string;
    channelTitle?: string;
    thumbnails?: {
      medium?: { url: string };
      default?: { url: string };
    };
  };
}

interface YouTubeSearchResponse {
  items?: YouTubeSearchItem[];
  error?: {
    code: number;
    message: string;
    errors?: { reason?: string }[];
  };
}

const API_KEY = process.env.EXPO_PUBLIC_YOUTUBE_API_KEY;

const SEARCH_URL =
  'https://www.googleapis.com/youtube/v3/search';

const cache = new Map<string, ExerciseVideo[]>();

export async function getExerciseVideos(
  exercise: string
): Promise<ExerciseVideo[]> {
  const selectedExercise = exercise.trim();

  if (!selectedExercise) {
    throw new Error('Please select an exercise first.');
  }

  if (!API_KEY) {
    throw new Error('The YouTube API is not configured.');
  }

  const cacheKey = selectedExercise.toLowerCase();
  const cachedVideos = cache.get(cacheKey);

  if (cachedVideos) {
    return cachedVideos;
  }

  const params = new URLSearchParams({
    part: 'snippet',
    type: 'video',
    maxResults: '3',
    q: `${selectedExercise} proper form technique tutorial`,
    safeSearch: 'strict',
    relevanceLanguage: 'en',
  });

  const controller = new AbortController();

  const timeout = setTimeout(
    () => controller.abort(),
    15000
  );

  try {
    const response = await fetch(
      `${SEARCH_URL}?${params.toString()}`,
      {
        headers: {
          'x-goog-api-key': API_KEY,
        },
        signal: controller.signal,
      }
    );

    const data =
      (await response.json()) as YouTubeSearchResponse;

    if (!response.ok || data.error) {
      const reason = data.error?.errors?.[0]?.reason;

      if (
        reason === 'quotaExceeded' ||
        reason === 'dailyLimitExceeded' ||
        response.status === 429
      ) {
        throw new Error(
          'YouTube API usage limit reached. Try again later.'
        );
      }

      if (
        response.status === 400 ||
        response.status === 401 ||
        response.status === 403
      ) {
        throw new Error(
          'YouTube access is unavailable. Check the API configuration.'
        );
      }

      throw new Error('Could not retrieve exercise videos.');
    }

    const videos: ExerciseVideo[] = [];

    for (const item of data.items ?? []) {
      const id = item.id?.videoId;
      const snippet = item.snippet;

      if (!id || !snippet) continue;

      videos.push({
        id,
        title: snippet.title ?? 'Exercise tutorial',
        channelTitle: snippet.channelTitle ?? 'YouTube',
        thumbnailUrl:
          snippet.thumbnails?.medium?.url ??
          snippet.thumbnails?.default?.url ??
          '',
        videoUrl: `https://www.youtube.com/watch?v=${id}`,
      });
    }

    cache.set(cacheKey, videos);

    return videos;

  } catch (error) {
    if (
      error instanceof Error &&
      error.name === 'AbortError'
    ) {
      throw new Error(
        'The request timed out. Please try again.'
      );
    }

    if (error instanceof TypeError) {
      throw new Error(
        'Could not connect to YouTube. Check your internet connection.'
      );
    }

    throw error;

  } finally {
    clearTimeout(timeout);
  }
}
