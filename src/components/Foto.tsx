import { useEffect, useState } from 'react';
import { Image, ImageStyle, StyleProp, View } from 'react-native';
import { urlFoto } from '../lib/api';
import { colores } from '../lib/theme';

// Foto privada del bucket "fotos" con URL firmada
export function Foto({ ruta, style, etiqueta }: { ruta: string | null | undefined; style: StyleProp<ImageStyle>; etiqueta?: string }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let vivo = true;
    if (ruta) urlFoto(ruta).then((u) => vivo && setUrl(u));
    return () => { vivo = false; };
  }, [ruta]);
  if (!url) return <View style={[style as object, { backgroundColor: colores.borde }]} />;
  return <Image source={{ uri: url }} style={style} accessibilityLabel={etiqueta} />;
}
