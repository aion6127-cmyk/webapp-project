import {lazy, Suspense} from 'react';

const MapInner = lazy(() => import('./MapInner'));

type Props = {
  styleUrl?: string;
  center?: [number, number];
  zoom?: number;
  visible?: boolean;
};

export default function LazyMap({styleUrl, center, zoom, visible=true}: Props){
  if (!visible) return null;
  return (
    <Suspense fallback={
      <div style={{height:'100%',display:'grid',placeItems:'center'}}>Загрузка карты…</div>
    }>
      <MapInner styleUrl={styleUrl} center={center} zoom={zoom}/>
    </Suspense>
  );
}
