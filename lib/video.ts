/** Poster frame that sits next to each video, e.g. /videos/x.webm -> /videos/posters/x.jpg */
export function posterFor(src: string): string {
  return src.replace('/videos/', '/videos/posters/').replace(/\.webm$/, '.jpg')
}
