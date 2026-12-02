export function rasterTexture(url: string) {
  let image: HTMLImageElement | undefined;

  return () => {
    if (!image) {
      image = new Image();
      image.decoding = "async";
      image.src = url;
    }

    return image.complete && image.naturalWidth > 0 ? image : undefined;
  };
}
