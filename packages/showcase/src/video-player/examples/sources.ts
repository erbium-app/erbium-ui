/* Public demo media from the Video.js project, hosted by Mux. Use your own URLs in an app. */

const trailer = "83EzHOvVzVN01AsrD01BCpiH02Pj3S8mfzBOu101w2nHC5s";

/**
 * NASA's Cosmic Dawn trailer as HLS, with chapters, several qualities, two audio tracks and
 * subtitles in the stream.
 */
export const trailerVideo = {
  poster: `https://image.mux.com/${trailer}/thumbnail.webp?time=69`,
  src: `https://stream.mux.com/${trailer}.m3u8`,
  thumbnails: `https://image.mux.com/${trailer}/storyboard.vtt`,
  title: "Cosmic Dawn trailer",
};

const dancer = "lhnU49l1VGi3zrTAZhDm9LUUxSjpaPW9BL4jY25Kwo4";

/** A short MP4 file. */
export const clipVideo = {
  poster: `https://image.mux.com/${dancer}/thumbnail.webp`,
  src: `https://stream.mux.com/${dancer}/highest.mp4`,
  title: "Dancer",
};
