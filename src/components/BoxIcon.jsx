import { iconUrl } from '../lib/assets'

const FILES = {
  card: '盲卡.png',
  bag: '盲袋.png',
  box: '盲盒.png',
}

export default function BoxIcon({ type, size = 18, className = '', alt = '' }) {
  const file = FILES[type] || FILES.card
  return (
    <img
      src={`${iconUrl(file)}?v=2`}
      alt={alt}
      aria-hidden={alt ? undefined : true}
      style={{ width: size, height: size }}
      className={`inline-block shrink-0 object-contain ${className}`}
    />
  )
}
