/** Recorta al centro en cuadrado, reduce a 256 px y lo devuelve como texto (unos 20 KB): se guarda en el propio documento del usuario. */
export async function recortarFoto(f: Blob): Promise<string> {
  const im = await createImageBitmap(f, { imageOrientation: 'from-image' })
  const l = Math.min(im.width, im.height), c = document.createElement('canvas')
  c.width = c.height = 256
  const x = c.getContext('2d')!
  x.imageSmoothingQuality = 'high'
  x.drawImage(im, (im.width - l) / 2, (im.height - l) / 2, l, l, 0, 0, 256, 256)
  im.close()
  return c.toDataURL('image/jpeg', .82)
}
